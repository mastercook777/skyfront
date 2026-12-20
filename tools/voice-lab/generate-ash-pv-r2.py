"""Ash PV audition R2. Lab-only, all references are Skyfront's synthetic pilot."""
from pathlib import Path
import dataclasses, gc, hashlib, json, os, subprocess, tempfile
import numpy as np
import parselmouth as pm
import soundfile as sf
import torch
from huggingface_hub import snapshot_download
from qwen_tts import Qwen3TTSModel

LAB = Path('public/voice-lab')
BATCH = 'P04-R2-ASH'
folder = BATCH.lower()
OUT = LAB / folder
OUT.mkdir(exist_ok=False)
def read(p): return json.loads(p.read_text())
def write(p,x): p.write_text(json.dumps(x,ensure_ascii=False,indent=2)+'\n')
def sha(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def ff(*args): return subprocess.check_output(['ffmpeg','-v','error','-y',*map(str,args)])
def decode(p): return np.frombuffer(ff('-i',p,'-ar',24000,'-ac',1,'-f','f32le','-'),np.float32).copy()
r1 = read(LAB/'p04-r1-ash/manifest.json')
ref = r1['reference']
assert sha(Path(ref['path'])) == ref['sha256']
originals = [r for r in read(LAB/'p04-r1-ash/report.json') if r['voice']=='B']
assert len(originals)==3
for r in originals:
    name = r['files']['clean']
    assert sha(LAB/name)==r1['sha256'][name]
pilot = next(t for t in read(Path('public/voice-review/p02-r7/playlist.json'))['tracks'] if t['runtimeId']=='pilot.victory')
victory = Path('public/voice-review/p02-r7') / pilot['files']['clean']['path']
assert sha(victory)==pilot['files']['clean']['sha256']
SR=24000
# B is a performance reference, not the age target. Generate new acting guides.
direction = ("Natural general American English. A male pilot in his mid twenties, only a few years out of flight school. "
             "Speak quietly to one old friend. Clear young adult resonance with an adult's poise. "
             "Precise, measured phrasing, quiet conviction and a gentle downward landing. "
             "Keep your feelings very private. No bass announcer, gravel, stage projection or whisper. ")
guide_text = "I remember the light on the wings. We used to fly out there together."
# B share in speaker conditioning, target for take selection (not a pitch transform), duration factor
variants = {
 'B1': ('沉静笃定',.60,140,1.04,26122010,'Keep the calm of a flight leader. A clear relaxed middle register. Take your time. Leave a beat between thoughts.'),
 'B2': ('清朗内敛',.32,162,.94,26122411,'A lighter, clear speaking register with the old spark still there. Conversational and close. Thoughtful, with a small, private smile.'),
 'B3': ('温和追忆',.47,151,1.0,26122422,'Let a little warmth through the composure. A soft onset, a slight smile at the memory, a quiet catch of breath before you carry on. Natural middle register.')
}
text = {'boy':'When I was a boy…', 'line':'I believed there were no borders in the sky.',
        'wings':'We were so young back then.', 'morning':originals[2]['text']}
assert originals[0]['text']==text['boy']+' '+text['line'] and originals[1]['text']==text['wings']
limits={'boy':(.78,1.50,2.85),'line':(1.65,2.98,5.2),'wings':(1.0,2.15,3.65),'morning':(4.3,6.9,10.5)}
torch.set_num_threads(4)
torch.set_num_interop_threads(1)
def load(name):
    return Qwen3TTSModel.from_pretrained(snapshot_download(name,revision=r1['models'][name]),device_map='cpu',dtype=torch.float32,attn_implementation='sdpa')
def f0(w):
    vals=pm.Sound(w,sampling_frequency=SR).to_pitch(time_step=.01,pitch_floor=73,pitch_ceiling=355).selected_array['frequency']
    vals=vals[vals>0]
    return float(np.median(vals)) if vals.size>=7 else 0.
def active(w):
    rms=np.sqrt(np.mean(w[:w.size//240*240].reshape(-1,240)**2,axis=1))
    return np.flatnonzero(rms>max(.0015,.026*float(rms.max())))
def tidy(w):
    a=active(w)
    if not len(a): return None
    # Protect plosives and breath tails. Add a fixed handle on either edge.
    w=np.pad(w,(2400,3600))
    w=w[(a[0]+4)*240:(a[-1]+21)*240].copy()
    w[:240]*=np.linspace(0,1,240)
    w[-480:]*=np.linspace(1,0,480)
    return w

rows,hashes,guides,choices = [],{},{},{}
with tempfile.TemporaryDirectory() as temp, torch.inference_mode():
    tmp=Path(temp)
    design=load(next(k for k in r1['models'] if 'VoiceDesign' in k))
    for key,(label,weight,target,speed,seed,instruction) in variants.items():
        for trial in range(2):
            torch.manual_seed(seed+trial)
            waves,sr=design.generate_voice_design(text=guide_text,language='English',instruct=direction+instruction,max_new_tokens=150)
            w=np.asarray(waves[0]).reshape(-1)
            if sr==SR and np.isfinite(w).all() and 2.8<w.size/SR<10 and f0(w): break
        else: raise ValueError(key)
        path=tmp/(key+'.wav')
        sf.write(path,w,SR)
        guides[key]=dict(instruct=direction+instruction,seed=seed+trial,sha256=sha(path),hz=f0(w),b_weight=weight)
        print('Guide',key,len(w)/SR,f0(w),flush=True)
    del design
    gc.collect()
    model=load(next(k for k in r1['models'] if '1.7B-Base' in k))
    def prompt(w,transcript,only=False):
        return model.create_voice_clone_prompt(ref_audio=(w,SR),ref_text=transcript,x_vector_only_mode=only)[0]
    def unit(t): return t / torch.linalg.vector_norm(t)
    master=prompt(decode(ref['path']),ref['text'],True).ref_spk_embedding
    b=unit(sum(unit(prompt(decode(LAB/r['files']['clean']),r['text'],True).ref_spk_embedding) for r in originals))
    young=prompt(decode(victory),pilot['text'])
    prompts={'Y':dataclasses.replace(young,ref_spk_embedding=master)}
    for k,(_,weight,*_) in variants.items():
        g=prompt(decode(tmp/(k+'.wav')),guide_text)
        emb=unit((1-weight)*unit(master)+weight*b)*torch.linalg.vector_norm(master)
        prompts[k]=dataclasses.replace(g,ref_spk_embedding=emb)
    def cast(key,part,seed,goal,rate):
        lo,dur,hi=limits[part]
        takes=[]
        for trial in range(3):
            torch.manual_seed(seed+trial)
            waves,sr=model.generate_voice_clone(text=text[part],language='English',voice_clone_prompt=[prompts[key]],max_new_tokens=int(hi*13)+12)
            w=np.asarray(waves[0],dtype=np.float32).reshape(-1)
            if sr!=SR or not np.isfinite(w).all() or not lo<w.size/SR<hi: continue
            w=tidy(w)
            if w is None: continue
            hz=f0(w)
            if not hz: continue
            sp=unit(prompt(w,text[part],True).ref_spk_embedding)
            sy=float(torch.dot(sp.flatten(),unit(master).flatten()))
            sb=float(torch.dot(sp.flatten(),b.flatten()))
            a=active(w)
            gap=float(np.max(np.diff(a))-1)*.01
            seconds=w.size/SR
            deviation=abs(hz-goal)
            penalty=abs(np.log(seconds/(dur*rate)))+.014*deviation+.9*max(0,gap-(1.0 if part=='morning' else .42))
            score=sy+.42*sb-.34*penalty
            stats=dict(seed=seed+trial,hz=round(hz,1),duration=round(seconds,3),young=round(sy,4),B=round(sb,4),score=round(score,4))
            print('Take',key,part,stats,flush=True)
            takes.append((score,w,stats))
            if sy>.86 and deviation<21 and penalty<.54: break
            if trial==1 and len(takes)>1: break
        assert takes,(key,part)
        _,chosen,detail=max(takes,key=lambda t:t[0])
        choices[key+'.'+part]=dict(selected=detail,trials=[t[2] for t in takes])
        print('Selected',key,part,detail,flush=True)
        return chosen
    youngline=cast('Y','line',26122500,193,.84)
    tracks={}
    for j,(key,(_,_,target,rate,*_)) in enumerate(variants.items()):
        start=26122600+j*100
        line=cast(key,'line',start,target,rate)
        anchor=.5*target+.5*np.clip(f0(line),target-17,target+17)
        boy=cast(key,'boy',start+10,anchor,rate)
        wings=cast(key,'wings',start+20,anchor,rate)
        morning=cast(key,'morning',start+30,anchor,rate)
        tracks[key]=(boy,line,wings,morning)
    # Level match complete phrases before assembly. Preserve natural within-phrase dynamics.
    def level(w):
        a=active(w)
        rms=np.sqrt(np.mean(w[:len(w)//240*240].reshape(-1,240)[a]**2))
        return w*(.105/rms)
    def join(x,y,gap):
        # tidy() retains 60 ms pre-roll and 100 ms tail.
        return np.concatenate([level(x),np.zeros(round(SR*(gap-.16))),level(y)])
    def save(scene,title,key,label,w,script,review=True):
        event='ash.r2.'+scene
        uid=event+'.'+key.lower()
        src=tmp/'take.wav'
        sf.write(src,w,SR,subtype='FLOAT')
        files,encoded={},{}
        for mode in ('clean','radio'):
            chain='highpass=f=65' if mode=='clean' else 'highpass=f=300,lowpass=f=3400,acompressor=threshold=0.12:ratio=3'
            dst=OUT/(uid+'-'+mode+'.mp3')
            ff('-i',src,'-af',chain+',loudnorm=I=-18:TP=-2:LRA=9','-ar',SR,'-ac',1,'-b:a','128k',dst)
            rel=dst.relative_to(LAB).as_posix()
            files[mode]=rel
            hashes[rel]=sha(dst)
            encoded[mode]=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','default=noprint_wrappers=1:nokey=1',dst]))
        rows.append(dict(id=uid,role='pilot',phase='narration',voice=key,voiceLabel=key,style=label,scene=event,sceneLabel=title,
            eventId=event,text=script,files=files,seconds=round(len(w)/SR,3),encoded_seconds=encoded,maxSeconds=14,source_revision=folder,reviewable=review))
    for k,(boy,line,wings,morning) in tracks.items():
        save('sky','I · 童年',k,variants[k][0],join(boy,line,.78),originals[0]['text'])
    for k,(_,line,wings,morning) in tracks.items():
        save('wings','VI · 战友',k,variants[k][0],wings,text['wings'])
    for k,(_,line,wings,morning) in tracks.items():
        save('morning','VII · 回到那天',k,variants[k][0],morning,text['morning'])
    save('line','同句 · 年轻 Ash','Y','年轻 Ash',youngline,text['line'],False)
    for k,(_,line,_,_) in tracks.items():
        save('line','同句 · 成熟 Ash',k,variants[k][0],line,text['line'],False)
        save('pair','年轻 → 成熟',k,variants[k][0],join(youngline,line,.85),text['line']+' / '+text['line'],False)
assert len(set(hashes.values()))==32
write(OUT/'report.json',rows)
write(OUT/'manifest.json',dict(revision=BATCH,models=r1['models'],reference=ref,baseline=[r['id'] for r in originals],
    young_guide=pilot['files']['clean'],guides=guides,guide_text=guide_text,choices=choices,sha256=hashes,
    gap_seconds=dict(sky=.78,pair=.85),status='Audition only. Clean track is primary.'))
catalog=read(LAB/'catalog.json')
catalog['versions'].append(dict(id=BATCH,label='PV · Ash 两代同句与旁白复试',run=int(os.environ['GITHUB_RUN_ID']),
    report=folder+'/report.json',items=[r for r in rows if r['reviewable']],
    comparisons=[r for r in rows if not r['reviewable']]))
catalog['latest']=BATCH
write(LAB/'catalog.json',catalog)
