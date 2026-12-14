"""R11 final takedown auditions: three fresh direct-clone takes, fourteen accepted battle cues locked."""
import json,pathlib,hashlib,subprocess,tempfile,time,os
import numpy as np
import soundfile as sf
import torch,parselmouth
from huggingface_hub import snapshot_download
from qwen_tts import Qwen3TTSModel
LAB=pathlib.Path('public/voice-lab');ROOT=LAB/'p01-r11';ROOT.mkdir(parents=True,exist_ok=False)
def read(p):return json.loads(p.read_text())
def write(p,x):p.write_text(json.dumps(x,ensure_ascii=False,indent=2))
def digest(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def duration(p):return float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','default=noprint_wrappers=1:nokey=1',str(p)],text=True))
old=read(LAB/'p01-r9/report.json');byid={r['id']:r for r in old};m=read(LAB/'p01-r9/manifest.json');review=read(LAB/'reviews/p01-r9.json')['decisions']
passed={k for k,v in review.items() if v['status']=='pass'};failed={k for k,v in review.items() if v['status']=='fail'}
assert len(passed)==14 and failed=={'pilot.takedown.c'}
for p,h in m['sha256'].items():assert digest(LAB/p)==h,p
base=read(LAB/'p01/manifest.json');ref=base['references']['pilot'];assert digest(pathlib.Path(ref['path']))==ref['sha256']
text="Now that's a fight!"
specs=[
 ('c1','C1 · 连贯自然','master',"Now THAT'S a fight!",'不在 Now 与 that’s 之间停顿；一句话说完，重读 THAT’S，自然落在 fight。',1.45),
 ('c2','C2 · 王牌式爆发','pilot.takedown.b',"Now THAT'S a fight!",'以已通过的 Not this time! 为同角色表演参考；Now 轻快带出重读 THAT’S，有胜利后的痛快感。',1.25),
 ('c3','C3 · 畅快感叹','master',"Now that's a fight!",'原始母带直接生成，普通大小写避免大写导致的断句；连贯、带笑意、自然重音，保留成人音色。',1.65)]
torch.set_num_threads(4);torch.set_num_interop_threads(1)
model=Qwen3TTSModel.from_pretrained(snapshot_download(base['model'],revision=base['model_revision']),device_map='cpu',dtype=torch.float32,attn_implementation='sdpa')
def pitch(w,sr):
    f=parselmouth.Sound(np.asarray(w).reshape(-1),sampling_frequency=sr).to_pitch(time_step=.01,pitch_floor=65,pitch_ceiling=500).selected_array['frequency'];f=f[f>0]
    return (float(np.median(f)),float(np.percentile(f,90))) if len(f)>=5 else None
def sim(a,b):return float(torch.nn.functional.cosine_similarity(a.ref_spk_embedding.flatten().float(),b.ref_spk_embedding.flatten().float(),dim=0))
def internal_silence(w,sr):
    # Energy-only diagnostic, not word alignment. Exclude leading/trailing silence.
    n=max(1,int(sr*.01));v=np.sqrt(np.mean(w[:len(w)//n*n].reshape(-1,n)**2,axis=1))
    active=np.flatnonzero(v>max(.006,float(v.max())*.07))
    if len(active)<2:return 1.0
    return float(max(0,np.max(np.diff(active))-1)*.01)
filters={'clean':'highpass=f=70,loudnorm=I=-18:TP=-2:LRA=7','radio':'highpass=f=300,lowpass=f=3400,acompressor=threshold=0.12:ratio=3,loudnorm=I=-18:TP=-2:LRA=7'}
rows=[];hashes={};diagnostics={}
with tempfile.TemporaryDirectory() as d:
    tmp=pathlib.Path(d)
    master=model.create_voice_clone_prompt(ref_audio=ref['path'],ref_text=ref['text'],x_vector_only_mode=False)[0]
    mw,mr=sf.read(ref['path']);mp=pitch(mw,mr);assert mp
    approved=byid['pilot.takedown.b'];anchorpath=LAB/approved['files']['clean'];assert digest(anchorpath)==m['sha256'][approved['files']['clean']]
    p=tmp/'anchor.wav';subprocess.run(['ffmpeg','-v','error','-y','-i',str(anchorpath),'-ar','24000','-ac','1',str(p)],check=True)
    anchor=model.create_voice_clone_prompt(ref_audio=str(p),ref_text=approved['text'],x_vector_only_mode=False)[0]
    for i,(suffix,label,kind,spoken,direction,target) in enumerate(specs):
        key='pilot.takedown.'+suffix;started=time.monotonic();prompt=master if kind=='master' else anchor
        candidates=[];trials=[]
        for trial in range(7):
            torch.manual_seed(20261600+i*100+trial)
            with torch.inference_mode():ws,sr=model.generate_voice_clone(text=spoken,language='English',voice_clone_prompt=[prompt],max_new_tokens=256)
            w=np.asarray(ws[0],dtype=np.float32).reshape(-1);seconds=len(w)/sr
            if not(np.isfinite(w).all() and np.max(np.abs(w))>.01 and .75<seconds<2.9):continue
            f=pitch(w,sr)
            if f is None:continue
            gap=internal_silence(w,sr);p=tmp/'take.wav';sf.write(p,w,sr)
            g=model.create_voice_clone_prompt(ref_audio=str(p),ref_text=text,x_vector_only_mode=True)[0]
            sm=sim(g,master);sa=sim(g,anchor)
            excess=max(0,f[0]/mp[0]-1.20)+max(0,f[1]/mp[1]-1.30)
            score=.70*sm+.30*sa-.12*excess-.10*max(0,gap-.08)-.04*abs(seconds-target)
            detail=dict(trial=trial,seconds=round(seconds,3),internal_silence_seconds=round(gap,3),master_similarity=round(sm,4),approved_similarity=round(sa,4),pitch_median_hz=round(f[0],1),pitch_p90_hz=round(f[1],1),score=round(score,4))
            trials.append(detail);candidates.append((score,w.copy(),sr,detail));print(key,detail,flush=True)
        assert candidates,key
        _,w,sr,detail=max(candidates,key=lambda x:x[0]);p=tmp/'chosen.wav';sf.write(p,w,sr);files={};encoded={}
        for mode,flt in filters.items():
            dst=ROOT/(key+'-'+mode+'.mp3')
            subprocess.run(['ffmpeg','-v','error','-y','-i',str(p),'-af',flt,'-ar','24000','-ac','1','-b:a','64k',str(dst)],check=True)
            subprocess.run(['ffmpeg','-v','error','-i',str(dst),'-f','null','-'],check=True)
            rel='p01-r11/'+dst.name;files[mode]=rel;encoded[mode]=round(duration(dst),3);assert 0<encoded[mode]<=3;hashes[rel]=digest(dst)
        rows.append(dict(byid['pilot.takedown.c'],id=key,text=text,shortText=text,files=files,encoded_seconds=encoded,seconds=round(len(w)/sr,3),source_revision='p01-r11',style='重音返工',voice=suffix.upper(),voiceLabel=label,direction=direction,identity='Fresh direct same-character synthesis; no rejected audio, token grafting or pitch/time FX; stress and rhythm require listening',speaker_similarity=detail['master_similarity'],pitch_median_hz=detail['pitch_median_hz'],pitch_p90_hz=detail['pitch_p90_hz'],reference_kind=kind,wall=round(time.monotonic()-started,2)))
        diagnostics[key]=dict(reference=kind,spoken_text=spoken,selected=detail,trials=trials)
assert len(rows)==3 and len(set(hashes.values()))==6
retained=[r for r in old if r['id'] not in failed]
for r in retained:
    for rel in r['files'].values():assert digest(LAB/rel)==m['sha256'][rel];hashes[rel]=m['sha256'][rel]
assert len(retained)==22 and len(hashes)==50
write(ROOT/'report.json',retained+rows)
write(ROOT/'manifest.json',dict(revision='P01-R11',status='audition only; choose at most one final C; runtime unchanged',model=base['model'],model_revision=base['model_revision'],sha256=hashes,approved_reused=sorted(passed),diagnostics=diagnostics))
(ROOT/'LICENSE-NOTES.txt').write_text('Qwen3-TTS Apache-2.0. Original synthetic Skyfront pilot. Audition only.')
(ROOT/'index.html').write_text('<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>P01-R11</title><a href="../?version=P01-R11">Voice Lab P01-R11</a></html>')
catalog=read(LAB/'catalog.json');assert not any(v['id']=='P01-R11' for v in catalog['versions'])
prior=next(v for v in catalog['versions'] if v['id']=='P01-R9')
items=[x for x in prior['items'] if x['id'] in passed]+[dict(r,scene=r['eventId'],sceneLabel='击坠敌方主角机') for r in rows]
assert len(items)==17
seed=dict(schema='skyfront.voice-review.v2',batch='P01-R11',source='R9 complete review; accepted files inherited unchanged',decisions={k:dict(review[k],note='R9 已验收通过，音频原样复用。') for k in sorted(passed)})
write(LAB/'reviews/p01-r11.json',seed)
catalog['versions'].append(dict(id='P01-R11',label='男主王牌击坠 · C 三候选',run=int(os.environ['GITHUB_RUN_ID']),archive='p01-r11/',report='p01-r11/report.json',review='reviews/p01-r11.json',items=items));catalog['latest']='P01-R11';write(LAB/'catalog.json',catalog)
print('PASS 14 locked approvals, 3 fresh C candidates; runtime unchanged',flush=True)
