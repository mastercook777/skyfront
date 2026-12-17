"""BASTION combat, debrief and Rose clearance for the existing Voice Lab."""

import dataclasses
import gc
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


BATCH = 'P03-R7-BASTION'
LAB = Path('public/voice-lab')
OUTPUT = LAB / BATCH.lower()
MASTERS = OUTPUT / 'masters'
PILOT_LINES = (
    ('pilot.takedown.a', '击落敌机', '从容得手', "That'll do.",
     'You just saw the hit connect. An easy, satisfied aside to Rose, dry and low. '
     'Keep both words in one small breath. Let do settle softly.'),
    ('pilot.takedown.b', '击落敌机', '老兵的调侃', "Should've stayed back.",
     'A rival got too close to your heavy guns. A quiet, wry comment to yourself, '
     'spoken in one breath. Let a hint of amusement slip into back.'),
    ('pilot.takedown.c1', '击落敌机', '得意一笑', 'Ha! Still got it.',
     'The shot was a tricky one. Give one short spontaneous chuckle of genuine delight '
     'on Ha. The words tumble out warmly in your usual mature register, smiling at yourself.'),
    ('pilot.victory', '胜利', '带大家回家', "Good work, everyone. Let's head home.",
     'You are talking to the crew you have flown with for years. Let a little tension go '
     'as you thank them. A small pause, then relax into a warm low ending on home.'),
    ('pilot.defeat', '战败', '承担责任', "That's on me. Let's regroup.",
     'Your call cost the team the battle. Accept responsibility quietly and plainly. '
     'Let me come to rest. After a short beat your voice steadies as you rally your crew.'),
)
CLEARANCE = "Bastion, you're cleared for launch."
BASE = 'Qwen/Qwen3-TTS-12Hz-1.7B-Base'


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


def encode(master, stem, hashes, rose_filters=None):
    files, times = {}, {}
    for mode in ('clean', 'radio'):
        target = OUTPUT / f'{stem}-{mode}.mp3'
        filters = ['-af', 'highpass=f=260,lowpass=f=3650'] if mode == 'radio' else []
        if rose_filters:
            filters = ['-af', rose_filters[mode]]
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
            text=text, language='English', instruct=instruction, max_new_tokens=128,
        )
    return waves[0], sr


def render_line(synthesize, processor, recognizer, expected, limit, seed):
    # Retry only for technical failures. Keep each utterance intact.
    for attempt in range(5):
        actual_seed = seed + attempt
        wave, sr = synthesize(actual_seed)
        audio = np.asarray(wave, dtype=np.float32).reshape(-1)
        if sr != 24000 or not len(audio) or not np.isfinite(audio).all():
            continue
        peak = np.max(np.abs(audio))
        if peak < .02 or peak >= 1:
            continue
        active = np.flatnonzero(np.abs(audio) > peak * .003)
        start = max(0, active[0] - round(.060 * sr))
        end = active[-1] + round(.095 * sr) + 1
        audio = audio[start:end]
        seconds = len(audio) / sr
        if not .45 < seconds <= limit - .07:
            print('Outside timing window', expected, actual_seed, seconds, flush=True)
            continue
        heard = transcribe(processor, recognizer, audio, sr)
        print('Transcript', expected, actual_seed, round(seconds, 3), heard, flush=True)
        if transcript_key(heard) == transcript_key(expected):
            return audio, actual_seed, heard
    raise RuntimeError(f'Check the transcript and timing of {expected}')


def write_take(stem, runtime_id, cue, scene_label, style, text, audio, seed, heard,
               direction, hashes, rose_filters=None):
    master = MASTERS / f'{stem}.wav'
    sf.write(master, audio, 24000, subtype='PCM_16')
    files, times = encode(master, stem, hashes, rose_filters)
    assert max(times.values()) <= cue['maxSeconds']
    rose = cue['role'] == 'operator'
    return dict(
        id=stem, runtimeId=runtime_id, role=cue['role'], scene=cue['scene'],
        sceneLabel=scene_label, voice='B' if rose else 'A',
        voiceLabel='Rose' if rose else 'BASTION', style=style, text=text,
        seconds=round(len(audio) / 24000, 3), encoded_seconds=times, files=files,
        maxSeconds=cue['maxSeconds'], seed=seed, direction=direction, transcript=heard,
        method='Rose R7 B speaker and call guide' if rose else 'VoiceDesign direct',
        wav_sha256=digest(master),
    )


def render_clearance(guide_path, guide_text, rose, settings, cue, processor, recognizer, hashes):
    reference = Path('tools/voice-lab/references/p02/op.hq.critical.original.b3.wav')
    assert digest(reference) == settings['reference_sha256']
    model = load_model(BASE, settings['models'][BASE])
    speaker = model.create_voice_clone_prompt(ref_audio=str(reference), x_vector_only_mode=True)[0]
    performance = model.create_voice_clone_prompt(
        ref_audio=str(guide_path), ref_text=guide_text, x_vector_only_mode=False,
    )[0]
    prompt = dataclasses.replace(performance, ref_spk_embedding=speaker.ref_spk_embedding)
    spoken = rose['synthesisText'].replace('Vanguard', 'Bastion')
    assert transcript_key(spoken) == transcript_key(CLEARANCE)

    def call(seed):
        torch.manual_seed(seed)
        with torch.inference_mode():
            waves, sr = model.generate_voice_clone(
                text=spoken, language='English', voice_clone_prompt=[prompt], max_new_tokens=128,
            )
        return waves[0], sr

    audio, seed, heard = render_line(call, processor, recognizer, CLEARANCE, cue['maxSeconds'], rose['seed'])
    row = write_take('rose.bastion.launch.r7', 'op.launch', cue, '出击许可', '临战呼叫',
                     CLEARANCE, audio, seed, heard, rose['direction'], hashes, settings['filters'])
    row.update(reference_id=rose['reference_id'], guide_seed=rose['guide_seed'],
               guide_sha256=digest(guide_path), synthesisText=spoken)
    return row


def main():
    catalog = read(LAB / 'catalog.json')
    assert not any(v['id'] == BATCH for v in catalog['versions'])
    prior = LAB / 'p03-r5-bastion'
    old = {row['id']: row for row in read(prior / 'report.json')}
    manifest = read(prior / 'manifest.json')
    live = {row['id']: row for row in read(LAB / 'rehearsal-r12/report.json')}
    settings = read(LAB / 'p02-r7/manifest.json')
    rose = next(r for r in read(LAB / 'p02-r7/report.json') if r['id'] == 'op.launch.r7b')
    assert manifest['model'] == 'Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign'
    assert manifest['model_revision'] == settings['models'][manifest['model']]
    ready = old['bastion.ready.r5']
    shotdown = old['bastion.shotdown.r5a']
    a1 = old['bastion.voice.r4a1']
    laugh = old['bastion.laugh.a']
    retained = [ready, shotdown, a1, laugh]
    hashes = {}
    for row in retained:
        row.setdefault('source_revision', 'P03-R5-BASTION')
        for path in row['files'].values():
            assert digest(LAB / path) == manifest['sha256'][path]
            hashes[path] = manifest['sha256'][path]

    MASTERS.mkdir(parents=True, exist_ok=False)
    torch.set_num_threads(4)
    torch.set_num_interop_threads(1)
    model = load_model(manifest['model'], manifest['model_revision'])
    processor = WhisperProcessor.from_pretrained('openai/whisper-base.en')
    recognizer = WhisperForConditionalGeneration.from_pretrained('openai/whisper-base.en').eval()
    pilots = []
    for runtime_id, label, style, text, direction in PILOT_LINES:
        cue = live[runtime_id]
        instruction = manifest['identity'] + ' Performance: ' + direction
        audio, seed, heard = render_line(
            lambda trial: direct(model, text, instruction, trial), processor, recognizer,
            text, cue['maxSeconds'], a1['seed'],
        )
        stem = runtime_id.replace('pilot.', 'bastion.') + '.r7'
        pilots.append(write_take(stem, runtime_id, cue, label, style, text, audio,
                                 seed, heard, direction, hashes))

    guide_text, note = settings['notes'][rose['guide']]
    guide, sr = direct(model, guide_text, settings['guide_identity'] + ' ' + note, rose['guide_seed'])
    guide_path = OUTPUT / 'rose-call-guide.wav'
    sf.write(guide_path, guide, sr, subtype='PCM_16')
    print('Rose guide', digest(guide_path), flush=True)
    del model
    gc.collect()
    clearance = render_clearance(guide_path, guide_text, rose, settings, live['op.launch'],
                                  processor, recognizer, hashes)
    rows = [clearance, ready, *pilots, shotdown, a1, laugh]
    assert len(rows) == 10 and len(hashes) == 20
    write(OUTPUT / 'report.json', rows)
    write(OUTPUT / 'manifest.json', dict(
        revision=BATCH, models=settings['models'], identity=manifest['identity'],
        sha256=hashes, retained=[row['id'] for row in retained],
    ))
    review = f'reviews/{BATCH.lower()}.json'
    (LAB / review).parent.mkdir(exist_ok=True)
    decisions = {row['id']: dict(status='pass', issues=[], note='已通过，沿用原音。') for row in retained}
    write(LAB / review, dict(schema='skyfront.voice-review.v2', batch=BATCH, decisions=decisions))
    catalog['versions'].append(dict(
        id=BATCH, label='VF-02 BASTION · 击落、结算与 Rose 出击许可', run=int(os.environ['GITHUB_RUN_ID']),
        report=f'{BATCH.lower()}/report.json', review=review, items=rows,
    ))
    catalog['latest'] = BATCH
    write(LAB / 'catalog.json', catalog)


if __name__ == '__main__':
    main()
