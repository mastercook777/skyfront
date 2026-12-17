#!/usr/bin/env python3
"""Independent Taiwan Mandarin game VO POC. Separate Python env per backend."""
from __future__ import annotations
import argparse, dataclasses, hashlib, html, json, os, pathlib, random, sys, time, wave
from typing import Any
ROOT=pathlib.Path(__file__).resolve().parent
P=json.loads((ROOT/'profile.json').read_text(encoding='utf-8'))
LINES=json.loads((ROOT/'lines.json').read_text(encoding='utf-8'))
ENGINE_LABELS={'qwen':'Qwen3-TTS · VoiceDesign prosody + Base master','blue':'BlueMagpie V2 · master timbre + text direction','breezy':'BreezyVoice · master voice clone'}
def sha(path): return hashlib.sha256(path.read_bytes()).hexdigest()
def check_ref(path, expected=None):
    if not path.is_file(): raise FileNotFoundError(path)
    if expected and sha(path)!=expected: raise ValueError('Reference SHA256 mismatch')
    with wave.open(str(path),'rb') as w:
        if w.getframerate()<16000 or w.getnframes()<=0: raise ValueError('Reference WAV must be nonempty / >=16kHz')
    return sha(path)
def save_result(a, path, waveform, sr):
    import numpy as np, soundfile as sf
    x=np.asarray(waveform,dtype=np.float32).reshape(-1)
    if not x.size or not np.isfinite(x).all() or np.max(np.abs(x))<1e-4: raise ValueError('Invalid/silent generated waveform')
    if np.max(np.abs(x))>1: x=x/max(1,float(np.max(np.abs(x))))
    path.parent.mkdir(parents=True,exist_ok=True)
    sf.write(str(path),x,int(sr),subtype='PCM_16')
    return len(x)/int(sr)
def metadata(a, line, take, path, started, ref_sha, **extra):
    with wave.open(str(path),'rb') as w:
        sr=w.getframerate(); dur=w.getnframes()/sr
        if dur<=0: raise ValueError('Empty waveform')
    return dict(engine=a.engine, engine_label=ENGINE_LABELS[a.engine], role=P['role'], locale=P['locale'], id=line['id'], text=line['text'], direction=line['direction'], take=take, seconds=round(dur,3), sample_rate=sr,max_seconds=line['max_seconds'], valid_audio=dur>=0.5,duration_pass=0.5<=dur<=line['max_seconds'], file=str(path.relative_to(a.out)),sha256=sha(path),reference_sha256=ref_sha,elapsed_seconds=round(time.monotonic()-started,2),status=('GENERATED · human QA pending' if dur>=0.5 else 'INVALID · audio shorter than 0.5s'),**extra)
def path_for(a,l,t): return a.out/a.engine/f"{l['id']}-take{t:02d}.wav"
def seed_all(seed):
    import numpy as np, torch
    random.seed(seed); np.random.seed(seed); torch.manual_seed(seed)
    if torch.cuda.is_available(): torch.cuda.manual_seed_all(seed)
def write_report(a, rows):
    a.out.mkdir(parents=True,exist_ok=True)
    (a.out/f'{a.engine}-report.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2),encoding='utf-8')
    # Each backend has its own report; never invent placeholders as generated audio.
    index(a.out)
def index(out):
    reports=[]
    for f in sorted(out.glob('*-report.json')):
        reports+=json.loads(f.read_text(encoding='utf-8'))
    esc=html.escape
    chunks=['<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>TW Voice Lab</title><style>body{margin:0;background:#111a25;color:#e0edf4;font:16px/1.6 system-ui,sans-serif}main{max-width:1000px;margin:auto;padding:2rem}section{padding:1.2rem;border:1px solid #314658;border-radius:14px;margin:1rem 0}article{padding:1rem 0;border-top:1px solid #314658}small{color:#9bb5c8}audio{width:100%;max-width:550px}h1{font-size:2rem}h2{font-size:1.2rem}</style><main><h1>TW Voice Lab · Operator</h1><p>同一台詞 · 共同中文試音聲線（尚未驗收） · 盲聽評估口音、演技與一致性。僅展示實際成功生成的音訊。</p>']
    for l in LINES:
        chunks.append('<section><h2>'+esc(l['id'])+' ｜ '+esc(l['text'])+'</h2><small>'+esc(l['direction'])+'</small>')
        for e,label in ENGINE_LABELS.items():
            rs=[r for r in reports if r['id']==l['id'] and r['engine']==e]
            chunks.append('<article><b>'+esc(label)+'</b>')
            if not rs: chunks.append('<p><small>尚未跑通 / 無輸出</small></p>')
            for r in sorted(rs,key=lambda x:x['take']):
                if r.get('file') and r.get('valid_audio',True) and (out/r['file']).is_file():
                    chunks.append(f"<p>Take {r['take']} · {r['seconds']:.2f}s · {'時長通過' if r['duration_pass'] else '時長超限'}<br><audio controls preload=none src='{esc(r['file'],quote=True)}'></audio></p>")
            chunks.append('</article>')
        chunks.append('</section>')
    chunks.append('</main>'); (out/'index.html').write_text('\n'.join(chunks),encoding='utf-8')
def qwen(a, jobs, ref, ref_text, ref_sha):
    import torch, gc
    torch.set_num_threads(4)
    from qwen_tts import Qwen3TTSModel
    from huggingface_hub import snapshot_download
    from dataclasses import replace
    # Same directed-prosody pattern used in Skyfront R7. Independent Chinese references.
    dtype=torch.bfloat16 if a.device.startswith('cuda') else torch.float32
    def load(model, revision=None):
        return Qwen3TTSModel.from_pretrained(snapshot_download(model,revision=revision),device_map=a.device,dtype=dtype,attn_implementation='sdpa')
    refs={}
    design=load('Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign',a.design_revision)
    if a.cast:
        seed_all(a.seed)
        cast_text=P['cast_text']
        ref=a.out/'casting'/'master.wav'
        w,sr=design.generate_voice_design(text=cast_text,language='Chinese',instruct=P['identity']+' 中性角色定裝，公司內部試音；平穩自然、清楚、不要刻意加戲。',max_new_tokens=256)
        dur=save_result(a,ref,w[0],sr)
        if dur<3: raise ValueError('Chinese casting sample unexpectedly short')
        ref_sha=sha(ref); ref_text=cast_text
        (ref.parent/'master.json').write_text(json.dumps(dict(text=ref_text,sha256=ref_sha,seconds=dur,model='Qwen3-TTS-12Hz-1.7B-VoiceDesign',revision=a.design_revision,status='candidate; accent requires native-speaker QA'),ensure_ascii=False,indent=2),encoding='utf-8')
    for l in jobs:
        seed_all(a.seed+100+LINES.index(l))
        rp=a.out/'qwen'/'references'/f"{l['id']}.wav"
        wav,sr=design.generate_voice_design(text=l['reference_text'],language='Chinese',instruct=P['identity']+' 表演方向：'+l['direction'],max_new_tokens=256)
        save_result(a,rp,wav[0],sr); refs[l['id']]=rp
    del design; gc.collect()
    if torch.cuda.is_available(): torch.cuda.empty_cache()
    base=load('Qwen/Qwen3-TTS-12Hz-1.7B-Base',a.base_revision)
    master=base.create_voice_clone_prompt(ref_audio=str(ref),ref_text=ref_text,x_vector_only_mode=False)[0]
    rows=[]
    for l in jobs:
        emotional=base.create_voice_clone_prompt(ref_audio=str(refs[l['id']]),ref_text=l['reference_text'],x_vector_only_mode=False)[0]
        prompt=replace(emotional,ref_spk_embedding=master.ref_spk_embedding)
        for t in range(1,a.takes+1):
            seed=a.seed+LINES.index(l)*1000+t; seed_all(seed); started=time.monotonic()
            w,sr=base.generate_voice_clone(text=l['text'],language='Chinese',voice_clone_prompt=[prompt],max_new_tokens=256)
            dest=path_for(a,l,t); save_result(a,dest,w[0],sr)
            rows.append(metadata(a,l,t,dest,started,ref_sha,seed=seed,prosody_reference_sha256=sha(refs[l['id']]),base_revision=a.base_revision,design_revision=a.design_revision))
            write_report(a,rows)
def blue(a,jobs,ref,ref_text,ref_sha):
    import numpy as np
    if not a.repo: raise ValueError('--repo must point to installed BlueMagpie-TTS-v2 checkout with assets')
    repo=a.repo.resolve(); sys.path.insert(0,str(repo/'renderer-v5')); os.chdir(repo)
    from engine import Engine
    eng=Engine(device=a.device)
    rows=[]; voice=None
    for l in jobs:
        for t in range(1,a.takes+1):
            seed=a.seed+LINES.index(l)*1000+t; started=time.monotonic()
            kwargs={'description':P['identity']+' 表演方向：'+l['direction'],'seed':seed,'steps':8}
            kwargs.update({'reference':str(ref)} if voice is None else {'voice':voice})
            y,info=eng.synth(l['text'],**kwargs)
            if voice is None and info.get('voice') is not None: voice=np.asarray(info['voice'])
            dest=path_for(a,l,t); save_result(a,dest,y,16000)
            rows.append(metadata(a,l,t,dest,started,ref_sha,seed=seed,voice_source=info.get('voice_source')))
            write_report(a,rows)
def breezy(a,jobs,ref,ref_text,ref_sha):
    if not a.repo: raise ValueError('--repo must point to installed BreezyVoice checkout')
    repo=a.repo.resolve(); sys.path.insert(0,str(repo)); os.chdir(repo)
    from single_inference import single_inference, CustomCosyVoice
    from g2pw import G2PWConverter
    model=CustomCosyVoice(a.breezy_model); converter=G2PWConverter(); rows=[]
    for l in jobs:
        for t in range(1,a.takes+1):
            seed=a.seed+LINES.index(l)*1000+t; seed_all(seed); started=time.monotonic()
            dest=path_for(a,l,t); dest.parent.mkdir(parents=True,exist_ok=True)
            # BreezyVoice accepts text + speaker sample, not arbitrary acting instructions.
            single_inference(str(ref),l['text'],str(dest),model,converter,ref_text)
            rows.append(metadata(a,l,t,dest,started,ref_sha,seed=seed,acting_instruction_applied=False,model=a.breezy_model))
            write_report(a,rows)
def main():
    p=argparse.ArgumentParser(description=__doc__); p.add_argument('--engine',choices=ENGINE_LABELS,required=True);p.add_argument('--repo',type=pathlib.Path);p.add_argument('--out',type=pathlib.Path,default=ROOT/'results');p.add_argument('--device',default='cuda:0');p.add_argument('--takes',type=int,default=3);p.add_argument('--seed',type=int,default=1217);p.add_argument('--line',choices=[l['id'] for l in LINES]);p.add_argument('--reference',type=pathlib.Path);p.add_argument('--reference-text');p.add_argument('--design-revision',default='5ecdb67327fd37bb2e042aab12ff7391903235d3');p.add_argument('--cast',action='store_true');p.add_argument('--base-revision',default='fd4b254389122332181a7c3db7f27e918eec64e3');p.add_argument('--breezy-model',default='MediaTek-Research/BreezyVoice-300M');p.add_argument('--dry-run',action='store_true');a=p.parse_args()
    if not 1<=a.takes<=10:p.error('--takes 1–10')
    a.out=a.out.resolve(); ref=(a.reference or ROOT/P['reference']).resolve(); ref_text=a.reference_text or P['reference_text']; ref_sha=(None if a.cast and a.engine=='qwen' else check_ref(ref,None if a.reference else P['reference_sha256']));jobs=[l for l in LINES if not a.line or l['id']==a.line]
    print(json.dumps(dict(engine=a.engine,output=str(a.out),reference=str(ref),reference_sha256=ref_sha,jobs=[l['id'] for l in jobs],takes=a.takes,mode='DRY RUN' if a.dry_run else 'INFERENCE'),ensure_ascii=False,indent=2))
    if a.dry_run:return
    globals()[a.engine](a,jobs,ref,ref_text,ref_sha)
    rows=json.loads((a.out/f'{a.engine}-report.json').read_text())
    if not any(r['valid_audio'] for r in rows): raise RuntimeError('No usable audio generated')
if __name__=='__main__':main()
