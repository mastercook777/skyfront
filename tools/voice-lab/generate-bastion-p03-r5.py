"""BASTION pickups with the approved A1 settings and the exact readiness excerpt."""

import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import subprocess

from huggingface_hub import snapshot_download
import numpy as np
from qwen_tts import Qwen3TTSModel
import soundfile as sf
import torch
import torchaudio
from transformers import WhisperForConditionalGeneration, WhisperProcessor


BATCH = 'P03-R5-BASTION'
LAB = Path('public/voice-lab')
OUTPUT = LAB / BATCH.lower()
MASTERS = OUTPUT / 'masters'
TAKES = (
    ('a', 'A · 克制回报', 'Bastion down.',
     'You are checking in with Rose, a teammate you have flown with for years. '
     'Your aircraft has just been hit. You have a moment to tell her you are going down. '
     'Hold your nerve. Say the callsign clearly and let down fall with quiet finality. '
     'One compact, close, matter-of-fact report in your ordinary speaking voice.'),
    ('b', 'B · 受击急报', 'Bastion down!',
     'You are checking in with Rose, a teammate you have flown with for years. '
     'A sudden hit just knocked the breath out of you. Report it in one urgent burst. '
     'Keep your veteran baritone grounded, with a little physical effort on down. '
     'Stay in control and finish the word clearly.'),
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


def transcribe(processor, recognizer, audio, sr):
    speech = torchaudio.functional.resample(torch.from_numpy(audio), sr, 16000)
    features = processor(speech.numpy(), sampling_rate=16000, return_tensors='pt').input_features
    with torch.inference_mode():
        tokens = recognizer.generate(features, max_new_tokens=32, num_beams=3)
    return processor.batch_decode(tokens, skip_special_tokens=True)[0].strip()


def generate(model, processor, recognizer, seed, identity, text, direction):
    for attempt in range(4):
        actual_seed = seed + 997 * attempt
        torch.manual_seed(actual_seed)
        with torch.inference_mode():
            waves, sr = model.generate_voice_design(
                text=text, language='English', instruct=identity + ' Performance: ' + direction,
                max_new_tokens=128,
            )
        audio = np.asarray(waves[0], dtype=np.float32).reshape(-1)
        if not (.54 < len(audio) / sr < 1.58 and np.isfinite(audio).all() and np.max(np.abs(audio)) > .02):
            print('Retry signal or duration', actual_seed, len(audio) / sr, flush=True)
            continue
        heard = transcribe(processor, recognizer, audio, sr)
        print('Speech check', actual_seed, round(len(audio) / sr, 3), heard, flush=True)
        if transcript_key(heard) == transcript_key(text):
            return audio, sr, actual_seed, heard
    raise RuntimeError('Check the complete down call and its duration before publishing')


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
    prior = LAB / 'p03-r4-bastion'
    old = {r['id']: r for r in read(prior / 'report.json')}
    manifest = read(prior / 'manifest.json')
    assert manifest['model'] == 'Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign'
    a1 = old['bastion.voice.r4a1']
    laugh = old['bastion.laugh.a']
    a1['source_revision'] = 'P03-R4-BASTION'
    assert a1['wav_sha256'] == 'bf489826eceda864855a130dd810d897a3576297815e53a786e71e4e378ab7e8'
    hashes = {}
    for row in (a1, laugh):
        for rel in row['files'].values():
            assert digest(LAB / rel) == manifest['sha256'][rel]
            hashes[rel] = manifest['sha256'][rel]

    MASTERS.mkdir(parents=True, exist_ok=False)
    stem = 'bastion.ready.r5'
    ready = MASTERS / f'{stem}.wav'
    shutil.copyfile(Path('tools/voice-lab/references/p03') / ready.name, ready)
    assert digest(ready) == 'd25d7a0002e658a9f02cacb318b40f8482bdb5249b63c39986f5a38a8a3001f2'
    audio, sr = sf.read(ready, dtype='float32')
    assert sr == 24000 and len(audio) == 26880
    files, times = encode(ready, stem, hashes)
    rows = [dict(
        id=stem, role='pilot', voice='A', voiceLabel='A1 · 原音截取', style='出击短句',
        scene='ready', sceneLabel='出击就绪', text='Bastion ready.', seconds=len(audio) / sr,
        maxSeconds=1.8, encoded_seconds=times, files=files, wav_sha256=digest(ready),
        excerpt_of=a1['id'], source_frames=[0, len(audio)],
    )]

    torch.set_num_threads(4)
    torch.set_num_interop_threads(1)
    snapshot = snapshot_download(manifest['model'], revision=manifest['model_revision'])
    model = Qwen3TTSModel.from_pretrained(
        snapshot, device_map='cpu', dtype=torch.float32, attn_implementation='sdpa',
    )
    asr = 'openai/whisper-base.en'
    processor = WhisperProcessor.from_pretrained(asr)
    recognizer = WhisperForConditionalGeneration.from_pretrained(asr).eval()
    rows[0]['transcript'] = transcribe(processor, recognizer, audio, sr)
    print('Readiness excerpt', rows[0]['transcript'], flush=True)
    for variant, label, text, direction in TAKES:
        stem = f'bastion.shotdown.r5{variant}'
        audio, sr, actual_seed, heard = generate(
            model, processor, recognizer, a1['seed'], manifest['identity'], text, direction,
        )
        master = MASTERS / f'{stem}.wav'
        sf.write(master, audio, sr, subtype='PCM_16')
        files, times = encode(master, stem, hashes)
        rows.append(dict(
            id=stem, role='pilot', voice='A', voiceLabel=label, style='VoiceDesign',
            scene='shotdown', sceneLabel='击坠', text=text, seconds=round(len(audio) / sr, 3),
            encoded_seconds=times, files=files, maxSeconds=1.65, seed=actual_seed,
            direction=direction, transcript=heard, wav_sha256=digest(master),
        ))
    assert rows[1]['wav_sha256'] != rows[2]['wav_sha256']
    rows.extend([a1, laugh])
    write(OUTPUT / 'report.json', rows)
    write(OUTPUT / 'manifest.json', dict(
        revision=BATCH, model=manifest['model'], model_revision=manifest['model_revision'],
        identity=manifest['identity'], sha256=hashes, retained=[a1['id'], laugh['id']],
    ))
    review = f'reviews/{BATCH.lower()}.json'
    (LAB / review).parent.mkdir(exist_ok=True)
    write(LAB / review, dict(schema='skyfront.voice-review.v2', batch=BATCH, decisions={
        laugh['id']: dict(status='pass', issues=[], note='R1 已通过，原音保留。'),
        a1['id']: dict(status='pass', issues=[], note='R4 已通过，日常声线基准。'),
    }))
    catalog['versions'].append(dict(
        id=BATCH, label='VF-02 BASTION · A1 出击与击坠', run=int(os.environ['GITHUB_RUN_ID']),
        report=f'{BATCH.lower()}/report.json', review=review, items=rows,
    ))
    catalog['latest'] = BATCH
    write(LAB / 'catalog.json', catalog)


if __name__ == '__main__':
    main()
