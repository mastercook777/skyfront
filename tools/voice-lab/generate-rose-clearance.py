"""Rose launch close-up auditions. Run through voice-draft.yml after draft_store.py hydrate."""
import gc, hashlib, json, os, pathlib, subprocess, time
import numpy as np
import soundfile as sf
import torch
from huggingface_hub import snapshot_download
from qwen_tts import Qwen3TTSModel

import dataclasses
import parselmouth
BATCH = json.loads(pathlib.Path('tools/voice-lab/draft-request.json').read_text())['batch']
assert BATCH == 'P02-R7'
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

prior=json.loads((LAB/'p02-r6/manifest.json').read_text())
previous={r['id']:r for r in json.loads((LAB/'p02-r6/report.json').read_text())}
original=previous['op.launch.c2']
assert original['text']==live['op.launch']['text']
for rel in original['files'].values():
    assert digest(LAB/rel)==prior['sha256'][rel]
    hashes[rel]=prior['sha256'][rel]
anchor=previous['op.hq.critical.original.b3']
rose=pathlib.Path('tools/voice-lab/references/p02/op.hq.critical.original.b3.wav')
assert digest(rose)==anchor['wav_sha256']=='c93d69a8a90c66462c323026cdac6154d69f6837ad52dca25995be228f479202'
references={'operator':(rose,anchor['synthesisText'],'P02-R2/'+anchor['id'])}
# Keep the words identical. Only performance punctuation changes.
scripts=[
 ('op.launch','A','沉着放行','clearance',"Vanguard, you're cleared for launch."),
 ('op.launch','B','临战呼叫','call',"Vanguard! You're cleared for launch!"),
 ('op.launch','C','弹射节拍','release',"Vanguard, you're cleared for launch!"),
]
notes={
 'clearance':("Falcon, you're clear to go.", "The flight deck is ready. Speak directly to one pilot, a calm, firm go-ahead. "
    "A clean projected callsign, a small beat, then a decisive emphasis on CLEAR and a compact downward landing. "
    "An experienced young teammate, focused and unsmiling. No breathy glamour."),
 'call':("Raven! You're clear for takeoff!", "Raise your voice just enough to cut through a loud flight deck. "
    "Call the name with bright focused energy. Brief pause for contact, a quick pickup into a firm authorization. "
    "Project without fear or strain. This is a controlled launch, not an emergency."),
 'release':("Vector, you're cleared to go!", "A pilot is waiting for the signal. Athletic, confident, alert. "
    "Say the callsign crisply, a quick natural pickup into a strongly stressed CLEARED, and hit the final word like a starting cue. "
    "Conversational middle register, one breath, no drawn-out vowels or upward squeal."),
}
model=load(design)
guides={}
for i,(key,(line,note)) in enumerate(notes.items()):
    seed=26129610+i
    torch.manual_seed(seed)
    with torch.inference_mode():
        sounds,sr=model.generate_voice_design(text=line,language='English',instruct=identity+' '+note,max_new_tokens=128)
    guide=ROOT/f'guide-{key}.wav'
    sf.write(guide,sounds[0],sr)
    guides[key]=(guide,line,seed)
    print('Prepared',key,flush=True)
del model
gc.collect()
model=load(base)
masters={role:model.create_voice_clone_prompt(ref_audio=str(path),ref_text=line,x_vector_only_mode=True)[0]
         for role,(path,line,_) in references.items()}
prompts={}
for key in notes:
    guide,line,seed=guides[key]
    expressive=model.create_voice_clone_prompt(ref_audio=str(guide),ref_text=line,x_vector_only_mode=False)[0]
    prompts[key]=expressive

def measure(x,sr,role):
    lo,hi=110,530
    pitch=parselmouth.Sound(x.astype(float),sampling_frequency=sr).to_pitch(time_step=.01,pitch_floor=lo,pitch_ceiling=hi)
    f=pitch.selected_array['frequency']
    f=f[f>0]
    return (round(float(np.median(f)),1),round(float(np.mean(f>=360)),3)) if len(f) else (0,0)

def render(i,key,letter,label,style,spoken):
    cue=live[key]
    role=cue['role']
    master=masters[role]
    prompt=dataclasses.replace(prompts[style],ref_spk_embedding=master.ref_spk_embedding)
    uid=key+'.r7'+letter.lower()
    start=time.monotonic()
    trials=[]
    line=spoken or cue['text']
    limit=cue['maxSeconds']
    for trial in range(4):
        seed=26129650+i*10+trial
        torch.manual_seed(seed)
        with torch.inference_mode():
            waves,sr=model.generate_voice_clone(text=line,language='English',voice_clone_prompt=[prompt],max_new_tokens=128)
        x=np.asarray(waves[0],dtype=np.float32).reshape(-1)
        if not np.isfinite(x).all() or np.max(np.abs(x))<.01:continue
        active=np.flatnonzero(np.abs(x)>np.max(np.abs(x))*.003)
        x=x[max(0,active[0]-int(.06*sr)):active[-1]+int(.095*sr)+1]
        seconds=len(x)/sr
        if seconds<1.20:continue
        f0,high=measure(x,sr,role)
        within=seconds+.07<=limit
        # Screen the duration of high notes as well as the median. Never retune the voice.
        err=abs(f0-301)*.14+max(0,high-.35)*120+abs(seconds-2.1)*8
        score=(0 if within else 1000+seconds*100)+err
        tmp=ROOT/'candidate.wav'
        sf.write(tmp,x,sr,subtype='PCM_16')
        sp=model.create_voice_clone_prompt(ref_audio=str(tmp),ref_text=line,x_vector_only_mode=True)[0]
        sim=float(torch.nn.functional.cosine_similarity(sp.ref_spk_embedding.flatten().float(),master.ref_spk_embedding.flatten().float(),dim=0))
        score+=(1-sim)*450
        trials.append((score,seconds,seed,x,sr,f0,sim,high))
        if within and 1.7<=seconds and 248<=f0<=350 and high<=.42 and sim>=.975:break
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
        scene=cue['scene'],sceneLabel='出击许可',style=title,identity=references[role][2],
        direction=notes[style][1],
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
rows.append(original)
assert len(rows)==4 and len(hashes)==8
save(ROOT/'manifest.json',dict(revision=BATCH,models=revisions,filters=filters,notes=notes,
    status='audition only',script_sha256=digest(SOURCE),sha256=hashes,guide_identity=identity,
    reference_sha256=digest(rose),comparison=original['id'],start=1.25,standby=3.92,pilot=4.8))
save(ROOT/'report.json',rows)
save(ROOT/'review.json',dict(batch=BATCH,decisions={original['id']:dict(status='pass',issues=[],note='01 已通过，原文件对照。')}))
catalog=json.loads((LAB/'catalog.json').read_text())
catalog['versions'].append(dict(id=BATCH,label='Rose · 出击特写',run=int(os.environ['GITHUB_RUN_ID']),
    report=BATCH.lower()+'/report.json',review=BATCH.lower()+'/review.json',items=rows))
catalog['latest']=BATCH
save(LAB/'catalog.json',catalog)
