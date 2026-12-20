"""Ash R2 pickups and listening masters. Published drafts remain immutable."""
import dataclasses, hashlib, json, os, re, subprocess, tempfile
from pathlib import Path
import numpy as np, soundfile as sf, torch, parselmouth as pm
from huggingface_hub import snapshot_download
from qwen_tts import Qwen3TTSModel
from transformers import WhisperProcessor, WhisperForConditionalGeneration
from scipy.signal import resample_poly

lab=Path('public/voice-lab')
batch='P04-R2-ASH-READ'
root=lab/batch.lower()
root.mkdir(exist_ok=False)
raw=lab/'p04-r2-ash-mix'
def read(p):return json.loads(p.read_text())
def write(p,d):p.write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n')
def digest(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def ff(*a):return subprocess.check_output(['ffmpeg','-v','error','-y',*map(str,a)])
def pcm(p):return np.frombuffer(ff('-i',p,'-ar',24000,'-ac',1,'-f','f32le','-'),np.float32).copy()
def vec(t):return t/torch.linalg.vector_norm(t)
def normal(t):return re.sub('[^a-z]','',t.lower())
def f0(w):
    f=pm.Sound(w,sampling_frequency=24000).to_pitch(time_step=.01,pitch_floor=73,pitch_ceiling=355).selected_array['frequency']
    return float(np.median(f[f>0])) if (f>0).sum()>5 else 0
def active(w):
    energy=np.sqrt(np.mean(w[:len(w)//240*240].reshape(-1,240)**2,axis=1))
    return np.flatnonzero(energy>max(.0015,.026*float(energy.max())))
def level(w):
    rms=np.sqrt(np.mean(w[:len(w)//240*240].reshape(-1,240)[active(w)]**2))
    return w*(.095/rms)
def join(a,b,gap):
    trailing=len(a)-(active(a)[-1]+1)*240
    leading=active(b)[0]*240
    n=round(gap*24000)-leading-trailing
    assert n>0
    return np.concatenate([level(a),np.zeros(n),level(b)])
meta=read(raw/'manifest.json')
for name,h in meta['sha256'].items():assert digest(lab/name)==h,name
rows=read(raw/'report.json')
byid={r['id'].replace('ash.r2.',''):r for r in rows}
def old(k):return pcm(lab/byid[k]['files']['clean'])
ref=read(lab/'p04-r2-ash/manifest.json')['reference']
assert digest(Path(ref['path']))==ref['sha256']
pilot=next(t for t in read(Path('public/voice-review/p02-r7/playlist.json'))['tracks'] if t['runtimeId']=='pilot.victory')
vp=Path('public/voice-review/p02-r7')/pilot['files']['clean']['path']
assert digest(vp)==pilot['files']['clean']['sha256']
torch.set_num_threads(4)
torch.set_num_interop_threads(1)
asr_id='openai/whisper-base.en'
rev='911407f4214e0e1d82085af863093ec0b66f9cd6'
asr_dir=snapshot_download(asr_id,revision=rev,allow_patterns=['*.json','*.txt','model.safetensors'])
proc=WhisperProcessor.from_pretrained(asr_dir)
asr=WhisperForConditionalGeneration.from_pretrained(asr_dir).eval()
def hear(w):
    x=proc(resample_poly(w,2,3).astype(np.float32),sampling_rate=16000,return_tensors='pt').input_features
    ids=asr.generate(input_features=x,max_new_tokens=60,num_beams=3,do_sample=False)
    return proc.batch_decode(ids,skip_special_tokens=True)[0].strip()
name=next(k for k in meta['models'] if '1.7B-Base' in k)
model=Qwen3TTSModel.from_pretrained(snapshot_download(name,revision=meta['models'][name]),device_map='cpu',dtype=torch.float32,attn_implementation='sdpa')
def prompt(x,t,only=False):return model.create_voice_clone_prompt(ref_audio=(x,24000),ref_text=t,x_vector_only_mode=only)[0]
master=prompt(pcm(ref['path']),ref['text'],True).ref_spk_embedding
pickups={}
def record(key,guide,weight,goal,dur,seed):
    script=byid[key]['text']
    g=prompt(pcm(vp),pilot['text']) if guide=='victory' else prompt(old(guide),byid[guide]['text'])
    target=vec(weight*vec(g.ref_spk_embedding)+(1-weight)*vec(master))*torch.linalg.vector_norm(master)
    source=dataclasses.replace(g,ref_spk_embedding=target)
    choices=[]
    # Isolate the past-tense release from the following dental consonant.
    # Punctuation is used for performance only, the text on the slate is unchanged.
    cues=['I believed, there were no borders in the sky.',
          'I believed... there were no borders in the sky.',
          'I BELIEVED there were no borders in the sky.',
          'I believed — there were no borders in the sky.',
          'I BELIEVED, there were no borders in the sky.',
          'I believed. There were no borders in the sky.']
    for trial,cue in enumerate(cues):
        torch.manual_seed(seed+trial)
        waves,sr=model.generate_voice_clone(text=cue,language='English',voice_clone_prompt=[source],max_new_tokens=round(dur*22)+16)
        w=np.asarray(waves[0],dtype=np.float32).reshape(-1)
        if sr!=24000 or not np.isfinite(w).all() or not dur*.63<len(w)/sr<dur*1.65:continue
        a=active(w)
        if not len(a):continue
        w=np.pad(w,(2400,3600))[(a[0]+4)*240:(a[-1]+21)*240].copy()
        w[:240]*=np.linspace(0,1,240)
        w[-480:]*=np.linspace(1,0,480)
        hz=f0(w)
        if not hz:continue
        # Retain a small articulation break, never a second dramatic pause.
        split=np.where((np.diff(active(w))>17)&(active(w)[:-1]<105))[0]
        if len(split):
            a=active(w)
            k=split[0]
            left,right=(a[k]+1)*240,a[k+1]*240
            w=np.concatenate([w[:left+1800],w[right-1800:]])
        transcript=hear(w)
        exact=normal(script)==normal(transcript)
        sim=float(torch.dot(vec(prompt(w,script,True).ref_spk_embedding).flatten(),vec(target).flatten()))
        score=float(exact)*3+sim-.008*abs(hz-goal)-.16*abs(len(w)/sr-dur)
        if key=='line.y' and hz<157:score-=.21
        detail=dict(synthesis=cue,guide=guide,weight=weight,seed=seed+trial,hz=hz,seconds=len(w)/sr,asr=transcript,similarity=sim,score=score)
        print('Candidate',key,detail,flush=True)
        choices.append((score,w,detail))
        if exact and abs(hz-goal)<24 and len(w)/sr>=dur*.82 and sim>.9:break
        if len(choices)>1 and max(c[0] for c in choices)>3.72:break
    assert choices,key
    _,w,detail=max(choices,key=lambda c:c[0])
    assert normal(detail['asr'])==normal(script), (key,detail)
    pickups[key]=detail
    print('Selected',key,detail,flush=True)
    return w
with torch.inference_mode():
    young=record('line.y','victory',.08,183,2.52,26123800)
    third=record('line.b3','morning.b3',.70,143,2.65,26123900)
    opening=old('sky.b3')[:round(1.16*24000)].copy()
    opening[-720:]*=np.linspace(1,0,720)
    revised={'line.y':young,'line.b3':third,'sky.b3':join(opening,third,.78)}
    for k in ['b1','b2','b3']:
        revised['pair.'+k]=join(young,third if k=='b3' else old('line.'+k),.85)
def meter(p):
    s=subprocess.run(['ffmpeg','-hide_banner','-nostats','-i',p,'-af','loudnorm=I=-18:TP=-2:LRA=9:print_format=json','-f','null','-'],capture_output=True,text=True,check=True).stderr
    m=json.JSONDecoder().raw_decode(s[s.rindex('{'):])[0]
    return float(m['input_i']),float(m['input_tp'])
hashes={}
measurements={}
with tempfile.TemporaryDirectory() as tmp:
    for key,r in byid.items():
        clean=lab/r['files']['clean']
        if key in revised:
            w=revised[key]
            src=Path(tmp)/'source.wav'
            sf.write(src,w,24000,subtype='FLOAT')
            r['seconds']=round(len(w)/24000,3)
            r['source_revision']=batch.lower()
            for mode in ['clean','radio']:
                dst=root/(r['id']+'-'+mode+'.mp3')
                relative=dst.relative_to(lab).as_posix()
                chain='highpass=f=65' if mode=='clean' else 'highpass=f=300,lowpass=f=3400,acompressor=threshold=0.12:ratio=3'
                tmpwav=Path(tmp)/'prepared.wav'
                ff('-i',src,'-af',chain,'-c:a','pcm_f32le',tmpwav)
                loud,peak=meter(tmpwav)
                gain=-18.25-loud
                for i in range(3):
                    flt=f'volume={gain}dB,aresample=96000,alimiter=limit=0.755:attack=4:release=65:level=false:latency=true,aresample=24000'
                    ff('-i',tmpwav,'-af',flt,'-ar',24000,'-ac',1,'-b:a','160k',dst)
                    loud,peak=meter(dst)
                    if abs(loud+18.25)<.55 and peak<=-1:break
                    gain+=min(-18.25-loud,-1.5-peak)
                r['files'][mode]=relative
                r['encoded_seconds'][mode]=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','default=noprint_wrappers=1:nokey=1',dst]))
        for path in r['files'].values():hashes[path]=digest(lab/path)
        loud,peak=meter(lab/r['files']['clean'])
        measurements[key]=dict(lufs=loud,dbtp=peak)
        print('Master',key,loud,peak,flush=True)
        assert -20<=loud<=-16 and peak<=-1,key
assert len(hashes)==32
write(root/'report.json',rows)
write(root/'manifest.json',dict(revision=batch,source=meta['revision'],models={name:meta['models'][name],asr_id:rev},pickups=pickups,
    replaced=list(revised),measured=measurements,sha256=hashes,gap_seconds=meta['gap_seconds'],status='Lab audition only'))
catalog=read(lab/'catalog.json')
catalog['versions'].append(dict(id=batch,label='PV · Ash 两代同句与旁白复试 · 复核版',run=int(os.environ['GITHUB_RUN_ID']),
    report=batch.lower()+'/report.json',items=[r for r in rows if r['reviewable']],comparisons=[r for r in rows if not r['reviewable']]))
catalog['latest']=batch
write(lab/'catalog.json',catalog)
