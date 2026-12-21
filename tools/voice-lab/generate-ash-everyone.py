"""Act VI ending pickup: preserve R20 prefix, compare an expressive final thought at native pace."""
import dataclasses, hashlib, json, os, re, subprocess, tempfile
from pathlib import Path
import numpy as np, soundfile as sf, torch, parselmouth as pm
from huggingface_hub import snapshot_download
from qwen_tts import Qwen3TTSModel
from transformers import WhisperProcessor, WhisperForConditionalGeneration
from scipy.signal import resample_poly

lab=Path('public/voice-lab')
batch='P04-R21-ASH-EVERYONE'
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
lines=board[5]['english']['voice'][0]['lines']
assert len(lines)==10
r10=lab/'p04-r14-ash-horizon'
prev2=read(r10/'manifest.json')
second=read(r10/'report.json')[0]
assert second['id']=='ash.horizon.act4' and second['text']==' '.join(board[3]['english']['voice'][0]['lines'])
for path in second['files'].values():assert digest(lab/path)==prev2['sha256'][path]
texts=[' '.join(lines[a:b]) for a,b in [(0,3),(3,6),(6,10)]]
ref_vec=embed(pcm(lab/second['files']['clean']))
assert prev2['selected'][0]['guide']==tail['id']
guide=dataclasses.replace(prompt(pcm(lab/tail['files']['clean']),tail['text']),ref_spk_embedding=speaker)
def rests(w):
    a=active(w)
    return [(int(u+1),int(v)) for u,v in zip(a,a[1:]) if v-u>=13]
def key(s):
    return normal(s.lower().replace('76','seventy six').replace('arrow','aero').replace('air o ','aero ').replace('a. e.', 'ae'))


# The approved Act V source is independent of the scene mix. Keep both
# R19 A and B available; neither is changed by the Act VI recording.
lastfolder=lab/'p04-r19-ash-now-clean'
lastmeta=read(lastfolder/'manifest.json')
lastrows=read(lastfolder/'report.json')
lasts=[next(x for x in lastrows if x['id']=='ash.nowclean.'+tag) for tag in 'ab']
for row in lasts:
    for p in row['files'].values():assert digest(lab/p)==lastmeta['sha256'][p]
# Memory guide: a contiguous source excerpt from the accepted Act II read.
memoryfolder=lab/'p04-r9-ash-memory'
mm=read(memoryfolder/'manifest.json')
m=next(t for t in read(memoryfolder/'report.json') if t['id']=='ash.memory.middle')
assert digest(lab/m['files']['clean'])==mm['sha256'][m['files']['clean']]
memory=pcm(lab/m['files']['clean'])
st=round(mm['starts'][1]*sr);en=st+round(mm['selected'][1]['seconds']*sr)
mguide=dataclasses.replace(prompt(memory[st:en],'And the machines they built there changed the way we lived.'),ref_spk_embedding=speaker)
glist=[(mguide,'ash.memory.middle/approved second sentence'),(guide,tail['id'])]
ref_vec=vec(sum(embed(pcm(lab/x['files']['clean'])) for x in lasts))
# Emotional progression: recollected duty -> friends and restrained warmth ->
# quiet pride and the certainty they shared. Punctuation guides a continuous read.
cues=[
    [texts[0], "Two years into the war... I was flying with the Aurora Commonwealth's Zero Seven Two Independent Air Mobility Unit.", "Two years into the war, I was flying with the Aurora Commonwealth's Zero Seven Two Independent Air Mobility Unit."],
    ["We were so young back then... We had friends we'd trust with our lives. We were proud of the wings we wore.", texts[1], "We were so young back then. We had friends we'd trust with our lives... We were proud of the wings we wore."],
    ["And there was one thing we never once thought to question. We believed that once we won the war... the sky would belong to everyone again.", texts[2], "And there was one thing we never once thought to question... We believed that once we won the war, the sky would belong to everyone again."]
]
def key6(x):
    x=x.lower().replace('’',"'")
    x=re.sub(r'\b0[\s.-]*7[\s.-]*2\b','zero seven two',x)
    x=re.sub(r'\b2\b','two',x);x=re.sub(r'\b1\b','one',x)
    return normal(x)
def pitch_stats(w):
    f=pm.Sound(w,sampling_frequency=sr).to_pitch(time_step=.01,pitch_floor=73,pitch_ceiling=355).selected_array['frequency']
    z=f[f>0]
    return (float(np.median(z)),float(np.percentile(z,85)-np.percentile(z,15))) if len(z)>10 else (0.,0.)
def rms(w):
    a=active(w);return float(np.sqrt(np.mean(w[a[0]*240:(a[-1]+1)*240]**2)))

# R20 is immutable. Preserve the exact audio of the first two thought groups.
r20=lab/'p04-r20-ash-our-wings'
r20m=read(r20/'manifest.json')
r20rows=read(r20/'report.json')
baseline=next(r for r in r20rows if r['id']=='ash.ourwings.act6')
oldend=next(r for r in r20rows if r['id']=='ash.ourwings.part3')
for r in (baseline,oldend):
    for p in r['files'].values():assert digest(lab/p)==r20m['sha256'][p]
cut=round(r20m['starts'][2]*sr)
assert cut==354000 and baseline['text']==' '.join(lines) and oldend['text']==texts[2]
ref_vec=vec(sum(embed(pcm(lab/r['files']['clean'])) for r in (baseline,oldend)))
# Context remains the lead-in sentence. A pause before the final promise and
# uppercase emphasis are delivery cues only, never changes to the spoken text.
variants=[
  "And there was one thing we never once thought to question. We believed that once we won the war… the sky would belong to EVERYONE again.",
  "And there was one thing we never once thought to question. We believed that once we won the war... the sky would belong to everyone again.",
  "And there was one thing we never once thought to question. We BELIEVED that once we won the war… the sky would belong to everyone again.",
  "And there was one thing we never once thought to question. We believed that once we won the war — the sky would belong to EVERYONE again.",
]
# Native generation only: no pitch shifting, time-stretching or per-word gain.
def tail_stats(w):
    last=len(w)/sr
    g=rests(w)
    plausible=[(a,b) for a,b in g if .18<=(b-a)/100<=1.45 and .48*last<a/100<.84*last]
    pause=max(plausible,key=lambda x:x[0]) if plausible else None
    t=(last-pause[1]/100) if pause else 0.
    end=f0(w[-int(.52*sr):]);before=f0(w[-int(1.5*sr):-int(.52*sr)])
    return pause,float(t),float(end),float(before)
opts=[];trials=[]
with torch.inference_mode():
    for i in range(8):
        cue=variants[i%len(variants)]
        assert key6(cue)==key6(texts[2])
        # R6's forward-looking delivery provides an alternate rhythmic model;
        # the identical B2 speaker embedding is held for both guides.
        g,gname=glist[0 if i%3!=1 else 1]
        seed=26210101+i
        torch.manual_seed(seed)
        audio,rate=model.generate_voice_clone(text=cue,language='English',voice_clone_prompt=[g],max_new_tokens=300)
        w=np.asarray(audio[0],dtype=np.float32).reshape(-1)
        if rate!=sr or not np.isfinite(w).all() or not 7.3<len(w)/sr<14.5:
            print('Reject duration',seed,len(w)/sr,flush=True);continue
        a=active(w)
        if len(a)<100:continue
        w=np.pad(w,(2400,4800))[(a[0]+4)*240:(a[-1]+27)*240].copy()
        w[:240]*=np.linspace(1e-4,1,240);w[-480:]*=np.linspace(1,0,480)
        transcript=hear(w)
        if key6(transcript)!=key6(texts[2]):transcript=hear(np.pad(w,(6000,6000)))
        if key6(transcript)!=key6(texts[2]):
            print('Reject words',seed,transcript,flush=True);continue
        match=cosine(embed(w),ref_vec)
        hz,span=pitch_stats(w);dur=len(w)/sr;gap=rests(w);pause,phrase,end,before=tail_stats(w)
        if match<.972 or not 94<hz<152 or not 7.4<=dur<=13.5 or any(b-a>155 for a,b in gap):
            print('Reject identity/timing',seed,match,hz,dur,gap,flush=True);continue
        # Score proxies, not a claim of subjective performance: more room for
        # the last phrase, a healthy pitch range, low final register, natural pacing.
        score=12*match-.14*abs(dur-9.5)+.18*min(3.3,phrase)+.004*min(span,72)+.16*(end>0 and before>0 and end<before)+.14*(pause is not None)-.02*abs(hz-120)
        stat=dict(seed=seed,guide=gname,cue=cue,asr=transcript,match=match,hz=hz,pitch_span=span,seconds=dur,rests=gap,last_pause=pause,last_phrase_proxy=phrase,ending=end,before_end=before,score=score)
        print('Take',stat,flush=True);trials.append(stat);opts.append((w,stat))
        if len(opts)>=3:break
        if len(opts)>=2 and any(s['seconds']>=8.3 and s['last_phrase_proxy']>=2.25 and s['ending']<s['before_end'] for _,s in opts):break
assert opts, 'No verified native pickup'
w,chosen=max(opts,key=lambda x:x[1]['score'])
print('Selected',chosen,flush=True)
duration=(cut+len(w))/sr
tick=lambda t:round(t*sr)
hashes={};levels={}
def meter(p):
    s=subprocess.run(['ffmpeg','-hide_banner','-nostats','-i',p,'-af','loudnorm=I=-18:TP=-2:LRA=9:print_format=json','-f','null','-'],capture_output=True,text=True,check=True).stderr
    m=json.JSONDecoder().raw_decode(s[s.rindex('{'):])[0]
    return float(m['input_i']),float(m['input_tp'])
def row(k,label,text,sec,reviewable):
    return dict(id=k,role='pilot',phase='narration',voice='B2',voiceLabel='成熟 Ash · B2',style=label,scene='ash.ourwings',sceneLabel=label,eventId='ash.ourwings',text=text,files={},encoded_seconds={},seconds=sec,maxSeconds=80,source_revision=batch.lower(),reviewable=reviewable)
def encode(r,mode,x):
    p=root/(r['id']+'-'+mode+'.mp3')
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(sr),'-ac','1','-i','-','-b:a','192k',p],input=x.astype('<f4').tobytes(),check=True)
    y=pcm(p)
    assert len(y)==len(x)==tick(r['seconds'])
    rel=p.relative_to(lab).as_posix();r['files'][mode]=rel;hashes[rel]=digest(p)
    r['encoded_seconds'][mode]=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',p]))
    loud,peak=meter(p);levels[rel]=dict(lufs=loud,dbtp=peak)
    assert -23<=loud<=-15 and peak<=-1,(p,loud,peak)
    return y

full=row('ash.everyone.act6','第六幕 · 信念加强 · R21',' '.join(lines),duration,True)
pickup=row('ash.everyone.ending','R21 · 新结尾',texts[2],len(w)/sr,False)
a=dict(baseline,style='R20 · 原始完整第六幕',reviewable=False)
b=dict(oldend,style='R20 · 原始结尾',reviewable=False)
for r in (a,b):
    for p in r['files'].values():hashes[p]=digest(lab/p)
for mode in ('clean','radio'):
    prior=pcm(lab/baseline['files'][mode])
    pre=prior[:cut].copy()
    base=pcm(lab/oldend['files'][mode])
    chain='highpass=f=65' if mode=='clean' else 'highpass=f=300,lowpass=f=3400,acompressor=threshold=0.12:ratio=3'
    with tempfile.TemporaryDirectory() as temp:
        sp=Path(temp)/'raw.wav';sf.write(sp,w,sr,subtype='FLOAT')
        z=np.frombuffer(ff('-i',sp,'-af',chain,'-f','f32le','-'),np.float32).copy()
    assert len(z)==len(w)
    # Match the original pickup's average level with constant gain only.
    z*=rms(base)/rms(z)
    if np.max(np.abs(z))>.78:z*=.78/np.max(np.abs(z))
    z[:120]*=np.linspace(0,1,120);z[-240:]*=np.linspace(1,0,240)
    encode(pickup,mode,z)
    dry=encode(full,mode,np.r_[pre,z])
    assert np.corrcoef(dry[:cut],pre)[0,1]>.995
    assert np.corrcoef(dry[cut:],z)[0,1]>.995
comparisons=[a,pickup,b]
write(root/'report.json',[full,*comparisons])
write(root/'manifest.json',dict(revision=batch,reference=r20m['revision'],models=meta['models'],lines=lines,selected=[chosen],trials=trials,starts=r20m['starts'],preserved_prefix_seconds=cut/sr,measured=levels,sha256=hashes,status='Voice Lab only',method='Native B2 ending pickup, exact decoded R20 prefix before MP3 re-encode, natural pauses, no per-word gain or time stretching.'))
catalog=read(lab/'catalog.json')
assert not any(v['id']==batch for v in catalog['versions'])
catalog['versions'].append(dict(id=batch,label='PV · Ash · 第六幕 · 信念加强',run=int(os.environ['GITHUB_RUN_ID']),report=batch.lower()+'/report.json',items=[full],comparisons=comparisons))
catalog['latest']=batch
write(lab/'catalog.json',catalog)
