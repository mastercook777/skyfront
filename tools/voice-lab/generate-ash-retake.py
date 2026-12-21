"""Act V: actual B2 retakes of the three civilian-memory lines. No time/pitch resynthesis."""
import dataclasses, hashlib, json, os, re, subprocess, tempfile
from pathlib import Path
import numpy as np, soundfile as sf, torch, parselmouth as pm
from huggingface_hub import snapshot_download
from qwen_tts import Qwen3TTSModel
from transformers import WhisperProcessor, WhisperForConditionalGeneration
from scipy.signal import resample_poly

lab=Path('public/voice-lab')
batch='P04-R18-ASH-RETAKE'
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
    ids=asr.generate(input_features=x,max_new_tokens=90,num_beams=3,do_sample=False)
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
r6=lab/'p04-r6-ash-flight'
prior=read(r6/'report.json')
first=next(t for t in prior if t['id']=='ash.r6.wonder')
tail=next(t for t in prior if t['id']=='ash.r6.wonder.part')
prev=read(r6/'manifest.json')
for t in (first,tail):
    for path in t['files'].values():assert digest(lab/path)==prev['sha256'][path]
assert digest(lab/first['files']['clean'])==digest(Path('public/pv-review/voice/ash-01-r6b.mp3'))
board=read(Path('public/campaign-pv-data.json'))['acts']
lines=board[4]['english']['voice'][0]['lines']
assert len(lines)==10
r10=lab/'p04-r14-ash-horizon'
prev2=read(r10/'manifest.json')
second=read(r10/'report.json')[0]
assert second['id']=='ash.horizon.act4' and second['text']==' '.join(board[3]['english']['voice'][0]['lines'])
for path in second['files'].values():assert digest(lab/path)==prev2['sha256'][path]
texts=[' '.join(lines[a:b]) for a,b in [(0,1),(1,3),(3,6),(6,8),(8,10)]]
ref_vec=embed(pcm(lab/second['files']['clean']))
assert prev2['selected'][0]['guide']==tail['id']
guide=dataclasses.replace(prompt(pcm(lab/tail['files']['clean']),tail['text']),ref_spk_embedding=speaker)
def rests(w):
    a=active(w)
    return [(int(u+1),int(v)) for u,v in zip(a,a[1:]) if v-u>=13]
def key(s):
    return normal(s.lower().replace('76','seventy six').replace('arrow','aero').replace('air o ','aero ').replace('a. e.', 'ae'))

# R17 is the cut to retain. Drop only the electronically stretched passage.
basefolder=lab/'p04-r17-ash-recall'
base=read(basefolder/'manifest.json')
source=read(basefolder/'report.json')[0]
assert source['id']=='ash.recall5.act5' and base['lines']==lines
for path in source['files'].values():assert digest(lab/path)==base['sha256'][path]
memoryfolder=lab/'p04-r9-ash-memory'
mm=read(memoryfolder/'manifest.json')
m=next(t for t in read(memoryfolder/'report.json') if t['id']=='ash.memory.middle')
assert digest(lab/m['files']['clean'])==mm['sha256'][m['files']['clean']]
# A direct, unmodified excerpt of the approved nostalgic line, using exactly
# the same speaker embedding as R15/R16. Alternate with the R6 guide.
memory=pcm(lab/m['files']['clean'])
st=round(mm['starts'][1]*sr)
en=st+round(mm['selected'][1]['seconds']*sr)
mguide=dataclasses.replace(prompt(memory[st:en],'And the machines they built there changed the way we lived.'),ref_spk_embedding=speaker)
glist=[(guide,tail['id']),(mguide,'ash.memory.middle/approved second sentence')]
cues=[
    'The first Aero Frames helped build our cities. They carried our supplies. They even saved lives.',
    'The first Aero Frames helped build our cities... They carried our supplies... They even saved lives.',
    'The first Aero Frames helped build our CITIES. They carried our supplies. They even saved LIVES.',
    'The first Aero Frames helped build our cities... They carried our supplies. They even saved lives.',
    'The first Aero Frames helped build our cities. They carried our supplies... They even saved lives.',
    'The first Aero Frames helped build our cities. They carried our supplies. They even saved lives...'
]
target=texts[2]
def voiced(w):
    a=active(w)
    return .01*len(a)
def pitch_stats(w):
    f=pm.Sound(w,sampling_frequency=sr).to_pitch(time_step=.01,pitch_floor=73,pitch_ceiling=355).selected_array['frequency']
    z=f[f>0]
    if len(z)<10:return 0,0
    return float(np.median(z)),float(np.percentile(z,85)-np.percentile(z,15))
options=[];trials=[]
# These are whole-passage takes, not three independently synthesized words
# or stretched phonemes. Keep all original timing after generation.
with torch.inference_mode():
    for i in range(16):
        cue=cues[(i//2)%len(cues)]
        g,gname=glist[i%2]
        assert key(cue)==key(target)
        seed=26180101+i
        torch.manual_seed(seed)
        audio,rate=model.generate_voice_clone(text=cue,language='English',voice_clone_prompt=[g],max_new_tokens=215)
        w=np.asarray(audio[0],dtype=np.float32).reshape(-1)
        if rate!=sr or not np.isfinite(w).all() or not 5.4<len(w)/sr<10.1:continue
        act=active(w)
        if len(act)<100:continue
        # trim only exterior silence; preserve all syllables and natural pauses
        w=np.pad(w,(2400,4800))[(act[0]+4)*240:(act[-1]+27)*240].copy()
        w[:240]*=np.linspace(1e-4,1,240); w[-480:]*=np.linspace(1,0,480)
        transcript=hear(w)
        if key(transcript)!=key(target):transcript=hear(np.pad(w,(6000,6000)))
        if key(transcript)!=key(target):
            print('Reject words',seed,transcript,flush=True);continue
        match=cosine(embed(w),ref_vec)
        hz,span=pitch_stats(w)
        dur=len(w)/sr;gaps=rests(w);speech=voiced(w)
        if match<.972 or not 92<hz<152 or not 5.4<=dur<=9.25 or speech<3.8:
            print('Reject take',seed,match,hz,dur,speech,flush=True);continue
        entry=f0(w[:min(sr,len(w))]);end=f0(w[-sr:])
        # Avoid scoring solely by length: prefer more real voiced time,
        # naturally separated thoughts and an expressive but not theatrical range.
        pauses=[(a,b) for a,b in gaps if 0.15 < (b-a)/100 < 1.2]
        score=12*match-.30*abs(dur-6.9)+.25*min(speech,5.6)-.015*abs(hz-124)+.18*min(len(pauses),2)+.12*(16<span<70)+.12*(80<end<140)
        stat=dict(seed=seed,guide=gname,cue=cue,asr=transcript,match=match,hz=hz,pitch_span=span,entry=entry,ending=end,seconds=dur,voiced_seconds=speech,rests=gaps,score=score)
        print('Take',stat,flush=True)
        trials.append(stat);options.append((w,stat))
        if len(options)>=4 and {x['guide'] for _,x in options}=={x[1] for x in glist}:break
assert options,'No intelligible same-voice pickup; reject rather than publish stretched or incorrect material'
options.sort(key=lambda x:x[1]['score'],reverse=True)
a=options[0]
b=next((p for p in options[1:] if p[1]['guide']!=a[1]['guide']),None)
if b is None and len(options)>1:b=options[1]
selected=[a]+([b] if b is not None else [])
print('Selected',[s for _,s in selected],flush=True)

def meter(p):
    s=subprocess.run(['ffmpeg','-hide_banner','-nostats','-i',p,'-af','loudnorm=I=-18:TP=-2:LRA=9:print_format=json','-f','null','-'],capture_output=True,text=True,check=True).stderr
    m=json.JSONDecoder().raw_decode(s[s.rindex('{'):])[0]
    return float(m['input_i']),float(m['input_tp'])
def encode(p,x):
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(sr),'-ac','1','-i','-','-b:a','192k',p],input=x.astype('<f4').tobytes(),check=True)
def rms(w):
    t=active(w)
    return np.sqrt(np.mean(w[t[0]*240:(t[-1]+1)*240]**2))
def tick(t):return round(t*sr)
start=5.94
old_end=13.25
lead_end=5.80
assert source['seconds']==23.28
levels={};hashes={};items=[];comparisons=[];details=[]
oldref=dict(source,style='R17 · 对照（旧修音）',reviewable=False)
prevref=dict(second,style='第四幕 · 已通过',reviewable=False)
for t in (oldref,prevref):
    for path in t['files'].values():hashes[path]=digest(lab/path)
def row(key,label,text,sec,reviewable):
    return dict(source,id=key,style=label,sceneLabel=label,scene='ash.retake5',eventId='ash.retake5',
                text=text,seconds=sec,source_revision=batch.lower(),files={},encoded_seconds={},reviewable=reviewable)
def register(row,mode,x):
    p=root/(row['id']+'-'+mode+'.mp3')
    encode(p,x)
    y=pcm(p)
    assert len(y)==len(x)==tick(row['seconds'])
    assert np.isfinite(y).all() and np.max(np.abs(y))<.97
    rel=p.relative_to(lab).as_posix()
    row['files'][mode]=rel;hashes[rel]=digest(p)
    row['encoded_seconds'][mode]=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',p]))
    loud,peak=meter(p);levels[rel]=dict(lufs=loud,dbtp=peak)
    assert -22<=loud<=-15 and peak<=-1,(p,loud,peak)
    return y
for i,(w,stat) in enumerate(selected):
    tag='ab'[i]; label=f'第五幕 · {tag.upper()} 原速重录'
    # Fit picture only if the natural performance fits. If not, move the
    # unchanged rest of the scene later. NEVER stretch/squeeze the new read.
    next_at=max(old_end,start+len(w)/sr+.26)
    next_at=tick(next_at)/sr
    shift=next_at-old_end
    dur=source['seconds']+shift
    full=row('ash.retake5.'+tag,label,source['text'],dur,True)
    bridge=row('ash.retake5.bridge'+tag,'第四幕 → 第五幕 '+tag.upper(),second['text']+' / '+source['text'],19.9+dur,False)
    bridge['secondStart']=19.9
    pickup=row('ash.retake5.pickup'+tag,tag.upper()+' · 三句单独试听',target,len(w)/sr,False)
    for mode in ('clean','radio'):
        oldwave=pcm(lab/source['files'][mode]);earlier=pcm(lab/second['files'][mode])
        chain='highpass=f=65' if mode=='clean' else 'highpass=f=300,lowpass=f=3400,acompressor=threshold=0.12:ratio=3'
        with tempfile.TemporaryDirectory() as temp:
            src=Path(temp)/'take.wav';sf.write(src,w,sr,subtype='FLOAT')
            rendered=np.frombuffer(ff('-i',src,'-af',chain,'-f','f32le','-'),np.float32).copy()
        assert len(rendered)==len(w)
        rendered*=rms(oldwave[tick(start):tick(old_end)])/rms(rendered)
        # Guard peak by constant gain, no limiter or time-domain resynthesis.
        if np.max(np.abs(rendered))>.82:rendered*=.82/np.max(np.abs(rendered))
        rendered[:120]*=np.linspace(0,1,120);rendered[-240:]*=np.linspace(1,0,240)
        x=np.zeros(tick(dur),dtype=np.float32)
        x[:tick(lead_end)]=oldwave[:tick(lead_end)]
        x[tick(lead_end)-360:tick(lead_end)]*=np.linspace(1,0,360)
        end=tick(start)+len(rendered)
        assert end<=tick(next_at)
        x[tick(start):end]=rendered
        x[tick(next_at):]=oldwave[tick(old_end):]
        dry=register(full,mode,x)
        assert len(dry)==len(x)
        # Preserve all untouched audio at the sample level, aside from MP3 re-encode.
        assert np.corrcoef(dry[:tick(lead_end)-360],oldwave[:tick(lead_end)-360])[0,1]>.995
        assert np.corrcoef(dry[tick(next_at):],oldwave[tick(old_end):])[0,1]>.995
        assert np.corrcoef(dry[tick(start):end],rendered)[0,1]>.995
        register(pickup,mode,rendered)
        register(bridge,mode,np.r_[earlier,np.zeros(tick(19.9)-len(earlier),np.float32),dry])
    items.append(full);comparisons.extend([pickup,bridge])
    details.append(dict(id=full['id'],start=start,now=next_at,shift=shift,seconds=dur,recording=stat))
comparisons.extend([oldref,prevref])
write(root/'report.json',items+comparisons)
write(root/'manifest.json',dict(revision=batch,reference=source['id'],models=meta['models'],lines=lines,selected=details,trials=trials,sha256=hashes,measured=levels,status='Voice Lab only',method='Whole-passage B2 retake, original rate and pitch, constant-gain match and silence-boundary splice; no stretching.'))
catalog=read(lab/'catalog.json')
catalog['versions'].append(dict(id=batch,label='PV · Ash · 第五幕 · 三句原速重录',run=int(os.environ['GITHUB_RUN_ID']),report=batch.lower()+'/report.json',items=items,comparisons=comparisons))
catalog['latest']=batch
write(lab/'catalog.json',catalog)
