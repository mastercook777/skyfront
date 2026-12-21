"""Act VII R23: native mature Ash pickup against approved R21; leave accepted Rose and young Ash unchanged."""
import dataclasses, hashlib, json, os, re, subprocess, tempfile
from pathlib import Path
import numpy as np, soundfile as sf, torch, parselmouth as pm
from huggingface_hub import snapshot_download
from qwen_tts import Qwen3TTSModel
from transformers import WhisperProcessor, WhisperForConditionalGeneration
from scipy.signal import resample_poly

lab=Path('public/voice-lab')
batch='P04-R23-ASH-MORNING'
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

# Approved R21 ending is the direct adjacent performance reference. The early
# R2 morning reference is deliberately excluded after the producer heard drift.
r21end=next(r for r in read(r21/'report.json') if r['id']=='ash.everyone.ending')
assert digest(lab/r21end['files']['clean'])==r21m['sha256'][r21end['files']['clean']]
e21=pcm(lab/r21end['files']['clean'])
g21=dataclasses.replace(prompt(e21,r21end['text']),ref_spk_embedding=speaker)
r20=lab/'p04-r20-ash-our-wings'
r20m=read(r20/'manifest.json')
r20part=next(r for r in read(r20/'report.json') if r['id']=='ash.ourwings.part2')
assert digest(lab/r20part['files']['clean'])==r20m['sha256'][r20part['files']['clean']]
p20=pcm(lab/r20part['files']['clean'])
g20=dataclasses.replace(prompt(p20,r20part['text']),ref_spk_embedding=speaker)
r19=lab/'p04-r19-ash-now-clean'
r19m=read(r19/'manifest.json')
r19b=next(r for r in read(r19/'report.json') if r['id']=='ash.nowclean.b')
assert digest(lab/r19b['files']['clean'])==r19m['sha256'][r19b['files']['clean']]
# Both recent approved performances define the identity reference.
ref_vec=vec(embed(nref)+embed(e21)+embed(pcm(lab/r19b['files']['clean'])))
# R22 accepted dialogue, verified byte for byte. The new batch reuses these
# individual, already-approved files in its review seed and full listening mix.
r22=lab/'p04-r22-ash-lifeline'
r22m=read(r22/'manifest.json')
r22rows=read(r22/'report.json')
origFull=next(r for r in r22rows if r['id']=='pv.lifeline.act7')
origN=next(r for r in r22rows if r['id']=='pv.lifeline.narrator')
rose=next(r for r in r22rows if r['id']=='pv.lifeline.rose')
young=next(r for r in r22rows if r['id']=='pv.lifeline.youngash')
for r in (origFull,origN,rose,young):
    for path in r['files'].values():assert digest(lab/path)==r22m['sha256'][path]
assert [r['text'] for r in (origN,rose,young)]==texts
assert r22m['sha256'][rose['files']['clean']]=='2f2470baa471751c2a4aa3d9b1edad629614cf6c2aa71c4e858f5642fc6d0fca'
assert r22m['sha256'][young['files']['clean']]=='ae1ae1c64df2f33915762f40d5606c731434b53218a392ae7004eae8219e2562'
def key(x):
    return normal(x.replace('’',"'").lower().replace("that is what","that's what"))
variants=[
    "I still remember that morning. It was just another call for support. At least… that's what I thought.",
    "I still remember that morning. It was just another call for support... At least, that's what I thought.",
    "I still remember that morning… It was just another call for support. At least… that's what I thought."
]
guides=[(g21,'R21 approved final thought'),(g20,'R21 retained R20 friends passage')]
baselineF0,baselineSpan=pitch(e21)
def tail_pitch(w):
    z=pm.Sound(w,sampling_frequency=sr).to_pitch(time_step=.01,pitch_floor=70,pitch_ceiling=355).selected_array['frequency']
    z=z[z>0]
    return (float(np.median(z[-35:])),float(np.median(z[-100:-35]))) if len(z)>=110 else (0.,0.)
opts=[];trials=[]
with torch.inference_mode():
    for i in range(8):
        cue=variants[i%len(variants)];g,gname=guides[0 if i<3 else i%2]
        assert key(cue)==key(texts[0])
        seed=26230101+i
        torch.manual_seed(seed)
        audio,rate=model.generate_voice_clone(text=cue,language='English',voice_clone_prompt=[g],max_new_tokens=300)
        w=np.asarray(audio[0],dtype=np.float32).reshape(-1)
        if rate!=sr or not np.isfinite(w).all() or not 5.3<len(w)/sr<11.0:
            print('Reject duration',seed,len(w)/sr,flush=True);continue
        a=active(w)
        if len(a)<90:continue
        w=np.pad(w,(2400,4800))[(a[0]+4)*240:(a[-1]+27)*240].copy()
        w[:240]*=np.linspace(1e-4,1,240);w[-480:]*=np.linspace(1,0,480)
        tr=hear(w)
        if key(tr)!=key(texts[0]):tr=hear(np.pad(w,(6000,6000)))
        if key(tr)!=key(texts[0]):
            print('Reject words',seed,tr,flush=True);continue
        match=cosine(embed(w),ref_vec)
        hz,span=pitch(w);dur=len(w)/sr;gap=rests(w);end,before=tail_pitch(w)
        # Match register and dynamic span, not just speaker embedding. R22 was
        # 144 Hz median with a ~79 Hz span; mature R21 ending is around 122 Hz.
        if match<.980 or not 100<=hz<=130 or not 18<=span<=66 or not 5.4<=dur<=10.3 or any(b-a>150 for a,b in gap):
            print('Reject mature voice/register/timing',seed,match,hz,span,dur,gap,flush=True);continue
        score=15*match-.025*abs(hz-baselineF0)-.006*abs(span-baselineSpan)-.10*abs(dur-7.1)+.14*(end<before)+.10*(len(gap)>=2)
        stat=dict(seed=seed,guide=gname,cue=cue,asr=tr,match=match,hz=hz,pitch_span=span,seconds=dur,rests=gap,ending=end,before_end=before,score=score)
        print('Take',stat,flush=True);trials.append(stat);opts.append((w,stat))
        if len(opts)>=2:break
        if match>=.989 and 110<=hz<=126 and span<=57 and end<before and len(gap)>=2:break
assert opts,'No verified R21-register read'
w,chosen=max(opts,key=lambda x:x[1]['score'])
print('Selected',chosen,flush=True)
gaps=r22m['gaps']
starts=[0,round(len(w)/sr+gaps[0],5), 0]
starts[2]=round(starts[1]+rose['seconds']+gaps[1],5)
tick=lambda t:round(t*sr)
duration=(tick(starts[-1])+tick(young['seconds']))/sr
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

full=row('pv.lifeline.act7.r23','第七幕 · 生命线 · R23 完整连听',' / '.join(texts),duration,'pilot','ALL','全员连听','成熟 Ash 修正版 → Rose → 年轻 Ash','narration')
narrator=row('pv.lifeline.narrator.r23','第七幕 · 成熟 Ash · R23',texts[0],len(w)/sr,'pilot','B2','成熟 Ash · B2','R21 声线修正 · 回忆收束','narration')
rose=dict(rose,style='R22 原样沿用 · 已通过')
young=dict(young,style='R22 原样沿用 · 已通过')
segments=[narrator,rose,young]
full['timeline']=[dict(id=r['id'],start=starts[j],end=round(starts[j]+r['seconds'],5)) for j,r in enumerate(segments)]
# Render new mature dry narrator exactly once; the radio view also retains dry.
with tempfile.TemporaryDirectory() as temp:
    sp=Path(temp)/'raw.wav';sf.write(sp,w,sr,subtype='FLOAT')
    n=np.frombuffer(ff('-i',sp,'-af','highpass=f=65','-f','f32le','-'),np.float32).copy()
assert len(n)==len(w)
n*=rms(nref)/rms(n)
if np.max(np.abs(n))>.78:n*=.78/np.max(np.abs(n))
n[:120]*=np.linspace(0,1,120);n[-240:]*=np.linspace(1,0,240)
bridgeOffset=round(r21row['seconds']+.58,5)
bridge=row('pv.lifeline.bridge.r23','第六幕 → 第七幕',' / '.join([r21row['text'],*texts]),bridgeOffset+duration,'pilot','ALL','全员连听','R21 通过版 → R23','narration')
bridge['reviewable']=False
for mode in ('clean','radio'):
    encode(narrator,mode,n)
    parts=[n,pcm(lab/rose['files'][mode]),pcm(lab/young['files'][mode])]
    mix=np.zeros(tick(duration),np.float32)
    for j,p in enumerate(parts):
        assert len(p)==tick(segments[j]['seconds'])
        at=tick(starts[j]);mix[at:at+len(p)]=p
    dry=encode(full,mode,mix)
    for j,p in enumerate(parts):
        at=tick(starts[j]);assert np.corrcoef(dry[at:at+len(p)],p)[0,1]>.995
    y=encode(bridge,mode,np.r_[nref,np.zeros(tick(bridgeOffset)-len(nref),np.float32),dry])
    assert min(np.corrcoef(y[:len(nref)],nref)[0,1],np.corrcoef(y[tick(bridgeOffset):],dry)[0,1])>.995
for r in (rose,young,origFull,origN,r21row):
    for path in r['files'].values():hashes[path]=digest(lab/path)
items=[full,narrator,rose,young]
comparisons=[bridge,dict(origN,style='R22 · 成熟 Ash 原版 · 声线偏年轻',reviewable=False),dict(origFull,style='R22 · 完整原版',reviewable=False),dict(r21row,style='第六幕 R21 · 已通过',reviewable=False)]
write(root/'report.json',items+comparisons)
write(root/'manifest.json',dict(revision=batch,reference=r21m['revision'],inherited='P04-R22-ASH-LIFELINE',models=meta['models'],lines=lines,selected=[chosen],trials=trials,starts=starts,gaps=gaps,bridgeOffset=bridgeOffset,baselineR21=dict(hz=baselineF0,span=baselineSpan),measured=levels,sha256=hashes,status='Voice Lab only',method='Native mature B2 pickup guided by approved R21, register and span checked. Rose and young Ash exact R22 files inherited. No time or pitch resynthesis.'))
write(root/'review.json',dict(batch=batch,decisions={full['id']:dict(status='pending',issues=[],note='待制作人试听 R23 全幕衔接。'),narrator['id']:dict(status='pending',issues=[],note='成熟 Ash 声线修正，待制作人试听。'),rose['id']:dict(status='pass',issues=[],note='制作人确认 R22 Rose 通过；干声和无线电文件原样沿用。'),young['id']:dict(status='pass',issues=[],note='制作人确认 R22 年轻 Ash 通过；干声和无线电文件原样沿用。')}))
catalog=read(lab/'catalog.json')
assert not any(v['id']==batch for v in catalog['versions'])
catalog['versions'].append(dict(id=batch,label='PV · 第七幕 · 成熟 Ash 声线修正',run=int(os.environ['GITHUB_RUN_ID']),report=batch.lower()+'/report.json',review=batch.lower()+'/review.json',items=items,comparisons=comparisons))
catalog['latest']=batch
write(lab/'catalog.json',catalog)
