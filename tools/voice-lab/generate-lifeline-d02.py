"""Mission 01, D02. One short rehearsal. No changes to the shipped sound bank."""
import copy
import difflib
import gc
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import time

from huggingface_hub import snapshot_download
import numpy as np
import soundfile as sf
import torch
import torchaudio
from qwen_tts import Qwen3TTSModel
from transformers import WhisperForConditionalGeneration, WhisperProcessor

BATCH = 'P05-R1-LIFELINE'
LAB = Path('public/voice-lab')
DEST = LAB / BATCH.lower()
WAV = DEST / 'masters'
WAV.mkdir(parents=True)
SR = 24000
torch.set_num_threads(4)
torch.set_num_interop_threads(1)


def read(path):
    return json.loads(path.read_text(encoding='utf-8'))


def write(path, data):
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def audio(path, expected):
    assert sha(path) == expected, path
    if path.suffix == '.wav':
        x, sr = sf.read(path, dtype='float32')
        assert sr == SR and x.ndim == 1
        return x
    raw = subprocess.check_output(['ffmpeg', '-v', 'error', '-i', str(path),
                                   '-ar', str(SR), '-ac', '1', '-f', 'f32le', '-'])
    return np.frombuffer(raw, dtype='<f4').copy()


def model(name, revision):
    return Qwen3TTSModel.from_pretrained(snapshot_download(name, revision=revision),
        device_map='cpu', dtype=torch.float32, attn_implementation='sdpa')


def textkey(s):
    s = s.lower().replace("they are", "they're").replace("i have", "i've")
    s = s.replace("i will", "i'll").replace('tell them', "tell 'em")
    s = s.replace("first one is", "first one's").replace('3', 'three').replace('6', 'six')
    return re.sub('[^a-z]', '', s)


def hear(x):
    raw = torchaudio.functional.resample(torch.from_numpy(x.copy()), SR, 16000)
    inputs = processor(raw.numpy(), sampling_rate=16000, return_tensors='pt').input_features
    with torch.inference_mode():
        tokens = recognizer.generate(inputs, max_new_tokens=44, num_beams=3)
    return processor.batch_decode(tokens, skip_special_tokens=True)[0].strip()


def trim(samples):
    x = np.asarray(samples, dtype=np.float32).reshape(-1)
    assert np.isfinite(x).all() and np.max(np.abs(x)) > .01
    active = np.flatnonzero(np.abs(x) > max(.0018, np.max(np.abs(x))*.009))
    return x[max(0, active[0]-1440):active[-1]+2640].copy()


script = Path('public/lifeline-script/d02.html')
pattern = r'<article id="([^"]+)"><b>([^<]+)</b>.*?· ([\d.]+)s</a>\s*<p lang="en-US">([^<]+)</p>\s*<p>([^<]+)</p>'
cues = re.findall(pattern, script.read_text(encoding='utf-8'))
assert len(cues) == 11
base = read(LAB/'p01/manifest.json')
ash = base['references']['pilot']
assert ash['sha256'] == 'c4e99ad610d07600c7b15b92c0430a63391139bb7c21938b3a2580aab4d41f55'
rose = read(LAB/'p02-r8-last-stand/manifest.json')
assert rose['reference_sha256'] == 'c93d69a8a90c66462c323026cdac6154d69f6837ad52dca25995be228f479202'
assert base['model_revision'] == rose['model_revision']
p03 = read(LAB/'p03-r9-bastion/manifest.json')
duncan = next(r for r in read(LAB/'p03-r9-bastion/report.json') if r['id']=='bastion.voice.r4a1')
assert duncan['seed'] == 23207 and p03['model_revision'] == '5ecdb67327fd37bb2e042aab12ff7391903235d3'
r7 = Path('public/voice-review/p02-r7')
guides = {r['runtimeId']:r for r in read(r7/'playlist.json')['tracks']}
design_id = 'Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign'
design = model(design_id, p03['model_revision'])
processor = WhisperProcessor.from_pretrained('openai/whisper-base.en')
recognizer = WhisperForConditionalGeneration.from_pretrained('openai/whisper-base.en').eval()


def direct(line, instruction, seed):
    torch.manual_seed(seed)
    with torch.inference_mode():
        w, sr = design.generate_voice_design(text=line, language='English',
            instruct=instruction, max_new_tokens=192)
    assert sr == SR
    return trim(w[0])


# Preserve the original P03 actor's design and starting seed. Score against A1.
duncan_direction = p03['identity'] + ' Performance: Talking quietly to an old friend over the radio. ' \
    'You promised the men you would ask. Understate the concern. Let trucks fall gently.'
duncan_reads = [(seed, direct(cues[8][3], duncan_direction, seed)) for seed in (23207, 24204)]
radar_direction = ('Original character. A civilian-sounding male American radar technician in his early thirties. '
    'Clear, lightly nasal mid register, dry and practical, quick informal diction, not a presenter. '
    'He is sheltering behind sandbags. Project over distant gunfire but stay calm. Three short thoughts. '
    'Speak into a clean close mic without sound effects or distortion.')
radar_reads = [(seed, direct(cues[2][3], radar_direction, seed)) for seed in (51233, 51937)]
del design
gc.collect()
tts = model(base['model'], base['model_revision'])


def prompt(x, line=None):
    return tts.create_voice_clone_prompt(ref_audio=(x, SR), ref_text=line,
        x_vector_only_mode=line is None)[0]


def similarity(a, b):
    return round(float(torch.nn.functional.cosine_similarity(
        a.ref_spk_embedding.float().flatten(), b.ref_spk_embedding.float().flatten(), dim=0)), 4)


dpath = duncan['files']['clean']
refs = {
    'Ash': prompt(audio(Path(ash['path']), ash['sha256']), ash['text']),
    'Rose': prompt(audio(Path('tools/voice-lab/references/p02/op.hq.critical.original.b3.wav'),
                         rose['reference_sha256']), 'HQ critical! We need you back.'),
    'Duncan': prompt(audio(LAB/dpath, p03['sha256'][dpath]), duncan['text'])
}
delivery = {}


def guide(key, person):
    if key == 'master':
        return refs[person]
    if key not in delivery:
        entry = guides[key]
        src = entry['files']['clean']
        g = prompt(audio(r7/src['path'], src['sha256']), entry['text'])
        # The acting reference supplies rhythm only. Always use the confirmed speaker.
        g.ref_spk_embedding = refs[person].ref_spk_embedding.clone()
        delivery[key] = g
    return delivery[key]


# Performance references and short location notes in D02 script order.
plan = [
    ('Rose', 'op.hq.attack.alt', '西岸', '瞄见车队暴露。第二句比第一句急。'),
    ('Ash', 'master', '西岸', '战机掠过车队，有把握护住他们。'),
    ('Highwatch', None, '断桥', '隔着碎石声报人数，短句，有点喘。'),
    ('Rose', 'op.arrival', '呼叫货站', '试着联系另一个台站，留出回答的空隙。'),
    ('Highwatch', 'master', '接人', '抢在安静中接话，自己提出去守货站。'),
    ('Highwatch', 'master', '货站通电', '在另一头回应，正式地试一次新电台。'),
    ('Rose', 'op.victory', '货站通电', '认出了声音，笑意收在呼号里。'),
    ('Ash', 'pilot.victory', '机尾', '压低声音，别让搀着同伴的人着急。'),
    ('Duncan', None, '山口', '替身边的人问一句，担心藏在话里。'),
    ('Ash', 'pilot.victory', '过桥', '向山口的战友报个好消息。'),
    ('Rose', 'op.victory', '过桥', '被司机逗笑，提醒 Ash 往下看。')
]
rows, hashes, records, takes = [], {}, {}, []
filters = rose['filters']


def publish(key, x, meta):
    source = WAV/(key+'.wav')
    sf.write(source, x, SR, subtype='PCM_24')
    files, lengths = {}, {}
    for mode, chain in filters.items():
        mp3 = DEST/(key+'-'+mode+'.mp3')
        subprocess.run(['ffmpeg','-v','error','-y','-i',str(source),'-af',chain,
                        '-ar','24000','-ac','1','-b:a','96k',str(mp3)], check=True)
        seconds = float(subprocess.check_output(['ffprobe','-v','error','-show_entries',
            'format=duration','-of','default=noprint_wrappers=1:nokey=1',str(mp3)]))
        files[mode] = mp3.relative_to(LAB).as_posix()
        lengths[mode] = round(seconds, 3)
        hashes[files[mode]] = sha(mp3)
    return dict(meta,id=key,files=files,seconds=round(len(x)/SR,3),encoded_seconds=lengths,
                wav_sha256=sha(source),source_revision=BATCH)


for i, ((event, label, budget, line, zh), (person, ref, location, note)) in enumerate(zip(cues, plan), 1):
    start = time.monotonic()
    options = []
    for attempt in range(3):
        used = ref
        if ref is None:
            seed, x = (duncan_reads if person=='Duncan' else radar_reads)[attempt]
            used = 'VoiceDesign'
        else:
            if attempt == 1 and person != 'Highwatch':
                used = 'master' if ref != 'master' else 'pilot.launch'
            seed = 510000 + i*31 + attempt
            torch.manual_seed(seed)
            with torch.inference_mode():
                w, sr = tts.generate_voice_clone(text=line, language='English',
                    voice_clone_prompt=[guide(used, person)], max_new_tokens=192)
            assert sr == SR
            x = trim(w[0])
        transcript = hear(x)
        distance = 1 - difflib.SequenceMatcher(None,textkey(line),textkey(transcript)).ratio()
        sample = prompt(x)
        sims = {who:similarity(sample,p) for who,p in refs.items()}
        sim = sims.get(person, 1.)
        seconds = round(len(x)/SR,3)
        mismatch = max(0, seconds - float(budget))
        score = 12*distance + 1.9*mismatch + .19*abs(seconds-float(budget)) - sim
        if person == 'Highwatch' and i == 3:
            score += .4*max(sims.values())
        if seconds < .65 or seconds > 5.8:
            score += 12
        info = dict(seed=seed,guide=used,heard=transcript,seconds=seconds,similarities=sims,
                    transcriptMatch=distance==0,score=round(score,4))
        print(i, person, info, flush=True)
        options.append((score,x,info))
        if ref is None:
            if attempt == 1:
                break
        elif distance == 0 and mismatch < .10 and sim >= .67:
            break
    _, x, best = min(options, key=lambda z:z[0])
    if i==3:
        refs['Highwatch'] = prompt(x, line)
    key = 'lifeline.part-i.valley.'+event
    records[key] = dict(selected=best, attempts=[z[2] for z in options])
    item = dict(role='operator' if person=='Rose' else 'pilot',voice=person,
                voiceLabel=f'{i:02} · {person}',style=location,scene=event,sceneLabel=location,
                text=line,translation=zh,shortText=zh,direction=note,identity=person,
                maxSeconds=9,targetSeconds=float(budget),wall=round(time.monotonic()-start,2),
                transcript=best['heard'],seed=best['seed'],speaker=person,locale='en-US')
    rows.append(publish(key, x, item))
    takes.append(x)

# A single mobile-friendly rehearsal with short ellipses for gameplay, no combat bed.
parts, timeline, position = [], [], 0
for i, (x, gap) in enumerate(zip(takes,[.2,.27,1.26,.86,1.08,1.85,.36,1.38,1.36,1.82,.65])):
    peak = max(.001,float(np.abs(x).max()))
    level = max(.001,float(np.sqrt(np.mean(x**2))))
    part = x*min(.8/peak,.105/level)
    parts.extend([np.zeros(round(gap*SR),np.float32),part])
    position += round(gap*SR)
    timeline.append(dict(id=rows[i]['id'],start=round(position/SR,3),end=round((position+len(x))/SR,3)))
    position += len(x)
mix = publish('lifeline.d02.read',np.concatenate(parts),dict(role='pilot',voice='ALL',
    voiceLabel='00 · 全员连听',style='D02 · 11 句',scene='read',sceneLabel='全关对白连听',
    text='Lifeline / Red Span · Full radio read',direction='停顿压缩，仅供对白审听。',identity='Ensemble',
    maxSeconds=130,wall=0,timeline=timeline))
rows.insert(0,mix)
write(DEST/'report.json',rows)
write(DEST/'manifest.json',dict(revision=BATCH,locale='en-US',status='unapproved audition only',
    sha256=hashes,sourceScript=sha(script),model=base['model'],model_revision=base['model_revision'],
    design=design_id,designRevision=p03['model_revision'],duncan=duncan_direction,radar=radar_direction,
    filters=filters,masterHashes=dict(Ash=ash['sha256'],Rose=rose['reference_sha256'],
    Duncan=p03['sha256'][dpath],Highwatch=rows[3]['wav_sha256']),
    guides={k:guides[k] for k in delivery},diagnostics=records))
catalog=read(LAB/'catalog.json')
catalog['versions'].append(dict(id=BATCH,label='生命线 D02 · 红桥河谷 · 11 句与整段连听',
    archive=BATCH.lower()+'/',report=BATCH.lower()+'/report.json',run=int(os.environ['GITHUB_RUN_ID']),items=rows))
catalog['latest']=BATCH
write(LAB/'catalog.json',catalog)
print('Review ready',len(rows),mix['seconds'],flush=True)
