"""Act II. New draft with the approved B2 voice and the complete B recording as guide."""
import dataclasses, hashlib, json, os, re, subprocess, tempfile
from pathlib import Path
import numpy as np, soundfile as sf, torch, parselmouth as pm
from huggingface_hub import snapshot_download
from qwen_tts import Qwen3TTSModel
from transformers import WhisperProcessor, WhisperForConditionalGeneration
from scipy.signal import resample_poly

lab=Path('public/voice-lab')
batch='P04-R7-ASH-CONNECTED'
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
lines=board[1]['english']['voice'][0]['lines']
assert len(lines)==9 and first['text']==' '.join(board[0]['english']['voice'][0]['lines'])
texts=[' '.join(lines[a:b]) for a,b in [(0,2),(2,6),(6,7),(7,9)]]
anchor=pcm(lab/first['files']['clean'])
ref_vec=embed(anchor)
prompts=[dataclasses.replace(prompt(pcm(lab/t['files']['clean']),t['text']),ref_spk_embedding=speaker) for t in (first,tail)]
def equivalent(s):
    # Ore / or and routes / roots are indistinguishable in some US readings.
    return normal(re.sub(r'\b(?:ore|oar)\b','or',re.sub(r'\broots\b','routes',s.lower())))
def rests(w):
    a=active(w)
    return [(int(u+1),int(v)) for u,v in zip(a,a[1:]) if v-u>=13]
def performance(j):
    text=texts[j]
    target=[4.97,8.28,3.91,4.83][j]
    alt=[text.replace('continent,','continent —'),text.replace('East kept','East, kept').replace('there changed','there, changed'),text.replace('Sea,','Sea —'),text.replace('…','...')][j]
    trials=[]
    for i in range(7):
        seed=26127001+100*j+i
        torch.manual_seed(seed)
        cue=(text if i in [0,2,5] else alt)
        source=0 if i in [0,1,4,5] else 1
        assert normal(cue)==normal(text)
        audio,rate=model.generate_voice_clone(text=cue,language='English',voice_clone_prompt=[prompts[source]],max_new_tokens=round(22*target+45))
        w=np.asarray(audio[0],dtype=np.float32).reshape(-1)
        if rate!=sr or not np.isfinite(w).all() or not target*.55<len(w)/sr<target*1.65:continue
        a=active(w)
        if len(a)<100:continue
        w=np.pad(w,(2400,4800))[(a[0]+4)*240:(a[-1]+27)*240].copy()
        w[:240]*=np.linspace(1e-4,1,240)
        w[-480:]*=np.linspace(1,0,480)
        transcript=hear(w)
        if equivalent(transcript)!=equivalent(text):
            print('Reject words',seed,transcript,flush=True)
            if i<3 or equivalent(hear(np.pad(w,(7200,7200))))!=equivalent(text):continue
        hz=f0(w)
        voice=embed(w)
        like=cosine(voice,ref_vec)
        family=cosine(voice,identity)
        entry=f0(w[:24000])
        end=f0(w[-24000:])
        if like<.88 or family<.86 or not 89<hz<163:
            print('Reject identity',seed,like,family,hz,flush=True)
            continue
        # The last sentence is one performance. Adjust only an existing verified rest.
        turn=None
        if j==3:
            for u,v in rests(w):
                if 55<u<200 and equivalent(hear(np.pad(w[:(u+v)*120],(4800,6000))))=='foratime':
                    turn=[u,v]
                    if v-u<72:
                        m=(u+v)*120
                        w[m-120:m]*=np.linspace(1,0,120)
                        w[m:m+120]*=np.linspace(0,1,120)
                        w=np.concatenate((w[:m],np.zeros((72-v+u)*240,dtype=np.float32),w[m:]))
                        turn[1]=u+72
                    break
        length=len(w)/sr
        score=2.4*like+.8*family-.004*abs(hz-[130,131,130,122][j])-.002*abs(entry-133)-.066*abs(length-target)+.035*int(end<hz)+.16*int(turn is not None)
        stat=dict(seed=seed,guide=[first,tail][source]['id'],asr=transcript,hz=hz,entry=entry,ending=end,match=like,b2=family,seconds=length,rests=rests(w),turn=turn,score=score,cue=cue)
        print('Take',j,stat,flush=True)
        trials.append((w,stat))
        if len(trials)>=2 and any(t['match']>.94 and abs(t['hz']-129)<17 and abs(t['seconds']-target)<1.3 and (j!=3 or t['turn']) for _,t in trials):break
        if len(trials)>=3 and (j!=3 or any(t['turn'] for _,t in trials)):break
        if len(trials)>=4:break
    assert trials,j
    return trials
import itertools
with torch.inference_mode():
    pools=[performance(j) for j in range(4)]
def score(combo):
    stats=[r for _,r in combo]
    length=sum(t['seconds'] for t in stats)
    shift=sum(abs(b['hz']-a['hz']) for a,b in zip(stats,stats[1:]))
    return sum(t['score'] for t in stats)-.003*shift-.35*max(0,length-23.55)-.09*max(0,21.7-length)
chosen=max(itertools.product(*pools),key=score)
takes=[w for w,t in chosen]
selected=[t for w,t in chosen]
for t in selected:print('Selected',t,flush=True)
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
# Place room between complete thoughts, without stretching any spoken syllables.
length=sum(len(w) for w in takes)/sr
space=max(.36,min(2.65,24.61-length))
gaps=[round(space*f*100)*240 for f in [.29,.29,.42]]
starts=[0]
for w,rest in zip(takes,gaps):starts.append(starts[-1]+len(w)+rest)
seconds=(starts[-1]+len(takes[-1]))/sr
assert seconds<29,seconds
def take(key,title,script,duration,review):
    return dict(id=key,role='pilot',phase='narration',voice='B2',voiceLabel='成熟 Ash · B',style=title,scene='ash.connected',sceneLabel=title,
                eventId='ash.connected',text=script,files={},encoded_seconds={},seconds=duration,maxSeconds=45,source_revision=batch.lower(),reviewable=review)
full=take('ash.connected.act2','第二幕 · 连接世界的航路',' '.join(lines),seconds,True)
pair=take('ash.connected.bridge','第一幕 → 第二幕',first['text']+' / '+full['text'],14+seconds,False)
pair['secondStart']=14
control=dict(first,reviewable=False)
with tempfile.TemporaryDirectory() as tmp:
    tmp=Path(tmp)
    for mode in ('clean','radio'):
        chain='highpass=f=65' if mode=='clean' else 'highpass=f=300,lowpass=f=3400,acompressor=threshold=0.12:ratio=3'
        previous=lab/first['files'][mode]
        hashes[first['files'][mode]]=digest(previous)
        target=meter(previous)[0]
        wave=np.zeros(round(seconds*sr),np.float32)
        for j,w in enumerate(takes):
            src=tmp/'input.wav'
            sf.write(src,w,sr,subtype='FLOAT')
            prepared=tmp/'prepared.wav'
            ff('-i',src,'-af',chain,'-c:a','pcm_f32le',prepared)
            x=pcm(prepared)
            wave[starts[j]:starts[j]+len(w)]=x[:len(w)]*10**((target-meter(prepared)[0])/20)
        src=tmp/'master.wav'
        sf.write(src,wave,sr,subtype='FLOAT')
        gain=target-meter(src)[0]+.5
        dry=root/(full['id']+'-'+mode+'.mp3')
        for i in range(3):
            flt=f'volume={gain}dB,aresample=96000,alimiter=limit=0.72:attack=4:release=65:level=false:latency=true,aresample=24000'
            ff('-i',src,'-af',flt,'-ar',sr,'-ac',1,'-b:a','192k',dry)
            loud,peak=meter(dry)
            if abs(loud-target)<.22 and peak<=-1.4:break
            gain+=min(target-loud,-1.6-peak)
        register(full,mode,dry)
        left=pcm(previous)
        right=pcm(dry)
        whole=np.concatenate([left,np.zeros(14*sr-len(left),np.float32),right])
        path=tmp/'whole.wav'
        sf.write(path,whole,sr,subtype='FLOAT')
        final=root/(pair['id']+'-'+mode+'.mp3')
        ff('-i',path,'-ar',sr,'-ac',1,'-b:a','192k',final)
        register(pair,mode,final)
        decoded=pcm(final)
        assert np.corrcoef(decoded[:len(left)],left)[0,1]>.98
        assert np.corrcoef(decoded[14*sr:],right)[0,1]>.98
write(root/'report.json',[full,pair,control])
write(root/'manifest.json',dict(revision=batch,reference=first['id'],models=meta['models'],lines=lines,
    selected=selected,trials=[[t for w,t in pool] for pool in pools],starts=[s/sr for s in starts],measured=levels,sha256=hashes,status='Listening master for review only'))
catalog=read(lab/'catalog.json')
catalog['versions'].append(dict(id=batch,label='PV · Ash · 第二幕',run=int(os.environ['GITHUB_RUN_ID']),report=batch.lower()+'/report.json',items=[full],comparisons=[pair,control]))
catalog['latest']=batch
write(lab/'catalog.json',catalog)
