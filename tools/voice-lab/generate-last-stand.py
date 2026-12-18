import hashlib, json, os, pathlib, subprocess, tempfile, time
import numpy as np
import soundfile as sf
import torch
from huggingface_hub import snapshot_download
from qwen_tts import Qwen3TTSModel

TOOLS=pathlib.Path('tools/voice-lab')
LAB=pathlib.Path('public/voice-lab')
ROOT=LAB/'p01-r381'
ROOT.mkdir(parents=True,exist_ok=True)
script=json.loads((TOOLS/'production-p01-core.json').read_text())
MODEL='Qwen/Qwen3-TTS-12Hz-1.7B-Base'
REVISION='fd4b254389122332181a7c3db7f27e918eec64e3'
references={
 'operator':(TOOLS/'references/r04/B-reference.wav',"Vanguard, you're cleared for launch. Good luck out there."),
 'pilot':(TOOLS/'references/r06/B-reference.wav',"Vanguard, launching. I'll take point.")
}
def digest(p): return hashlib.sha256(p.read_bytes()).hexdigest()
torch.set_num_threads(4)
torch.set_num_interop_threads(1)
t=time.monotonic()
snapshot=snapshot_download(MODEL,revision=REVISION)
download_seconds=time.monotonic()-t
t=time.monotonic()
model=Qwen3TTSModel.from_pretrained(snapshot,device_map='cpu',dtype=torch.float32,attn_implementation='sdpa')
load_seconds=time.monotonic()-t
t=time.monotonic()
prompts={role:model.create_voice_clone_prompt(ref_audio=str(ref),ref_text=transcript,x_vector_only_mode=False) for role,(ref,transcript) in references.items()}
prompt_seconds=time.monotonic()-t

torch.manual_seed(381)
rows=[]; hashes={}
batch='P01-R381'
for name,line in [('rally','All units, regroup at HQ! Prepare for a counterattack!'),('charge','Counterattack! Now!')]:
    with torch.inference_mode():
        ws,sr=model.generate_voice_clone(text=line,language='English',voice_clone_prompt=prompts['operator'],max_new_tokens=185)
    sf.write('/tmp/take.wav',ws[0],sr)
    files={}; times={}
    for mode,flt in [('clean','highpass=f=70'),('radio','highpass=f=300,lowpass=f=3400,acompressor=threshold=0.12:ratio=3')]:
        dst=ROOT/(name+'-'+mode+'.mp3')
        subprocess.run(['ffmpeg','-y','-v','error','-i','/tmp/take.wav','-af',flt+',loudnorm=I=-18:TP=-2:LRA=7','-ar','24000','-ac','1','-b:a','64k',str(dst)],check=True)
        rel=str(dst.relative_to(LAB));files[mode]=rel;hashes[rel]=digest(dst)
        times[mode]=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','default=noprint_wrappers=1:nokey=1',str(dst)]))
    rows.append(dict(id='op.'+name,eventId='op.'+name,scene='op.'+name,sceneLabel='Last Stand',role='operator',phase='battle',text=line,files=files,maxSeconds=7,encoded_seconds=times,voice='B',label=name))
def write(p,x):p.write_text(json.dumps(x,indent=2,ensure_ascii=False))
write(ROOT/'report.json',rows)
write(ROOT/'manifest.json',dict(revision=batch,model_revision=REVISION,sha256=hashes))
cat=json.loads((LAB/'catalog.json').read_text())
cat['versions'].append(dict(id=batch,label='Last Stand',run=int(os.environ['GITHUB_RUN_ID']),archive='p01-r381/',report='p01-r381/report.json',items=rows))
write(LAB/'catalog.json',cat)
