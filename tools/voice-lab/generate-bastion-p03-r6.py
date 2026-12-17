"""BASTION B pickup from a continuous VoiceDesign performance."""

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


BATCH = 'P03-R6-BASTION'
LAB = Path('public/voice-lab')
OUTPUT = LAB / BATCH.lower()
MASTERS = OUTPUT / 'masters'
LINE = 'Bastion down.'
CONTEXTS = (
    "Bastion down. I'm all right, Rose. Get the others home.",
    "Bastion down. Take it easy, Rose. I'm still here.",
    "Bastion down. Rose, get the others out of here.",
    "Bastion down. Stay with me, Rose. I can still hear you.",
)
DIRECTION = (
    'You are checking in with Rose, a teammate you have flown with for years. '
    'Bastion down is one short, firm thought. A hit has just caught you by surprise. '
    'Let the urgency come through in how promptly you speak. Let down come to rest. '
    'After a clear pause, reassure her in your ordinary speaking voice. '
    'Keep the same mature, low register and let the last few words trail down gently.'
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


def first_report(audio, sr, processor, recognizer):
    # Leave the whole release of "down" and 80 ms of room before the edit.
    step = sr // 100
    frames = audio[:len(audio) // step * step].reshape(-1, step)
    quiet = np.sqrt(np.mean(frames ** 2, axis=1)) < .001
    edges = np.flatnonzero(np.diff(np.r_[False, quiet, False].astype(int)))
    for start, end in edges.reshape(-1, 2):
        if start < 60 or start > 149 or end - start < 13:
            continue
        excerpt = audio[:(start + 8) * step]
        heard = transcribe(processor, recognizer, excerpt, sr)
        print('Pause', int(start), int(end), 'transcript', heard, flush=True)
        if transcript_key(heard) == transcript_key(LINE):
            return excerpt, heard
    return None


def generate(model, processor, recognizer, seed, identity):
    for text in CONTEXTS:
        torch.manual_seed(seed)
        with torch.inference_mode():
            waves, sr = model.generate_voice_design(
                text=text, language='English', instruct=identity + ' Performance: ' + DIRECTION,
                max_new_tokens=192,
            )
        audio = np.asarray(waves[0], dtype=np.float32).reshape(-1)
        if sr != 24000 or len(audio) < 2 * sr or not np.isfinite(audio).all():
            continue
        result = first_report(audio, sr, processor, recognizer)
        if result is None:
            continue
        excerpt, heard = result
        if .02 < np.max(np.abs(excerpt)) < 1:
            return audio, excerpt, sr, heard, text
    raise RuntimeError('No intact first sentence with a clear pause')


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
    prior = LAB / 'p03-r5-bastion'
    old = {row['id']: row for row in read(prior / 'report.json')}
    manifest = read(prior / 'manifest.json')
    assert manifest['model'] == 'Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign'
    assert manifest['model_revision'] == '5ecdb67327fd37bb2e042aab12ff7391903235d3'
    ready = old['bastion.ready.r5']
    take_a = old['bastion.shotdown.r5a']
    a1 = old['bastion.voice.r4a1']
    laugh = old['bastion.laugh.a']
    retained = [ready, take_a, a1, laugh]
    hashes = {}
    for row in retained:
        for path in row['files'].values():
            assert digest(LAB / path) == manifest['sha256'][path]
            hashes[path] = manifest['sha256'][path]
    MASTERS.mkdir(parents=True, exist_ok=False)
    torch.set_num_threads(4)
    torch.set_num_interop_threads(1)
    snapshot = snapshot_download(manifest['model'], revision=manifest['model_revision'])
    model = Qwen3TTSModel.from_pretrained(
        snapshot, device_map='cpu', dtype=torch.float32, attn_implementation='sdpa',
    )
    asr = 'openai/whisper-base.en'
    processor = WhisperProcessor.from_pretrained(asr)
    recognizer = WhisperForConditionalGeneration.from_pretrained(asr).eval()
    complete, excerpt, sr, heard, context = generate(
        model, processor, recognizer, a1['seed'], manifest['identity'],
    )
    stem = 'bastion.shotdown.r6b'
    source = MASTERS / f'{stem}-source.wav'
    master = MASTERS / f'{stem}.wav'
    sf.write(source, complete, sr, subtype='PCM_16')
    sf.write(master, excerpt, sr, subtype='PCM_16')
    files, times = encode(master, stem, hashes)
    take_b = dict(
        id=stem, role='pilot', voice='A', voiceLabel='B · 受击回报', style='连续试音截取',
        scene='shotdown', sceneLabel='击坠', text=LINE, seconds=round(len(excerpt) / sr, 3),
        encoded_seconds=times, files=files, maxSeconds=1.65, seed=a1['seed'],
        direction=DIRECTION, transcript=heard, wav_sha256=digest(master),
        source_text=context, source_frames=[0, len(excerpt)], source_wav_sha256=digest(source),
    )
    rows = [take_a, take_b, ready, a1, laugh]
    write(OUTPUT / 'report.json', rows)
    write(OUTPUT / 'manifest.json', dict(
        revision=BATCH, model=manifest['model'], model_revision=manifest['model_revision'],
        identity=manifest['identity'], sha256=hashes, retained=[row['id'] for row in retained],
    ))
    review = f'reviews/{BATCH.lower()}.json'
    (LAB / review).parent.mkdir(exist_ok=True)
    decisions = read(LAB / 'reviews/p03-r5-bastion.json')['decisions']
    assert set(decisions) == {a1['id'], laugh['id']}
    for row in (ready, take_a):
        decisions[row['id']] = dict(status='pending', issues=[], note='')
    write(LAB / review, dict(schema='skyfront.voice-review.v2', batch=BATCH, decisions=decisions))
    catalog['versions'].append(dict(
        id=BATCH, label='VF-02 BASTION · 击坠 B 复试', run=int(os.environ['GITHUB_RUN_ID']),
        report=f'{BATCH.lower()}/report.json', review=review, items=rows,
    ))
    catalog['latest'] = BATCH
    write(LAB / 'catalog.json', catalog)


if __name__ == '__main__':
    main()
