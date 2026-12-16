"""Cut a separately credited CC0 reference from pre-downloaded originals."""
import json
import hashlib
from master import export
from pathlib import Path
import subprocess
import sys

source = Path(sys.argv[1])
out = Path(sys.argv[2]) / 'M1.wav'
inputs = [
    'ROBOTIC_Transformation_Sweep_03_Up_stereo.wav',
    'ROBOTIC_Transformation_Insect_01_Servos_Clicks_Digital_stereo.wav',
    'mechanical2.wav',
    'clank1.wav',
]
# Align the motor under the moving panels and the last latch near 1.37 s.
mix = """
[0:a]aformat=channel_layouts=mono,atempo=1.85,atrim=duration=1.42,afade=t=in:d=0.04,afade=t=out:st=1.05:d=0.37,lowpass=f=5000,aresample=48000,volume=0.60[motor];
[1:a]aformat=channel_layouts=mono,asetrate=25200,aresample=48000,atrim=duration=1.34,afade=t=out:st=1.08:d=0.26,volume=0.45[servo];
[2:a]aformat=channel_layouts=mono,asetrate=21000,aresample=48000,volume=0.68,adelay=8[gear];
[3:a]aformat=channel_layouts=mono,asetrate=22900,aresample=48000,atrim=duration=0.86,afade=t=out:st=0.55:d=0.31,volume=1.0,adelay=810[lock];
[motor][servo][gear][lock]amix=inputs=4:normalize=0,apad,atrim=end_sample=81600[out]
""".strip()
cmd = ['ffmpeg','-loglevel','error','-nostdin','-n']
for file in inputs:
    cmd.extend(['-i', str(source/file)])
cmd.extend(['-filter_complex',mix,'-map','[out]','-c:a','pcm_f32le',str(out)])
if '--dry-run' in sys.argv:
    print(json.dumps(cmd))
else:
    subprocess.run(cmd,check=True)
    dest = Path('public/sfx-lab/reference')
    dest.mkdir(exist_ok=True,parents=True)
    info = export(out,dest/'M1.wav',False)
    info.update(id='M1',license='CC0-1.0',sources=[
        dict(file=file,sha256=hashlib.sha256((source/file).read_bytes()).hexdigest(),
             creator='Mekaal' if i<2 else 'BMacZero',
             page='https://opengameart.org/content/'+('robotic-transformations' if i<2 else 'mechanical-sounds'))
        for i,file in enumerate(inputs)
    ])
    (dest/'credits.json').write_text(json.dumps(info,indent=2)+'\n')
