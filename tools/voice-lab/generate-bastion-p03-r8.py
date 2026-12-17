"""VoiceDesign pickups for the two rejected BASTION takedowns."""

import gc
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess

from huggingface_hub import snapshot_download
import numpy as np
import parselmouth
from qwen_tts import Qwen3TTSModel
import soundfile as sf
import torch
import torchaudio
from transformers import WhisperForConditionalGeneration, WhisperProcessor


BATCH = 'P03-R8-BASTION'
LAB = Path('public/voice-lab')
OUTPUT = LAB / BATCH.lower()
MASTERS = OUTPUT / 'masters'
DESIGN = 'Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign'
SPEAKER_CHECK = 'Qwen/Qwen3-TTS-12Hz-1.7B-Base'
DEFEAT = 'bastion.defeat.r7'
A1 = 'bastion.voice.r4a1'
VICTORY = 'bastion.victory.r7'
WIN = 'bastion.takedown.c1.r7'
RETAKES = ('bastion.takedown.a.r7', 'bastion.takedown.b.r7')
TAILS = (
    "Take your time, Rose. I'm not going anywhere.",
    "Good work, everyone. Let's head home.",
    "You all right, Rose? I've got you covered.",
    "All clear, Rose. I'll take it from here.",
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
    text = re.sub(r"^ha[\s!,.]+", "", text)
    text = text.replace("should have", "should've").replace("that will", "that'll")
    text = text.replace("you are", "you're").replace("let us", "let's")
    return re.sub('[^a-z]', '', text)


def transcribe(processor, recognizer, audio, sr):
    speech = torchaudio.functional.resample(torch.from_numpy(audio), sr, 16000)
    features = processor(speech.numpy(), sampling_rate=16000, return_tensors='pt').input_features
    with torch.inference_mode():
        tokens = recognizer.generate(features, max_new_tokens=32, num_beams=3)
    return processor.batch_decode(tokens, skip_special_tokens=True)[0].strip()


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


def load_model(name, revision):
    snapshot = snapshot_download(name, revision=revision)
    return Qwen3TTSModel.from_pretrained(
        snapshot, device_map='cpu', dtype=torch.float32, attn_implementation='sdpa',
    )


def direct(model, text, instruction, seed):
    torch.manual_seed(seed)
    with torch.inference_mode():
        waves, sr = model.generate_voice_design(
            text=text, language='English', instruct=instruction, max_new_tokens=192,
        )
    return waves[0], sr


def first_line(wave, sr, expected, limit, processor, recognizer):
    # Require a real gap and keep an 80 ms release before the edit.
    step = sr // 100
    frames = wave[:len(wave) // step * step].reshape(-1, step)
    quiet = np.sqrt(np.mean(frames ** 2, axis=1)) < .001
    edges = np.flatnonzero(np.diff(np.r_[False, quiet, False].astype(int)))
    for start, end in edges.reshape(-1, 2):
        if start < 45 or end - start < 13 or start / 100 + .16 >= limit:
            continue
        clip = wave[:(start + 8) * step]
        heard = transcribe(processor, recognizer, clip, sr)
        if transcript_key(heard) == transcript_key(expected):
            return clip, heard
    return None


def readings(model, processor, recognizer, target, old, identity):
    original = old[target]
    line = original['text']
    seed = old[A1]['seed']
    candidates = []
    for index, tail in enumerate(TAILS):
        guide = old[A1]['direction'].replace('Bastion ready', line.rstrip('.'))
        if index == 1:
            guide = old[VICTORY]['direction'] + ' Let the short first remark settle before you thank the crew.'
        context = line + ' ' + tail
        audio, sr = direct(model, context, identity + ' Performance: ' + guide, seed)
        wave = np.asarray(audio, dtype=np.float32).reshape(-1)
        if sr != 24000 or len(wave) < 2 * sr or not np.isfinite(wave).all():
            continue
        result = first_line(wave, sr, line, original['maxSeconds'], processor, recognizer)
        if result is None:
            continue
        clip, heard = result
        if .02 < np.max(np.abs(clip)) < 1:
            print('Intact excerpt', target, index, len(clip) / sr, heard, flush=True)
            candidates.append((clip, wave, context, guide, heard))
        if len(candidates) == 2:
            break
    if not candidates:
        raise RuntimeError('No intact first sentence for ' + line)
    return candidates


def speaker_features(checker, audio):
    # The speaker encoder is diagnostic only. All waveforms come from VoiceDesign.
    prompt = checker.create_voice_clone_prompt(ref_audio=(audio, 24000), x_vector_only_mode=True)[0]
    vector = prompt.ref_spk_embedding.flatten().float()
    pitch = parselmouth.Sound(audio.astype(float), sampling_frequency=24000).to_pitch(
        time_step=.01, pitch_floor=65, pitch_ceiling=350,
    ).selected_array['frequency']
    voiced = pitch[pitch > 0]
    median = round(float(np.median(voiced)), 1) if len(voiced) else None
    return vector, median


def decoded(path):
    samples = subprocess.check_output([
        'ffmpeg', '-v', 'error', '-i', str(path), '-ar', '24000', '-ac', '1', '-f', 'f32le', '-',
    ])
    return np.frombuffer(samples, dtype='<f4').copy()


def comparison(features, references):
    vector, median = features
    similarities = {}
    for key, (reference, _) in references.items():
        sim = torch.nn.functional.cosine_similarity(vector, reference, dim=0)
        similarities[key] = round(float(sim), 5)
    return dict(median_hz=median, similarities=similarities)


def main():
    catalog = read(LAB / 'catalog.json')
    assert not any(v['id'] == BATCH for v in catalog['versions'])
    prior = LAB / 'p03-r7-bastion'
    old = {row['id']: row for row in read(prior / 'report.json')}
    manifest = read(prior / 'manifest.json')
    assert manifest['models'][DESIGN] == '5ecdb67327fd37bb2e042aab12ff7391903235d3'
    assert old[A1]['seed'] == 23207
    retained = [key for key in old if key not in RETAKES]
    assert len(retained) == 8
    hashes = {}
    for key, row in old.items():
        for path in row['files'].values():
            assert digest(LAB / path) == manifest['sha256'][path]
            if key in retained:
                hashes[path] = manifest['sha256'][path]
    MASTERS.mkdir(parents=True, exist_ok=False)
    torch.set_num_threads(4)
    torch.set_num_interop_threads(1)
    model = load_model(DESIGN, manifest['models'][DESIGN])
    processor = WhisperProcessor.from_pretrained('openai/whisper-base.en')
    recognizer = WhisperForConditionalGeneration.from_pretrained('openai/whisper-base.en').eval()
    options = {key: readings(model, processor, recognizer, key, old, manifest['identity']) for key in RETAKES}
    del model, processor, recognizer
    gc.collect()

    checker = load_model(SPEAKER_CHECK, manifest['models'][SPEAKER_CHECK])
    features = {
        key: speaker_features(checker, decoded(LAB / row['files']['clean']))
        for key, row in old.items() if row['role'] == 'pilot'
    }
    references = {key: features[key] for key in (A1, VICTORY, WIN)}
    checks = {key: comparison(value, references) for key, value in features.items()}
    replacements = []
    for key in RETAKES:
        def similarity(candidate):
            scores = comparison(speaker_features(checker, candidate[0]), references)['similarities']
            return .5 * scores[A1] + .25 * scores[VICTORY] + .25 * scores[WIN]

        clip, source, context, direction, transcript = max(options[key], key=similarity)
        stem = key.removesuffix('.r7') + '.r8'
        master = MASTERS / f'{stem}.wav'
        full = MASTERS / f'{stem}-source.wav'
        sf.write(master, clip, 24000, subtype='PCM_16')
        sf.write(full, source, 24000, subtype='PCM_16')
        files, times = encode(master, stem, hashes)
        assert max(times.values()) <= old[key]['maxSeconds']
        checks[stem] = comparison(speaker_features(checker, decoded(LAB / files['clean'])), references)
        replacements.append(dict(
            old[key], id=stem, files=files, seconds=round(len(clip) / 24000, 3),
            encoded_seconds=times, seed=old[A1]['seed'], transcript=transcript, direction=direction,
            method='VoiceDesign direct, first sentence', source_text=context, source_frames=[0, len(clip)],
            wav_sha256=digest(master), source_wav_sha256=digest(full), source_revision=BATCH,
        ))

    write(OUTPUT / 'comparison.json', checks)
    rows = replacements + [old[key] for key in (
        WIN, VICTORY, DEFEAT, A1, 'bastion.ready.r5', 'bastion.shotdown.r5a',
        'bastion.laugh.a', 'rose.bastion.launch.r7',
    )]
    assert len(rows) == 10 and len(hashes) == 20
    write(OUTPUT / 'report.json', rows)
    write(OUTPUT / 'manifest.json', dict(
        revision=BATCH, model=DESIGN, model_revision=manifest['models'][DESIGN],
        identity=manifest['identity'], sha256=hashes, retained=retained,
    ))
    review = f'reviews/{BATCH.lower()}.json'
    (LAB / review).parent.mkdir(exist_ok=True)
    decisions = {key: dict(status='pass', issues=[], note='已通过，沿用原音。') for key in retained}
    decisions[DEFEAT] = dict(status='pending', issues=[], note='待确认声线，沿用 R7 原音。')
    write(LAB / review, dict(schema='skyfront.voice-review.v2', batch=BATCH, decisions=decisions))
    catalog['versions'].append(dict(
        id=BATCH, label='VF-02 BASTION · 击落 A/B 复试', run=int(os.environ['GITHUB_RUN_ID']),
        report=f'{BATCH.lower()}/report.json', review=review, items=rows,
    ))
    catalog['latest'] = BATCH
    write(LAB / 'catalog.json', catalog)


if __name__ == '__main__':
    main()
