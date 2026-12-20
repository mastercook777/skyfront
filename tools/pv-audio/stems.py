"""Render local production stems. Python, numpy, scipy and soundfile with MP3 support."""
from pathlib import Path
import json
import numpy as np
import soundfile as sf
from scipy import signal
ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT/'public/pv-review/r2'
TEMP = ROOT/'output/pv-audio'
for path in (OUT, TEMP):
    path.mkdir(parents=True,exist_ok=True)
RATE=32000
TAU=2*np.pi
def sec(t): return round(t*RATE)
def clock(d): return np.arange(sec(d),dtype='float64')/RATE
def buffer(): return np.zeros((sec(175),2),dtype=np.float32)
def filt(y,cut,kind='lowpass',n=2):
    return signal.sosfilt(signal.butter(n,cut,kind,fs=RATE,output='sos'),y,axis=0).astype('float32')
def db(y): return 20*np.log10(max(1e-8,float(y)))
def unit(y): return y/(np.sqrt(np.mean(y*y))+1.e-8)
def add(bus,t,y,pan=0):
    j=sec(t)
    y=y[:len(bus)-j]
    if y.ndim==1:
        y=y[:,None]*np.sqrt(np.stack([1-np.asarray(pan),1+np.asarray(pan)],axis=-1))
    bus[j:j+len(y)]+=y
def export(name,y):
    sf.write(TEMP/(name+'.wav'),y,RATE,subtype='FLOAT')
    print(name,'peak',round(db(np.max(np.abs(y))),1),'rms',round(db(np.std(y)),1))
    acts=json.loads((ROOT/'src/pv/cut.json').read_text(encoding='utf8'))
    assert acts[-1]['shots'][-1]['end']==175
    for a in acts:
        # Overlap belongs to the outgoing stem, used for the equal-time handover.
        begin=a['shots'][0]['start'];end=a['shots'][-1]['end']
        if name=='music' and begin==0:continue
        block=y[sec(begin):sec(end+.25)]
        sf.write(OUT/(name+'-'+a['id']+'.mp3'),block,RATE,compression_level=.48)
