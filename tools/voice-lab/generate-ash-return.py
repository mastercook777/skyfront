"""Act IV. Reproduce one prior take against the approved reference, no synthetic guide."""
import dataclasses, hashlib, json, os, re, subprocess, tempfile
from pathlib import Path
import numpy as np, soundfile as sf, torch, parselmouth as pm
from huggingface_hub import snapshot_download
from qwen_tts import Qwen3TTSModel
from transformers import WhisperProcessor, WhisperForConditionalGeneration
from scipy.signal import resample_poly

lab=Path('public/voice-lab')
batch='P04-R13-ASH-RETURN'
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
lines=board[3]['english']['voice'][0]['lines']
assert len(lines)==8
r10=lab/'p04-r10-ash-visions'
prev2=read(r10/'manifest.json')
second=read(r10/'report.json')[0]
assert second['id']=='ash.visions.act3' and second['text']==' '.join(board[2]['english']['voice'][0]['lines'])
for path in second['files'].values():assert digest(lab/path)==prev2['sha256'][path]
texts=[' '.join(lines[a:b]) for a,b in [(0,1),(1,3),(3,5),(5,8)]]
ref_vec=embed(pcm(lab/second['files']['clean']))
# Same B2 identity and the same acting reference as all three selected R9 pickups.
prompts=[dataclasses.replace(prompt(pcm(lab/t['files']['clean']),t['text']),ref_spk_embedding=speaker) for t in (tail,first)]
def rests(w):
    a=active(w)
    return [(int(u+1),int(v)) for u,v in zip(a,a[1:]) if v-u>=13]
def key(s):
    return normal(re.sub(r'\bair root\b','air route',s.lower()))

r11=lab/'p04-r11-ash-fracture'
old_meta=read(r11/'manifest.json')
prior=read(r11/'report.json')[0]
seed=26131164
src=next(t for t in old_meta['trials'] if t['seed']==seed)
cue=src['cue']
assert key(cue)==key(texts[3]) and src['guide']==tail['id']
assert all(t['guide'] in (tail['id'],first['id']) for t in prev2['selected'])
with torch.inference_mode():
    torch.manual_seed(seed)
    audio,rate=model.generate_voice_clone(text=cue,language='English',voice_clone_prompt=[prompts[0]],max_new_tokens=155)
    w=np.asarray(audio[0],dtype=np.float32).reshape(-1)
    assert rate==sr and np.isfinite(w).all()
    act=active(w)
    w=np.pad(w,(2400,4800))[(act[0]+4)*240:(act[-1]+27)*240].copy()
    w[:240]*=np.linspace(1e-4,1,240)
    w[-480:]*=np.linspace(1,0,480)
    transcript=hear(w)
    if key(transcript)!=key(texts[3]):transcript=hear(np.pad(w,(6000,6000)))
    assert key(transcript)==key(texts[3]),transcript
    stat=dict(seed=seed,guide=tail['id'],cue=cue,asr=transcript,match=cosine(embed(w),ref_vec),hz=f0(w),entry=f0(w[:sr]),ending=f0(w[-sr:]),seconds=len(w)/sr,rests=rests(w))
    print('Take',stat,flush=True)
    assert stat['match']>.986 and abs(stat['seconds']-src['seconds'])<.25 and stat['ending']<stat['entry']
def meter(p):
    s=subprocess.run(['ffmpeg','-hide_banner','-nostats','-i',p,'-af','loudnorm=I=-18:TP=-2:LRA=9:print_format=json','-f','null','-'],capture_output=True,text=True,check=True).stderr
    m=json.JSONDecoder().raw_decode(s[s.rindex('{'):])[0]
    return float(m['input_i']),float(m['input_tp'])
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
hashes={}
def take(key,title,script,duration,review):
    return dict(id=key,role='pilot',phase='narration',voice='B2',voiceLabel='成熟 Ash · B',style=title,scene='ash.return',sceneLabel=title,
                eventId='ash.return',text=script,files={},encoded_seconds={},seconds=duration,maxSeconds=65,source_revision=batch.lower(),reviewable=review)

full=take('ash.return.pickup','第四幕 · 结尾短样',texts[3],len(w)/sr,True)
def excerpt(row,source,start,title,script):
    duration=round(source['seconds']-start,3)
    item=take(row,title,script,duration,False)
    item['excerptStart']=start
    return item
anchor=excerpt('ash.return.anchor',second,prev2['starts'][-1],'第三幕 · 已选原声',' '.join(board[2]['english']['voice'][0]['lines'][-3:]))
original=excerpt('ash.return.r11',prior,old_meta['starts'][-1],'第四幕 · 原试音',texts[3])
offset=round(anchor['seconds']+.65,3)
pair=take('ash.return.pair','第三幕原声 → 结尾短样',anchor['text']+' / '+full['text'],offset+full['seconds'],False)
pair['secondStart']=offset
with tempfile.TemporaryDirectory() as tmp:
    tmp=Path(tmp)
    def encode(row,x,mode,filters):
        src=tmp/'in.wav'
        sf.write(src,x,sr,subtype='FLOAT')
        dst=root/(row['id']+'-'+mode+'.mp3')
        gain=0.
        for i in range(5):
            flt=filters+f',volume={gain}dB,aresample=96000,alimiter=limit=0.73:attack=4:release=65:level=false:latency=true,aresample=24000'
            ff('-i',src,'-af',flt,'-ar',sr,'-ac',1,'-b:a','192k',dst)
            loud,peak=meter(dst)
            if abs(loud+19.2)<.28 and peak<=-1.25:break
            gain+=-19.2-loud
        register(row,mode,dst)
        y=pcm(dst)
        assert len(y)==len(x)
        return y
    for mode in ('clean','radio'):

        chain='highpass=f=65' if mode=='clean' else 'highpass=f=300,lowpass=f=3400,acompressor=threshold=0.12:ratio=3'
        dry=encode(full,w,mode,chain)
        for item,source,archive in [(original,prior,old_meta),(anchor,second,prev2)]:
            path=source['files'][mode]
            assert digest(lab/path)==archive['sha256'][path]
            sample=pcm(lab/path)[round(item['excerptStart']*sr):]
            rec=encode(item,sample,mode,'anull')
            assert np.corrcoef(sample,rec)[0,1]>.98
        both=encode(pair,np.concatenate([rec,np.zeros(round(offset*sr)-len(rec),np.float32),dry]),mode,'anull')
        assert min(np.corrcoef(rec,both[:len(rec)])[0,1],np.corrcoef(dry,both[round(offset*sr):])[0,1])>.98
controls=[pair,anchor,original]
write(root/'report.json',[full]+controls)
write(root/'manifest.json',dict(revision=batch,reference=second['id'],models=meta['models'],lines=lines[-3:],selected=[stat],secondStart=offset,measured=levels,sha256=hashes,status='Voice Lab only'))
catalog=read(lab/'catalog.json')
catalog['versions'].append(dict(id=batch,label='PV · Ash · 第四幕 · 结尾短样',run=int(os.environ['GITHUB_RUN_ID']),report=batch.lower()+'/report.json',items=[full],comparisons=controls))
catalog['latest']=batch
write(lab/'catalog.json',catalog)
