"""Act III. New draft with the approved B2 voice and the complete B recording as guide."""
import dataclasses, hashlib, json, os, re, subprocess, tempfile
from pathlib import Path
import numpy as np, soundfile as sf, torch, parselmouth as pm
from huggingface_hub import snapshot_download
from qwen_tts import Qwen3TTSModel
from transformers import WhisperProcessor, WhisperForConditionalGeneration
from scipy.signal import resample_poly

lab=Path('public/voice-lab')
batch='P04-R10-ASH-VISIONS'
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
lines=board[2]['english']['voice'][0]['lines']
assert len(lines)==10
r9=lab/'p04-r9-ash-memory'
prev2=read(r9/'manifest.json')
second=read(r9/'report.json')[0]
assert second['id']=='ash.memory.act2' and second['text']==' '.join(board[1]['english']['voice'][0]['lines'])
for path in second['files'].values():assert digest(lab/path)==prev2['sha256'][path]
texts=[' '.join(lines[a:b]) for a,b in [(0,2),(2,4),(4,7),(7,10)]]
ref_vec=embed(pcm(lab/second['files']['clean']))
# Same B2 identity and the same acting reference as all three selected R9 pickups.
prompts=[dataclasses.replace(prompt(pcm(lab/t['files']['clean']),t['text']),ref_spk_embedding=speaker) for t in (tail,first)]
def rests(w):
    a=active(w)
    return [(int(u+1),int(v)) for u,v in zip(a,a[1:]) if v-u>=13]
def key(s):
    return normal(s)
choices=[
 ('The Aurora Commonwealth believed, that only a shared order could guarantee the safety of all.',texts[0]),
 ('The Meridian Compact held fast to the belief, that every nation had the right to decide its own future.',texts[1]),
 ('And for the people of the Free Ports League, freedom of passage was a promise, passed down through generations.',texts[2]),
 ('Back then, none of us could have imagined... that these very ideals would one day lead us to war.',
 'Back then, none of us could have imagined... that these very ideals, would one day lead us to war.')]
parts=[];trials=[];selected=[]
with torch.inference_mode():
    for j,(a,b) in enumerate(choices):
        candidates=[]
        for i,(idx,cue) in enumerate([(0,a),(0,b),(1,a),(0,a),(1,b),(0,b),(1,a),(0,a)]):
            assert key(cue)==key(texts[j])
            seed=26130101+20*j+i
            torch.manual_seed(seed)
            audio,rate=model.generate_voice_clone(text=cue,language='English',voice_clone_prompt=[prompts[idx]],max_new_tokens=155)
            w=np.asarray(audio[0],dtype=np.float32).reshape(-1)
            if rate!=sr or not np.isfinite(w).all() or not 3.4<len(w)/sr<10.5:continue
            act=active(w)
            if len(act)<95:continue
            w=np.pad(w,(2400,4800))[(act[0]+4)*240:(act[-1]+27)*240].copy()
            w[:240]*=np.linspace(1e-4,1,240)
            w[-480:]*=np.linspace(1,0,480)
            transcript=hear(w)
            if key(transcript)!=key(texts[j]):
                transcript=hear(np.pad(w,(6000,6000)))
                if key(transcript)!=key(texts[j]):
                    print('Reject words',seed,transcript,flush=True)
                    continue
            spk=embed(w)
            match=cosine(spk,ref_vec)
            hz=f0(w);entry=f0(w[:sr]);end=f0(w[-sr:])
            if match<.948 or not 98<hz<150 or not 80<entry<174:continue
            gaps=rests(w)
            turn=next(((u,v) for u,v in gaps if v-u>=32 and 0.30<(u+v)*120/len(w)<.63),None)
            dur=len(w)/sr
            target=[5.5,6.6,6.9,7.2][j]
            f=pm.Sound(w,sampling_frequency=sr).to_pitch(time_step=.01,pitch_floor=73,pitch_ceiling=355).selected_array['frequency']
            dynamic=float(np.percentile(f[f>0],85)-np.percentile(f[f>0],15))
            score=5*match-.006*abs(hz-[124,124,124,115][j])-.09*abs(dur-target)+.002*min(dynamic,53)-.12*sum(v-u>110 for u,v in gaps)
            if j==3:score+=.32*bool(turn)+.11*(end<hz and end>75)
            stat=dict(seed=seed,guide=(tail,first)[idx]['id'],cue=cue,asr=transcript,match=match,hz=hz,entry=entry,ending=end,seconds=dur,rests=gaps,turn=turn,score=score)
            print('Take',stat,flush=True)
            trials.append(stat)
            candidates.append((w,stat))
            if i>=1 and any(x['match']>.968 and abs(x['hz']-121)<16 and abs(x['seconds']-target)<1.05 and (j!=3 or x['turn']) for _,x in candidates):break
            if len(candidates)>=4:break
        assert candidates,j
        w,stat=max(candidates,key=lambda t:t[1]['score'])
        parts.append(w)
        selected.append(stat)
        print('Selected',stat,flush=True)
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
    return dict(id=key,role='pilot',phase='narration',voice='B2',voiceLabel='成熟 Ash · B',style=title,scene='ash.visions',sceneLabel=title,
                eventId='ash.visions',text=script,files={},encoded_seconds={},seconds=duration,maxSeconds=65,source_revision=batch.lower(),reviewable=review)
starts=[];segments=[]
for j,w in enumerate(parts):
    if j:segments.append(np.zeros(round([0,.52,.55,.86][j]*sr),np.float32))
    starts.append(sum(map(len,segments))/sr)
    mask=active(w)
    strength=np.sqrt(np.mean(w[mask[0]*240:(mask[-1]+1)*240]**2))
    segments.append(w*([.09,.09,.09,.084][j]/strength))
wave=np.concatenate(segments)
full=take('ash.visions.act3','第三幕 · 三种未来',' '.join(lines),len(wave)/sr,True)
offset=25.52
bridge=take('ash.visions.bridge','第二幕回忆版 → 第三幕',second['text']+' / '+full['text'],offset+full['seconds'],False)
bridge['secondStart']=offset
control=dict(second,reviewable=False,style='第二幕 · 已选回忆版')
print('Timing',starts,len(wave)/sr,flush=True)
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
        path=second['files'][mode]
        hashes[path]=digest(lab/path)
        left=pcm(lab/path)
        chain='highpass=f=65' if mode=='clean' else 'highpass=f=300,lowpass=f=3400,acompressor=threshold=0.12:ratio=3'
        dry=encode(full,wave,mode,chain)
        pos=round(sr*offset)
        pair=encode(bridge,np.concatenate([left,np.zeros(pos-len(left),np.float32),dry]),mode,'anull')
        assert min(np.corrcoef(left,pair[:len(left)])[0,1],np.corrcoef(dry,pair[pos:])[0,1])>.98
write(root/'report.json',[full,bridge,control])
write(root/'manifest.json',dict(revision=batch,reference=second['id'],models=meta['models'],lines=lines,selected=selected,trials=trials,starts=starts,secondStart=offset,measured=levels,sha256=hashes,status='Voice Lab only'))
catalog=read(lab/'catalog.json')
catalog['versions'].append(dict(id=batch,label='PV · Ash · 第三幕 · 三种未来',run=int(os.environ['GITHUB_RUN_ID']),report=batch.lower()+'/report.json',items=[full],comparisons=[bridge,control]))
catalog['latest']=batch
write(lab/'catalog.json',catalog)
