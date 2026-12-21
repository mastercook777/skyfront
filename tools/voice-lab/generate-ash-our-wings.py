"""Act VI / Our Wings: natural B2 reminiscence, not fitted to the picture yet."""
import dataclasses, hashlib, json, os, re, subprocess, tempfile
from pathlib import Path
import numpy as np, soundfile as sf, torch, parselmouth as pm
from huggingface_hub import snapshot_download
from qwen_tts import Qwen3TTSModel
from transformers import WhisperProcessor, WhisperForConditionalGeneration
from scipy.signal import resample_poly

lab=Path('public/voice-lab')
batch='P04-R20-ASH-OUR-WINGS'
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
ref_vec=vec(sum(embed(pcm(lab[x['files']['clean']])) for x in lasts))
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
targets=[7.8,8.1,10.6];minimum=[5.7,6.0,7.0];maximum=[11.0,12.0,15.0]
groups=[];trials=[]
with torch.inference_mode():
    for j,variants in enumerate(cues):
        opts=[]
        for i in range(8):
            cue=variants[i%len(variants)]
            g,gname=glist[0 if i<3 else i%2]
            assert key6(cue)==key6(texts[j]),(cue,texts[j])
            seed=26200101+30*j+i
            torch.manual_seed(seed)
            audio,rate=model.generate_voice_clone(text=cue,language='English',voice_clone_prompt=[g],max_new_tokens=300)
            w=np.asarray(audio[0],dtype=np.float32).reshape(-1)
            if rate!=sr or not np.isfinite(w).all() or not minimum[j]-.2 < len(w)/sr < maximum[j]+1:
                print('Reject duration',j,seed,len(w)/sr,flush=True);continue
            a=active(w)
            if len(a)<100:continue
            # Trim exterior quiet only, no manipulation of spoken words or inner gaps.
            w=np.pad(w,(2400,4800))[(a[0]+4)*240:(a[-1]+27)*240].copy()
            w[:240]*=np.linspace(1e-4,1,240);w[-480:]*=np.linspace(1,0,480)
            transcript=hear(w)
            if key6(transcript)!=key6(texts[j]):transcript=hear(np.pad(w,(6000,6000)))
            if key6(transcript)!=key6(texts[j]):
                print('Reject words',j,seed,transcript,flush=True);continue
            match=cosine(embed(w),ref_vec)
            hz,span=pitch_stats(w);entry=f0(w[:sr]);end=f0(w[-sr:]);dur=len(w)/sr;gaps=rests(w)
            if match<.972 or not 94<hz<151 or not minimum[j]<=dur<=maximum[j]:
                print('Reject identity/duration',j,seed,match,hz,dur,flush=True);continue
            if any(b-a>160 for a,b in gaps):
                print('Reject long internal gap',j,seed,gaps,flush=True);continue
            natural=[(a,b) for a,b in gaps if .16<=(b-a)/100<=1.25]
            score=12*match-.018*abs(hz-[123,122,117][j])-.16*abs(dur-targets[j])+.15*min(len(natural),2)+.10*(22<span<75)+.08*(80<end<130)
            stat=dict(group=j,seed=seed,guide=gname,cue=cue,asr=transcript,match=match,hz=hz,pitch_span=span,entry=entry,ending=end,seconds=dur,rests=gaps,score=score)
            print('Take',stat,flush=True);trials.append(stat);opts.append((w,stat))
            # Keep an expressive natural candidate rather than searching endlessly
            # for a specific duration. Take a second only if the first is borderline.
            if match>=.982 and len(natural)>=1 and abs(dur-targets[j])<2.2:break
            if len(opts)>=2:break
        assert opts,('No verified candidate',j)
        groups.append(max(opts,key=lambda x:x[1]['score']))
print('Selected',[s for _,s in groups],flush=True)
# No hard picture timing. A listening edit with silence only between natural
# thought groups, producer and picture editor will decide line sync later.
parts=[w for w,s in groups]
starts=[0.]
gaps=[.48,.60]
for j in range(len(parts)-1):starts.append(round(starts[-1]+len(parts[j])/sr+gaps[j],5))
duration=round(starts[-1]+len(parts[-1])/sr,5)
tick=lambda t:round(t*sr)
duration=tick(duration)/sr
assert duration<=40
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
full=row('ash.ourwings.act6','第六幕 · 我们的机翼',' '.join(lines),duration,True)
# Both unmodified Act V options are available as reference; bridge uses B as
# audition context, not a decision on the final PV mix.
offset=24.35
bridge=row('ash.ourwings.bridge','第五幕 B → 第六幕',lasts[1]['text']+' / '+full['text'],offset+duration,False)
bridge['secondStart']=offset
segments=[row('ash.ourwings.part'+str(j+1),label,texts[j],len(w)/sr,False) for j,(label,w) in enumerate(zip(['第六幕 · 072 部队','第六幕 · 战友和机翼','第六幕 · 信念'],parts))]
for mode in ('clean','radio'):
    refpath=lasts[1]['files'][mode]
    refwave=pcm(lab/refpath)
    target_rms=rms(refwave)
    chain='highpass=f=65' if mode=='clean' else 'highpass=f=300,lowpass=f=3400,acompressor=threshold=0.12:ratio=3'
    rendered=[]
    for p in parts:
        with tempfile.TemporaryDirectory() as temp:
            sp=Path(temp)/'raw.wav';sf.write(sp,p,sr,subtype='FLOAT')
            z=np.frombuffer(ff('-i',sp,'-af',chain,'-f','f32le','-'),np.float32).copy()
        assert len(z)==len(p)
        z*=target_rms/rms(z)
        # Constant gain, keep dynamic range and original performance.
        if np.max(np.abs(z))>.78:z*=.78/np.max(np.abs(z))
        z[:120]*=np.linspace(0,1,120);z[-240:]*=np.linspace(1,0,240)
        rendered.append(z)
    x=np.zeros(tick(duration),np.float32)
    for j,p in enumerate(rendered):
        at=tick(starts[j]);assert at+len(p)<=len(x)
        x[at:at+len(p)]=p
        encode(segments[j],mode,p)
    dry=encode(full,mode,x)
    for j,p in enumerate(rendered):
        at=tick(starts[j]);assert np.corrcoef(dry[at:at+len(p)],p)[0,1]>.995
    y=encode(bridge,mode,np.r_[refwave,np.zeros(tick(offset)-len(refwave),np.float32),dry])
    assert min(np.corrcoef(y[:len(refwave)],refwave)[0,1],np.corrcoef(y[tick(offset):],dry)[0,1])>.995
controls=[]
for tag,r in zip('AB',lasts):
    controls.append(dict(r,style='第五幕 R19 '+tag+' · 已验收批次',reviewable=False))
    for path in r['files'].values():hashes[path]=digest(lab/path)
comparisons=[bridge,*segments,*controls]
write(root/'report.json',[full,*comparisons])
write(root/'manifest.json',dict(revision=batch,reference='P04-R19-ASH-NOW-CLEAN',models=meta['models'],lines=lines,selected=[s for _,s in groups],trials=trials,starts=starts,secondStart=offset,measured=levels,sha256=hashes,status='Voice Lab only',method='Native B2 pace, approved memory guide, intact thought groups, exterior silence edits only. Picture timing deferred.'))
catalog=read(lab/'catalog.json')
assert not any(v['id']==batch for v in catalog['versions'])
catalog['versions'].append(dict(id=batch,label='PV · Ash · 第六幕 · 我们的机翼',run=int(os.environ['GITHUB_RUN_ID']),report=batch.lower()+'/report.json',items=[full],comparisons=comparisons))
catalog['latest']=batch
write(lab/'catalog.json',catalog)
