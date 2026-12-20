"""Ash B2-B: Act I, The Sky. Retain the preferred R4 reading. Published drafts remain immutable."""
import dataclasses, hashlib, json, os, re, subprocess, tempfile
from pathlib import Path
import numpy as np, soundfile as sf, torch, parselmouth as pm
from huggingface_hub import snapshot_download
from qwen_tts import Qwen3TTSModel
from transformers import WhisperProcessor, WhisperForConditionalGeneration
from scipy.signal import resample_poly

lab=Path('public/voice-lab')
batch='P04-R5-ASH-SKY'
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
sr=24000
r4=lab/'p04-r4-ash-b2'
first=next(x for x in read(r4/'report.json') if x['id']=='ash.r4.b')
prev=read(r4/'manifest.json')
for path in first['files'].values():
    assert digest(lab/path)==prev['sha256'][path]
lines=read(Path('public/campaign-pv-data.json'))['acts'][0]['english']['voice'][0]['lines']
assert len(lines)==5 and first['text']==' '.join(lines[:2])
script=' '.join(lines[2:])
anchor=pcm(lab/first['files']['clean'])
ref_vec=embed(anchor)
source=dataclasses.replace(prompt(anchor,first['text']),ref_spk_embedding=speaker)
# Identify rests only between words. Leave every voiced sample at its recorded speed.
def rests(w):
    a=active(w)
    return [(int(u+1),int(v)) for u,v in zip(a,a[1:]) if v-u>=11]
def shape(w):
    gaps=rests(w)
    options=[]
    for a,b in gaps:
        for c,d in gaps:
            if 117<a<365 and 42<c-b<160 and 120<len(w)/240-d<345:
                options.append((b-a+d-c-.15*abs(c-b-78),a,b,c,d))
    if not options:return w,[],0.
    _,a,b,c,d=max(options)
    # Check that the pauses are actually after the two occurrences of "enough".
    middle=hear(np.pad(w[(a+b)*120:(c+d)*120],(4800,4800)))
    if normal(middle)!='farenough':return w,[],0.
    for start,end,target in [(c,d,96),(a,b,48)]:
        if end-start>=target:continue
        m=(start+end)*120
        n=(target-end+start)*240
        w=np.concatenate([w[:m],np.zeros(n,dtype=np.float32),w[m:]])
        w[m-120:m]*=np.linspace(1,0,120)
        w[m+n:m+n+120]*=np.linspace(0,1,120)
    h1,h2,h3=f0(w[:a*240]),f0(w[(a+max(48,b-a))*240:(c+max(0,48-b+a))*240]),f0(w[-30000:])
    return w,[a/100,(a+max(48,b-a))/100,(c+max(0,48-b+a)+max(96,d-c))/100],.14+.03*int(h3<h1 and h3<h2)

def perform():
    cues=[
     'I thought that if I flew high enough, far enough... I could go anywhere in the world.',
     'I thought that if I flew high enough... far enough... I could go anywhere in the world.',
     'I thought that if I flew high enough — far enough… I could go anywhere in the world.',
     script,
     'I thought that if I flew high enough, far enough… I could go anywhere in the world.',
     'I thought that if I flew high enough... far enough. I could go anywhere in the world.'
    ]
    trials=[]
    for i,txt in enumerate(cues):
        assert normal(txt)==normal(script)
        seed=26126501+i
        torch.manual_seed(seed)
        audio,rate=model.generate_voice_clone(text=txt,language='English',voice_clone_prompt=[source],max_new_tokens=132)
        w=np.asarray(audio[0],dtype=np.float32).reshape(-1)
        if rate!=sr or not 3.4<len(w)/sr<9 or not np.isfinite(w).all():continue
        a=active(w)
        if len(a)<100:continue
        w=np.pad(w,(2400,4800))[(a[0]+4)*240:(a[-1]+27)*240].copy()
        w[:240]*=np.linspace(0,1,240)
        w[-480:]*=np.linspace(1,0,480)
        w,marks,phrasing=shape(w)
        if len(w)/sr>8.6:continue
        transcript=hear(w)
        if normal(transcript)!=normal(script):
            print('Word check',seed,transcript,flush=True)
            continue
        hz=f0(w)
        voice=embed(w)
        like=cosine(voice,ref_vec)
        family=cosine(voice,identity)
        end=f0(w[-30000:])
        onset=f0(w[:30000])
        score=like+family+phrasing-.004*abs(hz-137)-.002*abs(onset-139)-.045*abs(len(w)/sr-6.9)+.04*int(end<hz)
        stat=dict(seed=seed,cue=txt,asr=transcript,seconds=len(w)/sr,hz=hz,entry=onset,ending=end,
                  match=like,b2=family,marks=marks,rests=rests(w),score=score)
        print('Take',stat,flush=True)
        trials.append((score,w,stat))
        if len(trials)>=2 and any(t[2]['marks'] and t[2]['match']>.93 and 110<t[2]['hz']<158 for t in trials):break
        if len(trials)>=4:break
    assert trials,'No exact script match'
    _,w,pick=max(trials,key=lambda t:t[0])
    assert pick['match']>.84 and pick['b2']>.85
    print('Selected',pick,flush=True)
    return w,dict(selected=pick,trials=[t[2] for t in trials])
with torch.inference_mode():
    continuation,details=perform()

def meter(p):
    s=subprocess.run(['ffmpeg','-hide_banner','-nostats','-i',p,'-af','loudnorm=I=-18:TP=-2:LRA=9:print_format=json','-f','null','-'],capture_output=True,text=True,check=True).stderr
    m=json.JSONDecoder().raw_decode(s[s.rindex('{'):])[0]
    return float(m['input_i']),float(m['input_tp'])
def take(k,title,text,seconds,review):
    return dict(first,id='ash.sky.'+k,scene='ash.sky',eventId='ash.sky',sceneLabel=title,voiceLabel='B2-B',style=title,
                files={},encoded_seconds={},seconds=seconds,maxSeconds=15,source_revision=batch.lower(),reviewable=review,text=text)
second=take('flight','后三句 · 飞得更远',script,len(continuation)/sr,False)
full=take('act1','第一幕 · 天空',' '.join(lines),5+len(continuation)/sr,True)
full['secondStart']=5.0
opening=dict(first,reviewable=False,sceneLabel='前两句 · B2-B 原音',style='前两句 · B2-B 原音')
rows=[full,opening,second]
hashes={path:digest(lab/path) for path in first['files'].values()}
levels={}
def register(row,mode,dst):
    rel=dst.relative_to(lab).as_posix()
    row['files'][mode]=rel
    row['encoded_seconds'][mode]=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','default=noprint_wrappers=1:nokey=1',dst]))
    hashes[rel]=digest(dst)
    loud,peak=meter(dst)
    print(row['id'],mode,loud,peak,flush=True)
    assert -20<=loud<=-16 and peak<=-1
    levels[rel]=dict(lufs=loud,dbtp=peak)
with tempfile.TemporaryDirectory() as tmp:
    src=Path(tmp)/'take.wav'
    sf.write(src,continuation,sr,subtype='FLOAT')
    for mode in ('clean','radio'):
        chain='highpass=f=65' if mode=='clean' else 'highpass=f=300,lowpass=f=3400,acompressor=threshold=0.12:ratio=3'
        prepared=Path(tmp)/'prepared.wav'
        ff('-i',src,'-af',chain,'-c:a','pcm_f32le',prepared)
        dry=root/(second['id']+'-'+mode+'.mp3')
        previous=lab/first['files'][mode]
        target=meter(previous)[0]
        gain=target-meter(prepared)[0]+.45
        for i in range(3):
            flt=f'volume={gain}dB,aresample=96000,alimiter=limit=0.74:attack=4:release=65:level=false:latency=true,aresample=24000'
            ff('-i',prepared,'-af',flt,'-ar',sr,'-ac',1,'-b:a','192k',dry)
            loud,peak=meter(dry)
            if abs(loud-target)<.20 and peak<=-1.4:break
            gain+=min(target-loud,-1.6-peak)
        register(second,mode,dry)
        left=pcm(previous)
        right=pcm(dry)
        assert len(left)<5*sr
        whole=np.concatenate([left,np.zeros(5*sr-len(left),np.float32),right])
        path=Path(tmp)/'whole.wav'
        sf.write(path,whole,sr,subtype='FLOAT')
        final=root/(full['id']+'-'+mode+'.mp3')
        ff('-i',path,'-ar',sr,'-ac',1,'-b:a','192k',final)
        register(full,mode,final)
        decoded=pcm(final)
        assert np.corrcoef(decoded[:len(left)],left)[0,1]>.98
        assert np.corrcoef(decoded[5*sr:],right)[0,1]>.98
assert len(hashes)==6
write(root/'report.json',rows)
write(root/'manifest.json',dict(revision=batch,source=prev['revision'],reference=first['id'],models=meta['models'],
    conditioning='R2 B2. Preferred R4 B2-B opening used as acting guide and retained in full.',lines=lines,
    continuation=details,second_start=5.,measured=levels,sha256=hashes,status='Listening master for review only'))
catalog=read(lab/'catalog.json')
catalog['versions'].append(dict(id=batch,label='PV · B2-B · 第一幕 天空',run=int(os.environ['GITHUB_RUN_ID']),
    report=batch.lower()+'/report.json',items=[full],comparisons=[opening,second]))
catalog['latest']=batch
write(lab/'catalog.json',catalog)
