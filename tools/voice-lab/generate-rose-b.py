"""Rose B casting. Run through voice-draft.yml after draft_store.py hydrate."""
import gc, hashlib, json, os, pathlib, subprocess, time
import numpy as np
import soundfile as sf
import torch
from huggingface_hub import snapshot_download
from qwen_tts import Qwen3TTSModel

BATCH = 'P02-R1'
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
identity = ("Native General American English woman of about thirty. An intelligent, composed "
            "flight controller on a carrier bridge speaking to one pilot over a headset. "
            "Natural American vowels, clear consonants. Restrained, intimate screen acting. ")
takes = {
    'B1': ('沉静', identity + "Cool, focused mezzo voice with a firm lower middle register and clean, smooth resonance. "
           "Say the callsign, a short beat, then give clearance with quiet authority. Stress cleared. Brisk falling finish."),
    'B2': ('温润', identity + "An elegant mid-register speaking voice, warm, clear and gently textured with a cool, steady core. "
           "Quick, precise clearance. One small pause after Vanguard. Understated affection for the pilot behind the professionalism. Firm downward ending.")
}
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

def render(voice, idx, prompt=None):
    key, label, direction = script[idx]
    cue = live[key]
    uid = key + '.' + voice.lower()
    title, instruct = takes[voice]
    start = time.monotonic()
    trials = []
    print('Recording',uid,flush=True)
    for trial in range(2):
        seed = 26121600 + int(voice[-1])*100 + idx*10 + trial
        torch.manual_seed(seed)
        line = cue['text']
        if idx == 2:
            line = 'HQ critical! We need you back.'
        with torch.inference_mode():
            if prompt is None:
                wavs, sr = model.generate_voice_design(text=line,language='English',instruct=instruct,max_new_tokens=128)
            else:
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
        source_revision=BATCH.lower(),method='VoiceDesign' if prompt is None else 'Base ICL',
        reference_id=anchors.get(voice,uid),wav_sha256=digest(wav))
    rows.append(record)
    print(uid,seed,encoded,'fits runtime',fits,flush=True)
    return wav

model = load(design)
masters = {}
for voice in takes:
    masters[voice] = render(voice,0)
    anchors[voice] = rows[-1]['id']
del model
gc.collect()
model = load(base)
for voice, wav in masters.items():
    prompt = model.create_voice_clone_prompt(ref_audio=str(wav),ref_text=live['op.launch']['text'],x_vector_only_mode=False)
    for idx in range(1,len(script)):
        render(voice,idx,prompt)

assert len(rows)==10 and len(hashes)==20
save(ROOT/'manifest.json',dict(revision=BATCH,models=revisions,anchors=anchors,filters=filters,
    status='audition only',script_sha256=digest(SOURCE),sha256=hashes))
save(ROOT/'report.json',rows)
catalog = json.loads((LAB/'catalog.json').read_text())
catalog['versions'].append(dict(id=BATCH,label='Rose V4 · B 声线试镜',run=int(os.environ['GITHUB_RUN_ID']),
    report=BATCH.lower()+'/report.json',items=rows))
catalog['latest'] = BATCH
save(LAB/'catalog.json',catalog)
