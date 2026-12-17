"""Replace only BASTION's two rejected takes using a different speech model."""

import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile
import venv


BATCH = 'P03-R3-BASTION'
PRIOR = 'P03-R2-BASTION'
MODEL = 'ResembleAI/chatterbox'
MODEL_REVISION = '5bb1f6ee58e50c3b8d408bc82a6d3740c2db6e18'
PACKAGE = 'chatterbox-tts==0.1.6'
LAB = Path('public/voice-lab')
OUTPUT = LAB / BATCH.lower()
KEEP = ('bastion.ready.r2b', 'bastion.laugh.a')
TAKES = (
    ('shotdown', 'bastion.shotdown.r3', '击坠', 'Bastion down.', 1.14, 1.65, .35),
    ('ready', 'bastion.ready.r3', '出击就绪', 'Bastion ready.', 1.28, 1.85, .25),
)


def read(path):
    return json.loads(path.read_text(encoding='utf-8'))


def write(path, value):
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def run(*args):
    subprocess.run(args, check=True)


def duration(path):
    return round(float(subprocess.check_output([
        'ffprobe', '-v', 'error', '-show_entries', 'format=duration',
        '-of', 'default=noprint_wrappers=1:nokey=1', str(path),
    ], text=True)), 3)


def normalize_transcript(text):
    text = re.sub(r'\b(?:bastian|bastien|bastion|baston)\b', 'bastion', text.lower())
    return re.findall(r'[a-z]+', text)


def render():
    from chatterbox.tts import ChatterboxTTS
    from faster_whisper import WhisperModel
    from huggingface_hub import snapshot_download
    import librosa
    import numpy as np
    import soundfile as sf
    import torch

    catalog_path = LAB / 'catalog.json'
    catalog = read(catalog_path)
    prior = next(v for v in catalog['versions'] if v['id'] == PRIOR)
    prior_rows = {row['id']: row for row in read(LAB / prior['report'])}
    prior_hashes = read(LAB / PRIOR.lower() / 'manifest.json')['sha256']
    retained = [dict(prior_rows[key]) for key in KEEP]
    hashes = {}
    for row in retained:
        row.setdefault('source_revision', PRIOR)
        for rel in row['files'].values():
            assert digest(LAB / rel) == prior_hashes[rel], rel
            hashes[rel] = prior_hashes[rel]
    assert all(v['id'] != BATCH for v in catalog['versions'])
    OUTPUT.mkdir(exist_ok=False, parents=True)
    masters = OUTPUT / 'masters'
    masters.mkdir()

    torch.set_num_threads(4)
    torch.set_num_interop_threads(1)
    model_files = ['ve.safetensors', 't3_cfg.safetensors', 's3gen.safetensors', 'tokenizer.json', 'conds.pt']
    snapshot = snapshot_download(MODEL, revision=MODEL_REVISION, allow_patterns=model_files)
    model = ChatterboxTTS.from_local(snapshot, device='cpu')
    recognizer = WhisperModel('tiny.en', device='cpu', compute_type='int8', cpu_threads=2)
    rows = []
    with tempfile.TemporaryDirectory() as temp:
        anchor = Path(temp) / 'approved-laugh.wav'
        run('ffmpeg', '-v', 'error', '-y', '-i', str(LAB / retained[1]['files']['clean']),
            '-ar', '24000', '-ac', '1', str(anchor))
        ref, _ = librosa.load(anchor, sr=16000)
        reference_speaker = model.ve.embeds_from_wavs([ref], sample_rate=16000)[0]
        model.prepare_conditionals(str(anchor))

        for idx, (cue, stem, scene, text, preferred, limit, delivery) in enumerate(TAKES):
            candidates = []
            measurements = []
            for trial in range(5):
                seed = 72411 + idx * 100 + trial
                torch.manual_seed(seed)
                raw = model.generate(text, exaggeration=delivery, cfg_weight=.45, temperature=.76)
                audio = raw.cpu().numpy().astype(np.float32).reshape(-1)
                if not len(audio) or not np.isfinite(audio).all() or np.max(np.abs(audio)) < .02:
                    continue
                seconds = len(audio) / model.sr
                speech = librosa.resample(audio, orig_sr=model.sr, target_sr=16000)
                segments, _ = recognizer.transcribe(speech, language='en', beam_size=5, temperature=0.0,
                                                    condition_on_previous_text=False)
                transcript = ' '.join(segment.text.strip() for segment in segments)
                match = normalize_transcript(transcript) == normalize_transcript(text)
                print(stem, seed, round(seconds, 3), repr(transcript), 'match', match, flush=True)
                measurements.append(dict(seed=seed, seconds=round(seconds, 3), transcript=transcript))
                if not match or not .58 < seconds < limit - .07:
                    continue
                speaker = model.ve.embeds_from_wavs([speech], sample_rate=16000)[0]
                similarity = float(np.dot(speaker, reference_speaker) /
                                   (np.linalg.norm(speaker) * np.linalg.norm(reference_speaker)))
                score = similarity - .14 * abs(seconds - preferred)
                candidates.append((score, audio, similarity, measurements[-1]))
                if len(candidates) == 3:
                    break
            if not candidates:
                raise RuntimeError(f'No full, correctly recognized take under {limit}s for {text!r}: {measurements}')
            _, master, similarity, chosen = max(candidates, key=lambda row: row[0])
            source = masters / f'{stem}.wav'
            sf.write(source, master * (.84 / np.max(np.abs(master))), model.sr, subtype='PCM_16')
            files, times = {}, {}
            for mode in ('clean', 'radio'):
                path = OUTPUT / f'{stem}-{mode}.mp3'
                effects = ['-af', 'highpass=f=250,lowpass=f=3800'] if mode == 'radio' else []
                run('ffmpeg', '-v', 'error', '-y', '-i', str(source), *effects,
                    '-ac', '1', '-ar', '24000', '-codec:a', 'libmp3lame', '-b:a', '128k', str(path))
                rel = path.relative_to(LAB).as_posix()
                files[mode] = rel
                times[mode] = duration(path)
                assert 0 < times[mode] <= limit, (rel, times[mode], limit)
                hashes[rel] = digest(path)
            rows.append(dict(id=stem, role='pilot', voice='A', voiceLabel='A · 新合成试听',
                             style='BASTION', scene=cue, sceneLabel=scene, text=text, maxSeconds=limit,
                             seconds=chosen['seconds'], encoded_seconds=times, files=files,
                             selected_seed=chosen['seed'], recognized=chosen['transcript'],
                             speaker_similarity=round(similarity, 4)))

    rows += retained
    assert len(rows) == 4 and len(hashes) == 8
    write(OUTPUT / 'report.json', rows)
    write(OUTPUT / 'manifest.json', dict(revision=BATCH, model=MODEL, model_revision=MODEL_REVISION,
                                        package=PACKAGE, sha256=hashes, kept=list(KEEP)))
    review = f'reviews/{BATCH.lower()}.json'
    (LAB / review).parent.mkdir(exist_ok=True)
    write(LAB / review, dict(schema='skyfront.voice-review.v2', batch=BATCH, source=PRIOR, decisions={
        'bastion.laugh.a': dict(status='pass', issues=[], note='R1 已通过，原音保留。'),
        'bastion.ready.r2b': dict(status='pending', issues=[], note=''),
    }))
    catalog['versions'].append(dict(id=BATCH, label='VF-02 BASTION · 新合成对照',
                                    run=int(os.environ['GITHUB_RUN_ID']), report=f'{BATCH.lower()}/report.json',
                                    review=review, items=rows))
    catalog['latest'] = BATCH
    write(catalog_path, catalog)


def main():
    if '--render' in sys.argv:
        render()
        return
    # Keep the alternate engine's CPU Torch version out of the existing Qwen environment.
    with tempfile.TemporaryDirectory(prefix='bastion-voice-env-') as temp:
        venv.EnvBuilder(with_pip=True).create(temp)
        python = str(Path(temp) / 'bin' / 'python')
        run(python, '-m', 'pip', 'install', 'torch==2.6.0', 'torchaudio==2.6.0',
            '--index-url', 'https://download.pytorch.org/whl/cpu')
        run(python, '-m', 'pip', 'install', PACKAGE, 'faster-whisper==1.2.1', 'soundfile==0.13.1')
        run(python, str(Path(__file__).resolve()), '--render')


if __name__ == '__main__':
    main()
