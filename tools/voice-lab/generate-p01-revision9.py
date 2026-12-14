"""P01-R9: producer-driven five-cue rework. Direct same-speaker cloning, no cross-speaker acoustic token graft, no pitch/time FX."""
import hashlib,json,os,pathlib,subprocess,tempfile,time
from collections import Counter
import numpy as np
import soundfile as sf
import torch,parselmouth
from huggingface_hub import snapshot_download
from qwen_tts import Qwen3TTSModel
LAB=pathlib.Path('public/voice-lab'); ROOT=LAB/'p01-r9'; ROOT.mkdir(parents=True,exist_ok=True)
def read(p):return json.loads(p.read_text())
def write(p,x):p.write_text(json.dumps(x,ensure_ascii=False,indent=2))
def digest(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def duration(p):return float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','default=noprint_wrappers=1:nokey=1',str(p)],text=True))
old=read(LAB/'p01-r8/report.json');byid={r['id']:r for r in old}
m8=read(LAB/'p01-r8/manifest.json');base=read(LAB/'p01/manifest.json');refs=base['references']
review=read(LAB/'reviews/p01-r8.json')
passed={k for k,v in review['decisions'].items() if v['status']=='pass'}
failed={k for k,v in review['decisions'].items() if v['status']=='fail'}
assert len(passed)==10 and len(failed)==5
for p,h in m8['sha256'].items():assert digest(LAB/p)==h,p
for r in refs.values():assert digest(pathlib.Path(r['path']))==r['sha256']
# The approved reference supplies natural, same-character emotional context.
# Every reference is the original mother recording or an explicitly approved clean take.
# Never use rejected or radio-processed audio as a synthesis reference.
specs={
 'op.post.lost.alt':("The enemy has taken our outpost!","The enemy has taken our outpost.","op.post.lost.original",2.9,"成熟、凝重的失利通报；保持女主本音，不要庆祝式上扬。"),
 'op.hq.attack.original':("Our HQ is under attack.","Our HQ is under attack!","op.hq.attack.alt",2.8,"参考已通过的受袭演绎：成熟稳定、警觉而不尖锐。"),
 'op.hq.critical.alt':("Our HQ won't hold much longer!","Our HQ won't hold much longer!","op.hq.critical.original",3.2,"迫在眉睫的基地危机，声音紧绷，落调而非高昂的正向情绪。"),
 'pilot.shotdown.alt':("Damn! They got me!","Damn! They got me!","pilot.shotdown.b",2.7,"机体被击坠时的愤怒与不甘；可重新出击，不是临死遗言。"),
 'pilot.takedown.c':("Now that's a fight!","Now THAT'S a fight!","pilot.takedown.a",3.0,"自然地重读THAT'S；释然、满足，避免变调和电子感。")
}
assert set(specs)==failed and all(s[2] in passed for s in specs.values())
torch.set_num_threads(4);torch.set_num_interop_threads(1)
model=Qwen3TTSModel.from_pretrained(snapshot_download(base['model'],revision=base['model_revision']),device_map='cpu',dtype=torch.float32,attn_implementation='sdpa')
def pitch(w,sr):
    f=parselmouth.Sound(np.asarray(w).reshape(-1),sampling_frequency=sr).to_pitch(time_step=.01,pitch_floor=65,pitch_ceiling=500).selected_array['frequency'];f=f[f>0]
    return (float(np.median(f)),float(np.percentile(f,90))) if len(f)>=5 else (None,None)
def sim(a,b):return float(torch.nn.functional.cosine_similarity(a.ref_spk_embedding.flatten().float(),b.ref_spk_embedding.flatten().float(),dim=0))
def valid(w,sr,limit):return np.isfinite(w).all() and np.max(np.abs(w))>.01 and .35<len(w)/sr<limit-.08
filters={'clean':'highpass=f=70,loudnorm=I=-18:TP=-2:LRA=7','radio':'highpass=f=300,lowpass=f=3400,acompressor=threshold=0.12:ratio=3,loudnorm=I=-18:TP=-2:LRA=7'}
hashes={};new={};diagnostics={}
with tempfile.TemporaryDirectory() as d:
    tmp=pathlib.Path(d)
    masters={role:model.create_voice_clone_prompt(ref_audio=ref['path'],ref_text=ref['text'],x_vector_only_mode=False)[0] for role,ref in refs.items()}
    for i,(key,(text,spoken,anchor_id,limit,direction)) in enumerate(specs.items()):
        started=time.monotonic();oldrow=byid[key];role=oldrow['role'];anchor=byid[anchor_id]
        assert anchor['role']==role
        wav=tmp/'anchor.wav'
        subprocess.run(['ffmpeg','-v','error','-y','-i',str(LAB/anchor['files']['clean']),'-ar','24000','-ac','1',str(wav)],check=True)
        a=model.create_voice_clone_prompt(ref_audio=str(wav),ref_text=anchor['text'],x_vector_only_mode=False)[0]
        aw,ar=sf.read(wav);ap=pitch(aw,ar)
        mw,mr=sf.read(refs[role]['path']);mp=pitch(mw,mr)
        assert ap[0] and mp[0]
        # Direct prompts contain their own matching speaker and acoustic tokens.
        # No token grafting. No speech-to-speech transform of a rejected take.
        trials=[];candidates=[]
        for trial in range(6):
            kind='approved-same-role' if trial<4 else 'original-master'
            prompt=a if trial<4 else masters[role]
            # For C, prioritize the original master for natural prosody; the approved
            # reference is an alternative, never a rejected version of this sentence.
            if key=='pilot.takedown.c':
                kind='original-master' if trial<4 else 'approved-same-role'
                prompt=masters[role] if trial<4 else a
            torch.manual_seed(20261400+i*100+trial)
            with torch.inference_mode():
                ws,sr=model.generate_voice_clone(text=spoken,language='English',voice_clone_prompt=[prompt],max_new_tokens=256)
            w=np.asarray(ws[0],dtype=np.float32).reshape(-1)
            if not valid(w,sr,limit):continue
            p=tmp/'take.wav';sf.write(p,w,sr)
            generated=model.create_voice_clone_prompt(ref_audio=str(p),ref_text=text,x_vector_only_mode=True)[0]
            sm=sim(generated,masters[role]);sa=sim(generated,a);f=pitch(w,sr)
            if f[0] is None:continue
            # Identity and pitch are guardrails only, not an emotion classifier.
            target=ap if kind=='approved-same-role' else mp
            excess=max(0,f[0]/target[0]-1.15)+max(0,f[1]/target[1]-1.25)
            score=.5*sm+.5*sa-.25*excess
            detail=dict(trial=trial,reference=kind,master_similarity=round(sm,4),approved_similarity=round(sa,4),median_hz=round(f[0],1),p90_hz=round(f[1],1),score=round(score,4))
            trials.append(detail);candidates.append((score,w.copy(),sr,detail))
            print(key,detail,flush=True)
        assert candidates,key
        score,w,sr,detail=max(candidates,key=lambda x:x[0]);p=tmp/'chosen.wav';sf.write(p,w,sr)
        files={};encoded={}
        for mode,flt in filters.items():
            dst=ROOT/(key+'-'+mode+'.mp3')
            subprocess.run(['ffmpeg','-v','error','-y','-i',str(p),'-af',flt,'-ar','24000','-ac','1','-b:a','64k',str(dst)],check=True)
            subprocess.run(['ffmpeg','-v','error','-i',str(dst),'-f','null','-'],check=True)
            rel='p01-r9/'+dst.name;files[mode]=rel;encoded[mode]=round(duration(dst),3);assert 0<encoded[mode]<=limit;hashes[rel]=digest(dst)
        new[key]=dict(oldrow,text=text,shortText=text,files=files,encoded_seconds=encoded,seconds=round(len(w)/sr,3),maxSeconds=limit,source_revision='p01-r9',style='directed',direction=direction,identity='Direct same-character reference clone; no pitch/time modification or rejected audio reuse; listening required',speaker_similarity=detail['master_similarity'],pitch_median_hz=detail['median_hz'],pitch_p90_hz=detail['p90_hz'],reference_kind=detail['reference'],approved_anchor_id=anchor_id,wall=round(time.monotonic()-started,2))
        diagnostics[key]=dict(selected=detail,trials=trials,direct_reference=anchor_id,prior_rejection=review['decisions'][key])
rows=[new.get(r['id'],r) for r in old]
for r in rows:
    if r['id'] not in new:
        for rel in r['files'].values():assert digest(LAB/rel)==m8['sha256'][rel];hashes[rel]=m8['sha256'][rel]
assert len(rows)==23 and len(hashes)==46
assert all(byid[k]==next(r for r in rows if r['id']==k) for k in passed)
assert all(byid[k]['files']!=new[k]['files'] for k in failed)
counts=Counter(r['eventId'] for r in rows if r['phase']=='battle');assert len(counts)==7 and min(counts.values())>=2
write(ROOT/'report.json',rows)
write(ROOT/'manifest.json',dict(revision='P01-R9',status='audition only; runtime unchanged',references=refs,model=base['model'],model_revision=base['model_revision'],sha256=hashes,counts=counts,approved_reused=sorted(passed),reworked=sorted(failed),diagnostics=diagnostics))
(ROOT/'LICENSE-NOTES.txt').write_text('Qwen3-TTS Apache-2.0. Original synthetic Skyfront voices. Audition only.')
(ROOT/'index.html').write_text('<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>P01-R9</title><a href="../?version=P01-R9">Voice Lab P01-R9</a></html>')
catalog=read(LAB/'catalog.json');assert not any(v['id']=='P01-R9' for v in catalog['versions'])
prior=next(v for v in catalog['versions'] if v['id']=='P01-R8')
items=[]
for x in prior['items']:
    if x['id'] in passed:items.append(x)
    else:
        r=new[x['id']];items.append(dict(r,scene=r['eventId'],sceneLabel=x['sceneLabel'],voice=r['id'],voiceLabel=r['text'],style='返工试听'))
seed=dict(schema='skyfront.voice-review.v2',batch='P01-R9',source='R8 complete producer review; only unchanged approved files inherit approval',decisions={k:dict(review['decisions'][k],note='R8 已验收通过，音频原样复用。') for k in sorted(passed)})
write(LAB/'reviews/p01-r9.json',seed)
catalog['versions'].append(dict(id='P01-R9',label='战斗语音 · 五条定向返工',run=int(os.environ['GITHUB_RUN_ID']),archive='p01-r9/',report='p01-r9/report.json',review='reviews/p01-r9.json',items=items));catalog['latest']='P01-R9';write(LAB/'catalog.json',catalog)
print('PASS 10 approved battle cues locked, 5 new audition cues; 8 nonbattle cues unchanged; no runtime activation',flush=True)
