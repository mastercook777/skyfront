"""Rose capture and Ash shotdown auditions. Run through voice-draft.yml after draft_store.py hydrate."""
import gc, hashlib, json, os, pathlib, subprocess, time
import numpy as np
import soundfile as sf
import torch
from huggingface_hub import snapshot_download
from qwen_tts import Qwen3TTSModel

import dataclasses
import parselmouth
BATCH = json.loads(pathlib.Path('tools/voice-lab/draft-request.json').read_text())['batch']
assert BATCH == 'P02-R6'
LAB = pathlib.Path('public/voice-lab')
ROOT = LAB / BATCH.lower()
ROOT.mkdir(exist_ok=False)
SOURCE = LAB / 'rehearsal-r12/report.json'
live = {r['id']: r for r in json.loads(SOURCE.read_text())}
design = 'Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign'
base = 'Qwen/Qwen3-TTS-12Hz-1.7B-Base'
revisions = {design:'5ecdb67327fd37bb2e042aab12ff7391903235d3',base:'fd4b254389122332181a7c3db7f27e918eec64e3'}
identity = ("Young adult American woman, early twenties, natural light middle register. "
            "You are Rose on a live headset, speaking directly to a pilot you know well. "
            "Spontaneous conversational American English. Lively, clear, connected vowels, easy changes of pitch, audible human breath. "
            "Your confidence comes from quick thinking, not a low voice. No dramatic announcer projection.")
filters = {'clean':'highpass=f=70,loudnorm=I=-18:TP=-2:LRA=7',
           'radio':'highpass=f=300,lowpass=f=3400,acompressor=threshold=0.12:ratio=3,loudnorm=I=-18:TP=-2:LRA=7'}
torch.set_num_threads(4)
torch.set_num_interop_threads(1)
rows, hashes = [], {}
digest = lambda p: hashlib.sha256(p.read_bytes()).hexdigest()

def load(name):
    path = snapshot_download(name, revision=revisions[name])
    return Qwen3TTSModel.from_pretrained(path,device_map='cpu',dtype=torch.float32,attn_implementation='sdpa')

def save(p, data):
    p.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')

prior = json.loads((LAB/'p02-r5/manifest.json').read_text())
previous = json.loads((LAB/'p02-r5/report.json').read_text())
rejected = 'op.victory.r5a'
approved = {r['id']:r for r in previous if r['id'] != rejected}
assert len(approved)==16 and rejected in {r['id'] for r in previous}
anchor = approved['op.hq.critical.original.b3']
rose = pathlib.Path('tools/voice-lab/references/p02/op.hq.critical.original.b3.wav')
ash = pathlib.Path('tools/voice-lab/references/r06/B-reference.wav')
assert digest(rose)==anchor['wav_sha256']=='c93d69a8a90c66462c323026cdac6154d69f6837ad52dca25995be228f479202'
references={'operator':(rose,anchor['synthesisText'],'P02-R2/'+anchor['id']),
            'pilot':(ash,"Vanguard, launching. I'll take point.",'R06/B')}
live_manifest=json.loads((LAB/'rehearsal-r12/manifest.json').read_text())
originals=[]
for key in ['pilot.shotdown.b','pilot.shotdown.alt']:
    assert key in live_manifest['approved_battle_ids']
    cue=live[key]
    originals.append(dict(cue,runtimeId=key,sceneLabel='被击落',voiceLabel='R12 正式版',style='原音对照',
                          runtimeLimit=cue['maxSeconds'],fitsRuntime=True))
for r in list(approved.values())+originals:
    assert r['text']==live[r['runtimeId']]['text']
    manifest=prior if r['role']=='operator' else live_manifest
    for file in r['files'].values():
        assert digest(LAB/file)==manifest['sha256'][file]
        hashes[file]=manifest['sha256'][file]

# Only speaker embeddings define the cast. No inherited alarm delivery for the capture line.
scripts=[
 ('op.capture.alt','F1','利落确认','op.capture.original.r5e',"We've taken the outpost."),
 ('op.capture.alt','F2','轻松报喜','smile',"We've taken the outpost!"),
 ('op.capture.alt','F3','默契回应','op.launch.c2',"We've taken the outpost."),
 ('pilot.shotdown.b','P1','突然失控','jolt',None),
 ('pilot.shotdown.b','P2','稳住报险','report',"Damn it. I'm going down!"),
 ('pilot.shotdown.alt','P3','恼火不甘','frustrated',None),
 ('pilot.shotdown.alt','P4','错愕反应','caught',"Damn, they got me!"),
]
pilot_identity=("Young adult male American pilot in his twenties. Natural General American, energetic mid-register, "
                "a confident ace talking directly to a teammate on his headset. Spontaneous, quick, grounded acting. "
                "He will be back in the fight. No theatrical death cry or deep announcer bass.")
notes={
 'smile':("We've got the point.", "A small mid-match success. Share it with a teammate you know well. Quick, connected, a hint of a grin, "
             "stay in your normal speaking range and settle gently on the final word. Too early to celebrate."),
 'jolt':("Whoa! I'm losing it!", "A jolt catches you off guard. A startled exhale on the first word and a sharp, urgent warning to your team. One quick breath."),
 'report':("I'm hit. Losing altitude!", "Frustration escapes, then recover into a fast, focused status report. Under pressure, clear consonants, no shouting."),
 'frustrated':("Ah! They caught me!", "Stung by a rival's move. A brief burst of anger then a tight, frustrated admission in one breath. Stress the verb."),
 'caught':("What? He got through!", "You didn't expect that move. Authentic momentary surprise, with a quick exhale and a rueful falling finish."),
}
model=load(design)
guides={}
for i,(key,(line,note)) in enumerate(notes.items()):
    seed=26128030+i
    torch.manual_seed(seed)
    who=identity if key=='smile' else pilot_identity
    with torch.inference_mode():
        sounds,sr=model.generate_voice_design(text=line,language='English',instruct=who+' '+note,max_new_tokens=128)
    guide=ROOT/f'guide-{key}.wav'
    sf.write(guide,sounds[0],sr)
    guides[key]=(guide,line,seed)
    print('Prepared',key,flush=True)
del model
gc.collect()
for key in ['op.capture.original.r5e','op.launch.c2']:
    r=approved[key]
    guides[key]=(LAB/r['files']['clean'],r['synthesisText'],None)
model=load(base)
masters={role:model.create_voice_clone_prompt(ref_audio=str(path),ref_text=line,x_vector_only_mode=True)[0]
         for role,(path,line,_) in references.items()}
prompts={}
for _,_,_,key,_ in scripts:
    guide,line,seed=guides[key]
    expressive=model.create_voice_clone_prompt(ref_audio=str(guide),ref_text=line,x_vector_only_mode=False)[0]
    prompts[key]=expressive

def measure(x,sr,role):
    lo,hi=(110,530) if role=='operator' else (70,420)
    pitch=parselmouth.Sound(x.astype(float),sampling_frequency=sr).to_pitch(time_step=.01,pitch_floor=lo,pitch_ceiling=hi)
    f=pitch.selected_array['frequency']
    f=f[f>0]
    return (round(float(np.median(f)),1),round(float(np.mean(f>=360)),3)) if len(f) else (0,0)

def render(i,key,letter,label,style,spoken):
    cue=live[key]
    role=cue['role']
    master=masters[role]
    prompt=dataclasses.replace(prompts[style],ref_spk_embedding=master.ref_spk_embedding)
    uid=key+'.r6'+letter.lower()
    start=time.monotonic()
    trials=[]
    line=spoken or cue['text']
    limit=cue['maxSeconds']
    for trial in range(4):
        seed=26128200+i*10+trial
        torch.manual_seed(seed)
        with torch.inference_mode():
            waves,sr=model.generate_voice_clone(text=line,language='English',voice_clone_prompt=[prompt],max_new_tokens=128)
        x=np.asarray(waves[0],dtype=np.float32).reshape(-1)
        if not np.isfinite(x).all() or np.max(np.abs(x))<.01:continue
        active=np.flatnonzero(np.abs(x)>np.max(np.abs(x))*.003)
        x=x[max(0,active[0]-int(.06*sr)):active[-1]+int(.095*sr)+1]
        seconds=len(x)/sr
        if seconds<(.82 if role=='operator' else .95):continue
        f0,high=measure(x,sr,role)
        within=seconds+.07<=limit
        # Screen the duration of high notes as well as the median. Never retune the voice.
        err=(abs(f0-287)*.25+max(0,high-.25)*160) if role=='operator' else 0
        score=(0 if within else 1000+seconds*100)+err
        tmp=ROOT/'candidate.wav'
        sf.write(tmp,x,sr,subtype='PCM_16')
        sp=model.create_voice_clone_prompt(ref_audio=str(tmp),ref_text=line,x_vector_only_mode=True)[0]
        sim=float(torch.nn.functional.cosine_similarity(sp.ref_spk_embedding.flatten().float(),master.ref_spk_embedding.flatten().float(),dim=0))
        score+=(1-sim)*450
        trials.append((score,seconds,seed,x,sr,f0,sim,high))
        if within and (role=='pilot' or (235<=f0<=335 and high<=.33)) and sim>=.973:break
    _,seconds,seed,x,sr,f0,sim,high=min(trials,key=lambda t:t[0])
    wav=ROOT/(uid+'.wav')
    sf.write(wav,x,sr,subtype='PCM_16')
    files,encoded={},{}
    for mode, filt in filters.items():
        dest = ROOT/(uid+'-'+mode+'.mp3')
        subprocess.run(['ffmpeg','-v','error','-y','-i',str(wav),'-af',filt,'-ar','24000','-ac','1','-b:a','64k',str(dest)],check=True)
        rel = dest.relative_to(LAB).as_posix()
        files[mode] = rel
        hashes[rel] = digest(dest)
        encoded[mode] = float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',str(dest)]))
    fits=max(encoded.values())<=limit
    title=label if fits else label+' · 超时'
    record=dict(id=uid,runtimeId=key,role=role,voice=letter,voiceLabel=letter,
        scene=cue['scene'],sceneLabel=cue['sceneLabel'] if role=='operator' else '被击落',style=title,identity=references[role][2],
        direction=notes[style][1] if style in notes else 'Rhythm reference: '+approved[style]['id'],
        text=cue['text'],synthesisText=line,seconds=round(seconds,3),files=files,encoded_seconds=encoded,
        maxSeconds=limit if fits else 8,runtimeLimit=limit,fitsRuntime=fits,source_revision=BATCH.lower(),
        reference_id=references[role][2],above_360_fraction=high,guide=style,guide_seed=guides[style][2],seed=seed,
        wav_sha256=digest(wav),speaker_similarity=round(sim,4),pitch_median_hz=f0,
        trials=[dict(seed=t[2],seconds=round(t[1],3),pitch=t[5],similarity=round(t[6],4)) for t in trials],
        wall=round(time.monotonic()-start,2))
    rows.append(record)
    print(uid,encoded,sim,f0,fits,flush=True)

for i,args in enumerate(scripts):
    render(i,*args)
rows.extend(approved.values())
rows.extend(originals)
assert len(rows)==25 and len(hashes)==50
save(ROOT/'manifest.json',dict(revision=BATCH,models=revisions,filters=filters,notes=notes,
    status='audition only',script_sha256=digest(SOURCE),sha256=hashes,
    guide_identity={'operator':identity,'pilot':pilot_identity},
    reference_sha256={k:digest(v[0]) for k,v in references.items()},
    prior_selection={'pass':list(approved),'fail':{rejected:'重音/节奏'}},
    formal_comparisons=[r['id'] for r in originals]))
save(ROOT/'report.json',rows)
decisions={uid:dict(status='pass',issues=[],note='P02-R5 已通过，原文件沿用。') for uid in approved}
decisions.update({r['id']:dict(status='pass',issues=[],note='R12 正式版原音对照，沿用 P01-R11 已通过记录。') for r in originals})
save(ROOT/'review.json',dict(batch=BATCH,decisions=decisions))
catalog=json.loads((LAB/'catalog.json').read_text())
catalog['versions'].append(dict(id=BATCH,label='Rose 占领据点 · Ash 被击落',run=int(os.environ['GITHUB_RUN_ID']),
    report=BATCH.lower()+'/report.json',review=BATCH.lower()+'/review.json',items=rows))
catalog['latest']=BATCH
save(LAB/'catalog.json',catalog)
