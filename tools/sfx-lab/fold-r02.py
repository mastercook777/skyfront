"""Edit isolated MOSS performances on a 48 kHz clock. All distances in ms.
Run from the lab directory with renders/parts02.
Pass a new output directory explicitly to keep auditions separate.
"""
from pathlib import Path
import json, hashlib, argparse
import numpy as np
import soundfile as sf
from scipy import signal
from master import measure

RATE=48000
N=RATE*157//100
tracks=('drive','joint','lock')
def read(part, folder=None):
    file=Path(folder or ('renders/parts03' if part.startswith('H') else 'renders/parts02'))/(part+'.wav')
    x,s=sf.read(file)
    assert s==RATE and x.ndim==1
    return x,hashlib.sha256(file.read_bytes()).hexdigest()

def edit(part, start, cut, length, speed, level, hp, lp, attack, release, size=N, folder=None):
    # Anchor the beginning of a selected excerpt, then ride its speed.
    x,sha=read(part,folder)
    n=round(length*48)
    a,b=(speed,speed) if isinstance(speed,(float,int)) else speed
    positions=cut*48+np.cumsum(np.linspace(a,b,n))-a
    y=np.interp(positions,np.arange(len(x)),x,left=0,right=0)
    y=signal.sosfilt(signal.butter(2,[hp,lp],fs=RATE,btype='bandpass',output='sos'),y)
    axis=np.arange(n)
    def ramp(w):
        return np.sin(np.minimum(1,axis/(48*w))*np.pi*.5)**2
    y*=ramp(attack)*ramp(release)[::-1]
    # Match by the loudest 25 ms rather than by individual PCM spikes.
    ref=np.sqrt(np.max(signal.fftconvolve(y*y,np.ones(1200)/1200,mode='same')))
    if ref<.0001:raise ValueError(part)
    y*=10**(level/20)/ref
    clip=np.zeros(size)
    i=round(start*48)
    assert i+len(y)<=size,(part,start,length)
    clip[i:i+len(y)]=y
    return clip,dict(source=part,sha256=sha,start=start,offset=cut,length=length,rate=speed,db=level,band=[hp,lp],fade=[attack,release])

def assemble(layers,code,out,preview,size=N,solo=True):
    stems={name:np.zeros(size) for name in tracks}
    edits=[]
    for group,*params in layers:
        y,info=edit(*params,size=size)
        stems[group]+=y
        edits.append(dict(group=group,**info))
    mix=sum(stems.values())
    # Shared peak control. Preserve each stem's timing and balance for solo.
    drive=1.15/np.max(abs(mix))
    ratio=drive/np.sqrt(1+(mix*drive)**2)
    stems={k:v*ratio for k,v in stems.items()}
    mix=sum(stems.values())
    tmp=out/(code+'.measure.wav')
    if preview:gain=-2.0
    else:
        sf.write(tmp,mix,RATE,subtype='FLOAT')
        lufs,tp=measure(tmp)
        gain=min(-18-lufs,-1.65-tp)
        tmp.unlink()
    scale=10**(gain/20)
    records={}
    for group,x in [('',mix)]+(list(stems.items()) if solo else []):
        filename=code+('-'+group if group else '')+'.wav'
        y=x*scale
        assert np.max(abs(y))<1 and np.max(abs(y))>.01
        sf.write(out/filename,y,RATE,subtype='PCM_16')
        records[filename]=hashlib.sha256((out/filename).read_bytes()).hexdigest()
    peaks=[int(round(max(abs(window))*scale*255)) for window in np.array_split(mix,125)]
    if preview:
        print(code, 'dB each 100 ms', [round(10*np.log10(np.mean(a*a)+1e-12)) for a in np.array_split(mix*scale,16)])
        return
    lufs,tp=measure(out/(code+'.wav'))
    assert -19.5<lufs<-17.8 and tp<-1.4
    print(code,lufs,tp)
    return dict(id=code,duration=size/RATE,lufs=lufs,truePeak=tp,peaks=peaks,sha256=records[code+'.wav'],files=records,edits=edits)

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('directory',type=Path)
    parser.add_argument('--preview',action='store_true')
    parser.add_argument('--dry-run',action='store_true')
    args=parser.parse_args()
    if args.dry_run:
        print(json.dumps(SCORES))
        return
    args.directory.mkdir(parents=True,exist_ok=True)
    rows=[assemble(layers,code,args.directory,args.preview) for code,layers in SCORES.items()]
    if not args.preview:
        data=dict(model='OpenMOSS-Team/MOSS-SoundEffect-v2.0',rate=RATE,units='ms',items=rows)
        (args.directory/'manifest.json').write_text(json.dumps(data,indent=2)+'\n')

# Stem, part, start, offset, duration, speed, dB, HP Hz, LP Hz, attack, release
SCORES = {
    "F1": [
        ["joint", "L1", 30, 375, 340, 0.78, -14, 220, 9200, 7, 45],
        ["drive", "T1", 217, 86, 877, [0.45, 1.31], -13, 58, 2100, 226, 250],
        ["drive", "S1", 263, 322, 763, [0.5, 1.36], -21, 450, 5600, 145, 160],
        ["joint", "K1", 487, 175, 400, 0.69, -15, 120, 7000, 15, 75],
        ["joint", "L1", 811, 515, 243, 1.01, -17, 320, 9500, 10, 78],
        ["joint", "K1", 886, 344, 276, 0.88, -18, 210, 5500, 8, 76],
        ["drive", "S2", 233, 77, 790, [0.64, 1.35], -17, 210, 5200, 159, 117],
        ["lock", "K2", 1117, 0, 262, 0.75, -16, 155, 3100, 4, 189],
        ["lock", "L1", 1056, 519, 341, 0.62, -10, 140, 9100, 7, 115],
        ["lock", "K1", 1216, 311, 304, 0.91, -17, 340, 7900, 12, 100],
        ["lock", "K3", 1078, 307, 451, 0.83, -10, 48, 1250, 10, 185],
    ],
    "F2": [
        ["joint", "R2", 67, 0, 232, 0.51, -13, 130, 8100, 4, 59],
        ["drive", "S2", 111, 57, 755, [0.49, 1.17], -17, 150, 6000, 97, 151],
        ["joint", "L1", 205, 374, 285, 0.92, -15, 350, 8400, 5, 45],
        ["drive", "T2", 280, 132, 601, [0.64, 1.3], -13, 78, 1150, 172, 196],
        ["joint", "R1", 380, 210, 205, [0.61, 1.17], -21, 350, 8700, 42, 29],
        ["joint", "K1", 488, 90, 440, 0.75, -15, 170, 5300, 22, 91],
        ["joint", "R2", 621, 651, 242, 0.58, -11, 130, 6100, 6, 55],
        ["drive", "T1", 633, 332, 392, [1.09, 0.65], -16, 95, 3200, 63, 123],
        ["joint", "R1", 768, 126, 233, [0.73, 0.48], -18, 220, 5000, 35, 42],
        ["joint", "L1", 871, 528, 211, 0.65, -12, 280, 6600, 7, 102],
        ["lock", "R2", 1042, 611, 320, 0.66, -9, 140, 7300, 10, 126],
        ["lock", "K3", 1075, 292, 448, 1.02, -9, 51, 2250, 9, 179],
        ["lock", "K1", 1192, 176, 302, 0.96, -17, 230, 6400, 8, 90],
    ],
    "F3": [
        ["joint", "K1", 10, 176, 375, 0.84, -12, 100, 7100, 5, 112],
        ["drive", "E1", 142, 42, 879, [0.77, 1.45], -15, 110, 4900, 57, 145],
        ["drive", "T1", 333, 134, 651, [0.63, 1.35], -12, 55, 980, 145, 200],
        ["joint", "L1", 330, 365, 323, 1.2, -17, 180, 10000, 5, 88],
        ["joint", "R1", 495, 328, 242, [1.36, 0.73], -23, 450, 6900, 42, 32],
        ["joint", "K1", 685, 219, 320, 0.7, -14, 120, 4800, 4, 100],
        ["joint", "L1", 854, 546, 130, 0.85, -17, 400, 9000, 5, 63],
        ["lock", "L1", 1045, 420, 310, 1.13, -10, 145, 7100, 5, 70],
        ["lock", "K2", 1153, 0, 296, 0.87, -11, 74, 3750, 3, 203],
        ["lock", "K3", 1104, 306, 449, 0.78, -12, 43, 870, 7, 194],
    ],
}

if __name__ == "__main__":
    main()
