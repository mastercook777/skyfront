"""Act VII Lifeline: mature B2 narration to Rose and young Ash, independent mastered takes."""
import dataclasses, hashlib, json, os, re, subprocess, tempfile
from pathlib import Path
import numpy as np, soundfile as sf, torch, parselmouth as pm
from huggingface_hub import snapshot_download
from qwen_tts import Qwen3TTSModel
from transformers import WhisperProcessor, WhisperForConditionalGeneration
from scipy.signal import resample_poly

lab=Path('public/voice-lab')
batch='P04-R22-ASH-LIFELINE'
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

sr=24000
def rests(w):
    a=active(w)
    return [(int(u+1),int(v)) for u,v in zip(a,a[1:]) if v-u>=13]
def rms(w):
    a=active(w);return float(np.sqrt(np.mean(w[a[0]*240:(a[-1]+1)*240]**2)))
def pitch(w,ceil=510):
    f=pm.Sound(w,sampling_frequency=sr).to_pitch(time_step=.01,pitch_floor=70,pitch_ceiling=ceil).selected_array['frequency']
    z=f[f>0]
    return (float(np.median(z)),float(np.percentile(z,85)-np.percentile(z,15))) if len(z)>10 else (0.,0.)
board=read(Path('public/campaign-pv-data.json'))['acts']
lines=[x['lines'] for x in board[6]['english']['voice']]
texts=[' '.join(x) for x in lines]
assert texts==["I still remember that morning. It was just another call for support. At least… that's what I thought.","Vanguard, do you copy? Our supply line's been cut at Red Span. They need us out there.","Copy that, Rose. Let's clear a path for them."]
# Carry over chosen mature Ash from the preceding scene, never re-render it.
r21=lab/'p04-r21-ash-everyone'
r21m=read(r21/'manifest.json')
r21row=next(r for r in read(r21/'report.json') if r['id']=='ash.everyone.act6')
for mode,path in r21row['files'].items():assert digest(lab/path)==r21m['sha256'][path]
assert r21m['sha256'][r21row['files']['clean']]=='c0a87c34205f857efe36c1ecfa67dc6692dc3ceebd8889acb98ab30e75bef963'
nref=pcm(lab/r21row['files']['clean'])
# Approved memory guide, plus an exact-script early B2 rehearsal as an alternate.
memoryfolder=lab/'p04-r9-ash-memory'
mm=read(memoryfolder/'manifest.json')
m=next(t for t in read(memoryfolder/'report.json') if t['id']=='ash.memory.middle')
assert digest(lab/m['files']['clean'])==mm['sha256'][m['files']['clean']]
memory=pcm(lab/m['files']['clean'])
st=round(mm['starts'][1]*sr);en=st+round(mm['selected'][1]['seconds']*sr)
mguide=dataclasses.replace(prompt(memory[st:en],'And the machines they built there changed the way we lived.'),ref_spk_embedding=speaker)
morning=byid['morning.b2']
assert morning['text']==texts[0]
assert digest(lab/morning['files']['clean'])==meta['sha256'][morning['files']['clean']]
morningGuide=dataclasses.replace(prompt(pcm(lab/morning['files']['clean']),morning['text']),ref_spk_embedding=speaker)
# Existing production voices: unmodified young Ash master and approved Rose anchor.
roseRef=Path('tools/voice-lab/references/p02/op.hq.critical.original.b3.wav')
assert digest(roseRef)=='c93d69a8a90c66462c323026cdac6154d69f6837ad52dca25995be228f479202'
roseWave=pcm(roseRef)
roseMaster=prompt(roseWave,'HQ critical! We need you back.',True).ref_spk_embedding
pack=Path('public/voice-review/p02-r7')
playlist={x['runtimeId']:x for x in read(pack/'playlist.json')['tracks']}
def runtime(k):
    r=playlist[k];p=r['files']['clean'];path=pack/p['path']
    assert digest(path)==p['sha256'],path
    return pcm(path),r['text']
def runtime_guide(k,anchor):
    w,t=runtime(k);return dataclasses.replace(prompt(w,t),ref_spk_embedding=anchor)
roseLaunch=runtime_guide('op.launch',roseMaster)
roseUrgent=runtime_guide('op.hq.attack.original',roseMaster)
youngVictory=runtime_guide('pilot.victory',master)
# Same canonical master as in the existing Campaign 01 dialogue production.
p05=lab/'p05-r1-lifeline'
p05m=read(p05/'manifest.json')
cabs=next(r for r in read(p05/'report.json') if r['id']=='lifeline.part-i.valley.01.cabs')
assert digest(lab/cabs['files']['clean'])==p05m['sha256'][cabs['files']['clean']]
youngCabs=dataclasses.replace(prompt(pcm(lab/cabs['files']['clean']),cabs['text']),ref_spk_embedding=master)
youngRef=vec(embed(pcm(ref['path']))+embed(runtime('pilot.victory')[0])+embed(pcm(lab/cabs['files']['clean'])))
roseVec=vec(embed(roseWave)+embed(runtime('op.launch')[0])+embed(runtime('op.hq.attack.original')[0]))
b2Vec=vec(embed(nref)+embed(pcm(lab/morning['files']['clean'])))
refs=[b2Vec,roseVec,youngRef]
glist=[[(mguide,'R9 approved memory'),(morningGuide,'R2 B2 morning rehearsal')],
       [(roseLaunch,'Rose approved launch'),(roseUrgent,'Rose approved HQ alert')],
       [(youngVictory,'Ash approved victory'),(youngCabs,'Ash Campaign 01 cabs')]]
variants=[
    ["I still remember that morning. It was just another call for support. At least… that's what I thought.",
     "I still remember that morning... It was just another call for support. At least, that's what I thought.",
     "I still remember that morning. It was just another call for support... At least… that's what I thought."],
    ["Vanguard, do you copy? Our supply line's been cut at Red Span. They need us out there.",
     "Vanguard, do you copy? Our supply line's been cut at Red Span! They need us out there.",
     "Vanguard! Do you copy? Our supply line's been cut at Red Span. They need us out there."],
    ["Copy that, Rose. Let's clear a path for them.",
     "Copy that, Rose! Let's clear a path for them.",
     "Copy that, Rose. Let's clear a path for them!"]
]
def key(x):
    x=x.lower().replace('’',"'")
    x=x.replace("line has been","line's been").replace("that is what","that's what").replace("let us clear","let's clear")
    return normal(x)
targets=[7.2,5.8,3.0];bounds=[(5.0,10.5),(4.0,8.0),(1.9,4.7)]
hzbounds=[(93,150),(185,405),(125,245)]
groups=[];trials=[]
with torch.inference_mode():
    for j in range(3):
        opts=[]
        for i in range(6):
            cue=variants[j][i%3];g,gname=glist[j][i%2]
            assert key(cue)==key(texts[j]),cue
            seed=26220101+30*j+i
            torch.manual_seed(seed)
            audio,rate=model.generate_voice_clone(text=cue,language='English',voice_clone_prompt=[g],max_new_tokens=300)
            w=np.asarray(audio[0],dtype=np.float32).reshape(-1)
            if rate!=sr or not np.isfinite(w).all() or not bounds[j][0]-.3<len(w)/sr<bounds[j][1]+.8:
                print('Reject duration',j,seed,len(w)/sr,flush=True);continue
            a=active(w)
            if len(a)<80:continue
            w=np.pad(w,(2400,4800))[(a[0]+4)*240:(a[-1]+27)*240].copy()
            w[:240]*=np.linspace(1e-4,1,240);w[-480:]*=np.linspace(1,0,480)
            tr=hear(w)
            if key(tr)!=key(texts[j]):tr=hear(np.pad(w,(6000,6000)))
            if key(tr)!=key(texts[j]):
                print('Reject words',j,seed,tr,flush=True);continue
            v=embed(w);matches=[cosine(v,x) for x in refs]
            hz,span=pitch(w);dur=len(w)/sr;gap=rests(w)
            # The young performer is a distinct register of the same character,
            # but must be nearer to the original master than the older B2 take.
            if matches[j]<([.974,.968,.970][j]) or (j>0 and matches[j]<max(matches[k] for k in range(3) if k!=j)) or not hzbounds[j][0]<=hz<=hzbounds[j][1] or not bounds[j][0]<=dur<=bounds[j][1] or any(b-a>155 for a,b in gap):
                print('Reject identity/timing',j,seed,matches,hz,dur,gap,flush=True);continue
            before=f0(w[-int(1.25*sr):-int(.48*sr)]);end=f0(w[-int(.48*sr):])
            natural=[(a,b) for a,b in gap if .15<=(b-a)/100<=1.2]
            score=12*matches[j]-.15*abs(dur-targets[j])+.12*min(len(natural),2)+.09*(15<span<135)+.10*(j==0 and before>end>0)
            stat=dict(group=j,seed=seed,guide=gname,cue=cue,asr=tr,matches=matches,hz=hz,pitch_span=span,seconds=dur,rests=gap,ending=end,before_end=before,score=score)
            print('Take',stat,flush=True);trials.append(stat);opts.append((w,stat))
            if len(opts)>=2:break
            if j>0 and matches[j]>=.980 and abs(dur-targets[j])<1.6:break
            if j==0 and matches[j]>=.985 and abs(dur-targets[j])<1.3 and len(natural)>=2 and before>end>0:break
        assert opts,('No verified candidate',j)
        groups.append(max(opts,key=lambda v:v[1]['score']))
print('Selected',[s for _,s in groups],flush=True)
parts=[w for w,_ in groups]
# Listening sequence only: dry narration fades away before the radio exchange;
# no music or fabricated static. Picture timing is not locked here.
gaps=[.82,.36]
starts=[0.]
for j in range(2):starts.append(round(starts[-1]+len(parts[j])/sr+gaps[j],5))
tick=lambda t:round(t*sr)
duration=(tick(starts[-1])+len(parts[-1]))/sr
hashes={};levels={}
def meter(p):
    s=subprocess.run(['ffmpeg','-hide_banner','-nostats','-i',p,'-af','loudnorm=I=-18:TP=-2:LRA=9:print_format=json','-f','null','-'],capture_output=True,text=True,check=True).stderr
    m=json.JSONDecoder().raw_decode(s[s.rindex('{'):])[0]
    return float(m['input_i']),float(m['input_tp'])
def row(k,label,text,sec,role,voice,voiceLabel,style,phase):
    return dict(id=k,role=role,phase=phase,voice=voice,voiceLabel=voiceLabel,style=style,scene='ash.lifeline',sceneLabel=label,eventId='ash.lifeline',text=text,files={},encoded_seconds={},seconds=sec,maxSeconds=80,source_revision=batch.lower())
def encode(r,mode,x):
    p=root/(r['id']+'-'+mode+'.mp3')
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(sr),'-ac','1','-i','-','-b:a','192k',p],input=x.astype('<f4').tobytes(),check=True)
    y=pcm(p)
    assert len(y)==len(x)==tick(r['seconds'])
    rel=p.relative_to(lab).as_posix();r['files'][mode]=rel;hashes[rel]=digest(p)
    r['encoded_seconds'][mode]=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',p]))
    loud,peak=meter(p);levels[rel]=dict(lufs=loud,dbtp=peak)
    assert -27<=loud<=-12 and peak<=-1,(p,loud,peak)
    return y
full=row('pv.lifeline.act7','第七幕 · 生命线 · 完整连听',' / '.join(texts),duration,'pilot','ALL','全员连听','成熟 Ash → Rose → 年轻 Ash','narration')
segments=[row('pv.lifeline.'+k,'第七幕 · '+label,t,len(w)/sr,role,voice,caption,style,phase) for k,label,t,w,role,voice,caption,style,phase in zip(
    ['narrator','rose','youngash'],['成熟 Ash','Rose','年轻 Ash'],texts,parts,['pilot','operator','pilot'],['B2','Rose','Ash'],['成熟 Ash · B2','Rose · 正式声线','年轻 Ash · 原始声线'],['那一天 · 回忆收束','冷静急促 · 通讯','年轻、自信 · 出击前'],['narration','radio','radio'])]
full['timeline']=[dict(id=r['id'],start=starts[j],end=round(starts[j]+r['seconds'],5)) for j,r in enumerate(segments)]
# R21 transition in source assets, not injected into the current PV.
bridgeOffset=round(r21row['seconds']+.58,5)
bridge=row('pv.lifeline.bridge','第六幕 → 第七幕',' / '.join([r21row['text'],*texts]),bridgeOffset+duration,'pilot','ALL','全员连听','R21 通过版 → R22','narration')
bridge['reviewable']=False
def filter_render(x,mode,j):
    # Narrator remains dry in either audition; radio color only after POV change.
    is_radio=mode=='radio' and j>0
    chain='highpass=f=300,lowpass=f=3400,acompressor=threshold=0.12:ratio=3' if is_radio else 'highpass=f=65'
    with tempfile.TemporaryDirectory() as tmp:
        sp=Path(tmp)/'raw.wav';sf.write(sp,x,sr,subtype='FLOAT')
        y=np.frombuffer(ff('-i',sp,'-af',chain,'-f','f32le','-'),np.float32).copy()
    assert len(y)==len(x)
    reference=[nref,runtime('op.launch')[0],runtime('pilot.victory')[0]][j]
    y*=rms(reference)/rms(y)
    if np.max(np.abs(y))>.78:y*=.78/np.max(np.abs(y))
    y[:120]*=np.linspace(0,1,120);y[-240:]*=np.linspace(1,0,240)
    return y
for mode in ('clean','radio'):
    mix=np.zeros(tick(duration),np.float32)
    rendered=[filter_render(w,mode,j) for j,w in enumerate(parts)]
    for j,p in enumerate(rendered):
        at=tick(starts[j]);mix[at:at+len(p)]=p
        encode(segments[j],mode,p)
    dry=encode(full,mode,mix)
    for j,p in enumerate(rendered):
        at=tick(starts[j]);assert np.corrcoef(dry[at:at+len(p)],p)[0,1]>.995
    # Preserve R21 dry narration in either mode and the current audition mix.
    y=encode(bridge,mode,np.r_[nref,np.zeros(tick(bridgeOffset)-len(nref),np.float32),dry])
    assert min(np.corrcoef(y[:len(nref)],nref)[0,1],np.corrcoef(y[tick(bridgeOffset):],dry)[0,1])>.995
for p in r21row['files'].values():hashes[p]=digest(lab/p)
control=dict(r21row,style='第六幕 R21 · 已通过',reviewable=False)
items=[full,*segments]
comparisons=[bridge,control]
write(root/'report.json',items+comparisons)
write(root/'manifest.json',dict(revision=batch,reference=r21m['revision'],models=meta['models'],lines=lines,selected=[s for _,s in groups],trials=trials,starts=starts,gaps=gaps,bridgeOffset=bridgeOffset,measured=levels,sha256=hashes,status='Voice Lab only',method='Native B2 mature narration with approved memory performance; Rose and young Ash production masters. Full dry and perspective-correct radio mixes; no speed/pitch resynthesis. Picture edit deferred.'))
catalog=read(lab/'catalog.json')
assert not any(v['id']==batch for v in catalog['versions'])
catalog['versions'].append(dict(id=batch,label='PV · 第七幕 · 生命线',run=int(os.environ['GITHUB_RUN_ID']),report=batch.lower()+'/report.json',items=items,comparisons=comparisons))
catalog['latest']=batch
write(lab/'catalog.json',catalog)
