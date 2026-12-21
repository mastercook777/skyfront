"""Check the public P04 Ash R2 through R16 auditions after draft_store.py hydrate.

Requires NumPy and FFmpeg. Optional argument: a separate voice-lab root containing
the batch folders. Checks edits and levels, not acting, diction or apparent age.
"""
from pathlib import Path
import hashlib
import json
import subprocess
import sys

import numpy as np

ROOT = Path(__file__).resolve().parents[2]
LAB = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / 'public/voice-lab'
BATCH = LAB / 'p04-r2-ash-read'
RATE = 24000


def load(path):
    return json.loads(path.read_text(encoding='utf-8'))


def decode(path, match_filter=False):
    pcm = subprocess.check_output(['ffmpeg', '-v', 'error', '-xerror', '-i', path,
                                   *(['-af', 'highpass=f=65'] if match_filter else []),
                                   '-ar', str(RATE), '-ac', '1', '-f', 'f32le', '-'])
    return np.frombuffer(pcm, dtype='<f4')


def levels(path):
    result = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', path,
                             '-af', 'loudnorm=I=-18:TP=-2:LRA=9:print_format=json',
                             '-f', 'null', '-'], capture_output=True, text=True, check=True)
    report = json.JSONDecoder().raw_decode(result.stderr[result.stderr.rindex('{'):])[0]
    return float(report['input_i']), float(report['input_tp'])


def matching(a, b):
    # The comparison and solo may have different gain and MP3 quantization.
    return float(np.corrcoef(a, b)[0, 1])


def pause(w, boundary):
    # 10 ms RMS windows, measure the quiet interval surrounding the edit.
    size = RATE // 100
    rms = np.sqrt(np.mean(w[:len(w)//size*size].reshape(-1, size)**2, axis=1))
    active = np.flatnonzero(rms > max(.0015, rms.max() * .026))
    at = round(boundary / size)
    return (active[active >= at].min() - active[active < at].max() - 1)/100


def check_pickup(scripts, originals):
    folder = LAB / 'p04-r3-ash-b2'
    rows = load(folder / 'report.json')
    meta = load(folder / 'manifest.json')
    assert meta['revision'] == 'P04-R3-ASH-B2'
    assert meta['source'] == 'P04-R2-ASH-READ'
    controls = {'before': 'sky', 'wings': 'wings', 'morning': 'morning'}
    sources = {r['scene'].split('.')[-1]: r for r in originals if r['voice'] == 'B2'}
    assert len(rows) == 4 and {r['id'] for r in rows} == {'ash.b2.' + k for k in ['one', *controls]}
    for row in rows:
        key = row['id'].split('.')[-1]
        assert row['voice'] == 'B2' and row['reviewable'] == (key == 'one')
        assert row['text'] == scripts[controls.get(key, 'sky')]
        if key in controls:
            assert row['files'] == sources[controls[key]]['files']
        for mode, relative in row['files'].items():
            path = LAB / relative
            assert hashlib.sha256(path.read_bytes()).hexdigest() == meta['sha256'][relative]
            wave = decode(path)
            assert np.isfinite(wave).all() and abs(len(wave)/RATE - row['seconds']) <= .002
            if key != 'one':
                continue
            assert path.resolve().parent == folder.resolve()
            assert len(wave)/RATE < 5.70
            loudness, peak = levels(path)
            assert -20 <= loudness <= -16 and peak <= -1, mode
            if mode == 'clean':
                # Look for a real quiet interval in the decoded take, independent of metadata.
                block = RATE // 100
                rms = np.sqrt(np.mean(wave[:len(wave)//block*block].reshape(-1, block)**2, axis=1))
                active = np.flatnonzero(rms > max(.0015, rms.max() * .026))
                k = int(np.argmax(np.diff(active)))
                start = (active[k]+1)/100
                gap = (active[k+1]-active[k]-1)/100
                assert .60 < start < 2.0 and abs(gap - .78) <= .08, (start, gap)
                print(f'B2 pickup: pause at {start:.2f} for {gap:.2f} s')
            print(f'B2 {mode}: {len(wave)/RATE:.2f} s, {loudness:.2f} LUFS, {peak:.2f} dBTP')


def check_openings(script):
    folder = LAB / 'p04-r4-ash-b2'
    rows = load(folder / 'report.json')
    meta = load(folder / 'manifest.json')
    assert meta['revision'] == 'P04-R4-ASH-B2'
    assert [r['id'] for r in rows] == ['ash.r4.a', 'ash.r4.b', 'ash.r4.c', 'ash.b2.one', 'ash.r4.abc']
    assert [r['reviewable'] for r in rows] == [True, True, True, False, False]
    previous = load(LAB / 'p04-r3-ash-b2/report.json')[0]
    assert rows[3]['files'] == previous['files']
    assert all(r['voice'] == 'B2' and r['text'] == script for r in rows[:4])
    assert rows[4]['text'] == ' / '.join([script] * 3)
    assert len(set(meta['sha256'].values())) == 10
    for mode in ('clean', 'radio'):
        waves, loudness = [], []
        for row in rows:
            path = LAB / row['files'][mode]
            assert hashlib.sha256(path.read_bytes()).hexdigest() == meta['sha256'][row['files'][mode]]
            wave = decode(path)
            assert np.isfinite(wave).all() and abs(len(wave)/RATE - row['seconds']) <= .002
            waves.append(wave)
            level, peak = levels(path)
            assert -20 <= level <= -16 and peak <= -1, (path, level, peak)
            if not row['reviewable']:
                continue
            loudness.append(level)
            assert len(wave)/RATE < 5.70
            if mode == 'clean':
                block = RATE // 100
                rms = np.sqrt(np.mean(wave[:len(wave)//block*block].reshape(-1, block)**2, axis=1))
                active = np.flatnonzero(rms > max(.0015, rms.max() * .026))
                k = int(np.argmax(np.diff(active)))
                start, end = (active[k]+1)/100, active[k+1]/100
                target = meta['gap_seconds'][row['id'][-1]]
                assert .60 < start < 2 and abs(end-start-target) <= .08, (start, end)
                print(f"{row['voiceLabel']}: {len(wave)/RATE:.2f} s, pause {start:.2f}–{end:.2f} s, "
                      f"{level:.2f} LUFS, {peak:.2f} dBTP")
        assert max(loudness)-min(loudness) < 1, loudness
        reel = waves[-1]
        assert len(rows[-1]['starts']) == 3
        at = 0
        for start, wave in zip(rows[-1]['starts'], waves[:3]):
            assert round(start*RATE) == at
            similarity = matching(wave, reel[at:at+len(wave)])
            assert similarity > .98, (mode, start, similarity)
            print(f'R4 {mode} at {start:.2f} s: solo correlation {similarity:.4f}')
            at += len(wave)+RATE
        assert at-RATE == len(reel)


def check_act_one(lines):
    folder = LAB / 'p04-r5-ash-sky'
    full, opening, ending = load(folder / 'report.json')
    meta = load(folder / 'manifest.json')
    assert meta['revision'] == 'P04-R5-ASH-SKY' and meta['lines'] == lines
    assert full['id'] == 'ash.sky.act1' and full['text'] == ' '.join(lines)
    assert full['reviewable'] and not opening['reviewable'] and not ending['reviewable']
    assert opening['text'] == ' '.join(lines[:2]) and ending['text'] == ' '.join(lines[2:])
    assert opening['id'] == 'ash.r4.b' and ending['id'] == 'ash.sky.flight'
    r4 = LAB / 'p04-r4-ash-b2'
    original = next(r for r in load(r4 / 'report.json') if r['id'] == opening['id'])
    assert original['files'] == opening['files']
    assert full['secondStart'] == meta['second_start'] == 5
    offset = round(full['secondStart'] * RATE)
    for mode in ('clean', 'radio'):
        tracks, gains = [], []
        for row in (full, opening, ending):
            relative = row['files'][mode]
            path = LAB / relative
            digest = hashlib.sha256(path.read_bytes()).hexdigest()
            assert digest == meta['sha256'][relative]
            if row is opening:
                assert digest == load(r4 / 'manifest.json')['sha256'][relative]
            audio = decode(path)
            assert np.isfinite(audio).all() and abs(len(audio)/RATE - row['seconds']) <= .002
            loudness, peak = levels(path)
            assert -20 <= loudness <= -16 and peak <= -1, (relative, loudness, peak)
            tracks.append(audio)
            gains.append(loudness)
        whole, left, right = tracks
        assert len(whole) == offset+len(right) and len(left) < offset
        assert len(whole)/RATE <= 17.73 - 4.08
        assert max(abs(whole[len(left)+1200:offset-1200])) < .001
        correlations = [matching(whole[:len(left)], left), matching(whole[offset:], right)]
        assert min(correlations) > .98 and abs(gains[1]-gains[2]) < .6
        if mode == 'clean':
            assert abs(pause(whole, 1.4 * RATE) - 1.) < .08
        print(f'Act I {mode}: {len(whole)/RATE:.2f} s, segment correlation '
              f'{min(correlations):.4f}, levels {gains} LUFS')


def check_flight(lines):
    folder = LAB / 'p04-r6-ash-flight'
    meta = load(folder / 'manifest.json')
    rows = load(folder / 'report.json')
    clips = {r['id']: r for r in rows}
    assert meta['revision'] == 'P04-R6-ASH-FLIGHT' and meta['lines'] == lines
    assert len(rows) == len(clips) == 6 and len(set(meta['sha256'].values())) == 12
    assert {r['id'] for r in rows if r['reviewable']} == {'ash.r6.lift', 'ash.r6.wonder'}
    old, opening, tail = load(LAB / 'p04-r5-ash-sky/report.json')
    assert opening['id'] == meta['reference'] == 'ash.r4.b'
    for source in (old, tail):
        assert clips[source['id']]['files'] == source['files']
    for mode in ('clean', 'radio'):
        left = decode(LAB / opening['files'][mode])
        tracks = {}
        for key, row in clips.items():
            path = row['files'][mode]
            assert hashlib.sha256((LAB / path).read_bytes()).hexdigest() == meta['sha256'][path]
            if key.startswith('ash.r6.'):
                wave = decode(LAB / path)
                assert np.isfinite(wave).all() and abs(len(wave)/RATE - row['seconds']) <= .002
                loudness, peak = levels(LAB / path)
                assert -20 <= loudness <= -16 and peak <= -1, (path, loudness, peak)
                tracks[key] = wave
        for key in ('ash.r6.lift', 'ash.r6.wonder'):
            whole, right = tracks[key], tracks[key+'.part']
            assert clips[key]['secondStart'] == meta['second_start'] == 5
            assert clips[key]['text'] == ' '.join(lines)
            assert clips[key+'.part']['text'] == ' '.join(lines[2:])
            assert len(whole) == 5*RATE + len(right) and len(whole)/RATE <= 17.73 - 4.08
            similarity = min(matching(whole[:len(left)], left), matching(whole[5*RATE:], right))
            assert similarity > .98, (key, mode, similarity)
            print(f'{key} {mode}: {len(whole)/RATE:.2f} s, segment correlation {similarity:.4f}')


def check_connected(lines):
    folder = LAB / 'p04-r7-ash-connected'
    meta = load(folder / 'manifest.json')
    full, pair, intro = load(folder / 'report.json')
    assert meta['revision'] == 'P04-R7-ASH-CONNECTED' and meta['lines'] == lines
    assert full['id'] == 'ash.connected.act2' and full['text'] == ' '.join(lines)
    assert full['reviewable'] and not pair['reviewable'] and not intro['reviewable']
    assert pair['id'] == 'ash.connected.bridge' and pair['secondStart'] == 14
    assert intro['id'] == meta['reference'] == 'ash.r6.wonder'
    original = next(x for x in load(LAB / 'p04-r6-ash-flight/report.json') if x['id'] == intro['id'])
    assert intro['files'] == original['files'] and intro['text'] == original['text']
    assert pair['text'] == intro['text'] + ' / ' + full['text']
    assert len(meta['selected']) == len(meta['starts']) == 4
    assert meta['starts'][0] == 0 and meta['starts'] == sorted(set(meta['starts']))
    assert len(set(meta['sha256'].values())) == 6
    for mode in ('clean', 'radio'):
        waves, gains = [], []
        for row in (intro, full, pair):
            path = row['files'][mode]
            assert hashlib.sha256((LAB / path).read_bytes()).hexdigest() == meta['sha256'][path]
            wave = decode(LAB / path)
            assert np.isfinite(wave).all() and abs(len(wave)/RATE - row['seconds']) <= .002
            loudness, peak = levels(LAB / path)
            assert -20 <= loudness <= -16 and peak <= -1, (path, loudness, peak)
            gains.append(loudness)
            waves.append(wave)
        left, right, whole = waves
        cut = pair['secondStart'] * RATE
        assert len(whole) == cut + len(right)
        assert np.max(np.abs(whole[len(left)+1200:cut-1200])) < .001
        similarity = min(matching(left, whole[:len(left)]), matching(right, whole[cut:]))
        assert similarity > .98 and abs(gains[0]-gains[1]) < .6
        print(f'Act II {mode}: {len(right)/RATE:.2f} s, segment correlation '
              f'{similarity:.4f}, levels {gains} LUFS')


def check_inland(lines, batch, prefix):
    folder = LAB / batch.lower()
    meta = load(folder / 'manifest.json')
    full, bridge, pickup, prior, old = load(folder / 'report.json')
    assert meta['revision'] == batch and meta['lines'] == lines
    assert full['id'] == prefix+'.act2' and full['text'] == old['text'] == ' '.join(lines)
    assert full['reviewable'] and not any(t['reviewable'] for t in [bridge, pickup, prior, old])
    assert old['files'] == load(LAB / 'p04-r7-ash-connected/report.json')[0]['files']
    assert pickup['text'] == prior['text'] == ' '.join(lines[2:7])
    assert bridge['secondStart'] == 14
    assert len(set(meta['sha256'].values())) == 10
    intro = next(r for r in load(LAB / 'p04-r6-ash-flight/report.json') if r['id'] == 'ash.r6.wonder')
    start, old_tail, tail = [round(meta[k]*RATE) for k in ('middleStart','originalTail','tailStart')]
    assert (start, old_tail) == (round(5.74*RATE), round(19.12*RATE))
    for mode in ('clean', 'radio'):
        def track(row):
            path = row['files'][mode]
            assert hashlib.sha256((LAB / path).read_bytes()).hexdigest() == meta['sha256'][path]
            w = decode(LAB / path)
            assert np.isfinite(w).all() and abs(len(w)/RATE - row['seconds']) <= .002
            loud, peak = levels(LAB / path)
            assert -20 <= loud <= -16 and peak <= -1, (path, loud, peak)
            return w
        new, both, part, before, previous = map(track, (full, bridge, pickup, prior, old))
        first = decode(LAB / intro['files'][mode])
        assert len(new) == tail + len(previous)-old_tail
        assert len(both) == 14*RATE + len(new)
        assert len(new)/RATE <= 25-.08
        similarities = [matching(new[:start], previous[:start]),
                        matching(new[tail:], previous[old_tail:]),
                        matching(new[start:start+len(part)], part),
                        matching(previous[start:start+len(before)], before),
                        matching(both[:len(first)], first), matching(both[14*RATE:], new)]
        assert min(similarities) > .98, similarities
        assert np.max(np.abs(new[start+len(part)+1200:tail-1200])) < .001
        if prefix == 'ash.memory' and mode == 'clean':
            assert meta['pauses'] == [65, 67, 47, 99, 79]
            assert len(meta['starts']) == len(meta['selected']) == 3
            assert len(part) - len(before) == tail - old_tail
            boundaries = []
            for i, (offset, sentence) in enumerate(zip(meta['starts'], meta['selected'])):
                if i:
                    prev = meta['starts'][i-1]+meta['selected'][i-1]['seconds']
                    boundaries.append((prev+offset)/2)
                u, v = sentence['split']
                boundaries.append(offset+(u+v)/200)
            measured = [pause(part, round(b*RATE)) for b in boundaries]
            print('Act II gaps', [round(float(x), 2) for x in measured])
            assert all(abs(d-n/100) <= .08 for d,n in zip(measured, meta['pauses']))
        print(f'{batch} {mode}: {len(part)/RATE:.2f} s in {len(new)/RATE:.2f} s, '
              f'minimum segment correlation {min(similarities):.4f}')


def checked_audio(row, meta, mode):
    name = row['files'][mode]
    path = LAB / name
    assert hashlib.sha256(path.read_bytes()).hexdigest() == meta['sha256'][name]
    signal = decode(path)
    assert abs(len(signal)/RATE-row['seconds']) < .002 and np.isfinite(signal).all()
    loud, peak = levels(path)
    assert -20 <= loud <= -16 and peak <= -1
    return signal


def check_bridge(batch, full, bridge, previous, meta, master):
    for mode in ('clean', 'radio'):
        solo, both, second = (checked_audio(r, meta, mode) for r in (full, bridge, previous))
        if mode == 'clean':
            assert (ROOT / 'public/pv-review/voice' / master).read_bytes() == (LAB / previous['files'][mode]).read_bytes()
        start = round(bridge['secondStart'] * RATE)
        assert len(both) == start + len(solo)
        assert np.max(np.abs(both[len(second)+1200:start-1200])) < .001
        scores = [matching(second, both[:len(second)]), matching(solo, both[start:])]
        assert min(scores) > .98
        print(f'{batch} {mode}: {len(solo)/RATE:.2f} s, transition {len(both)/RATE:.2f} s, match {min(scores):.4f}')


def check_transition(dialogue, index, batch, clip, prior, master, offset, takes=4):
    folder = LAB / batch.lower()
    meta = load(folder / 'manifest.json')
    full, bridge, previous = load(folder / 'report.json')
    assert meta['revision'] == batch
    assert meta['lines'] == dialogue[index] and full['text'] == ' '.join(dialogue[index])
    assert full['id'] == clip and full['reviewable']
    assert not bridge['reviewable'] and not previous['reviewable']
    ref = load(LAB / prior / 'report.json')[0]
    assert previous['files'] == ref['files']
    assert previous['text'] == ' '.join(dialogue[index-1])
    assert previous['id'] == meta['reference'] == ref['id']
    assert bridge['secondStart'] == meta['secondStart'] == offset
    assert len(meta['selected']) == len(meta['starts']) == takes and meta['starts'][0] == 0
    check_bridge(batch, full, bridge, previous, meta, master)


def check_aftermath(dialogue):
    batch = 'P04-R12-ASH-AFTERMATH'
    folder = LAB / batch.lower()
    meta = load(folder / 'manifest.json')
    a, b, bridge_a, bridge_b, original, prior = load(folder / 'report.json')
    assert meta['revision'] == batch and meta['lines'] == dialogue[3]
    assert meta['secondStart'] == 26.79
    assert meta['reference'] == prior['id'] == 'ash.visions.act3'
    assert original['id'] == 'ash.fracture.act4'
    assert all(not t['reviewable'] for t in (bridge_a, bridge_b, original, prior))
    for row, source in [(prior, 'p04-r10-ash-visions'), (original, 'p04-r11-ash-fracture')]:
        ref = load(LAB / source / 'report.json')[0]
        assert row['files'] == ref['files'] and row['text'] == ref['text']
    for mode in ('clean', 'radio'):
        checked_audio(original, meta, mode)
    assert len({v['pcm_sha256'] for v in meta['guides'].values()}) == 4
    assert len(meta['sha256']) == 12
    for key, solo, pair in [('a', a, bridge_a), ('b', b, bridge_b)]:
        assert solo['id'] == 'ash.aftermath.'+key and solo['reviewable'] and solo['voice'] == 'B2'
        assert solo['text'] == ' '.join(dialogue[3])
        assert pair['id'] == solo['id']+'.bridge' and pair['secondStart'] == meta['secondStart']
        assert pair['text'] == prior['text']+' / '+solo['text']
        data = meta['recordings'][key]
        takes, starts = data['selected'], data['starts']
        assert [t['guide'] for t in takes] == [key, key, key+'_loss']
        assert all(t['match'] >= .947 for t in takes)
        assert len(starts) == 3 and starts[0] == 0
        for i, gap in enumerate((.39, .75, 0)):
            end = starts[i+1] if i < 2 else solo['seconds']
            assert abs(end-starts[i]-takes[i]['seconds']-gap) < .002
        check_bridge(batch+' '+key, solo, pair, prior, meta, 'ash-03-r10.mp3')


def check_return(dialogue):
    batch = 'P04-R13-ASH-RETURN'
    folder = LAB / batch.lower()
    meta = load(folder / 'manifest.json')
    pickup, pair, anchor, old = load(folder / 'report.json')
    assert meta['revision'] == batch and meta['lines'] == dialogue[3][-3:]
    assert pickup['reviewable'] and not any(t['reviewable'] for t in (pair, anchor, old))
    assert pickup['text'] == old['text'] == ' '.join(meta['lines'])
    assert anchor['text'] == ' '.join(dialogue[2][-3:])
    r10 = LAB / 'p04-r10-ash-visions'
    r11 = LAB / 'p04-r11-ash-fracture'
    ref = load(r10 / 'manifest.json')['selected'][-1]
    selected, = meta['selected']
    assert selected['guide'] == ref['guide'] == 'ash.r6.wonder.part'
    archived = next(t for t in load(r11 / 'manifest.json')['trials'] if t['seed'] == selected['seed'])
    assert archived['cue'] == selected['cue'] and archived['guide'] == selected['guide']
    assert pair['secondStart'] == meta['secondStart'] == round(anchor['seconds']+.65, 3)
    for mode in ('clean', 'radio'):
        solo, both, third, fourth = (checked_audio(t, meta, mode) for t in (pickup, pair, anchor, old))
        for row, source, segment in [(anchor, r10, third), (old, r11, fourth)]:
            full = decode(LAB / load(source / 'report.json')[0]['files'][mode])
            start = load(source / 'manifest.json')['starts'][-1]
            assert row['excerptStart'] == start
            assert matching(segment, full[round(start*RATE):]) > .98
        offset = round(pair['secondStart']*RATE)
        assert len(both) == offset+len(solo)
        assert np.max(np.abs(both[len(third)+1200:offset-1200])) < .001
        assert min(matching(third, both[:len(third)]), matching(solo, both[offset:])) > .98
        print(f'{batch} {mode}: {len(solo)/RATE:.2f} s, comparison {len(both)/RATE:.2f} s')


def check_horizon(dialogue):
    batch = 'P04-R14-ASH-HORIZON'
    folder = LAB / batch.lower()
    meta = load(folder / 'manifest.json')
    full, pair, prior, ending = load(folder / 'report.json')
    assert meta['revision'] == batch and meta['lines'] == dialogue[3]
    assert full['text'] == ' '.join(dialogue[3]) and full['reviewable']
    assert not any(t['reviewable'] for t in (pair, prior, ending))
    assert prior['id'] == meta['reference'] == 'ash.visions.act3'
    assert ending['id'] == meta['ending'] == 'ash.return.pickup'
    assert ending['files'] == load(LAB / 'p04-r13-ash-return/report.json')[0]['files']
    assert pair['secondStart'] == meta['secondStart'] == 26.88
    assert meta['picture'] == [75.24, 78.72, 82.35, 88.20]
    assert len(meta['selected']) == 3 and all(t['guide'] == 'ash.r6.wonder.part' for t in meta['selected'])
    assert (ROOT / 'public/pv-review/voice/ash-04-r14.mp3').read_bytes() == (LAB / full['files']['clean']).read_bytes()
    check_bridge(batch, full, pair, prior, meta, 'ash-03-r10.mp3')
    for mode in ('clean', 'radio'):
        tail = checked_audio(ending, meta, mode)
        track = decode(LAB / full['files'][mode])
        assert matching(tail, track[round((88.20-75.24)*RATE):]) > .99
        # R13's breath spans the horizon flash. The impact plays after the voice.
        flash = round((91.4-75.24)*RATE)
        assert np.max(np.abs(track[flash-2400:flash+2400])) < .015
        assert 75.24 + len(track)/RATE < 93.51


def main():
    board = load(ROOT / 'public/campaign-pv-data.json')['acts']
    dialogue = [a['english']['voice'][0]['lines'] for a in board]
    line = dialogue[0][1]
    scripts = {'line': line, 'sky': ' '.join(dialogue[0][:2]), 'wings': dialogue[5][3],
               'morning': ' '.join(dialogue[6]), 'pair': line+' / '+line}
    rows = load(BATCH / 'report.json')
    meta = load(BATCH / 'manifest.json')
    assert meta['revision'] == 'P04-R2-ASH-READ'
    assert len(rows) == 16 and sum(r['reviewable'] for r in rows) == 9
    waves = {}
    pair_sources = {}
    for row in rows:
        key = row['id']
        scene, voice = key.split('.')[-2:]
        assert row['text'] == scripts[scene], key
        assert row['reviewable'] == (scene in ('sky', 'wings', 'morning'))
        relative = row['files']['clean']
        path = LAB / relative
        assert path.resolve().parent in (BATCH.resolve(), (LAB / 'p04-r2-ash').resolve(),
                                              (LAB / 'p04-r2-ash-mix').resolve())
        assert hashlib.sha256(path.read_bytes()).hexdigest() == meta['sha256'][relative]
        wave = decode(path)
        assert np.isfinite(wave).all() and abs(len(wave)/RATE - row['seconds']) <= .002
        loudness, peak = levels(path)
        print(f'{key:22s} {loudness:6.2f} LUFS  {peak:6.2f} dBTP')
        assert -20 <= loudness <= -16 and peak <= -1, key
        waves[scene, voice] = wave
        if scene == 'line':
            # B1/B2 solo recordings were already mastered when inserted into
            # the new pair. Reproduce the pair's 65 Hz high-pass phase here.
            pair_sources[voice] = (wave if path.parent == BATCH else
                                   decode(path, match_filter=True))
    check_pickup(scripts, rows)
    check_openings(scripts["sky"])
    check_act_one(dialogue[0])
    check_flight(dialogue[0])
    check_connected(dialogue[1])
    check_inland(dialogue[1], 'P04-R8-ASH-INLAND', 'ash.inland')
    check_inland(dialogue[1], 'P04-R9-ASH-MEMORY', 'ash.memory')
    check_transition(dialogue, 2, 'P04-R10-ASH-VISIONS', 'ash.visions.act3',
                     'p04-r9-ash-memory', 'ash-02-r9.mp3', 25.52)
    check_transition(dialogue, 3, 'P04-R11-ASH-FRACTURE', 'ash.fracture.act4',
                     'p04-r10-ash-visions', 'ash-03-r10.mp3', 26.79)
    check_aftermath(dialogue)
    check_return(dialogue)
    check_horizon(dialogue)
    check_transition(dialogue, 4, 'P04-R16-ASH-RUNWAY', 'ash.runway.act5',
                     'p04-r14-ash-horizon', 'ash-04-r14.mp3', 19.9, 5)
    folder = LAB / 'p04-r16-ash-runway'
    fifth = load(folder / 'manifest.json')
    assert all(t['guide'] == 'ash.r6.wonder.part' for t in fifth['selected'])
    assert fifth['picture'][0] == 95.14 and fifth['picture'][3] >= 106
    take = LAB / load(folder / 'report.json')[0]['files']['clean']
    assert take.read_bytes() == (ROOT / 'public/pv-review/voice/ash-05-r16.mp3').read_bytes()
    audio = decode(take)
    assert 95.14 + len(audio)/RATE < 119
    early = load(LAB / 'p04-r15-ash-airway/report.json')[0]
    assert fifth['firstEight'] == early['id']
    n = round(17.65 * RATE)
    assert matching(audio[:n], decode(LAB / early['files']['clean'])[:n]) > .99
    last = fifth['selected'][-1]
    a, b = last['breath']
    assert b-a >= 31 and last['seconds'] - b/100 >= 2.1
    young = waves['line', 'y']
    for voice in ('b1', 'b2', 'b3'):
        pair, sky, mature = (waves[scene, voice] for scene in ('pair', 'sky', 'line'))
        # The solo is the unaltered end of both the opening and the two-age comparison.
        similarities = [matching(pair[:len(young)], young), matching(pair[-len(mature):], pair_sources[voice]),
                        matching(sky[-len(mature):], mature)]
        assert min(similarities) > .95, (voice, similarities)
        for kind, wave, target in [('sky', sky, .78), ('pair', pair, .85)]:
            midpoint = len(wave)-len(mature)-RATE*(target/2-.06)
            measured = pause(wave, midpoint)
            print(f'{voice} {kind:5s} {measured:.2f} s   min correlation {min(similarities):.3f}')
            assert abs(measured-target) <= .1, (voice, kind, measured)


if __name__ == '__main__':
    main()
