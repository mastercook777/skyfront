"""Generate the first BASTION A/B audition for the existing Voice Lab."""

import hashlib
import json
import os
from pathlib import Path
import subprocess
import time

from huggingface_hub import snapshot_download
import numpy as np
from qwen_tts import Qwen3TTSModel
import soundfile as sf
import torch


BATCH = 'P03-R1-BASTION'
MODEL = 'Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign'
LAB = Path('public/voice-lab')
FOLDER = BATCH.lower()
OUTPUT = LAB / FOLDER
REFERENCE = (
    'Native General American English-speaking man, 42 years old. Naturally low-mid '
    'baritone, gently seasoned with age, grounded resonance and clear consonants. '
    'Original English-language science-fiction animation character, a former transport '
    'pilot. Speak close to a clean microphone, with no equipment noises or radio filter. '
)
CAST = (
    ('A', 'A · 温暖老队友', 23207,
     'Warm easy conversational tone with a light natural grain, unhurried and personable. '
     'His pitch lands naturally, and he stays easy to understand under pressure.'),
    ('B', 'B · 干练运输老手', 50713,
     'Dry and compact delivery with a slightly rougher edge and shorter gaps. '
     'Crisp and practical, with a trace of dry humor when off duty.'),
)
CUES = (
    ('shotdown', '击坠', 'I’m going down. Keep moving.', "I'm going down. Keep moving.", 4.4,
     'After a sudden jolt, take one brief involuntary breath. Report “I’m going down” '
     'immediately with genuine strain. Put the urgency on “keep moving” as a clear, '
     'protective instruction to one teammate. No sustained yelling or death groan.'),
    ('ready', '出击就绪', 'Bastion ready.', 'Bastion ready.', 2.8,
     'Give a routine cockpit readiness report, assured and matter-of-fact. Say the '
     'callsign clearly, then let “ready” land with calm finality. No ceremonial projection.'),
    ('laugh', '摘盔闲聊', '[laughs] All right, you win.', 'Ha, ha! All right, you win.', 5.4,
     'Begin with one real, audible, warm chuckle in two quick breath pulses. The opening '
     'ha sounds are that single unguarded chuckle. Speak the words naturally as the chuckle '
     'fades, with a little smile left in your voice. Talking casually to a familiar teammate.'),
)
FILTERS = {
    'clean': 'highpass=f=65,loudnorm=I=-18:TP=-2:LRA=7',
    'radio': 'highpass=f=260,lowpass=f=3650,acompressor=threshold=0.12:ratio=2.5,'
             'loudnorm=I=-18:TP=-2:LRA=7',
}


def write_json(path, value):
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')


def read_duration(path):
    result = subprocess.check_output([
        'ffprobe', '-v', 'error', '-show_entries', 'format=duration',
        '-of', 'default=noprint_wrappers=1:nokey=1', str(path),
    ], text=True)
    return float(result)


def synthesize(model, identity, spoken, direction, seed, limit):
    for attempt in range(3):
        actual_seed = seed + attempt * 997
        torch.manual_seed(actual_seed)
        with torch.inference_mode():
            waves, sr = model.generate_voice_design(
                text=spoken, language='English', instruct=identity + ' Performance: ' + direction,
                max_new_tokens=192,
            )
        audio = np.asarray(waves[0], dtype=np.float32).reshape(-1)
        seconds = len(audio) / sr
        if 0.55 < seconds < limit - 0.1 and np.isfinite(audio).all() and np.max(np.abs(audio)) > .02:
            return audio, sr, actual_seed
        print('Retrying invalid take', actual_seed, round(seconds, 3), flush=True)
    raise RuntimeError(f'No usable take within {limit}s for {spoken!r}')


def main():
    catalog_path = LAB / 'catalog.json'
    catalog = json.loads(catalog_path.read_text(encoding='utf-8'))
    assert all(version['id'] != BATCH for version in catalog['versions'])
    OUTPUT.mkdir(parents=True, exist_ok=False)
    masters = OUTPUT / 'masters'
    masters.mkdir()

    torch.set_num_threads(4)
    torch.set_num_interop_threads(1)
    snapshot = snapshot_download(MODEL)
    print('VoiceDesign snapshot', Path(snapshot).name, flush=True)
    model = Qwen3TTSModel.from_pretrained(
        snapshot, device_map='cpu', dtype=torch.float32, attn_implementation='sdpa',
    )
    rows = []
    hashes = {}
    for cue, scene_label, text, spoken, limit, direction in CUES:
        for voice, label, seed, style in CAST:
            started = time.monotonic()
            stem = f'bastion.{cue}.{voice.lower()}'
            print('Generating', stem, flush=True)
            audio, sr, actual_seed = synthesize(model, REFERENCE + style, spoken, direction, seed, limit)
            master = masters / f'{stem}.wav'
            sf.write(master, audio, sr, subtype='PCM_16')
            files = {}
            encoded_seconds = {}
            for mode, audio_filter in FILTERS.items():
                path = OUTPUT / f'{stem}-{mode}.mp3'
                subprocess.run([
                    'ffmpeg', '-nostdin', '-v', 'error', '-y', '-i', str(master),
                    '-af', audio_filter, '-ar', '24000', '-ac', '1', '-codec:a', 'libmp3lame',
                    '-b:a', '64k', str(path),
                ], check=True)
                rel = path.relative_to(LAB).as_posix()
                files[mode] = rel
                encoded_seconds[mode] = round(read_duration(path), 3)
                assert 0 < encoded_seconds[mode] <= limit, (rel, encoded_seconds[mode], limit)
                hashes[rel] = hashlib.sha256(path.read_bytes()).hexdigest()
            rows.append(dict(
                id=stem, role='pilot', voice=voice, voiceLabel=label, scene=cue,
                sceneLabel=scene_label, style='BASTION', text=text, maxSeconds=limit,
                seconds=round(len(audio) / sr, 3), encoded_seconds=encoded_seconds,
                direction=direction, files=files, seed=actual_seed,
            ))
            print(stem, encoded_seconds, 'wall seconds', round(time.monotonic() - started, 1), flush=True)

    assert len(rows) == 6 and len(hashes) == 12
    write_json(OUTPUT / 'report.json', rows)
    write_json(OUTPUT / 'manifest.json', dict(
        revision=BATCH, model=MODEL, model_revision=Path(snapshot).name, sha256=hashes,
    ))
    catalog['versions'].append(dict(
        id=BATCH, label='VF-02 BASTION 驾驶员 · 三句 A/B 试音',
        run=int(os.environ['GITHUB_RUN_ID']), report=f'{FOLDER}/report.json', items=rows,
    ))
    catalog['latest'] = BATCH
    write_json(catalog_path, catalog)


if __name__ == '__main__':
    main()
