"""Ash B2-B: Act I, The Sky. Retain the preferred R4 reading. Published drafts remain immutable."""
import dataclasses, hashlib, json, os, re, subprocess, tempfile
from pathlib import Path
import numpy as np, soundfile as sf, torch, parselmouth as pm
from huggingface_hub import snapshot_download
from qwen_tts import Qwen3TTSModel
from transformers import WhisperProcessor, WhisperForConditionalGeneration
from scipy.signal import resample_poly

lab=Path('public/voice-lab')
batch='P04-R6-ASH-FLIGHT'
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
# Generate acting references only. Neither guide is ever played to the listener.
import gc
instructions={
 'lift':("Young adult American man in his mid twenties, conversational, close microphone. A pilot remembering the first time he saw the horizon. Start with quiet nostalgia. Halfway through CAN YOU IMAGINE HOW HIGH HE COULD GO? His eyes light up, a little boyish excitement slips through. Float the vowel on HIGHER and let FARTHER open even wider with a smile. Then gently settle into a private memory. Unhurried, clear. No announcer voice, no shouting.",
         "I could climb higher... and go so much farther... all the way to the sea."),
 'wonder':("American male pilot in his mid twenties, speaking intimately to a friend. Remember a childhood dream so beautiful it takes your breath away. Speak slowly. A tender half-smile in the middle, lingering and gently rising on the long vowel of FAR, suspended in quiet wonder. The last few words are soft, close, and a little wistful. Natural clear speech. No whisper or theatrical projection.",
           "I used to wonder how high... how far I could go... before I had to turn back.")
}
revs=read(lab/'p04-r1-ash/manifest.json')['models']
design_id=next(k for k in revs if 'VoiceDesign' in k)
design=Qwen3TTSModel.from_pretrained(snapshot_download(design_id,revision=revs[design_id]),device_map='cpu',dtype=torch.float32,attn_implementation='sdpa')
guide_audio,guide_log={},{}
with torch.inference_mode():
    for j,(key,(direction,guide_text)) in enumerate(instructions.items()):
        for n in range(2):
            seed=26126701+10*j+n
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
r4=lab/'p04-r4-ash-b2'
first=next(x for x in read(r4/'report.json') if x['id']=='ash.r4.b')
prev=read(r4/'manifest.json')
for path in first['files'].values():
    assert digest(lab/path)==prev['sha256'][path]
lines=read(Path('public/campaign-pv-data.json'))['acts'][0]['english']['voice'][0]['lines']
assert len(lines)==5 and first['text']==' '.join(lines[:2])
script=' '.join(lines[2:])
anchor=pcm(lab/first['files']['clean'])
ref_vec=embed(anchor)
source=dataclasses.replace(prompt(anchor,first['text']),ref_spk_embedding=speaker)
# Identify rests only between words. Leave every voiced sample at its recorded speed.
def rests(w):
    a=active(w)
    return [(int(u+1),int(v)) for u,v in zip(a,a[1:]) if v-u>=11]
def shape(w,k):
    gaps=rests(w)
    options=[]
    for a,b in gaps:
        for c,d in gaps:
            if 115<a<390 and 38<c-b<180 and 114<len(w)/240-d<370:
                options.append((b-a+d-c-.15*abs(c-b-78),a,b,c,d))
    if not options:return w,[],0.
    _,a,b,c,d=max(options)
    # Check that the pauses are actually after the two occurrences of "enough".
    middle=hear(np.pad(w[(a+b)*120:(c+d)*120],(4800,4800)))
    if normal(middle)!='farenough':return w,[],0.
    hold,breath=(86,32) if k=='lift' else (102,53)
    for start,end,target in [(c,d,hold),(a,b,breath)]:
        if end-start>=target:continue
        m=(start+end)*120
        n=(target-end+start)*240
        w=np.concatenate([w[:m],np.zeros(n,dtype=np.float32),w[m:]])
        w[m-120:m]*=np.linspace(1,0,120)
        w[m+n:m+n+120]*=np.linspace(0,1,120)
    return w,[a/100,(a+max(breath,b-a))/100,(c+max(0,breath-b+a)+max(hold,d-c))/100],1.
def upper(w):
    h=pm.Sound(w,sampling_frequency=sr).to_pitch(time_step=.01,pitch_floor=73,pitch_ceiling=355).selected_array['frequency']
    return float(np.percentile(h[h>0],80)) if np.any(h>0) else 0.
def perform(k,j):
    # The two impressions have the same B2 identity. The reference acts out the subtext.
    acting=dataclasses.replace(prompt(guide_audio[k],instructions[k][1]),ref_spk_embedding=speaker)
    cues=[
     'I thought that if I flew high enough... far enough... I could go anywhere in the world.',
     'I thought that if I flew HIGH enough... FAR enough... I could go anywhere in the world.',
     'I thought that if I flew high enough — far enough… I could go anywhere in the world.',
     'I thought that if I flew high enough... Far enough... I could go anywhere in the world.',
     script,
     'I thought that if I flew high enough... far enough. I could go anywhere in the world.'
    ]
    trials=[]
    for i,txt in enumerate(cues):
        assert normal(txt)==normal(script)
        seed=26126801+j*100+i
        torch.manual_seed(seed)
        audio,rate=model.generate_voice_clone(text=txt,language='English',voice_clone_prompt=[acting if i<5 else source],max_new_tokens=138)
        w=np.asarray(audio[0],dtype=np.float32).reshape(-1)
        if rate!=sr or not 3.3<len(w)/sr<10 or not np.isfinite(w).all():continue
        a=active(w)
        if len(a)<100:continue
        w=np.pad(w,(2400,4800))[(a[0]+4)*240:(a[-1]+27)*240].copy()
        w[:240]*=np.linspace(1e-4,1,240)
        w[-480:]*=np.linspace(1,0,480)
        w,marks,phrasing=shape(w,k)
        if len(w)/sr>8.60:continue
        transcript=hear(w)
        if normal(transcript)!=normal(script):
            print('Rejected',seed,transcript,flush=True)
            continue
        hz=f0(w)
        voice=embed(w)
        like=cosine(voice,ref_vec)
        family=cosine(voice,identity)
        end=f0(w[-30000:])
        onset=f0(w[:24000])
        if like<.84 or family<.85:continue
        score=1.8*like+family-.002*abs(onset-139)-.002*abs(hz-137)-.045*abs(len(w)/sr-6.8)+.06*int(end<hz)
        extra={}
        if marks:
            u,v,z=marks
            last=max([d for c,d in rests(w) if abs(d/100-z)<.07],default=round(z*100))
            stop=next((c for c,d in rests(w) if d==last),last-80)
            far=w[round(v*sr):stop*240]
            high=w[round(max(.3,u-.70)*sr):round(u*sr)]
            if len(far)>sr*.3:
                held=len(far)/sr
                fp=upper(far)
                hp=upper(high)
                extra=dict(far_duration=held,far_hz=f0(far),far_upper=fp,high_upper=hp)
                score+=.24+.11*min(1.,max(0.,(held-.47)/.40))+.03*int(hp>onset+8)
                score-=.09*max(0.,held-1.4)
                if k=='lift':score+=.13*np.clip((fp-135)/44,0,1)+.06*int(fp>hp)
                else:score+=.11*np.clip((held-.5)/.52,0,1)+.04*int(fp>145 and end<125)
        stat=dict(seed=seed,cue=txt,guide=k if i<5 else first['id'],asr=transcript,seconds=len(w)/sr,hz=hz,entry=onset,ending=end,
                  match=like,b2=family,marks=marks,rests=rests(w),score=float(score),**extra)
        print('Take',k,stat,flush=True)
        trials.append((score,w,stat))
        if len(trials)>=2 and any(t[2].get('far_duration',0)>.60 and t[2]['match']>.91 and t[2]['seconds']>5.25 for t in trials):break
        if len(trials)>=3 and any(t[2]['marks'] for t in trials):break
        if len(trials)>=4:break
    assert trials,k
    _,w,pick=max(trials,key=lambda t:t[0])
    print('Selected',k,pick,flush=True)
    return w,dict(selected=pick,trials=[t[2] for t in trials])

takes,details={},{}
with torch.inference_mode():
    for j,key in enumerate(instructions):
        takes[key],details[key]=perform(key,j)
def meter(p):
    s=subprocess.run(['ffmpeg','-hide_banner','-nostats','-i',p,'-af','loudnorm=I=-18:TP=-2:LRA=9:print_format=json','-f','null','-'],capture_output=True,text=True,check=True).stderr
    m=json.JSONDecoder().raw_decode(s[s.rindex('{'):])[0]
    return float(m['input_i']),float(m['input_tp'])
def take(k,title,text,seconds,review):
    return dict(first,id='ash.r6.'+k,scene='ash.sky',eventId='ash.sky',sceneLabel=title,voiceLabel='B2-B',style=title,
                files={},encoded_seconds={},seconds=seconds,maxSeconds=15,source_revision=batch.lower(),reviewable=review,text=text)
r5=lab/'p04-r5-ash-sky'
prior=read(r5/'report.json')
before=[dict(t,reviewable=False,style='上一版',sceneLabel='上一版') for t in prior if t['id'] in ('ash.sky.act1','ash.sky.flight')]
assert len(before)==2
items,controls=[],[]
hashes={}
for row in before:
    for path in row['files'].values():
        hashes[path]=digest(lab/path)
        assert hashes[path]==read(r5/'manifest.json')['sha256'][path]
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
for k,title in [('lift','A · 渐渐雀跃'),('wonder','B · 轻声向往')]:
    continuation=takes[k]
    second=take(k+'.part',title,script,len(continuation)/sr,False)
    full=take(k,title,' '.join(lines),5+len(continuation)/sr,True)
    full['secondStart']=5.
    items.append(full)
    controls.append(second)
    with tempfile.TemporaryDirectory() as tmp:
        src=Path(tmp)/'take.wav'
        sf.write(src,continuation,sr,subtype='FLOAT')
        for mode in ('clean','radio'):
            chain='highpass=f=65' if mode=='clean' else 'highpass=f=300,lowpass=f=3400,acompressor=threshold=0.12:ratio=3'
            prepared=Path(tmp)/'prepared.wav'
            ff('-i',src,'-af',chain,'-c:a','pcm_f32le',prepared)
            dry=root/(second['id']+'-'+mode+'.mp3')
            previous=lab/first['files'][mode]
            target=meter(previous)[0]
            gain=target-meter(prepared)[0]+.45
            for i in range(3):
                flt=f'volume={gain}dB,aresample=96000,alimiter=limit=0.74:attack=4:release=65:level=false:latency=true,aresample=24000'
                ff('-i',prepared,'-af',flt,'-ar',sr,'-ac',1,'-b:a','192k',dry)
                loud,peak=meter(dry)
                if abs(loud-target)<.20 and peak<=-1.4:break
                gain+=min(target-loud,-1.6-peak)
            register(second,mode,dry)
            left=pcm(previous)
            right=pcm(dry)
            assert len(left)<5*sr
            whole=np.concatenate([left,np.zeros(5*sr-len(left),np.float32),right])
            path=Path(tmp)/'whole.wav'
            sf.write(path,whole,sr,subtype='FLOAT')
            final=root/(full['id']+'-'+mode+'.mp3')
            ff('-i',path,'-ar',sr,'-ac',1,'-b:a','192k',final)
            register(full,mode,final)
            decoded=pcm(final)
            assert np.corrcoef(decoded[:len(left)],left)[0,1]>.98
            assert np.corrcoef(decoded[5*sr:],right)[0,1]>.98
rows=items+controls+before
assert len(hashes)==12 and len(set(hashes.values()))==12
write(root/'report.json',rows)
write(root/'manifest.json',dict(revision=batch,source='P04-R5-ASH-SKY',reference=first['id'],models={**meta['models'],design_id:revs[design_id]},
    conditioning='R2 B2. Both versions retain the R4 B2-B opening. Only the last thought is performed again.',lines=lines,
    guides=guide_log,continuations=details,second_start=5.,measured=levels,sha256=hashes,status='Listening masters for review only'))
catalog=read(lab/'catalog.json')
catalog['versions'].append(dict(id=batch,label='PV · B2-B · 少年的憧憬',run=int(os.environ['GITHUB_RUN_ID']),
    report=batch.lower()+'/report.json',items=items,comparisons=controls+before))
catalog['latest']=batch
write(lab/'catalog.json',catalog)
