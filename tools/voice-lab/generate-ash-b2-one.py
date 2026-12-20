"""Ash B2 single-take pickup and listening masters. Published drafts remain immutable."""
import dataclasses, hashlib, json, os, re, subprocess, tempfile
from pathlib import Path
import numpy as np, soundfile as sf, torch, parselmouth as pm
from huggingface_hub import snapshot_download
from qwen_tts import Qwen3TTSModel
from transformers import WhisperProcessor, WhisperForConditionalGeneration
from scipy.signal import resample_poly

lab=Path('public/voice-lab')
batch='P04-R3-ASH-B2'
root=lab/batch.lower()
root.mkdir(exist_ok=False)
raw=lab/'p04-r2-ash-read'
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
meta=read(raw/'manifest.json')
for name,h in meta['sha256'].items():assert digest(lab/name)==h,name
rows=read(raw/'report.json')
byid={r['id'].replace('ash.r2.',''):r for r in rows}
def old(k):return pcm(lab/byid[k]['files']['clean'])
ref=read(lab/'p04-r2-ash/manifest.json')['reference']
assert digest(Path(ref['path']))==ref['sha256']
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
# Use the R2 B2 speaker recipe with B2's own performances as delivery references.
r1=read(lab/'p04-r1-ash/report.json')
b0=[r for r in r1 if r['voice']=='B']
assert len(b0)==3
def embed(x):return vec(prompt(x,'',True).ref_spk_embedding).flatten()
def cosine(x,y):return float(torch.dot(x,y))
b=vec(sum(embed(pcm(lab/r['files']['clean'])) for r in b0))
speaker=vec(.68*vec(master).flatten()+.32*b).reshape_as(master)*torch.linalg.vector_norm(master)
guides=['wings.b2','morning.b2','line.b2']
fingerprints=[embed(old(g)) for g in guides]
identity=vec(sum(fingerprints))
script=byid['sky.b2']['text']
expected=byid['line.b2']['text']
def audition():
    choices=[]
    for i in range(10):
        guide=guides[[0,1,0,2,1][i%5]]
        g=prompt(old(guide),byid[guide]['text'])
        source=dataclasses.replace(g,ref_spk_embedding=speaker)
        seed=26124207+i
        torch.manual_seed(seed)
        cue=['When I was a boy... ','When I was a boy… ','When I was a boy — ','When I was a boy. '][i%4]+expected
        waves,sr=model.generate_voice_clone(text=cue,language='English',voice_clone_prompt=[source],max_new_tokens=95)
        w=np.asarray(waves[0],dtype=np.float32).reshape(-1)
        if sr!=24000 or not np.isfinite(w).all() or not 2.7<len(w)/sr<6.4:continue
        a=active(w)
        gaps=[(int(v-u-1),int(u+1),int(v)) for u,v in zip(a,a[1:]) if .64<(u-a[0])*.01<1.80 and (a[-1]-v)>155 and v-u>=12]
        if not gaps:continue
        gap,l,r=max(gaps)
        head=w[max(0,(a[0]-6)*240):l*240]
        tail=w[r*240:(a[-1]+11)*240]
        # One continuous synthesis. Edit only the quiet interior of the pause.
        n=(78-gap)*240
        mid=(l+r)*120
        p=mid+min(0,n//2)
        q=mid-min(0,n//2)
        if n>0:
            p=int(p-480+np.argmin(np.abs(w[p-480:p+480])))
            q=p
        out=np.concatenate([w[:p],np.zeros(max(0,n),dtype=np.float32),w[q:]])
        out[p-96:p]*=np.linspace(1,0,96)
        j=p+max(0,n)
        out[j:j+96]*=np.linspace(0,1,96)
        out=np.pad(out,(2400,3600))[(a[0]+4)*240:(a[-1]+21)*240+n].copy()
        out[:240]*=np.linspace(0,1,240)
        out[-480:]*=np.linspace(1,0,480)
        hz1,hz2=f0(head),f0(tail)
        if not hz1 or not hz2 or len(out)/sr>5.58:continue
        transcript=hear(out)
        if normal(transcript)!=normal(script):
            print('Rejected',seed,transcript,flush=True)
            continue
        left,right=embed(head),embed(tail)
        sim=cosine(left,right)
        like=cosine(embed(out),identity)
        delta=abs(12*np.log2(hz2/hz1))
        score=like+.4*sim+.25*cosine(right,fingerprints[2])-.042*delta-.004*abs(hz2-145)-.002*abs(hz1-140)-.08*abs(len(out)/sr-4.42)
        data=dict(seed=seed,guide=guide,script=cue,asr=transcript,hz=[hz1,hz2],delta_semitones=delta,phrase_similarity=sim,identity=like,seconds=len(out)/sr,natural_gap=gap*.01,score=score)
        print('Candidate',data,flush=True)
        choices.append((score,out,data))
        if len(choices)>=3 and any(c[2]['delta_semitones']<1.6 and 124<c[2]['hz'][1]<161 for c in choices):break
    assert choices
    _,out,pick=max(choices,key=lambda x:x[0])
    assert pick['delta_semitones']<4.4,pick
    print('Selected',pick,flush=True)
    return out,dict(selected=pick,trials=[c[-1] for c in choices],recipe='R06-B 0.68 + R1 B 0.32. One complete take. Adjust silence only.',
                    anchors={g:meta['sha256'][byid[g]['files']['clean']] for g in guides})
with torch.inference_mode():
    w,pickups=audition()
    revised={'one':w}
def slate(k,src,label,review=False):
    row=dict(byid[src])
    row.update(id='ash.b2.'+k,voice='B2',style=label,sceneLabel=label,reviewable=review,
               files=dict(row['files']),encoded_seconds=dict(row['encoded_seconds']))
    return row
byid={'one':slate('one','sky.b2','第一幕 · 连读',True),
      'before':slate('before','sky.b2','第一幕 · 旧版分录'),
      'wings':slate('wings','wings.b2','第六幕 · 战友'),
      'morning':slate('morning','morning.b2','第七幕 · 清晨')}
rows=list(byid.values())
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
assert len(hashes)==8
write(root/'report.json',rows)
write(root/'manifest.json',dict(revision=batch,source=meta['revision'],models={name:meta['models'][name],asr_id:rev},pickups=pickups,
    replaced=list(revised),measured=measurements,sha256=hashes,gap_seconds=dict(sky=.78),status='Lab audition only'))
catalog=read(lab/'catalog.json')
catalog['versions'].append(dict(id=batch,label='PV · 成熟 Ash B2 · 第一幕连读',run=int(os.environ['GITHUB_RUN_ID']),
    report=batch.lower()+'/report.json',items=[r for r in rows if r['reviewable']],comparisons=[r for r in rows if not r['reviewable']]))
catalog['latest']=batch
write(lab/'catalog.json',catalog)
