"""BASTION casting, two continuous readings with the R1 VoiceDesign settings."""

import hashlib
import json
import os
from pathlib import Path
import re
import subprocess

from huggingface_hub import snapshot_download
import numpy as np
from qwen_tts import Qwen3TTSModel
import soundfile as sf
import torch
import torchaudio
from transformers import WhisperForConditionalGeneration, WhisperProcessor


BATCH = 'P03-R4-BASTION'
LAB = Path('public/voice-lab')
OUTPUT = LAB / BATCH.lower()
MASTERS = OUTPUT / 'masters'
MODEL = 'Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign'
REVISION = '5ecdb67327fd37bb2e042aab12ff7391903235d3'
IDENTITY = (
    'Native General American English-speaking man, 42 years old. Naturally low-mid '
    'baritone, gently seasoned with age, grounded resonance and clear consonants. '
    'Original English-language science-fiction animation character, a former transport '
    'pilot. Speak close to a clean microphone, with no equipment noises or radio filter. '
    'Warm easy conversational tone with a light natural grain, unhurried and personable. '
    'His pitch lands naturally, and he stays easy to understand under pressure.'
)
LINE = "Bastion ready. Take your time, Rose. I'm not going anywhere."
READINGS = (
    ('a1', 'A1 · 沉着从容',
     'You are checking in with Rose, a teammate you have flown with for years. '
     'Bastion ready is one quiet, confident thought. Let ready come to rest. '
     'After a short beat, reassure her in your ordinary speaking voice. '
     'Keep your breathing easy and let the last few words trail down gently.'),
    ('a2', 'A2 · 熟人间的笑意',
     'You are strapped in, relaxed and absolutely sure of yourself. Deliver Bastion ready '
     'with calm finality, then pause briefly. You know Rose very well. '
     'Let a small affectionate smile appear as you say her name. Your last line is '
     'a dry, understated joke shared just between you two, in the same easy register.'),
)


def read(path):
    return json.loads(path.read_text(encoding='utf-8'))


def write(path, value):
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def transcript_key(text):
    # English recognizers can spell the spoken callsign as a personal name.
    text = re.sub(r'\b(?:bastian|bastien)\b', 'bastion', text.lower())
    return re.sub('[^a-z]', '', text.replace('i am', 'im'))


def generate(model, processor, recognizer, seed, direction):
    for attempt in range(3):
        actual_seed = seed + 997 * attempt
        torch.manual_seed(actual_seed)
        with torch.inference_mode():
            waves, sr = model.generate_voice_design(
                text=LINE, language='English', instruct=IDENTITY + ' Performance: ' + direction,
                max_new_tokens=192,
            )
        audio = np.asarray(waves[0], dtype=np.float32).reshape(-1)
        if not (2.5 < len(audio) / sr < 7.8 and np.isfinite(audio).all() and np.max(np.abs(audio)) > .02):
            continue
        speech = torchaudio.functional.resample(torch.from_numpy(audio), sr, 16000)
        features = processor(speech.numpy(), sampling_rate=16000, return_tensors='pt').input_features
        with torch.inference_mode():
            tokens = recognizer.generate(features, max_new_tokens=64, num_beams=3)
        heard = processor.batch_decode(tokens, skip_special_tokens=True)[0].strip()
        print('Speech check', actual_seed, round(len(audio) / sr, 3), heard, flush=True)
        if transcript_key(heard) == transcript_key(LINE):
            return audio, sr, actual_seed, heard
    raise RuntimeError('Check script and timing before publishing this reading')


def encode(master, stem, hashes):
    files, times = {}, {}
    for mode in ('clean', 'radio'):
        target = OUTPUT / f'{stem}-{mode}.mp3'
        filters = ['-af', 'highpass=f=260,lowpass=f=3650'] if mode == 'radio' else []
        subprocess.run([
            'ffmpeg', '-v', 'error', '-y', '-i', str(master), *filters,
            '-ar', '24000', '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '128k', str(target),
        ], check=True)
        rel = target.relative_to(LAB).as_posix()
        files[mode] = rel
        times[mode] = float(subprocess.check_output([
            'ffprobe', '-v', 'error', '-show_entries', 'format=duration',
            '-of', 'default=noprint_wrappers=1:nokey=1', str(target),
        ], text=True))
        hashes[rel] = digest(target)
    return files, times


def main():
    catalog = read(LAB / 'catalog.json')
    assert not any(v['id'] == BATCH for v in catalog['versions'])
    prior = LAB / 'p03-r2-bastion'
    old = {r['id']: r for r in read(prior / 'report.json')}
    old_hashes = read(prior / 'manifest.json')['sha256']
    laugh = old['bastion.laugh.a']
    ready = old['bastion.ready.r2b']
    ready['source_revision'] = 'P03-R2-BASTION'
    laugh['source_revision'] = 'P03-R1-BASTION'
    seed = laugh['seed']
    assert seed == 23207
    hashes = {}
    for row in (laugh, ready):
        for rel in row['files'].values():
            assert digest(LAB / rel) == old_hashes[rel]
            hashes[rel] = old_hashes[rel]

    MASTERS.mkdir(parents=True, exist_ok=False)
    torch.set_num_threads(4)
    torch.set_num_interop_threads(1)
    snapshot = snapshot_download(MODEL, revision=REVISION)
    model = Qwen3TTSModel.from_pretrained(
        snapshot, device_map='cpu', dtype=torch.float32, attn_implementation='sdpa',
    )
    asr = 'openai/whisper-base.en'
    processor = WhisperProcessor.from_pretrained(asr)
    recognizer = WhisperForConditionalGeneration.from_pretrained(asr).eval()
    rows = []
    for variant, label, direction in READINGS:
        stem = f'bastion.voice.r4{variant}'
        audio, sr, actual_seed, heard = generate(model, processor, recognizer, seed, direction)
        master = MASTERS / f'{stem}.wav'
        sf.write(master, audio, sr, subtype='PCM_16')
        files, times = encode(master, stem, hashes)
        rows.append(dict(
            id=stem, role='pilot', voice='A', voiceLabel=label, style='VoiceDesign',
            scene='casting', sceneLabel='出击回报与日常对话 · 连续试音', text=LINE,
            seconds=round(len(audio) / sr, 3), encoded_seconds=times, files=files, maxSeconds=8,
            seed=actual_seed, direction=direction, transcript=heard, wav_sha256=digest(master),
        ))
    assert rows[0]['wav_sha256'] != rows[1]['wav_sha256']
    rows.extend([laugh, ready])
    write(OUTPUT / 'report.json', rows)
    write(OUTPUT / 'manifest.json', dict(
        revision=BATCH, model=MODEL, model_revision=REVISION, identity=IDENTITY,
        sha256=hashes, retained=[laugh['id'], ready['id']],
    ))
    review = f'reviews/{BATCH.lower()}.json'
    (LAB / review).parent.mkdir(exist_ok=True)
    write(LAB / review, dict(schema='skyfront.voice-review.v2', batch=BATCH, decisions={
        laugh['id']: dict(status='pass', issues=[], note='R1 已通过，原音保留。'),
        ready['id']: dict(status='pending', issues=[], note=''),
    }))
    catalog['versions'].append(dict(
        id=BATCH, label='VF-02 BASTION · A 版日常声线', run=int(os.environ['GITHUB_RUN_ID']),
        report=f'{BATCH.lower()}/report.json', review=review, items=rows,
    ))
    catalog['latest'] = BATCH
    write(LAB / 'catalog.json', catalog)


if __name__ == '__main__':
    main()
