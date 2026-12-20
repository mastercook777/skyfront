"""Layer P1 onto the existing lossless R2 air and action stems, never onto voice or music."""
import sys,hashlib
from stems import *

source=Path(sys.argv[1])
out=OUT.parent/'plates'
out.mkdir(exist_ok=True)
jobs=json.loads(Path(__file__).with_name('spot-jobs.json').read_text(encoding='utf8'))
raw={}
records=[]
for j in jobs:
    path=source/(j['id']+'.wav')
    meta=json.loads(path.with_suffix('.json').read_text(encoding='utf8'))
    assert all(meta[k]==v for k,v in j.items())
    assert hashlib.sha256(path.read_bytes()).hexdigest()==meta['sha256']
    y,sr=sf.read(path,dtype='float32')
    assert y.ndim==1 and np.isfinite(y).all() and abs(y).max()<1.01
    raw[j['id'][5:]]=signal.resample_poly(y,RATE//np.gcd(sr,RATE),sr//np.gcd(sr,RATE))
    records.append({k:meta[k] for k in ('id','steps','seed','revision','model','seconds','sha256')})
acts=json.loads((ROOT/'src/pv/cut.json').read_text(encoding='utf8'))
original={k:sf.read(TEMP/(k+'.wav'),dtype='float32')[0] for k in ('air','fx')}
mix={k:v.copy() for k,v in original.items()}
events=[]
def spot(bus,name,at,duration,rms,pan,band,fade,offset=0):
    x=raw[name][sec(offset):sec(offset+duration)]
    y=unit(filt(x,band,'bandpass'))
    t=clock(len(y)/RATE)
    a,b=fade
    gain=np.sin(np.clip(t/a,0,1)*np.pi/2)**2*np.sin(np.clip((duration-t)/b,0,1)*np.pi/2)**2
    add(mix[bus],at,np.tanh(y*.42)*rms*2.38*gain,np.linspace(*pan,len(y)))
    events.append(dict(bus=bus,source=name,start=at,seconds=duration,offset=offset))
first_overlap={bus:y[sec(18):sec(18.25)].copy() for bus,y in mix.items()}
# P4. Reassemble the lossless air and action beds on the Ash edit.
# Keep the Act I overlap, the street pass and the next act untouched.
def place(bus,start,end,to,fade=.24,level=1):
    x=original[bus][sec(start):sec(end)]
    u=np.minimum(np.arange(len(x)),np.arange(len(x))[::-1])/sec(fade)
    mix[bus][sec(to):sec(to)+len(x)]+=x*(level*np.sin(np.clip(u,0,1)*np.pi/2)**2)[:,None]
for bus,y in mix.items():
    y[sec(18):sec(18.25)]*=np.linspace(1,0,sec(.25))[:,None]
    y[sec(18.25):sec(38)]=0
    y[sec(38):sec(38.25)]*=np.linspace(0,1,sec(.25))[:,None]
place("air",3,10.9,18,.46,.79)
place("fx",8.4,13.9,18.05,.51,.32)
place("fx",18.48,21.55,23.31,.28)
place("air",22.67,28.58,25.76)
place("air",26.78,34.48,30.55,.63)
place("fx",23,25.94,25.98)
place("fx",26.12,27.63,30.74)
place("fx",29.15,34.47,32.73,.35)
# Hold until the carriage passes the window. Match the shift from enclosed to exterior air.
spot('air','WINDOW',14.05,3.87,.017,(-.06,.06),[65,1040],[.4,.46])
spot('fx','ORE',23.48,2.64,.029,(-.64,.62),[88,4800],[.24,.46])
spot('fx','ARC',31.09,.96,.024,(-.2,-.08),[1300,9800],[.023,.17])
spot('air','PIER',32.67,5.28,.016,(-.22,.19),[180,6150],[.49,.83])
spot('air','PIER',64.09,4.63,.012,(.25,-.03),[120,3470],[.61,.65],1.23)
spot('air','RAIN',80.04,4.89,.021,(.13,-.21),[115,5400],[.52,.63])
spot('fx','DEBRIS',101.02,3.88,.027,(-.35,.19),[92,4200],[.14,.72])
spot('fx','TOOLS',125.13,3.51,.015,(.58,.39),[210,5100],[.45,.82])
spot('fx','CLIP',164.28,1.54,.046,(-.04,.04),[210,7450],[.014,.18])
if __name__ == '__main__':
    files={}
    for bus,y in mix.items():
        assert y.shape==(sec(175),2) and np.isfinite(y).all() and np.max(abs(y))<.92
        assert np.array_equal(original[bus][sec(90):sec(100)],y[sec(90):sec(100)])
        for a in acts:
            begin=sec(a['shots'][0]['start'])
            end=sec(a['shots'][-1]['end']+.25)
            data=y[begin:end].copy()
            if begin==0:data[sec(18):]=first_overlap[bus]
            if np.array_equal(data,original[bus][begin:end]): continue
            dest=out/(bus+'-'+a['id']+'.mp3')
            sf.write(dest,data,RATE,compression_level=.42)
            dec,r=sf.read(dest,dtype='float32')
            assert r==RATE and data.shape==dec.shape and np.max(abs(dec))<.97
            assert np.std(data-dec)<.01
            files[dest.name]=hashlib.sha256(dest.read_bytes()).hexdigest()
            print(dest.name,len(dec)/r,round(db(abs(dec).max()),1))
    assert len(files)==8
    mixdown=mix['fx']+mix['air']+sf.read(ROOT/'output/pv-score3/orchestra.wav',dtype='float32')[0]
    print('music + air + fx peak',db(abs(mixdown).max()))
    assert np.max(abs(mixdown))<1
    (out/'spots.json').write_text(json.dumps(dict(jobs=records,events=events,files=files),indent=2)+'\n',encoding='utf8')
