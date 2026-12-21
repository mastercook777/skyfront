"""Act IV. P6 horizon. Match the selected Ash reference and preserve the R13 reading."""
import dataclasses, hashlib, json, os, re, subprocess, tempfile
from pathlib import Path
import numpy as np, soundfile as sf, torch, parselmouth as pm
from huggingface_hub import snapshot_download
from qwen_tts import Qwen3TTSModel
from transformers import WhisperProcessor, WhisperForConditionalGeneration
from scipy.signal import resample_poly

lab=Path('public/voice-lab')
batch='P04-R14-ASH-HORIZON'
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

r13=lab/'p04-r13-ash-return'
report=read(r13/'report.json')
anchor=report[0]
refdata=read(r13/'manifest.json')
assert refdata['selected'][0]['guide']==prev2['selected'][-1]['guide']==tail['id']
assert anchor['text']==texts[3] and anchor['id']=='ash.return.pickup'
for path in anchor['files'].values():assert digest(lab/path)==refdata['sha256'][path]
# Keep the reference used at the end of Act III and in R13. The airport is
# still bright. Weigh the smallness of the cause, then name the consequences.
# Let 'another' exhaust the thought; let 'protection' fall without irony.
choices=[
 ['It began... with a dispute over an air route.', 'It began with a dispute... over an air route.', texts[0]],
 ['Then came the sanctions… the blockades.', 'Then came the sanctions. The blockades.', 'Then came the sanctions... The blockades.'],
 ['And one military operation after another... all in the name of protection.', 'And one military operation after ANOTHER… all in the name of protection.', texts[2]]]
targets=[2.98,3.04,4.98]
groups=[];trials=[]
with torch.inference_mode():
    for j,cues in enumerate(choices):
        candidates=[]
        for i in range(6):
            cue=cues[i%3]
            assert key(cue)==key(texts[j])
            seed=26140111+20*j+i
            torch.manual_seed(seed)
            audio,rate=model.generate_voice_clone(text=cue,language='English',voice_clone_prompt=[prompts[0]],max_new_tokens=105)
            w=np.asarray(audio[0],dtype=np.float32).reshape(-1)
            if rate!=sr or not np.isfinite(w).all() or not 1.55<len(w)/sr<8:continue
            act=active(w)
            if len(act)<75:continue
            w=np.pad(w,(2400,4800))[(act[0]+4)*240:(act[-1]+27)*240].copy()
            w[:240]*=np.linspace(1e-4,1,240)
            w[-480:]*=np.linspace(1,0,480)
            transcript=hear(w)
            if key(transcript)!=key(texts[j]):transcript=hear(np.pad(w,(6000,6000)))
            if key(transcript)!=key(texts[j]):
                print('Reject words',seed,transcript,flush=True);continue
            match=cosine(embed(w),ref_vec)
            hz=f0(w);entry=f0(w[:sr]);end=f0(w[-sr:])
            dur=len(w)/sr;gaps=rests(w)
            if match<.972 or not 92<hz<146 or not 77<entry<179 or dur>targets[j]+.48:
                print('Reject take',seed,match,hz,dur,flush=True);continue
            turn=any(.26<(a+b)*120/len(w)<.69 and 26<b-a<119 for a,b in gaps)
            score=10*match-.009*abs(hz-[121,117,114][j])-.20*abs(dur-targets[j])+.14*(turn and j>0)+.09*(79<end<entry-6)+.12*(85<end<115 and j==2)
            stat=dict(seed=seed,guide=tail['id'],cue=cue,asr=transcript,match=match,hz=hz,entry=entry,ending=end,seconds=dur,rests=gaps,score=score)
            print('Take',stat,flush=True)
            trials.append(stat);candidates.append((w,stat))
            if len(candidates)>=2 and (j==0 or any(t['rests'] for _,t in candidates)):break
            if len(candidates)>=3:break
        assert candidates,j
        groups.append(candidates)
from itertools import product
def rank(option):
    jumps=[abs(option[j][1]['hz']-option[j-1][1]['hz']) for j in (1,2)]
    return sum(x['score'] for w,x in option)-.018*sum(max(0,v-12) for v in jumps)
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
    return dict(id=key,role='pilot',phase='narration',voice='B2',voiceLabel='成熟 Ash · B',style=title,scene='ash.horizon',sceneLabel=title,
                eventId='ash.horizon',text=script,files={},encoded_seconds={},seconds=duration,maxSeconds=65,source_revision=batch.lower(),reviewable=review)

# Absolute P6 clock. Hold the horizon flash in the existing breath after 'night'.
picture=[75.24,78.72,82.35,88.20]
starts=[round(t-picture[0],3) for t in picture]
offset=round(picture[0]-48.36,3)
duration=round(starts[-1]+anchor['seconds'],3)
full=take('ash.horizon.act4','第四幕 · 裂痕',' '.join(lines),duration,True)
bridge=take('ash.horizon.bridge','第三幕 → 第四幕',second['text']+' / '+full['text'],offset+duration,False)
bridge['secondStart']=offset
control=dict(second,reviewable=False,style='第三幕 · 已选版')
pickup=dict(anchor,reviewable=False,style='第四幕 · 声线确认样')
for path in anchor['files'].values():hashes[path]=digest(lab/path)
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
            assert pos+len(rendered)<round(starts[j+1]*sr)
            a=active(rendered)
            level=np.sqrt(np.mean(rendered[a[0]*240:(a[-1]+1)*240]**2))
            wav[pos:pos+len(rendered)]=rendered*([.101,.103,.099][j]/level)
        end=pcm(lab/anchor['files'][mode])
        wav[round(sr*starts[-1]):]=end
        dry=encode(full,wav,mode,'anull')
        assert np.corrcoef(dry[-len(end):],end)[0,1]>.99
        pos=round(sr*offset)
        pair=encode(bridge,np.concatenate([left,np.zeros(pos-len(left),np.float32),dry]),mode,'anull')
        assert min(np.corrcoef(left,pair[:len(left)])[0,1],np.corrcoef(dry,pair[pos:])[0,1])>.98
write(root/'report.json',[full,bridge,control,pickup])
write(root/'manifest.json',dict(revision=batch,reference=second['id'],models=meta['models'],lines=lines,selected=selected,picture=picture,ending=anchor["id"],trials=trials,starts=starts,secondStart=offset,measured=levels,sha256=hashes,status='Voice Lab only'))
catalog=read(lab/'catalog.json')
catalog['versions'].append(dict(id=batch,label='PV · Ash · 第四幕 · P6 声画版',run=int(os.environ['GITHUB_RUN_ID']),report=batch.lower()+'/report.json',items=[full],comparisons=[bridge,control,pickup]))
catalog['latest']=batch
write(lab/'catalog.json',catalog)
