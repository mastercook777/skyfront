"""Skyfront local Foley. Run with run.cmd. No API, credentials or downloads."""
import argparse
import hashlib
import json
import math
from pathlib import Path
import re
import sys
import time

root=Path(__file__).resolve().parent
sys.path.insert(0,str(root/'moss'))
import numpy as np
import soundfile as sf
import torch
from moss_soundeffect_v2 import MossSoundEffectPipeline

def setup():
    if not torch.cuda.is_available():
        raise RuntimeError('CUDA is unavailable. No CPU fallback has been started.')
    print(torch.cuda.get_device_name(0),torch.__version__,flush=True)
    torch.set_num_threads(min(6,torch.get_num_threads()))
    free,total=torch.cuda.mem_get_info()
    print('Free VRAM',round(free/2**30,2),'GiB')
    if free<3800*2**20:
        raise RuntimeError('At least 3.8 GiB of free VRAM is required for this preset.')
    pipe=MossSoundEffectPipeline.from_pretrained(str(root/'model'), device='cpu',torch_dtype=torch.float32)
    e=pipe.engine
    # CPU for text and decoding. The diffusion backbone alone occupies the GPU.
    e.device='cuda'
    e.torch_dtype=torch.float32
    e.dit.eval()
    e.vae.eval()
    for name,module in e.dit.named_modules():
        if isinstance(module,(torch.nn.Linear,torch.nn.Conv1d)) and not name.startswith('time_'):
            module.half()
    e.dit.cuda()
    orig_encode=e.prompter.encode_prompt
    embeddings={}
    def encode(prompt,positive,device):
        key=(str(prompt),positive)
        if key not in embeddings:
            if len(embeddings)>16: embeddings.clear()
            tokenizer=e.prompter.tokenizer
            limit=tokenizer.seq_len
            size=max((len(tokenizer.tokenizer.encode(p)) for p in ([prompt] if isinstance(prompt,str) else prompt)),default=0)
            tokenizer.seq_len=min(limit,max(16,size+12))
            try:
                enc=orig_encode(prompt,positive=positive,device='cpu')
            finally:
                tokenizer.seq_len=limit
            enc=torch.nn.functional.pad(enc,(0,0,0,limit-enc.size(1)))
            embeddings[key]=enc.float().to(device)
        return embeddings[key]
    e.prompter.encode_prompt=encode
    orig_decode=e.vae.decode
    def decode(z):
        n=math.ceil((e.end_time+0.65)*pipe.sample_rate/e.vae.hop_length)
        return orig_decode(z[:,:,:n].float().cpu())
    e.vae.decode=decode
    return pipe

@torch.inference_mode()
def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('jobs',nargs='?',default='queue.json')
    parser.add_argument('--steps',type=int,default=44)
    parser.add_argument('--limit',type=int,default=0)
    parser.add_argument('--session',default=time.strftime('%Y%m%d-%H%M%S'))
    args=parser.parse_args()
    jobs=json.loads(Path(args.jobs).read_text(encoding='utf-8-sig'))
    if args.limit:jobs=jobs[:args.limit]
    if not jobs or not 5<=args.steps<=120:raise ValueError('Invalid jobs or step count')
    if not re.fullmatch('[A-Za-z0-9_-]+',args.session):raise ValueError('Invalid session')
    for j in jobs:
        if not re.fullmatch('[A-Za-z0-9_-]+',j['id']) or not 0.5<=float(j['seconds'])<=30 or not j['prompt'].strip():
            raise ValueError(j)
    out=root/'renders'/args.session
    out.mkdir(parents=True,exist_ok=False)
    start=time.monotonic()
    pipe=setup()
    e=pipe.engine
    print('Loading seconds',round(time.monotonic()-start,2),flush=True)
    rate=pipe.sample_rate
    def progress(steps):
        for i,v in enumerate(steps):
            if i%10==0:print('Step',i,'/',len(steps),flush=True)
            yield v
    for job in jobs:
        begin=time.monotonic()
        name=job['id']
        seconds=round(float(job['seconds']),1)
        e.end_time=seconds
        print('Rendering',name,seconds,flush=True)
        with torch.autocast('cuda',dtype=torch.float16):
            raw=e(prompt=job['prompt'].strip()+f' duration: {seconds:.1f}s',
                  negative_prompt='',seed=int(job['seed']),cfg_scale=4.,
                  sigma_shift=5.,num_inference_steps=args.steps,
                  num_samples=pipe.max_inference_seconds*rate,num_channels=1,
                  progress_bar_cmd=progress)
        data=raw[0,0,:round(rate*seconds)].float().cpu().numpy()
        if not np.isfinite(data).all() or data.std()<1e-6: raise RuntimeError('Invalid samples')
        dest=out/(name+'.wav')
        if dest.exists():raise FileExistsError(dest)
        sf.write(dest,data,rate,subtype='FLOAT')
        result=dict(**job,steps=args.steps,model='OpenMOSS-Team/MOSS-SoundEffect-v2.0',
          revision='517659da401f2702565ddafda9379efc7ccfc6ab',
          gpu=torch.cuda.get_device_name(0),rate=rate,
          elapsed=round(time.monotonic()-begin,2),total_s=round(time.monotonic()-start,2),
          peak_vram_mb=round(torch.cuda.max_memory_allocated()/2**20),peak=float(np.max(np.abs(data))),
          rms=float(np.sqrt(np.mean(data**2))),sha256=hashlib.sha256(dest.read_bytes()).hexdigest())
        (out/(name+'.json')).write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf8')
        print('RENDERED',name,result['elapsed'],'s',result['peak_vram_mb'],'MiB',result['peak'],result['rms'],flush=True)
    print('DONE',out)

if __name__=='__main__':main()
