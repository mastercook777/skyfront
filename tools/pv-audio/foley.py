"""Spatial edits for the R2 review only. Input is the untouched local jobs.json render batch."""
import hashlib,sys
from stems import *
source=Path(sys.argv[1])
rng=np.random.default_rng(175072)
sfx,air=buffer(),buffer()
raw={}
info=[]
for j in json.loads(Path(__file__).with_name('jobs.json').read_text(encoding='utf8')):
    f=source/(j['id']+'.wav')
    meta=json.loads(f.with_suffix('.json').read_text(encoding='utf8'))
    assert all(meta[k]==v for k,v in j.items())
    assert hashlib.sha256(f.read_bytes()).hexdigest()==meta['sha256']
    y,r=sf.read(f,dtype='float32')
    assert y.ndim==1 and np.isfinite(y).all()
    raw[j['id'][5:]]=signal.resample_poly(y,RATE//np.gcd(RATE,r),r//np.gcd(RATE,r))
    info.append({k:meta[k] for k in ('id','seed','steps','model','revision','rate','seconds','sha256')})
def env(t,d,a=.1,r=.22):
    return np.sin(np.minimum(1,t/a)*np.pi/2)**2*np.sin(np.clip((d-t)/r,0,1)*np.pi/2)**2
def foley(name,at,vol,pan=0,speed=1,start=0,dur=None,lo=44,hi=11700,fade=.08,release=.24,bus=sfx):
    x=raw[name]
    d=min(dur or 30,(len(x)/RATE-start)/speed)
    t=clock(d)
    y=np.interp((start+t*speed)*RATE,np.arange(len(x)),x)
    y=filt(y,[lo,hi],'bandpass')
    if isinstance(pan,tuple):pan=np.linspace(*pan,len(t))
    add(bus,at,np.tanh(unit(y)*.48)*vol*2.1*env(t,d,fade,release),pan)
def texture(bus,at,d,band,v,attack=.24,release=.36):
    t=clock(d)
    for ch in [0,1]:
        x=unit(filt(rng.normal(size=t.size),band,'bandpass'))
        y=x*env(t,d,attack,release)*v*(.81+.16*np.sin(2.11*t+ch))
        add(bus,at,y,(-1 if ch else 1)*.7)
def tone(at,freq,v,d,pan=0,stop=None,attack=.006,rate=2,bus=sfx):
    t=clock(d);p=TAU*(freq*t+.5*((stop or freq)-freq)*t*t/d)
    add(bus,at,(np.sin(p)+.27*np.sin(p*2)+.11*np.sin(p*4))*v*env(t,d,attack,min(d*.42,.65))*np.exp(-rate*t/d),pan)
def engine(at,vol,pan):
    foley('AIR',at,vol,pan,start=1.55,dur=6.3,fade=1.15,release=2.7)
    tone(at+.7,113,vol*1.05,5.9,0,66,1.37,1.25)
    texture(sfx,at+1.4,4.1,[260,2050],vol*.29,1.1,2.5)
def hit(at,vol):
    tone(at,126,vol*1.6,.84,0,39,.006,6)
    texture(sfx,at,.32,[280,6700],vol*.83,.003,.29)
    texture(sfx,at,1.47,[38,190],vol*.79,.032,1.31)
def deck(name,at,level,pan):
    x,r=sf.read(ROOT/('public/op/audio/deck-'+name+'-331.wav'))
    if x.ndim>1:x=x.mean(axis=1)
    x=unit(signal.resample_poly(x,RATE//np.gcd(RATE,r),r//np.gcd(RATE,r)))
    add(sfx,at,np.tanh(x*.45)*level*env(np.arange(len(x))/RATE,len(x)/RATE,.008,.078),pan)
# Wind arrives first. A common engine source links the cabin, the street and the intercept.
texture(air,0,14.44,[74,740],.018,2.1,1.2)
texture(air,3,8.3,[1040,4900],.005,1.8,4.2)
foley('AIR',.72,.027,(-.4,.03),speed=.85,hi=540,fade=3.8,release=2.2,bus=air)
engine(7.87,.079,(-.72,.72))
foley('AIR',13.91,.032,.04,speed=.86,dur=4.48,hi=418,fade=.21,release=.79,bus=air)
texture(air,14,4.5,[63,303],.014)
# The two 0.5-second rail impacts make the handover to the opening ostinato audible.
foley('RAIL',17.64,.047,(-.55,.47),hi=3100,lo=61,dur=5.9,fade=.5,release=.94)
for i in range(11):
    for separate in (0,.086):
        at=18+i*.5+separate
        tone(at,215,.061,.16,-.43+i*.08,105,.005,3)
        texture(sfx,at,.09,[1200,5600],.018,.004,.077)
texture(air,22.8,5.6,[80,990],.018)
deck('lift',23.36,.09,-.17)
for i in range(8):texture(sfx,26.5+i*.078,.092,[2000,11200],rng.uniform(.008,.033),.002,.059)
texture(air,27.66,12.63,[95,1270],.015,.8,1.8)
foley('PORT',29.64,.039,.4,speed=.87,hi=2100,fade=.34)
for t in [30.4,33.75,37.14]:texture(air,t,2.63,[476,4200],.008,.97,1.53)
engine(38.01,.039,(.34,-.26))
texture(air,43,32,[93,1030],.006,2.4,1.6)
foley('PORT',62.17,.019,-.36,hi=1100,fade=.31)
for i in range(3):tone(72.79+i*.36,1002-i*125,.03,.26,-.2)
# Terminal carrier cut. Hold the horizon silent until two seconds after the light.
foley('HANGAR',74.94,.017,.12,hi=1690,dur=5.15,bus=air)
tone(75.91,704,.047,.67);tone(76.23,525,.048,.94)
texture(sfx,76.58,1.13,[540,2720],.012,.07,.012)
foley('COMMS',77.51,.021,dur=.42,release=.012)
texture(air,79.69,10.39,[55,1340],.018,.7,1.15)
foley('CHAIN',80.23,.041,(-.4,.19),speed=.87,lo=84)
engine(84.35,.044,(-.72,.72))
foley('ESCORT',86.14,.067,(.82,-.71),speed=1.21,dur=3.82,release=.43)
foley('BLAST',93.51,.075,hi=570,lo=34,fade=.052,release=1.8)
texture(sfx,93.53,4.13,[36,151],.028,.14,3.6)
# Same actuator continues through the 106s match cut. Mechanical close then gunfire.
texture(air,99.83,11.75,[70,801],.014)
deck('lift',100.45,.079,-.29)
foley('HYD',101.39,.05,(-.32,.16),speed=.89,fade=.52)
foley('LOCK',106.46,.067,.11,fade=.009)
hit(109.58,.105)
foley('BLAST',109.65,.057,.22,speed=1.41)
foley('ESCORT',110.93,.049,(-.76,.61),speed=1.17)
deck('fold',112.1,.11,.18)
for at in [111.7,113.68,113.96,114.49]:hit(at,.074)
texture(air,115.98,4.61,[139,1241],.016,.37,1.28)
foley('AIR',119.18,.035,(-.36,.52),speed=.81,dur=6.3,hi=1120,fade=.9,release=1.4)
foley('ESCORT',120.81,.029,(.34,-.12),speed=.94,hi=2100,fade=.36)
foley('HANGAR',124.6,.021,.08,hi=2450,fade=.61,release=.87,bus=air)
deck('carriage',125.4,.049,-.45)
texture(air,132.76,8.23,[84,520],.014)
tone(135.81,839,.037,.35,.28);tone(136.02,1001,.027,.44,.2)
texture(air,139.9,12.42,[61,403],.011,.8,1.96)
foley('HELM',142.83,.045,.04,hi=5400,fade=.024)
foley('POWER',145.91,.05,-.05,fade=.013)
for i in range(5):tone(146+i*.74,510+i*77,.018,.4,.36-i*.14)
# Clear two spaces, first after the belief and then after the memory.
texture(air,153.04,7.59,[107,675],.007,.5,.65)
tone(154.81,684,.033,.57);tone(155.18,511,.03,.42)
foley('COMMS',161.69,.032,0,hi=5200,lo=320,fade=.008)
texture(air,161.75,10.93,[530,3670],.004,.05,.09)
foley('COMMS',168.72,.022,.1,speed=1.24,hi=3700,lo=420,dur=.41,fade=.005,release=.12)
foley('AIR',171.96,.052,0,start=3.08,dur=3,hi=1510,fade=2.6,release=.064)
tone(172.5,55,.097,2.5,0,146,2.19,.12)
# Short non-periodic reflections in the FX stem. Stereo placements stay mono compatible.
for c in [0,1]:
    ir=rng.normal(size=sec(1.72))
    t=clock(1.72)
    ir=filt(ir,2900)*np.exp(-5*t)*np.minimum(t*20,1)
    ir[:sec(.036)]=0
    ir*=.23/np.linalg.norm(ir)
    sfx[:,c]+=signal.oaconvolve(sfx[:,c],ir)[:len(sfx)]
sfx=.47*np.tanh(sfx/.47)
export('air',air)
export('fx',sfx)
music=sf.read(TEMP/'music.wav',dtype='float32')[0]
mix=.82*(music+sfx+air)
assert np.max(abs(mix))<.9 and np.isfinite(mix).all()
sf.write(OUT/'preview.mp3',mix,RATE,compression_level=.34)
print('sum peak and RMS',db(np.max(abs(mix))),db(np.std(mix)))
files={p.name:hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted(OUT.glob('*.mp3'))}
(OUT/'credits.json').write_text(json.dumps(dict(revision='R2',usage='Review only. No final voice or music approval.',music='Above the Straits / original local synthesis, tools/pv-audio/score.py',archive='Project deck lift, carriage, fold. See docs/audio-credits.md.',foley=info,files=files),indent=2)+'\n',encoding='utf8')
