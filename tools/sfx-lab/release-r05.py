"""Render two launch alternatives. Keep R04 identical from 1000 ms onward.
Run from the lab with raw parts02..05, the original kick.wav and a new output folder.
"""
from pathlib import Path
import argparse, hashlib, json, runpy
import numpy as np
import soundfile as sf
from master import measure

edit = runpy.run_path(str(Path(__file__).with_name('fold-r02.py')))['edit']
# part, start ms, offset ms, length ms, rate, dB, HP Hz, LP Hz, fades ms
score = {
    "K1": [
        ["C1",0,491,230,0.78,-12,160,8200,3,123],
        ["R2",0,689,237,0.61,-11,145,5900,3,84],
        ["P1",0,0,812,0.91,-9,49,4400,4,348],
        ["H1",18,108,581,[1.22,0.71],-12,83,2750,4,327],
        ["T1",35,67,538,[0.66,1.86],-17,140,3600,41,149],
        ["H2",88,171,708,[0.53,1.54],-16,115,1890,51,252],
        ["J1",99,1054,894,[0.69,1.62],-20,165,2700,131,367],
        ["J2",75,275,925,[0.55,1.22],-21,62,1220,40,448],
    ],
    "K2": [
        ["C1",0,491,230,0.78,-12,160,8200,3,123],
        ["R2",0,689,237,0.61,-11,145,5900,3,84],
        ["P4",0,411,808,1.08,-9,60,3100,5,398],
        ["P1",0,0,477,1.18,-12,100,5100,4,260],
        ["P3",22,117,725,[0.46,1.39],-17,108,1170,103,341],
        ["T1",48,114,466,[0.79,1.78],-16,138,3400,47,138],
        ["H1",57,510,463,0.87,-15,97,1410,29,221],
        ["J2",64,101,930,[0.56,1.37],-20,92,1690,97,445],
        ["J1",74,453,909,[0.64,1.44],-16,138,3390,105,399],
        ["T2",65,185,618,[0.75,1.56],-16,78,2150,117,244],
    ],
}
def render(out, ref):
    out.mkdir(parents=True,exist_ok=True)
    base,sr = sf.read(ref)
    assert sr==48000 and len(base)==68640
    old_db,_ = measure(ref)
    rows = []
    for name,parts in score.items():
        x = np.zeros(48000)
        edits = []
        for part,*args in parts:
            folder = 'renders/parts05' if part.startswith('P') else 'renders/parts04' if part in ('C1','J1','J2') else None
            layer,meta = edit(part,*args,size=len(x),folder=folder)
            edits.append(meta)
            x += layer
        path = out/(name+'.wav')
        # Fit the target loudness before the soft ceiling. Do not touch the exit.
        drive = 1.
        ramp = np.cos(np.linspace(0,np.pi/2,3840))**2
        y = base.copy()
        for i in range(5):
            y[:48000]=.785*np.tanh(x*drive/.785)
            y[44160:48000]=base[44160:48000]*(1-ramp)+y[44160:48000]*ramp
            sf.write(path,y,sr,subtype='PCM_16')
            db,tp=measure(path)
            if abs(old_db-db)<.13:break
            drive *= 10**((old_db-db)/17)
        print(name,db,tp,round(drive,2),flush=True)
        assert abs(db-old_db)<.35 and tp < -1.1
        assert np.array_equal(sf.read(path)[0][48000:],base[48000:])
        rows.append(dict(id=name,drive=drive,lufs=db,truePeak=tp,edits=edits,sha256=hashlib.sha256(path.read_bytes()).hexdigest()))
    data=dict(rate=sr,units='ms',length=1430,reference=hashlib.sha256(ref.read_bytes()).hexdigest(),items=rows)
    (out/'cues.json').write_text(json.dumps(data,indent=2)+'\n',encoding='utf8')

if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('reference',type=Path)
    p.add_argument('output',type=Path)
    args=p.parse_args()
    render(args.output,args.reference)
