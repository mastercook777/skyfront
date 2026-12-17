"""Revise BASTION from the producer-approved A laugh for the existing Voice Lab."""

import hashlib
import json
import os
from pathlib import Path
import subprocess
import tempfile

from huggingface_hub import snapshot_download
import numpy as np
import parselmouth
from qwen_tts import Qwen3TTSModel
import soundfile as sf
import torch


BATCH = 'P03-R2-BASTION'
PRIOR = 'P03-R1-BASTION'
MODEL = 'Qwen/Qwen3-TTS-12Hz-1.7B-Base'
REVISION = 'fd4b254389122332181a7c3db7f27e918eec64e3'
LAB = Path('public/voice-lab')
OUTPUT = LAB / BATCH.lower()
LAUGH_ID = 'bastion.laugh.a'
APPROVED_HASHES = {
    'clean': 'a4163609ad5dc738c161c831cc4e1870d77dadc50cc83da48d92c769ffb51cfc',
    'radio': 'f5c5b8cf1e8ef08d029243421080f5c9aa2479999210cdbc0170939c0854e7a1',
}
TAKES = (
    ('shotdown', 'bastion.shotdown.r2', '击坠', '简短最后报告',
     'Bastion down.', 'Bastion down.', 1.10, 1.65),
    ('ready', 'bastion.ready.r2a', '出击就绪', '平稳收尾',
     'Bastion ready.', 'Bastion ready.', 1.12, 1.80),
    ('ready', 'bastion.ready.r2b', '出击就绪', '简短呼号停顿',
     'Bastion ready.', 'Bastion. Ready.', 1.35, 1.80),
)


def read_json(path):
    return json.loads(path.read_text(encoding='utf-8'))


def write_json(path, content):
    path.write_text(json.dumps(content, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def pitch_profile(audio, sr):
    f0 = parselmouth.Sound(audio, sampling_frequency=sr).to_pitch(
        time_step=.01, pitch_floor=65, pitch_ceiling=380,
    ).selected_array['frequency']
    voiced = f0[f0 > 0]
    if len(voiced) < 10:
        return None
    third = max(3, len(voiced) // 3)
    return float(np.median(voiced)), float(np.median(voiced[-third:]) - np.median(voiced[:third]))


def measure_duration(path):
    return float(subprocess.check_output([
        'ffprobe', '-v', 'error', '-show_entries', 'format=duration',
        '-of', 'default=noprint_wrappers=1:nokey=1', str(path),
    ], text=True))


def pick_take(model, voice, anchor_pitch, take_index, spoken, preferred, limit):
    candidates = []
    for trial in range(4):
        seed = 48510 + take_index * 100 + trial
        torch.manual_seed(seed)
        with torch.inference_mode():
            waves, sr = model.generate_voice_clone(
                text=spoken, language='English', voice_clone_prompt=voice, max_new_tokens=112,
            )
        audio = np.asarray(waves[0], dtype=np.float32).reshape(-1)
        seconds = len(audio) / sr
        if not (.60 < seconds < limit - .07 and np.isfinite(audio).all() and np.max(np.abs(audio)) > .02):
            print('Skipped invalid length or signal', spoken, seed, round(seconds, 3), flush=True)
            continue
        profile = pitch_profile(audio, sr)
        if profile is None:
            continue
        median, rise = profile
        embedding = model.create_voice_clone_prompt(
            ref_audio=(audio, sr), x_vector_only_mode=True,
        )[0].ref_spk_embedding
        similarity = torch.nn.functional.cosine_similarity(
            voice[0].ref_spk_embedding.flatten().float(), embedding.flatten().float(), dim=0,
        ).item()
        bright = max(0, median / anchor_pitch - 1.08)
        rising = max(0, rise - 5) / 100
        score = similarity - .22 * bright - .17 * rising - .10 * abs(seconds - preferred)
        details = dict(seed=seed, pitch_median_hz=round(median, 1), pitch_change_hz=round(rise, 1),
                       similarity=round(similarity, 4), seconds=round(seconds, 3), score=round(score, 4))
        candidates.append((score, audio, sr, details))
        print(spoken, details, flush=True)
    if not candidates:
        raise RuntimeError(f'No clean complete candidate within {limit}s for {spoken!r}')
    _, audio, sr, best = max(candidates, key=lambda candidate: candidate[0])
    return audio, sr, best


def encode(audio, sr, stem, limit, source):
    # Set a constant gain from active speech. Preserve the clean take's dynamics.
    active = audio[np.abs(audio) > np.max(np.abs(audio)) * .06]
    gain = min(.86 / np.max(np.abs(audio)), .12 / np.sqrt(np.mean(active ** 2)))
    sf.write(source, audio * gain, sr, subtype='PCM_16')
    filters = {
        'clean': 'highpass=f=55',
        'radio': 'highpass=f=250,lowpass=f=3800,acompressor=threshold=0.15:ratio=1.8',
    }
    files, seconds = {}, {}
    for mode, audio_filter in filters.items():
        dst = OUTPUT / f'{stem}-{mode}.mp3'
        subprocess.run([
            'ffmpeg', '-nostdin', '-v', 'error', '-y', '-i', str(source), '-af', audio_filter,
            '-ar', '24000', '-ac', '1', '-codec:a', 'libmp3lame', '-b:a', '96k', str(dst),
        ], check=True)
        files[mode] = dst.relative_to(LAB).as_posix()
        seconds[mode] = round(measure_duration(dst), 3)
        assert 0 < seconds[mode] <= limit, (dst, seconds[mode], limit)
    return files, seconds


def main():
    catalog_path = LAB / 'catalog.json'
    catalog = read_json(catalog_path)
    prior = next(v for v in catalog['versions'] if v['id'] == PRIOR)
    laugh = next(dict(row) for row in read_json(LAB / prior['report']) if row['id'] == LAUGH_ID)
    laugh['source_revision'] = PRIOR
    hashes = {}
    for mode, rel in laugh['files'].items():
        assert digest(LAB / rel) == APPROVED_HASHES[mode], rel
        hashes[rel] = APPROVED_HASHES[mode]
    assert all(version['id'] != BATCH for version in catalog['versions'])
    OUTPUT.mkdir(parents=True, exist_ok=False)
    masters = OUTPUT / 'masters'
    masters.mkdir()
    review_path = f'reviews/{BATCH.lower()}.json'
    (LAB / review_path).parent.mkdir(exist_ok=True)

    torch.set_num_threads(4)
    torch.set_num_interop_threads(1)
    model = Qwen3TTSModel.from_pretrained(
        snapshot_download(MODEL, revision=REVISION), device_map='cpu',
        dtype=torch.float32, attn_implementation='sdpa',
    )
    rows = []
    with tempfile.TemporaryDirectory() as temp:
        anchor_file = Path(temp) / 'approved-a.wav'
        subprocess.run([
            'ffmpeg', '-nostdin', '-v', 'error', '-y', '-i', str(LAB / laugh['files']['clean']),
            '-ar', '24000', '-ac', '1', str(anchor_file),
        ], check=True)
        anchor_audio, sr = sf.read(anchor_file, dtype='float32')
        anchor_pitch, _ = pitch_profile(anchor_audio, sr)
        # The approved laugh defines identity. The speaker embedding leaves its laugh cadence out of cockpit lines.
        voice = model.create_voice_clone_prompt(ref_audio=(anchor_audio, sr), x_vector_only_mode=True)
        for index, (cue, stem, scene, label, text, spoken, preferred, limit) in enumerate(TAKES):
            audio, sr, diagnostics = pick_take(model, voice, anchor_pitch, index, spoken, preferred, limit)
            files, seconds = encode(audio, sr, stem, limit, masters / f'{stem}.wav')
            hashes.update({rel: digest(LAB / rel) for rel in files.values()})
            rows.append(dict(id=stem, role='pilot', voice='A', voiceLabel='A · ' + label,
                             scene=cue, sceneLabel=scene, style='BASTION', text=text, spoken_text=spoken,
                             maxSeconds=limit, seconds=round(len(audio) / sr, 3),
                             encoded_seconds=seconds, files=files, diagnostics=diagnostics))
    rows.append(laugh)
    assert len(rows) == 4 and len(hashes) == 8
    write_json(OUTPUT / 'report.json', rows)
    write_json(OUTPUT / 'manifest.json', dict(
        revision=BATCH, model=MODEL, model_revision=REVISION, sha256=hashes,
        approved_reused=[LAUGH_ID], identity_source=laugh['files']['clean'],
    ))
    write_json(LAB / review_path, dict(
        schema='skyfront.voice-review.v2', batch=BATCH, source=PRIOR,
        decisions={LAUGH_ID: dict(status='pass', issues=[], note='R1 已通过，原音保留。')},
    ))
    catalog['versions'].append(dict(
        id=BATCH, label='VF-02 BASTION · A 声线复试', run=int(os.environ['GITHUB_RUN_ID']),
        report=f'{BATCH.lower()}/report.json', review=review_path, items=rows,
    ))
    catalog['latest'] = BATCH
    write_json(catalog_path, catalog)


if __name__ == '__main__':
    main()
