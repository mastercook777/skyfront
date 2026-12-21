"""Act V. The Airway War. Match the approved R14 and its R6 performance reference."""
import dataclasses, hashlib, json, os, re, subprocess, tempfile
from pathlib import Path
import numpy as np, soundfile as sf, torch, parselmouth as pm
from huggingface_hub import snapshot_download
from qwen_tts import Qwen3TTSModel
from transformers import WhisperProcessor, WhisperForConditionalGeneration
from scipy.signal import resample_poly

lab=Path('public/voice-lab')
batch='P04-R15-ASH-AIRWAY'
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
# Start in the aftermath. Give the rescue a flicker of remembered warmth.
# Only let Ash say Now once the hand takes the rifle. His admission stays in one breath.
choices=[
 ['The year was A E seventy-six.', 'The year was A. E. seventy-six.', 'The year was A E, seventy-six.'],
 ['History would remember it as... the Airway War.', texts[1], 'History would remember it as the Airway War.'],
 ['The first Aero Frames helped build our cities. They carried our supplies. They even saved lives.', 'The first Aero Frames helped build our cities, they carried our supplies... they even saved lives.', 'The first Aero Frames helped build our cities. They carried our supplies, they even saved lives.'],
 ['Now... they had become the most powerful weapons of our time.',texts[3],'Now, they had become... the most powerful weapons of our time.'],
 ['And I... I was one of the pilots who flew them.', 'And I… I was one of the pilots who flew them.', 'And I... I was one of the pilots who flew them.']]
targets=[2.27,2.99,5.31,4.85,4.36]
limits=[2.92,3.84,6.62,6.06,5.58]
def trim_rests(w,cap):
    for a,b in rests(w)[::-1]:
        if b-a>cap:
            pos=(a+cap//2)*240
            skip=(b-a-cap)*240
            ramp=np.linspace(0,1,240,dtype=np.float32)
            w=np.concatenate([w[:pos],w[pos:pos+240]*(1-ramp)+w[pos+skip:pos+skip+240]*ramp,w[pos+skip+240:]])
    return w
groups=[];trials=[]
with torch.inference_mode():
    for j,cues in enumerate(choices):
        candidates=[]
        for i in range(10):
            cue=cues[i%3]
            assert key(cue)==key(texts[j])
            seed=26150111+20*j+i
            torch.manual_seed(seed)
            audio,rate=model.generate_voice_clone(text=cue,language='English',voice_clone_prompt=[guide],max_new_tokens=145)
            w=np.asarray(audio[0],dtype=np.float32).reshape(-1)
            if rate!=sr or not np.isfinite(w).all() or not 1.35<len(w)/sr<10:continue
            act=active(w)
            if len(act)<75:continue
            w=np.pad(w,(2400,4800))[(act[0]+4)*240:(act[-1]+27)*240].copy()
            w[:240]*=np.linspace(1e-4,1,240)
            w[-480:]*=np.linspace(1,0,480)
            if j<=2 and len(w)/sr>targets[j]+.13:w=trim_rests(w,[24,30,20][j])
            transcript=hear(w)
            if key(transcript)!=key(texts[j]):transcript=hear(np.pad(w,(6000,6000)))
            if key(transcript)!=key(texts[j]):
                print('Reject words',seed,transcript,flush=True);continue
            match=cosine(embed(w),ref_vec)
            hz=f0(w);entry=f0(w[:sr]);end=f0(w[-sr:])
            dur=len(w)/sr;gaps=rests(w)
            if match<.972 or not 92<hz<146 or not 77<entry<179 or dur>limits[j]:
                print('Reject take',seed,match,hz,dur,flush=True);continue
            turn=any(.26<(a+b)*120/len(w)<.69 and 26<b-a<119 for a,b in gaps)
            if j==4 and not any(.32<=b/100<2.95 and a>31 and b-a>=26 for a,b in gaps):
                print('Reject missing breath',seed,gaps,flush=True);continue
            score=12*match-.009*abs(hz-[114,116,125,115,111][j])-.23*abs(dur-targets[j])-.45*max(0,dur-targets[j]-.18)+.14*(turn and j>0)+.09*(79<end<entry-6)+.12*(85<end<115 and j in (3,4))
            stat=dict(seed=seed,guide=tail['id'],cue=cue,asr=transcript,match=match,hz=hz,entry=entry,ending=end,seconds=dur,rests=gaps,score=score)
            print('Take',stat,flush=True)
            trials.append(stat);candidates.append((w,stat))
            if len(candidates)>=2 and any(t["seconds"]<=targets[j]+.26 for _,t in candidates):break
            if len(candidates)>=4:break
        assert candidates,j
        groups.append(candidates)
from itertools import product
def rank(option):
    jumps=[abs(option[j][1]['hz']-option[j-1][1]['hz']) for j in range(1,5)]
    return -2*max(0,sum(t["seconds"] for _,t in option[:3])-10.65)+sum(x['score'] for w,x in option)-.018*sum(max(0,v-12) for v in jumps)
parts,selected=zip(*max(product(*groups),key=rank))
for stat in selected:print('Selected',stat,flush=True)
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
    return dict(id=key,role='pilot',phase='narration',voice='B2',voiceLabel='成熟 Ash · B',style=title,scene='ash.airway',sceneLabel=title,
                eventId='ash.airway',text=script,files={},encoded_seconds={},seconds=duration,maxSeconds=65,source_revision=batch.lower(),reviewable=review)

# Follow the real takes. Keep the hand cut and the last breath clear.
a,b,c,d,e=[t['seconds'] for t in selected]
if a+b+c>10.93:
    parts=tuple(trim_rests(w,14) if j<3 else w for j,w in enumerate(parts))
    a,b,c,d,e=[len(w)/sr for w in parts]
    for w,t in zip(parts,selected):t.update(seconds=len(w)/sr,rests=rests(w))
p1=max(95.14+a+.04,min(97.78,106.06-b-c-.14))
p2=max(p1+b+.07,min(100.90,106.08-c))
p3=max(106.23,p2+c+.12)
p4=max(p3+d+.27,min(114.15,118.72-e))
picture=[round(t,3) for t in (95.14,p1,p2,p3,p4)]
print('Picture',picture,'out',p4+e,flush=True)
assert p4+e<118.99
starts=[round(t-picture[0],3) for t in picture]
offset=round(picture[0]-75.24,3)
duration=round(starts[-1]+e,3)
full=take('ash.airway.act5','第五幕 · 航路战争',' '.join(lines),duration,True)
bridge=take('ash.airway.bridge','第四幕 → 第五幕',second['text']+' / '+full['text'],offset+duration,False)
bridge['secondStart']=offset
control=dict(second,reviewable=False,style='第四幕 · 已选版')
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

        wav=np.zeros(round(sr*duration),np.float32)
        for j,w in enumerate(parts):
            temp=tmp/'part.wav'
            sf.write(temp,w,sr,subtype='FLOAT')
            rendered=np.frombuffer(ff('-i',temp,'-af',chain,'-f','f32le','-'),np.float32)
            pos=round(starts[j]*sr)
            assert pos+len(rendered)<=round((starts+[duration])[j+1]*sr)
            a=active(rendered)
            level=np.sqrt(np.mean(rendered[a[0]*240:(a[-1]+1)*240]**2))
            wav[pos:pos+len(rendered)]=rendered*([.098,.098,.102,.102,.094][j]/level)
        dry=encode(full,wav,mode,'anull')
        pos=round(sr*offset)
        pair=encode(bridge,np.concatenate([left,np.zeros(pos-len(left),np.float32),dry]),mode,'anull')
        assert min(np.corrcoef(left,pair[:len(left)])[0,1],np.corrcoef(dry,pair[pos:])[0,1])>.98
write(root/'report.json',[full,bridge,control])
write(root/'manifest.json',dict(revision=batch,reference=second['id'],models=meta['models'],lines=lines,selected=selected,picture=picture,trials=trials,starts=starts,secondStart=offset,measured=levels,sha256=hashes,status='Voice Lab only'))
catalog=read(lab/'catalog.json')
catalog['versions'].append(dict(id=batch,label='PV · Ash · 第五幕 · 航路战争',run=int(os.environ['GITHUB_RUN_ID']),report=batch.lower()+'/report.json',items=[full],comparisons=[bridge,control]))
catalog['latest']=batch
write(lab/'catalog.json',catalog)
