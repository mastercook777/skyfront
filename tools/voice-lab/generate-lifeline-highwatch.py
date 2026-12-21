"""Mission 01, D02. Highwatch pickup only. No changes to the shipped sound bank."""
import difflib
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

BATCH = 'P05-R2-LIFELINE'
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

prior = LAB/'p05-r1-lifeline'
old = read(prior/'manifest.json')
original, *rows = read(prior/'report.json')
assert old['sourceScript'] == sha(script) and len(rows) == 11
for row, (key, _, _, line, _) in zip(rows, cues):
    assert row['text']==line and row['id']=='lifeline.part-i.valley.'+key
    for rel in row['files'].values():
        assert sha(LAB/rel) == old['sha256'][rel]
hashes = {rel:old['sha256'][rel] for j,r in enumerate(rows) if j!=2 for rel in r['files'].values()}
filters = old['filters']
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



processor = WhisperProcessor.from_pretrained('openai/whisper-base.en')
recognizer = WhisperForConditionalGeneration.from_pretrained('openai/whisper-base.en').eval()
tts = model(old['model'], old['model_revision'])


def guide(i):
    row = rows[i]
    path = row['files']['clean']
    x = audio(LAB/path,old['sha256'][path])
    return tts.create_voice_clone_prompt(ref_audio=(x,SR),ref_text=row['text'],x_vector_only_mode=False)[0]


anchor = guide(2)
other = guide(4)
other.ref_spk_embedding = anchor.ref_spk_embedding.clone()
takes = []
for attempt in range(8):
    # Keep the scripted spelling on screen. Two separated English words cue the initial /h/.
    spoken = ('High Watch here. Three of us. No way down.',
              'High Watch here! Three of us, no way down.',
              'Highwatch here. Three of us. No way down.',
              'High Watch here, three of us. No way down.')[attempt%4]
    seed = 53130+attempt
    torch.manual_seed(seed)
    reference = other if attempt%3 != 1 else anchor
    with torch.inference_mode():
        waves, sr = tts.generate_voice_clone(text=spoken,language='English',
            voice_clone_prompt=[reference],max_new_tokens=160)
    assert sr == SR
    x = trim(waves[0])
    length = len(x)/sr
    transcript = hear(x)
    exact = textkey(transcript) == textkey(cues[2][3])
    match = tts.create_voice_clone_prompt(ref_audio=(x,sr),x_vector_only_mode=True)[0]
    similarity = float(torch.nn.functional.cosine_similarity(
        match.ref_spk_embedding.float().flatten(), anchor.ref_spk_embedding.float().flatten(),dim=0))
    info = dict(seed=seed,guide=5 if reference is other else 3,spoken=spoken,seconds=round(length,3),
                heard=transcript,match=exact,similarity=round(similarity,5))
    print(info,flush=True)
    score = (0 if exact else 20) + 3*max(0,length-3.04) + abs(length-2.7)*.32 - similarity
    takes.append((score, x, info))
    if exact and similarity>.96 and 2.15<length<2.99:
        break
_, selected, check = min(takes,key=lambda a:a[0])
assert check['match'] and check['seconds']<3.17, 'No verified short pickup. Preserve R1.'
meta = dict(rows[2],transcript=check['heard'],seed=check['seed'],wall=0,
            voiceLabel='03 · Highwatch',style='断桥 · 呼号补录')
rows[2] = publish(rows[2]['id'],selected,meta)
# Build a review-only reel from the selected candidate files in each mix.
# All ten inherited standalone clean/radio pairs remain bit-identical.
timeline=[]
mixfiles={}
encoded={}
for mode in ('clean','radio'):
    parts=[]
    position=0
    for row,gap in zip(rows,[.2,.27,1.26,.86,1.08,1.85,.36,1.38,1.36,1.82,.65]):
        path=row['files'][mode]
        x=audio(LAB/path,hashes[path])
        frames=round(gap*SR)
        parts.extend([np.zeros(frames,np.float32),x])
        position+=frames
        start=position/SR
        position+=len(x)
        if mode=='clean':
            timeline.append(dict(id=row['id'],start=round(start,3),end=round(position/SR,3)))
        else:
            assert abs(position/SR-timeline[len(parts)//2-1]['end'])<.003
    reel = np.concatenate(parts)
    assert np.max(np.abs(reel)) < 1
    master=WAV/('reel-'+mode+'.wav')
    sf.write(master,reel,SR,subtype='PCM_24')
    mp3=DEST/('lifeline.d02.read-'+mode+'.mp3')
    subprocess.run(['ffmpeg','-v','error','-y','-i',str(master),'-b:a','128k',str(mp3)],check=True)
    path=mp3.relative_to(LAB).as_posix()
    hashes[path]=sha(mp3)
    mixfiles[mode]=path
    encoded[mode]=round(float(subprocess.check_output(['ffprobe','-v','error','-show_entries',
        'format=duration','-of','default=noprint_wrappers=1:nokey=1',str(mp3)])),3)
mix = dict(original,files=mixfiles,encoded_seconds=encoded,seconds=timeline[-1]['end'],
           source_revision=BATCH,timeline=timeline)
mix.pop('wav_sha256',None)
rows.insert(0,mix)
write(DEST/'report.json',rows)
write(DEST/'manifest.json',dict(revision=BATCH,status='unapproved audition only',sha256=hashes,
    inherited='P05-R1-LIFELINE',inheritedReport=sha(prior/'report.json'),reference=old['masterHashes'],
    model=old['model'],model_revision=old['model_revision'],filters=filters,
    selected=check,attempts=[t[2] for t in takes],sourceScript=sha(script)))
catalog=read(LAB/'catalog.json')
catalog['versions'].append(dict(id=BATCH,label='生命线 D02 · Highwatch 补录 · 全员连听',
    archive=BATCH.lower()+'/',report=BATCH.lower()+'/report.json',run=int(os.environ['GITHUB_RUN_ID']),items=rows))
catalog['latest']=BATCH
write(LAB/'catalog.json',catalog)
print('Verified single pickup and 10 inherited pairs',mix['seconds'])
