"""Rose full operator draft. Run through voice-draft.yml after draft_store.py hydrate."""
import gc, hashlib, json, os, pathlib, subprocess, time
import numpy as np
import soundfile as sf
import torch
from huggingface_hub import snapshot_download
from qwen_tts import Qwen3TTSModel

import dataclasses
import parselmouth
BATCH = json.loads(pathlib.Path('tools/voice-lab/draft-request.json').read_text())['batch']
assert BATCH == 'P02-R5'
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
rows, hashes, anchors = [], {}, {}
digest = lambda p: hashlib.sha256(p.read_bytes()).hexdigest()

def load(name):
    path = snapshot_download(name, revision=revisions[name])
    return Qwen3TTSModel.from_pretrained(path,device_map='cpu',dtype=torch.float32,attn_implementation='sdpa')

def save(p, data):
    p.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')

prior = json.loads((LAB/'p02-r4/manifest.json').read_text())
previous = json.loads((LAB/'p02-r4/report.json').read_text())
approved = {r['runtimeId']:r for r in previous if r['id'] in {
    'op.launch.c2','op.arrival.c2','op.hq.critical.original.b3','op.defeat.d3'}}
assert len(approved)==4
anchor=approved['op.hq.critical.original']
path=pathlib.Path('tools/voice-lab/references/p02/op.hq.critical.original.b3.wav')
assert digest(path)==anchor['wav_sha256']=='c93d69a8a90c66462c323026cdac6154d69f6837ad52dca25995be228f479202'
for r in approved.values():
    assert r['text']==live[r['runtimeId']]['text']
    for file in r['files'].values():
        assert digest(LAB/file)==prior['sha256'][file]
        hashes[file]=prior['sha256'][file]

# Give each emotional beat an independent delivery. Use a subset of the
# accepted performances as guides, never the distressed HQ call as prosody.
scripts = [
 ('op.victory','A','默契','op.launch',"Mission complete. We did it."),
 ('op.victory','B','释然','relief',"Mission complete... We did it."),
 ('op.victory','C','喜悦','joy',"Mission complete. We did it!"),
 ('op.draw','D','收队','return',None),
 ('op.capture.original','E','简短确认','op.arrival',None),
 ('op.capture.alt','F','得手','gain',None),
 ('op.post.lost.original','G','遗憾','op.defeat',None),
 ('op.post.lost.alt','H','局势变化','breach',None),
 ('op.hq.attack.original','I','第一声警报','breach',None),
 ('op.hq.attack.alt','J','持续受袭','op.arrival',None),
 ('op.hq.critical.alt','K','防线告急','last',None),
 ('op.hero.critical.original','L','紧急提醒','danger',None),
 ('op.hero.critical.alt','M','担心队友','concern',None),
]
assert set(approved).isdisjoint({x[0] for x in scripts})
assert set(approved)|{x[0] for x in scripts}=={k for k,v in live.items() if v['role']=='operator'}
notes={
 'relief':("They're safe. We made it home.","You have just seen the last teammate get home. Breathe out, speak softly but clearly in your ordinary register, then a quiet smile. Let both phrases settle gently."),
 'joy':("That's it. We pulled it off!", "Share a moment of happy surprise with someone close to you. Speak the first phrase with certainty and the second with a warm, audible grin. Keep a natural speaking pitch, no cheering."),
 'return':("That's time. Bring it home.", "The clock expires. Calm, a touch rueful, then a practical direction to your team. Natural, short and personal."),
 'gain':("We've got the bridge!", "A pleased, quick update to the team. Small smile, fresh energy, no big celebration."),
 'breach':("They've broken through our line!", "A sudden but manageable threat. Firm quick report with a clipped downward finish. Clear stressed key word and a strong pulse of concern."),
 'last':("We're running out of time!", "The last defense is giving way. Breath tight with real urgency. Project and accelerate, but keep the words clear."),
 'danger':("Look out! Take cover now!", "A sudden close call for your teammate. Spontaneous sharp warning, then a worried but focused explanation in one quick breath."),
 'concern':("Hang on, we're coming for you!", "Personal and protective. Call the pilot by name, then a quick worried update in your natural speaking register. Stay focused."),
}
model=load(design)
guides={}
for i,(key,(line,note)) in enumerate(notes.items()):
    seed=26126121+i
    torch.manual_seed(seed)
    with torch.inference_mode():
        sounds,sr=model.generate_voice_design(text=line,language='English',instruct=identity+' '+note,max_new_tokens=128)
    guide=ROOT/f'guide-{key}.wav'
    sf.write(guide,sounds[0],sr)
    guides[key]=(guide,line,seed)
    print('Prepared',key,flush=True)
del model
gc.collect()
for key in ['op.launch','op.arrival','op.defeat']:
    r=approved[key]
    guides[key]=(LAB/r['files']['clean'],r['synthesisText'],None)
model=load(base)
master=model.create_voice_clone_prompt(ref_audio=str(path),ref_text=anchor['synthesisText'],x_vector_only_mode=True)[0]
prompts={}
for key,(guide,line,seed) in guides.items():
    expressive=model.create_voice_clone_prompt(ref_audio=str(guide),ref_text=line,x_vector_only_mode=False)[0]
    prompts[key]=dataclasses.replace(expressive,ref_spk_embedding=master.ref_spk_embedding)

def measure(x,sr):
    pitch=parselmouth.Sound(x.astype(float),sampling_frequency=sr).to_pitch(time_step=.01,pitch_floor=115,pitch_ceiling=530)
    f=pitch.selected_array['frequency']
    f=f[f>0]
    return round(float(np.median(f)),1) if len(f) else 0

def render(i,key,letter,label,style,spoken):
    cue=live[key]
    uid=key+'.r5'+letter.lower()
    start=time.monotonic()
    trials=[]
    line=spoken or cue['text']
    limit=cue['maxSeconds']
    for trial in range(3):
        seed=26127100+i*10+trial
        torch.manual_seed(seed)
        with torch.inference_mode():
            waves,sr=model.generate_voice_clone(text=line,language='English',voice_clone_prompt=[prompts[style]],max_new_tokens=128)
        x=np.asarray(waves[0],dtype=np.float32).reshape(-1)
        if not np.isfinite(x).all() or np.max(np.abs(x))<.01:continue
        active=np.flatnonzero(np.abs(x)>np.max(np.abs(x))*.003)
        x=x[max(0,active[0]-int(.06*sr)):active[-1]+int(.095*sr)+1]
        seconds=len(x)/sr
        if seconds<.52:continue
        f0=measure(x,sr)
        # Selection only. No time or pitch transformation. Recheck the MP3 itself below.
        within=seconds+.07<=limit
        err=abs(f0-300) if key=='op.victory' else max(0,abs(f0-300)-75)
        score=(0 if within else 1000+seconds*100)+err
        tmp=ROOT/'candidate.wav'
        sf.write(tmp,x,sr,subtype='PCM_16')
        sp=model.create_voice_clone_prompt(ref_audio=str(tmp),ref_text=line,x_vector_only_mode=True)[0]
        sim=float(torch.nn.functional.cosine_similarity(sp.ref_spk_embedding.flatten().float(),master.ref_spk_embedding.flatten().float(),dim=0))
        score+=(1-sim)*450
        trials.append((score,seconds,seed,x,sr,f0,sim))
        if within and (key!='op.victory' or 240<=f0<=350) and sim>=.975:break
    _,seconds,seed,x,sr,f0,sim=min(trials,key=lambda t:t[0])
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
    record=dict(id=uid,runtimeId=key,role='operator',voice=letter,voiceLabel=letter+' · '+title,
        scene=cue['scene'],sceneLabel=cue['sceneLabel'],style=title,identity='03 speaker embedding only',
        direction=notes[style][1] if style in notes else 'Rhythm reference: '+approved[style]['id'],
        text=cue['text'],synthesisText=line,seconds=round(seconds,3),files=files,encoded_seconds=encoded,
        maxSeconds=limit if fits else 8,runtimeLimit=limit,fitsRuntime=fits,source_revision=BATCH.lower(),
        reference_id='P02-R2/'+anchor['id'],guide=style,guide_seed=guides[style][2],seed=seed,
        wav_sha256=digest(wav),speaker_similarity=round(sim,4),pitch_median_hz=f0,
        trials=[dict(seed=t[2],seconds=round(t[1],3),pitch=t[5],similarity=round(t[6],4)) for t in trials],
        wall=round(time.monotonic()-start,2))
    rows.append(record)
    print(uid,encoded,sim,f0,fits,flush=True)

for i,args in enumerate(scripts):
    render(i,*args)
rows.extend(approved.values())
assert len(rows)==17 and len(hashes)==34
save(ROOT/'manifest.json',dict(revision=BATCH,models=revisions,filters=filters,notes=notes,identity=identity,
    status='audition only',script_sha256=digest(SOURCE),sha256=hashes,reference_sha256=digest(path),
    prior_selection={'pass':[r['id'] for r in approved.values()],'fail':['op.victory.d3']}))
save(ROOT/'report.json',rows)
save(ROOT/'review.json',dict(batch=BATCH,decisions={r['id']:dict(status='pass',issues=[],note='P02-R4 已通过，原文件沿用。') for r in approved.values()}))
catalog=json.loads((LAB/'catalog.json').read_text())
catalog['versions'].append(dict(id=BATCH,label='Rose · 胜利复试与全套通讯',run=int(os.environ['GITHUB_RUN_ID']),
    report=BATCH.lower()+'/report.json',review=BATCH.lower()+'/review.json',items=rows))
catalog['latest']=BATCH
save(LAB/'catalog.json',catalog)
