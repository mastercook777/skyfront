"""Ash B2 restrained opening performances and listening masters. Published drafts remain immutable."""
import dataclasses, hashlib, json, os, re, subprocess, tempfile
from pathlib import Path
import numpy as np, soundfile as sf, torch, parselmouth as pm
from huggingface_hub import snapshot_download
from qwen_tts import Qwen3TTSModel
from transformers import WhisperProcessor, WhisperForConditionalGeneration
from scipy.signal import resample_poly

lab=Path('public/voice-lab')
batch='P04-R4-ASH-B2'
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
    ids=asr.generate(input_features=x,max_new_tokens=60,num_beams=3,do_sample=False)
    return proc.batch_decode(ids,skip_special_tokens=True)[0].strip()
# Acting guides are synthetic. They supply phrasing only. All outputs share the B2 embedding.
import gc
specs={
 'a':('平静自述',.94,130,4.32,'You are alone on a quiet morning. A memory just occurred to you. Say it almost to yourself in an even, matter-of-fact voice. Low-key, connected, no smile. Take a small pause and keep going without lifting your voice.'),
 'b':('克制的怀念',1.,140,4.55,'A very private recollection. Start plainly. Let a trace of affection for what you once believed emerge only in the second phrase, followed by a gentle, slightly wistful downward ending. Hold back the smile.'),
 'c':('战后的沉默',1.13,119,4.95,'Years after the war, an old memory returns. Quiet, contained, low middle register, unhurried and a little tired. Allow a longer silence between thoughts. A soft but clearly articulated last word. No anguish or gravel.')
}
base_dir="Male pilot in his mid twenties. Natural general American English. Very close conversational speaking voice, clear and restrained, addressing one listener. No dramatic emphasis, announcing, whispering or stage delivery. "
guide_text="Back then... I thought we had all the time in the world."
models=read(lab/'p04-r1-ash/manifest.json')['models']
design_id=next(k for k in models if 'VoiceDesign' in k)
design=Qwen3TTSModel.from_pretrained(snapshot_download(design_id,revision=models[design_id]),device_map='cpu',dtype=torch.float32,attn_implementation='sdpa')
actor,notes={},{}
with torch.inference_mode():
    for index,(k,(_,_,_,_,direction)) in enumerate(specs.items()):
        if k!='b':continue
        for n in range(2):
            seed=26125005+index*10+n
            torch.manual_seed(seed)
            wav,sr=design.generate_voice_design(text=guide_text,language='English',instruct=base_dir+direction,max_new_tokens=130)
            x=np.asarray(wav[0],dtype=np.float32).reshape(-1)
            if sr==24000 and 2.2<len(x)/sr<8.5 and np.isfinite(x).all() and f0(x):break
        else: raise ValueError(k)
        actor[k]=x
        notes[k]=dict(seed=seed,instruct=base_dir+direction,hz=f0(x),pcm_sha256=hashlib.sha256(x.tobytes()).hexdigest())
        print('Guide',k,f0(x),flush=True)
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
script=byid['sky.b2']['text']
expected=byid['line.b2']['text']
def spread(w):
    f=pm.Sound(w,sampling_frequency=24000).to_pitch(time_step=.01,pitch_floor=73,pitch_ceiling=355).selected_array['frequency']
    f=f[f>0]
    return float(12*np.log2(np.percentile(f,85)/np.percentile(f,15))) if len(f)>5 else 20.
def audition(k,index):
    label,gap_seconds,target,length,_=specs[k]
    g=prompt(actor['b'],guide_text)
    reference={'a':'wings.b2','b':'wings.b2','c':'morning.b2'}[k]
    backup=prompt(old(reference),byid[reference]['text'])
    choices=[]
    # Reproduce the shortlisted seeds from the full performance search.
    # A uses the most even first phrase. B allows more movement on the same guide.
    # C is guided by the quiet ending of the B2 seventh act.
    shortlist={'a':[(26125316,'b'),(26125215,'wings.b2'),(26125214,'wings.b2')],
               'b':[(26125312,'b'),(26125317,'wings.b2'),(26125314,'wings.b2')],
               'c':[(26125414,'morning.b2'),(26125415,'morning.b2'),(26125416,'morning.b2')]}
    for seed,guide in shortlist[k]:
        i=(seed-26125210)%100
        source=dataclasses.replace(g if guide=='b' else backup,ref_spk_embedding=speaker)
        torch.manual_seed(seed)
        cue=['When I was a boy... ','When I was a boy… ','When I was a boy. ','When I was a boy — '][i%4]+expected
        waves,sr=model.generate_voice_clone(text=cue,language='English',voice_clone_prompt=[source],max_new_tokens=105)
        w=np.asarray(waves[0],dtype=np.float32).reshape(-1)
        if sr!=24000 or not np.isfinite(w).all() or not 2.7<len(w)/sr<6.4:continue
        a=active(w)
        gaps=[(int(v-u-1),int(u+1),int(v)) for u,v in zip(a,a[1:]) if .64<(u-a[0])*.01<1.80 and (a[-1]-v)>155 and v-u>=12]
        if not gaps:continue
        gap,l,r=max(gaps)
        head=w[max(0,(a[0]-6)*240):l*240]
        tail=w[r*240:(a[-1]+11)*240]
        # One continuous synthesis. Edit only the quiet interior of the pause.
        n=(round(gap_seconds*100)-gap)*240
        mid=(l+r)*120
        p=mid+min(0,n//2)
        q=mid-min(0,n//2)
        if n>0:
            p=int(p-480+np.argmin(np.abs(w[p-480:p+480])))
            q=p
        out=np.concatenate([w[:p],np.zeros(max(0,n),dtype=np.float32),w[q:]])
        out[p-96:p]*=np.linspace(1,0,96)
        j=p+max(0,n)
        out[j:j+96]*=np.linspace(0,1,96)
        out=np.pad(out,(2400,3600))[(a[0]+4)*240:(a[-1]+21)*240+n].copy()
        out[:240]*=np.linspace(0,1,240)
        out[-480:]*=np.linspace(1,0,480)
        hz1,hz2=f0(head),f0(tail)
        if not hz1 or not hz2 or len(out)/sr>5.58:continue
        transcript=hear(out)
        if normal(transcript)!=normal(script):
            print('Rejected',seed,transcript,flush=True)
            continue
        left,right=embed(head),embed(tail)
        sim=cosine(left,right)
        like=cosine(embed(out),identity)
        delta=abs(12*np.log2(hz2/hz1))
        width=spread(head)
        if delta>4 or hz1>164 or hz1<92 or like<.85:continue
        score=2*like+.65*sim-.04*delta-.005*abs(hz2-target)-.008*abs(hz1-target)-.13*abs(len(out)/sr-length)-.018*max(0,width-6)
        if guide=='b':score+=.065
        data=dict(seed=seed,guide=guide,script=cue,asr=transcript,hz=[hz1,hz2],range_st=width,delta_semitones=delta,phrase_similarity=sim,identity=like,seconds=len(out)/sr,natural_gap=gap*.01,score=score)
        print('Candidate',k,data,flush=True)
        choices.append((score,out,data))
        break
    assert choices,k
    _,out,pick=max(choices,key=lambda x:x[0])
    print('Selected',k,pick,flush=True)
    return out,dict(selected=pick,trials=[c[-1] for c in choices])
revised,pickups={},{}
with torch.inference_mode():
    for j,k in enumerate(specs):
        revised[k],pickups[k]=audition(k,j)
def slate(k,label):
    row=dict(byid['sky.b2'])
    row.update(id='ash.r4.'+k,voice='B2',voiceLabel='B2-'+k.upper(),style=label,scene='ash.r4.sky',eventId='ash.r4.sky',sceneLabel='第一幕 · '+label,reviewable=True,
               files={},encoded_seconds={})
    return row
r3=lab/'p04-r3-ash-b2'
previous=next(x for x in read(r3/'report.json') if x['id']=='ash.b2.one')
for path in previous['files'].values():assert digest(lab/path)==read(r3/'manifest.json')['sha256'][path]
assert previous['text']==script
previous.update(reviewable=False,style='上一轮连读',sceneLabel='上一轮连读')
byid={k:slate(k,specs[k][0]) for k in specs}
byid['before']=previous
rows=list(byid.values())
def meter(p):
    s=subprocess.run(['ffmpeg','-hide_banner','-nostats','-i',p,'-af','loudnorm=I=-18:TP=-2:LRA=9:print_format=json','-f','null','-'],capture_output=True,text=True,check=True).stderr
    m=json.JSONDecoder().raw_decode(s[s.rindex('{'):])[0]
    return float(m['input_i']),float(m['input_tp'])
hashes={}
measurements={}
with tempfile.TemporaryDirectory() as tmp:
    for key,r in byid.items():
        if key in revised:
            w=revised[key]
            src=Path(tmp)/'source.wav'
            sf.write(src,w,24000,subtype='FLOAT')
            r['seconds']=round(len(w)/24000,3)
            r['source_revision']=batch.lower()
            for mode in ['clean','radio']:
                dst=root/(r['id']+'-'+mode+'.mp3')
                relative=dst.relative_to(lab).as_posix()
                chain='highpass=f=65' if mode=='clean' else 'highpass=f=300,lowpass=f=3400,acompressor=threshold=0.12:ratio=3'
                tmpwav=Path(tmp)/'prepared.wav'
                ff('-i',src,'-af',chain,'-c:a','pcm_f32le',tmpwav)
                loud,peak=meter(tmpwav)
                gain=-18.15-loud
                for i in range(3):
                    flt=f'volume={gain}dB,aresample=96000,alimiter=limit=0.755:attack=4:release=65:level=false:latency=true,aresample=24000'
                    ff('-i',tmpwav,'-af',flt,'-ar',24000,'-ac',1,'-b:a','160k',dst)
                    loud,peak=meter(dst)
                    if abs(loud+18.60)<.30 and peak<=-1:break
                    gain+=min(-18.60-loud,-1.6-peak)
                r['files'][mode]=relative
                r['encoded_seconds'][mode]=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','default=noprint_wrappers=1:nokey=1',dst]))
        for path in r['files'].values():hashes[path]=digest(lab/path)
        loud,peak=meter(lab/r['files']['clean'])
        measurements[key]=dict(lufs=loud,dbtp=peak)
        print('Master',key,loud,peak,flush=True)
        assert -20<=loud<=-16 and peak<=-1,key
# A single mobile audio stream for the three dry performances and its radio preview.
sequence=dict(rows[0],id='ash.r4.abc',style='三版连播',sceneLabel='三版连播',voiceLabel='B2',reviewable=False,
              maxSeconds=21,text=' / '.join([script]*3),files={},encoded_seconds={},starts=[])
for mode in ['clean','radio']:
    parts=[]
    for row in rows[:3]:
        if parts:parts.append(np.zeros(24000,dtype=np.float32))
        if mode=='clean':sequence['starts'].append(sum(map(len,parts))/24000)
        parts.append(pcm(lab/row['files'][mode]))
    dst=root/('ash.r4.abc-'+mode+'.mp3')
    with tempfile.TemporaryDirectory() as tmp:
        src=Path(tmp)/'chain.wav'
        sf.write(src,np.concatenate(parts),24000,subtype='FLOAT')
        ff('-i',src,'-ar',24000,'-ac',1,'-b:a','192k',dst)
    path=dst.relative_to(lab).as_posix()
    sequence['files'][mode]=path
    sequence['seconds']=sum(map(len,parts))/24000
    sequence['encoded_seconds'][mode]=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','default=noprint_wrappers=1:nokey=1',dst]))
    hashes[path]=digest(dst)
rows.append(sequence)
assert len(hashes)==10 and len(set(hashes.values()))==10
write(root/'report.json',rows)
write(root/'manifest.json',dict(revision=batch,source=meta['revision'],models={name:meta['models'][name],asr_id:rev,design_id:models[design_id]},
    speaker='R2 B2 0.68 R06-B + 0.32 R1 B',guides=notes,guide_text=guide_text,pickups=pickups,measured=measurements,
    sha256=hashes,gap_seconds={k:v[1] for k,v in specs.items()},status='Lab audition only'))
catalog=read(lab/'catalog.json')
catalog['versions'].append(dict(id=batch,label='PV · B2 开场 · 三种回忆',run=int(os.environ['GITHUB_RUN_ID']),
    report=batch.lower()+'/report.json',items=[r for r in rows if r['reviewable']],comparisons=[r for r in rows if not r['reviewable']]))
catalog['latest']=batch
write(lab/'catalog.json',catalog)
