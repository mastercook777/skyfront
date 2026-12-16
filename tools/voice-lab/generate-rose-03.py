"""Rose B casting. Run through voice-draft.yml after draft_store.py hydrate."""
import gc, hashlib, json, os, pathlib, subprocess, time
import numpy as np
import soundfile as sf
import torch
from huggingface_hub import snapshot_download
from qwen_tts import Qwen3TTSModel

import dataclasses
BATCH = json.loads(pathlib.Path('tools/voice-lab/draft-request.json').read_text())['batch']
assert BATCH == 'P02-R3'
LAB = pathlib.Path('public/voice-lab')
ROOT = LAB / BATCH.lower()
ROOT.mkdir(exist_ok=False)
SOURCE = LAB / 'rehearsal-r12/report.json'
live = {r['id']: r for r in json.loads(SOURCE.read_text())}
script = [
    ('op.launch', '出击许可', '呼号后短停。给出明确许可，尾音收稳。'),
    ('op.arrival', '战术简报', '两道命令紧密衔接，明确目标。'),
    ('op.hq.critical.original', '总部危急', '第一句报险，第二句对驾驶员说，紧迫中带关心。'),
    ('op.victory', '胜利', '先向全队确认，再带一点释然。'),
    ('op.defeat', '败北', '接受损失，克制地指挥撤退。'),
]
design = 'Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign'
base = 'Qwen/Qwen3-TTS-12Hz-1.7B-Base'
revisions = {design:'5ecdb67327fd37bb2e042aab12ff7391903235d3',base:'fd4b254389122332181a7c3db7f27e918eec64e3'}
identity = ("Young adult American woman, early twenties, natural light middle register. "
            "You are Rose on a live headset, speaking directly to a pilot you know well. "
            "Spontaneous conversational American English. Lively, clear, connected vowels, easy changes of pitch, audible human breath. "
            "Your confidence comes from quick thinking, not a low voice. No dramatic announcer projection.")
takes = {'C1':('03 原声参考', 'Direct ICL from the selected 03 WAV'),
         'C2':('03 分场表演', 'Selected 03 speaker embedding with new original scene-specific performances')}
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

def render(voice, idx, prompt=None, coach=None):
    key, label, direction = script[idx]
    cue = live[key]
    uid = key + '.' + voice.lower()
    title, instruct = takes[voice]
    if coach:
        direction = coach[1]

    start = time.monotonic()
    trials = []
    print('Recording',uid,flush=True)
    for trial in range(2):
        seed = 26124000 + int(voice[-1])*100 + (400 if coach else 0) + idx*10 + trial
        torch.manual_seed(seed)
        line = cue['text']
        if idx == 4:
            line = 'Mission lost. Fall back!'
        if idx == 3:
            line = 'Mission complete! We did it!'
        with torch.inference_mode():
            wavs, sr = model.generate_voice_clone(text=line,language='English',voice_clone_prompt=prompt,max_new_tokens=128)
        x = np.asarray(wavs[0],dtype=np.float32).reshape(-1)
        if not np.isfinite(x).all() or np.max(np.abs(x)) < .01:
            continue
        active = np.flatnonzero(np.abs(x) > np.max(np.abs(x))*.003)
        x = x[max(0,active[0]-int(.075*sr)):active[-1]+int(.14*sr)+1]
        seconds = len(x)/sr
        if seconds < .65:
            continue
        trials.append((seconds,seed,x,sr))
        if seconds+.075 <= cue['maxSeconds']:
            break
    seconds,seed,x,sr = min(trials,key=lambda a:a[0])
    wav = ROOT/(uid+'.wav')
    sf.write(wav,x,sr,subtype='PCM_16')
    files, encoded = {}, {}
    for mode, filt in filters.items():
        dest = ROOT/(uid+'-'+mode+'.mp3')
        subprocess.run(['ffmpeg','-v','error','-y','-i',str(wav),'-af',filt,'-ar','24000','-ac','1','-b:a','64k',str(dest)],check=True)
        rel = dest.relative_to(LAB).as_posix()
        files[mode] = rel
        hashes[rel] = digest(dest)
        encoded[mode] = float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',str(dest)]))
    # A long audition stays available for listening, never treated as runtime-ready.
    fits = max(encoded.values()) <= cue['maxSeconds']
    record = dict(id=uid,role='operator',voice=voice,voiceLabel=voice+' · '+title,scene=cue['scene'],
        sceneLabel=label,style=title,identity=instruct,direction=direction,text=cue['text'],synthesisText=line,
        seconds=round(seconds,3),encoded_seconds=encoded,files=files,seed=seed,wall=round(time.monotonic()-start,2),
        maxSeconds=8,runtimeLimit=cue['maxSeconds'],fitsRuntime=fits,runtimeId=key,
        source_revision=BATCH.lower(),method='Base ICL from approved 03',
        reference_id=anchors.get(voice,uid),wav_sha256=digest(wav))
    if coach:
        signal = model.create_voice_clone_prompt(ref_audio=str(wav),ref_text=line,x_vector_only_mode=True)[0]
        similarity = torch.nn.functional.cosine_similarity(signal.ref_spk_embedding.flatten().float(),master.ref_spk_embedding.flatten().float(),dim=0)
        record.update(speaker_similarity=round(float(similarity),4),method='03 embedding + performance guide',guide=coach[0],guide_seed=coach[2])
    rows.append(record)
    print(uid,seed,encoded,'fits runtime',fits,flush=True)
    return wav

anchor = next(r for r in json.loads((LAB/'p02-r2/report.json').read_text()) if r['id']=='op.hq.critical.original.b3')
path = pathlib.Path('tools/voice-lab/references/p02/op.hq.critical.original.b3.wav')
assert digest(path) == anchor['wav_sha256'] == 'c93d69a8a90c66462c323026cdac6154d69f6837ad52dca25995be228f479202'
anchors = {v:'P02-R2/'+anchor['id'] for v in takes}
scenes = [
    (0,"All clear, you're good to go!","The last indicator turned green. A crisp, relaxed go-ahead with a flicker of a smile. Say it to a friend in one breath, a tiny lift on the name, land on the clearance."),
    (1,"Get those gates open. Head straight to the tower!","You have three seconds to get your teammate moving. Quick, bright, clear, tightly linked words. A shift of emphasis between the two actions, confident and calm."),
    (3,"Oh, you made it! We actually did it!","Your friend just made it out alive. Catch your breath, break into a relieved, delighted half-laugh as the news sinks in. Smile on the second thought."),
    (4,"We lost the bridge. Get out of there!","The news hits you hard for just a moment. Then you urgently pull your friend out of danger, a quick breath and a sharp, protective order.")
]
model=load(design)
guides={}
for idx,line,note in scenes:
    seed=26123001+idx
    torch.manual_seed(seed)
    with torch.inference_mode():
        sounds,sr=model.generate_voice_design(text=line,language='English',instruct=identity+' '+note,max_new_tokens=128)
    guide=ROOT/f'guide-{idx}.wav'
    sf.write(guide,sounds[0],sr)
    guides[idx]=(guide,seed)
    print('Guide',idx,flush=True)
del model
gc.collect()
model=load(base)
master=model.create_voice_clone_prompt(ref_audio=str(path),ref_text=anchor['synthesisText'],x_vector_only_mode=False)[0]
prior=json.loads((LAB/'p02-r2/manifest.json').read_text())
for file in anchor['files'].values():
    assert digest(LAB/file)==prior['sha256'][file]
    hashes[file]=prior['sha256'][file]
rows.append(dict(anchor,voiceLabel='精选 03 · 已通过',sceneLabel='总部危急',style='原文件 · 已通过',direction='保留原始录音，供每次比较。'))
for idx,line,note in scenes:
    render('C1',idx,[master])
    guide,seed=guides[idx]
    expressive=model.create_voice_clone_prompt(ref_audio=str(guide),ref_text=line,x_vector_only_mode=False)[0]
    directed=dataclasses.replace(expressive,ref_spk_embedding=master.ref_spk_embedding)
    render('C2',idx,[directed],(line,note,seed))
assert len(rows)==9 and len(hashes)==18
save(ROOT/'manifest.json',dict(revision=BATCH,models=revisions,anchors=anchors,filters=filters,
    status='audition only',script_sha256=digest(SOURCE),sha256=hashes,reference_sha256=digest(path),guide_identity=identity,
    prior_selection={'pass':[anchor['id']], 'fail':['op.launch.b1','op.arrival.b1','op.victory.b4','op.defeat.b3']},
    notes='Preserve the young, natural quality of the single selected read. Avoid synthetic, overly mature or flat delivery. Mouth animation is excluded from approval.'))
save(ROOT/'report.json',rows)
save(ROOT/'review.json',dict(batch=BATCH,decisions={anchor['id']:dict(status='pass',issues=[],note='精选 03 原文件。仅此条通过。')}))
catalog=json.loads((LAB/'catalog.json').read_text())
catalog['versions'].append(dict(id=BATCH,label='Rose · 以精选 03 为参考',run=int(os.environ['GITHUB_RUN_ID']),
    report=BATCH.lower()+'/report.json',review=BATCH.lower()+'/review.json',items=rows))
catalog['latest']=BATCH
save(LAB/'catalog.json',catalog)
