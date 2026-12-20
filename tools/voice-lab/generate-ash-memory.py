"""Act II. New draft with the approved B2 voice and the complete B recording as guide."""
import dataclasses, hashlib, json, os, re, subprocess, tempfile
from pathlib import Path
import numpy as np, soundfile as sf, torch, parselmouth as pm
from huggingface_hub import snapshot_download
from qwen_tts import Qwen3TTSModel
from transformers import WhisperProcessor, WhisperForConditionalGeneration
from scipy.signal import resample_poly

lab=Path('public/voice-lab')
batch='P04-R9-ASH-MEMORY'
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
# Performance guide only. The speaker is always fixed to B2.
import gc
# Recreate the selected R6 B acting reference exactly.
wonder=read(lab/'p04-r6-ash-flight/manifest.json')['guides']['wonder']
instructions={'wonder':(wonder['direction'],wonder['text'])}
revs=read(lab/'p04-r1-ash/manifest.json')['models']
design_id=next(k for k in revs if 'VoiceDesign' in k)
design=Qwen3TTSModel.from_pretrained(snapshot_download(design_id,revision=revs[design_id]),device_map='cpu',dtype=torch.float32,attn_implementation='sdpa')
guide_audio,guide_log={},{}
with torch.inference_mode():
    for j,(key,(direction,guide_text)) in enumerate(instructions.items()):
        for n in range(2):
            seed=wonder['seed']+n
            torch.manual_seed(seed)
            wav,rate=design.generate_voice_design(text=guide_text,language='English',instruct=direction,max_new_tokens=130)
            x=np.asarray(wav[0],dtype=np.float32).reshape(-1)
            if rate==24000 and 2.5<len(x)/rate<10 and np.isfinite(x).all() and f0(x):break
        else:raise ValueError(key)
        guide_audio[key]=x
        guide_log[key]=dict(seed=seed,text=guide_text,direction=direction,hz=f0(x),pcm_sha256=hashlib.sha256(x.tobytes()).hexdigest())
        print('Guide',key,f0(x),flush=True)
del design
gc.collect()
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
r7=lab/'p04-r7-ash-connected'
old_full=read(r7/'report.json')[0]
history=read(r7/'manifest.json')
assert history['lines']==lines and old_full['id']=='ash.connected.act2'
for p in old_full['files'].values():assert digest(lab/p)==history['sha256'][p]
text=' '.join(lines[2:7])
assert text=='Ore and fuel from the East kept the factories of the West running. And the machines they built there changed the way we lived. Across the Inland Sea, the Free Ports kept it all moving.'
prompts.append(dataclasses.replace(prompt(guide_audio['wonder'],wonder['text']),ref_spk_embedding=speaker))
print('R6 guide reproduced:',guide_log['wonder']['pcm_sha256']==wonder['pcm_sha256'],flush=True)
# Three complete sentences. Preserve R7's rests, including between clauses.
# Keep breathing and consonants on either side. Never stretch spoken audio.
old1,old2=history['selected'][1:3]
pauses=[v-u for u,v in old1['rests']]+[round(100*(history['starts'][2]-history['starts'][1]-old1['seconds']))+22]+[v-u for u,v in old2['rests']]
assert pauses==[65,67,47,99,79]
choices=[
 ('Ore and fuel from the EAST... kept the factories of the WEST running.', 'Ore and fuel from the East, kept the factories of the West running.'),
 ('And the MACHINES they built there... changed the way we LIVED.', 'And the machines they built there, changed the way WE lived.'),
 ('Across the Inland SEA... the Free Ports kept it ALL moving.', 'Across the Inland Sea, the Free Ports kept it all moving.')]
texts=[' '.join(lines[2:4]),' '.join(lines[4:6]),lines[6]]
assert ' '.join(texts)==text
chosen=[]; trials=[]; parts=[]
def shape(x):
    f=pm.Sound(x,sampling_frequency=sr).to_pitch(time_step=.01,pitch_floor=73,pitch_ceiling=355).selected_array['frequency']
    return [round(float(k),2) for k in np.percentile(f[f>0],[15,50,85])] if (f>0).sum()>5 else [0]*3
with torch.inference_mode():
    for j,(emphasis,quiet) in enumerate(choices):
        candidates=[]
        for i,(idx,cue) in enumerate([(2,emphasis),(1,quiet),(1,emphasis),(2,quiet),(0,emphasis),(0,quiet),(1,quiet),(0,quiet)]):
            assert equivalent(cue)==equivalent(texts[j])
            seed=26129101+20*j+i
            torch.manual_seed(seed)
            audio,rate=model.generate_voice_clone(text=cue,language='English',voice_clone_prompt=[prompts[idx]],max_new_tokens=115)
            w=np.asarray(audio[0],dtype=np.float32).reshape(-1)
            if rate!=sr or not np.isfinite(w).all() or not 2.3<len(w)/sr<6.25:continue
            a=active(w)
            if len(a)<75:continue
            w=np.pad(w,(2400,4800))[(a[0]+4)*240:(a[-1]+27)*240].copy()
            w[:240]*=np.linspace(1e-4,1,240)
            w[-480:]*=np.linspace(1,0,480)
            gaps=[(u,v) for u,v in rests(w) if v-u>=17 and .24<u*240/len(w)<.70]
            if not gaps:continue
            u,v=max(gaps,key=lambda z:z[1]-z[0])
            if not .83<u/100<2.52 or not .98<len(w)/sr-v/100<2.75:continue
            # R7's internal pauses are part of the performance brief.
            gap=pauses[2*j]
            if gap>=v-u:
                c=(u+v)*120
                w=np.concatenate([w[:c],np.zeros((gap-v+u)*240,np.float32),w[c:]])
            else:
                c=(u+gap//2)*240
                w=np.concatenate([w[:c],w[c+(v-u-gap)*240:]])
            v=u+gap
            transcript=hear(w)
            if equivalent(transcript)!=equivalent(texts[j]):
                transcript=hear(np.pad(w,(5600,8200)))
                if equivalent(transcript)!=equivalent(texts[j]):
                    print('Reject words',seed,transcript,flush=True)
                    continue
            spk=embed(w)
            match=cosine(spk,ref_vec)
            hz=f0(w)
            tone=[shape(w[:u*240]),shape(w[v*240:])]
            if match<.94 or not 97<hz<151 or max(t[1] for t in tone)>165 or min(t[1] for t in tone)<85:
                print('Reject voice',seed,match,hz,tone,flush=True)
                continue
            # A glimmer of wonder on the machines, softer on lived, back to quiet warmth at the port.
            target=[(128,122),(137,118),(128,120)][j]
            dur=len(w)/sr
            aim=[3.97,3.09,3.96][j]
            score=5*match-.005*sum(abs(t[1]-h) for t,h in zip(tone,target))-.16*abs(dur-aim)+.002*sum(min(55,t[2]-t[0]) for t in tone)-.12*sum(y-x>25 and x!=u for x,y in rests(w))
            stat=dict(seed=seed,guide=[first['id'],tail['id'],'wonder'][idx],cue=cue,asr=transcript,match=match,hz=hz,tone=tone,seconds=dur,rests=rests(w),split=[u,v],score=score)
            trials.append(stat)
            print('Take',stat,flush=True)
            candidates.append((w,stat))
            if len(candidates)>=2 and any(abs(s['seconds']-aim)<.43 and s['match']>.959 and abs(s['hz']-124)<14 for _,s in candidates):break
            if len(candidates)>=4:break
        assert candidates,j
        w,stat=max(candidates,key=lambda t:t[1]['score'])
        parts.append(w)
        chosen.append(stat)
        print('Selected',stat,flush=True)
# Match sentence levels without changing the inflections within each take.
starts=[]; segments=[]
for j,w in enumerate(parts):
    if j:segments.append(np.zeros(240*(pauses[j*2-1]-22),np.float32))
    starts.append(sum(map(len,segments))/sr)
    mask=active(w)
    strength=np.sqrt(np.mean(w[mask[0]*240:(mask[-1]+1)*240]**2))
    segments.append(w*(.09/strength))
wave=np.concatenate(segments)
print('Timing',starts,len(wave)/sr,flush=True)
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
    return dict(id=key,role='pilot',phase='narration',voice='B2',voiceLabel='成熟 Ash · B',style=title,scene='ash.connected',sceneLabel=title,
                eventId='ash.connected',text=script,files={},encoded_seconds={},seconds=duration,maxSeconds=45,source_revision=batch.lower(),reviewable=review)
start=round(history['starts'][1]*sr)
out=round(history['starts'][3]*sr)
old_end=round((history['starts'][2]+history['selected'][2]['seconds'])*sr)
tail_at=start+len(wave)+out-old_end
seconds=(tail_at+round(old_full['seconds']*sr)-out)/sr
assert seconds<24.88
full=take('ash.memory.act2','第二幕 · 回忆版',' '.join(lines),seconds,True)
pair=take('ash.memory.bridge','第一幕 → 第二幕',first['text']+' / '+full['text'],14+seconds,False)
pair['secondStart']=14
part=take('ash.memory.middle','中段 · 新版',text,len(wave)/sr,False)
former=take('ash.memory.previous','中段 · 初版',text,(old_end-start)/sr,False)
control=dict(old_full,reviewable=False,style='第二幕 · 初版')
with tempfile.TemporaryDirectory() as tmp:
    tmp=Path(tmp)
    def encode(row,x,mode):
        src=tmp/'joined.wav'
        sf.write(src,x,sr,subtype='FLOAT')
        dst=root/(row['id']+'-'+mode+'.mp3')
        ff('-i',src,'-ar',sr,'-ac',1,'-b:a','192k',dst)
        for attempt in range(2):
            level,peak=meter(dst)
            if -19.85<=level<=-18.6 and peak<=-1.4:break
            boost=min(-19.35-level,-1.55-peak)
            x=x*10**(boost/20)
            sf.write(src,x,sr,subtype='FLOAT')
            ff('-i',src,'-ar',sr,'-ac',1,'-b:a','192k',dst)
        register(row,mode,dst)
        return pcm(dst)
    for mode in ('clean','radio'):
        previous=lab/control['files'][mode]
        hashes[control['files'][mode]]=digest(previous)
        old_audio=pcm(previous)
        encode(former,old_audio[start:old_end],mode)
        chain='highpass=f=65' if mode=='clean' else 'highpass=f=300,lowpass=f=3400,acompressor=threshold=0.12:ratio=3'
        src=tmp/'input.wav'
        sf.write(src,wave,sr,subtype='FLOAT')
        prepared=tmp/'prepared.wav'
        ff('-i',src,'-af',chain,'-c:a','pcm_f32le',prepared)
        target=meter(previous)[0]
        gain=target-meter(prepared)[0]+.35
        dry=root/(part['id']+'-'+mode+'.mp3')
        for i in range(3):
            flt=f'volume={gain}dB,aresample=96000,alimiter=limit=0.73:attack=4:release=65:level=false:latency=true,aresample=24000'
            ff('-i',prepared,'-af',flt,'-ar',sr,'-ac',1,'-b:a','192k',dry)
            loud,peak=meter(dry)
            if abs(loud-target)<.22 and peak<=-1.4:break
            gain+=min(target-loud,-1.6-peak)
        register(part,mode,dry)
        mid=pcm(dry)
        assert len(mid)==len(wave)
        joined=encode(full,np.concatenate([old_audio[:start],mid,np.zeros(tail_at-start-len(mid),np.float32),old_audio[out:]]),mode)
        assert np.corrcoef(joined[:start],old_audio[:start])[0,1]>.98
        assert np.corrcoef(joined[tail_at:],old_audio[out:])[0,1]>.98
        left=pcm(lab/first['files'][mode])
        both=encode(pair,np.concatenate([left,np.zeros(14*sr-len(left),np.float32),joined]),mode)
        assert np.corrcoef(both[14*sr:],joined)[0,1]>.98
write(root/'report.json',[full,pair,part,former,control])
write(root/'manifest.json',dict(revision=batch,source=history['revision'],reference=first['id'],models={**meta['models'],design_id:revs[design_id]},lines=lines,
    guide=guide_log,selected=chosen,trials=trials,starts=starts,pauses=pauses,middleStart=start/sr,originalTail=out/sr,tailStart=tail_at/sr,measured=levels,sha256=hashes,status='Voice Lab only'))
catalog=read(lab/'catalog.json')
catalog['versions'].append(dict(id=batch,label='PV · Ash · 第二幕 · 回忆版与初版',run=int(os.environ['GITHUB_RUN_ID']),report=batch.lower()+'/report.json',items=[full],comparisons=[pair,part,former,control]))
catalog['latest']=batch
write(lab/'catalog.json',catalog)
