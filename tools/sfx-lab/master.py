"""Prepare SFX Lab masters from an unpacked render artifact. Requires FFmpeg."""
import argparse
import array
import hashlib
import json
import math
from pathlib import Path
import subprocess
import sys
import wave

RATE = 48000
TARGET = -18
CEILING = -1.6

def command(src, *args):
    return subprocess.run(['ffmpeg','-hide_banner','-nostdin','-i',str(src),*args],
                          check=True,capture_output=True)

def measure(src, filters='anull'):
    proc = command(src, '-af', f'{filters},loudnorm=I={TARGET}:TP={CEILING}:LRA=11:print_format=json',
                   '-f','null','-')
    text = proc.stderr.decode(errors='replace')
    values = json.loads(text[text.rindex('{'):text.rindex('}')+1])
    return float(values['input_i']),float(values['input_tp'])

def pcm(raw, kind):
    data = array.array(kind)
    data.frombytes(raw)
    if sys.byteorder != 'little':
        data.byteswap()
    return data

def export(src, dst, dry):
    raw = pcm(command(src,'-ar',str(RATE),'-ac','1','-f','f32le','-').stdout, 'f')
    peak = max(map(abs,raw))
    if not math.isfinite(peak) or peak < .0001 or len(raw) != round(RATE*1.7):
        raise ValueError(f'Invalid source: {src}')
    # Preserve quiet motion before the first transient; never chase a late lock.
    crossing = next(i for i,v in enumerate(raw) if abs(v)>.028*peak)
    start = min(.24,max(0,crossing/RATE-.03))
    length = min(1.68, len(raw)/RATE-start)
    filters = (f'atrim=start={start}:duration={length},asetpts=PTS-STARTPTS,'
               f'afade=t=in:d=0.003,afade=t=out:st={length-.055}:d=0.055')
    loud, tp = measure(src,filters)
    gain = min(TARGET-loud, CEILING-tp)
    print(src.stem, 'trim',round(start,3),'LUFS',loud,'TP',tp,'gain',round(gain,2))
    if dry:
        return {}
    command(src,'-af',filters+f',volume={gain}dB','-ar',str(RATE),'-ac','1',
            '-c:a','pcm_s16le','-y',str(dst))
    loud,tp = measure(dst)
    with wave.open(str(dst)) as w:
        assert (w.getframerate(),w.getnchannels(),w.getsampwidth()) == (RATE,1,2)
        data = pcm(w.readframes(w.getnframes()),'h')
    assert abs(len(data)/RATE-length)<.001 and tp<=-1.4 and math.isfinite(loud)
    peaks = [round(max(map(abs,data[i*len(data)//125:(i+1)*len(data)//125]))*255/32768)
             for i in range(125)]
    return dict(duration=len(data)/RATE,trim=round(start,5),gain=round(gain,2),
                lufs=loud,truePeak=tp,peaks=peaks,sha256=hashlib.sha256(dst.read_bytes()).hexdigest())

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('artifact', type=Path)
    parser.add_argument('--out',type=Path,default=Path('public/sfx-lab/r1'))
    parser.add_argument('--dry-run',action='store_true')
    args = parser.parse_args()
    records = sorted(args.artifact.glob('render-*.json')) or [args.artifact/'render.json']
    parts = [json.loads(file.read_text()) for file in records]
    m = parts[0]
    for part in parts[1:]:
        if any(part[k] != v for k,v in m.items() if k != 'items'):
            raise ValueError('Mismatched settings across batches')
        m['items'].extend(part['items'])
    assert sorted(row['id'] for row in m['items']) == [f'{g}{n}' for g in 'ABCD' for n in range(1,4)]
    if not args.dry_run:
        args.out.mkdir(parents=True,exist_ok=True)
    for row in m['items']:
        file = row['id']+'.wav'
        row.update(export(args.artifact/file,args.out/file,args.dry_run))
    if not args.dry_run:
        assert len({row['sha256'] for row in m['items']}) == 12
        (args.out/'manifest.json').write_text(json.dumps(m,indent=2)+'\n')

if __name__ == '__main__':
    main()
