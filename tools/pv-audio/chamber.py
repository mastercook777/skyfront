"""The Sky We Shared | chamber score R3. See README for source and rendering."""
from functools import lru_cache
from pathlib import Path
import hashlib
import json
import urllib.parse
import urllib.request

import numpy as np
from scipy import signal
import soundfile as sf

from stems import RATE, ROOT, buffer, db, filt, sec

WORK = ROOT / 'output/pv-score3'
OUT = ROOT / 'public/pv-review/r3'
PIN = '440300901dfe9275fd84e0b7763af1f8443ae62e'
BANK = Path(__file__).with_name('instruments.json')
WORK.mkdir(parents=True,exist_ok=True)
OUT.mkdir(parents=True,exist_ok=True)
bank = json.loads(BANK.read_text(encoding='utf-8-sig'))
rand = np.random.default_rng(1928)
stage = buffer()
used = set()

@lru_cache(None)
def sample(name):
    _, path, sha, _, trim = next(row for row in bank if row[0]==name)
    used.add(name)
    file = WORK/'wav'/name
    if not file.exists():
        file.parent.mkdir(parents=True,exist_ok=True)
        url = 'https://raw.githubusercontent.com/sgossner/VSCO-2-CE/'+PIN+'/'+urllib.parse.quote(path)
        with urllib.request.urlopen(url,timeout=60) as remote:
            file.write_bytes(remote.read())
    raw = file.read_bytes()
    if hashlib.sha1(b'blob %d\0'%len(raw)+raw).hexdigest()!=sha:
        raise ValueError('Unexpected source for '+name)
    x, rate = sf.read(file,always_2d=True,dtype='float32')
    x = x[round(rate*trim):,:2]
    x = signal.sosfilt(signal.butter(2,30,'highpass',fs=rate,output='sos'),x,axis=0)
    # Normalise against the loudest sustained 75ms, preserving the transients.
    block = int(.075*rate)
    level = np.mean(x[:len(x)//block*block].reshape(-1,block*x.shape[1])**2,axis=1).max()**.5
    return x/level,rate

# Seating, high frequency roll-off, relative level
orch = dict(pf=(-.10,7400,1.05),hp=(.28,8100,.79),gl=(.36,7900,.32),
            cb=(.12,1900,.95),vc=(.23,3350,.89),va=(.05,4100,.76),
            vn=(-.29,4850,.63),tr=(-.13,4500,.61),sp=(.22,4050,.87),
            pz=(-.21,5700,.78),hn=(-.24,3100,.86),fl=(.17,6100,.57),
            cl=(-.01,4300,.72),ti=(.05,3400,1.5),cy=(-.18,9400,.42))
events = []
def play(i,t,n,d,v,shape=.5):
    if not n:return
    pan,cut,level = orch[i]
    bowed = i in ('vn','vc','va','cb','tr','fl','cl','hn')
    # Alternate the two recorded spiccato takes. Use the softer wind layer for close-ups.
    take = 2 if (i=='sp' and rand.random()<.46) or (i in ['cl','hn','vn'] and v>.73) else 1
    def cost(row):
        f,_,_,pitch,_ = row
        return abs(n-round(pitch)) + (.4 if '_v'+str(3-take)+'_' in f else 0)
    name,_,_,pitch,_ = min((r for r in bank if r[0].startswith(i+'-')),key=cost)
    data,sr = sample(name)
    speed = 2**((n-pitch+rand.normal(0,.024 if bowed else .009))/12)
    step = sr/RATE*speed
    attack = min(d*.32,.047+.20*(1-shape)) if bowed else .002
    release = min(.32,.1+d*.095) if bowed else min(.45,.18*d)
    start = t + rand.normal(0,.013) - (attack*.61 if bowed else .007)
    pos = np.arange(0,min(len(data)-1,step*sec(d+release)),step)
    lo = pos.astype(np.int32)
    y = data[lo]+(data[lo+1]-data[lo])*(pos-lo)[:,None]
    y = filt(y,cut*(.74+.29*min(1,v)))
    if y.shape[1]==2:
        y = .67*y + .33*y.mean(axis=1,keepdims=True)
    x = np.arange(len(y))/RATE
    env = np.minimum(x/attack,1)*np.minimum((len(y)/RATE-x)/release,1)
    if bowed:
        env = np.sin(env*np.pi/2)**2
        u = np.clip(x/d,0,1)
        env *= .55+.41*np.sin(u**(1.55-shape)*np.pi)+shape*.16
    amp = level*v*rand.uniform(.94,1.06)
    y = y*env[:,None]*amp*np.sqrt([1-pan,1+pan])
    stage[sec(start):sec(start)+len(y)] += y
    events.append((round(start,3),i,n,round(v,2),round(len(y)/RATE,2)))

# Entries are absolute seconds. Phrase inflections are relative to their own bar.
def line(i,t,end,notes,weight=1):
    for k,(beat,n,v) in enumerate(notes):
        stop = notes[k+1][0] if k+1<len(notes) else end-t
        play(i,t+beat,n,stop-beat,v*weight,.65 if k else .34)

def wash(t,end,bass,cello,viola,violin,v):
    for i,n,g in [('cb',bass,.70),('vc',cello,.79),('va',viola,.59),('vn',violin,.44)]:
        play(i,t,n,end-t,v*g,.22)

def roll(t,notes,v=.5,step=.21,i='hp',length=2.35):
    for k,n in enumerate(notes):
        play(i,t+k*step,n,max(.68,length-k*step*.60),v*(1-.37*np.sin(k/len(notes)*np.pi)),.66)

def piano(t,n,v,d=2.55):
    play('pf',t,n,d,v)

# Running Tide. An incomplete rising fourth, finished only when the harbour opens.
def harbour():
    for j,(t,bass,fifth,top) in enumerate([(19.84,38,45,54),(22.6,35,42,57),(25.31,31,38,54)]):
        for k,dy in enumerate([0,.46,.91,1.37,1.83,2.06,2.28]):
            play('sp' if k in (0,3) else 'pz',t+dy,
                 [bass+12,top+12,fifth+12,fifth+12,top+12,0 if j==0 else fifth+12,fifth+12][k],
                 .47,[.33,.17,.20,.19,.17,.12,.15][k]*(.94+.06*j))
        piano(t,bass,.51)
        play('vc',t+.03,bass+12,2.48,.28+.085*j,.16)
    line('pf',20.31,27.78,[(0,69,.77),(.92,74,.87),(1.85,76,.64),(2.29,78,.95),
         (3.65,73,.52),(4.10,74,.72),(5,71,.69),(5.98,69,.56),(6.51,66,.55)],1.17)
    roll(25.32,[43,50,57,59,62,66,71,74,78,81],.44,.258)
    play('hp',22.62,66,2,.42)
    play('hp',23.33,61,2,.32)
    play('vn',25.83,69,2.04,.42,.1)
    play('cy',28,60,4,.36)
    for j,(t,e,r,b,m,h) in enumerate([
            (28,31.48,38,54,57,64),(31.48,33.25,37,52,57,64),
            (33.25,35,35,50,57,62),(35,38.46,31,47,54,62),
            (38.46,40.23,40,52,55,62),(40.23,42.92,33,52,57,62)]):
        wash(t,e,r,b,m,h,.65 if j<4 else .51)
        piano(t,r,.52)
        roll(t,[r+12,m,b+12,h+7 if j==3 else h,0,m+12],.45,.293)
        if e-t>3:
            roll(t+1.77,[b,m,h,m+12],.31,.281,'pf')
    line('cl',27.37,35,[(0,69,.52),(.63,74,.83),(2.3,76,.64),(2.92,78,.69),
           (3.55,81,.57),(4.11,76,.75),(5.29,73,.57),(5.88,74,.77),(7.02,69,.53)])
    line('fl',34.45,42.72,[(0,74,.48),(.55,83,.73),(1.68,81,.59),(2.24,78,.72),
          (3.48,74,.56),(4.01,76,.61),(4.95,78,.48),(5.24,79,.59),(5.78,76,.6),(7.08,73,.37)])
    line('vc',35.06,42.5,[(0,59,.4),(1.62,57,.42),(2.78,54,.37),(3.4,55,.55),
         (5.26,54,.44),(6.35,52,.37)])
    for t,n in [(28,86),(35,83),(40.25,81)]:play('gl',t,n,2,.42)

# A single route traced by three hands. The same pickup changes instrument,
# metre and cadence as the route crosses each border.
def chart():
    roll(42.98,[38,45,52,57,62,66,69],.52,.156,'pf',3.8)
    play('hp',44.84,76,2.6,.63)
    play('hp',45.67,74,2.5,.54)
    for j,(t,b,c,m,h) in enumerate([
            (43,38,50,57,64),(47.97,31,50,59,66),(50.96,33,52,57,64),
            (54,30,49,57,64),(57.54,35,50,54,61),(61,31,50,59,66),
            (64.94,33,52,55,62),(67.06,33,49,57,64)]):
        e = [47.97,50.96,54,57.54,61,64.94,67.06,69][j]
        wash(t,e,b,c,m,h,.44 if j==0 else .55)
        if j:
            roll(t,[b+12,c,m,h,m+12],.39,.247 if j<3 else .29,'hp' if j%2 else 'pf')
            if j in [3,4,5]:
                piano(t+1.78,c,.33)
                piano(t+2.34,m,.31)
    line('hn',47.49,53.76,[(0,50,.44),(.48,55,.67),(1.99,57,.59),(2.49,59,.65),
                           (3.47,57,.68),(4.98,52,.51)])
    line('vc',53.37,60.89,[(0,49,.53),(.63,54,.76),(2.35,56,.57),
                          (2.96,57,.61),(3.54,61,.5),(4.17,62,.73),(5.91,61,.59),(6.49,57,.5)])
    line('cl',60.43,68.92,[(0,62,.42),(.57,67,.67),(2,69,.51),(2.57,71,.69),
                          (3.72,74,.6),(4.51,76,.65),(5.85,74,.56),(6.63,73,.62),(7.59,69,.45)])
    line('fl',63.62,68.76,[(0,78,.31),(1.32,79,.39),(2.67,78,.31),(3.44,76,.41)])
    roll(67.52,[57,61,64,69,73,76],.41,.218)

# The held A becomes the fifth of a minor chord. Break the pulse before the strike.
def blockade():
    piano(69.64,38,.68,4.3)
    piano(70.07,69,.36,3)
    piano(71.38,70,.47,3)
    play('tr',70.63,57,4.48,.36,.1)
    line('vc',72,78.96,[(0,53,.44),(1.59,52,.56),(3,50,.68),(5.47,49,.5)])
    for t,e,b,c,m,h in [(69.72,74.97,38,0,53,0),(75,80,34,41,50,57),
              (80,82.5,31,43,50,58),(82.5,85,29,41,48,57),
              (85,87.47,28,40,50,58),(87.47,89.78,33,45,52,58)]:
        wash(t,e,b,c,m,h,.67)
        if t>=75:
            play('tr',t,h+12,e-t,.26+(t-75)*.023,.11)
            play('ti',t,max(b,32),1.5,.34)
    for j in range(6):
        t = 75+2.5*j
        root = [46,46,43,41,40,45][j]
        for k in range(8):
            if k not in ([0,3,6] if j<2 else [0,2,3,5,6,7] if j<4 else range(8)):continue
            accent = k in [0,3,6]
            play('sp',t+.3125*k,root if accent else root+7,.48,(.53 if accent else .28)+j*.045)
            if j>=2:play('pz',t+.3125*k,root+12 if accent else root+19,.33,.29)
    line('hn',79.93,89.67,[(0,50,.63),(2.53,53,.75),(4.37,52,.52),(5.07,50,.75),(6.86,46,.6),(7.53,45,.85)])
    line('vn',84.98,89.89,[(0,70,.46),(1.21,69,.55),(2.5,73,.75),(3.74,76,.83)])
    for j in range(7):play('ti',88.73+j*.166,45,.56,.13+j*.055)
    for k,(b,h) in enumerate([(38,65),(34,64),(31,62),(33,61)]):
        t = 106.55+k*2.25
        wash(t,t+2.21,b,b+12,h-12,h,.73)
        play('hn',t,h-12,1.41,.73)
        play('ti',t,b,1.7,.58)
        play('tr',t,h+12,2.22,.45)
        for j in range(12):
            if j in [2,8] and k<2:continue
            accent = j in [0,3,6,9]
            play('sp',t+.1875*j,b+12+(0 if accent else 7),.29,.79 if accent else .43)
            if j%3==1:play('pz',t+.1875*j,h,.34,.38)
    play('cy',106.53,58,3,.59)

# When the deck lights come on. An expansive statement becomes a private answer.
def home():
    play('cy',119,60,3.6,.54)
    play('ti',119,38,2,.49)
    for t,e,b,c,m,h,v in [
            (119,122,38,50,57,66,.99),(122,123.51,37,49,57,64,.83),
            (123.51,125,35,50,54,62,.78),(125,129,31,50,59,0,.42),
            (129,131,30,49,57,0,.38),(131,133,35,50,57,0,.45),
            (133,136.5,40,47,55,62,.44),(136.5,138.33,38,45,54,61,.5),
            (138.33,140,36,48,55,64,.6),(140,143.25,31,50,59,66,.86),
            (143.25,144.91,33,52,57,64,.77),(144.91,146.65,35,50,54,62,.86),
            (146.65,148.63,34,50,55,62,.77),(148.63,151.42,38,50,57,66,.54)]:
        wash(t,e,b,c,m,h,v)
        piano(t,b,.26+v*.41,3)
        if h:
            roll(t,[b+12,c,m,h,m+12],v*.65,.178)
    line('vn',119,125.22,[(0,81,.98),(1.45,78,.79),(2,76,.67),
                          (2.45,74,.58),(3,76,.93),(4.5,74,.8),(5.44,69,.56)])
    line('hn',119,125,[(0,62,.8),(1.5,57,.56),(3,61,.74),(4.5,59,.67)])
    line('fl',120.43,124.86,[(0,86,.38),(1.57,85,.41),(3.07,81,.43)])
    roll(122.05,[52,57,61,64,69,73,76,81],.48,.171)
    for t,n,v in [(125.44,69,.63),(125.97,74,.86),(126.98,76,.59),(127.46,78,.75),
                  (128.56,74,.38),(129.05,73,.67),(130.58,69,.52),(131.04,71,.79),
                  (132.04,66,.39),(132.62,62,.46),(133.03,64,.57),(134.45,66,.57),
                  (134.88,67,.53),(136.56,69,.62),(137.54,73,.36),(138.39,72,.6)]:
        piano(t,n,v*1.11)
    for t,ns in [(125,[43,50,57,59]),(129,[42,49,57,61]),(131,[47,54,57,62]),
                 (134.8,[47,55,62,67]),(138.39,[48,55,62,64,67,72,76,79,84])]:
        roll(t,ns,.37,.164)
    line('cl',132.5,139.89,[(0,59,.39),(.53,64,.55),(2.33,62,.42),(4,61,.51),(5.87,60,.5),(6.89,64,.43)])
    line('vc',135.63,143.27,[(0,59,.49),(.87,57,.59),(2.74,60,.55),(3.64,64,.53),(4.37,62,.7),(6,59,.57)])
    line('vn',139.33,151.13,[(0,74,.44),(.67,83,.88),(2.31,81,.77),(2.84,78,.6),(3.41,74,.5),
             (3.92,76,.8),(5.01,73,.58),(5.58,74,.86),(6.68,78,.7),(7.32,79,.78),(8.54,76,.49),(9.3,74,.61)])
    line('hn',140,149,[(0,55,.58),(1.68,59,.62),(3.25,57,.65),(4.91,54,.56),(6.65,55,.59),(7.88,52,.45)])
    line('fl',143.25,149.95,[(0,81,.46),(1.66,78,.55),(3.4,77,.47),(5.38,76,.35)])
    roll(141.66,[50,59,62,66,71,74,78],.48,.196,'pf')
    roll(146.74,[46,50,55,62,65,70],.47,.237)
    roll(148.63,[50,57,62,64,69,74],.59,.059,'pf')
    play('gl',149.04,86,2.6,.33)

def hall():
    # Irregular early reflections followed by a decorrelated, damped stereo field.
    t = np.arange(sec(2.8))/RATE
    for ch in range(2):
        ir = rand.normal(size=len(t))*np.exp(-3.15*t)*np.clip((t-.024)/.052,0,1)
        ir /= np.linalg.norm(ir)
        for i,delay in enumerate([.018,.033,.044,.059,.083,.12]):
            ir[sec(delay+rand.uniform(-.003,.003))] += (-1)**i*.29
        send = stage[:,ch]*.65+stage[:,1-ch]*.35
        wet = signal.oaconvolve(send,ir.astype('float32'))[:len(stage)]
        stage[:,ch] += filt(filt(wet,126,'highpass'),4250)*.42

def print_master():
    hall()
    for a,b,fade in [(89.99,106.44,.40),(115.96,118.86,.69),(152.38,175,1.42)]:
        stage[sec(a-fade):sec(a)] *= np.linspace(1,0,sec(a)-sec(a-fade))[:,None]
        stage[sec(a):sec(b)] = 0
    stage[:] *= .048/np.std(stage)
    stage[:] = .59*np.tanh(stage/.59)
    sf.write(WORK/'orchestra.wav',stage,RATE,subtype='FLOAT')
    print(len(events),'notes',len(used),'samples')
    (WORK/'events.json').write_text(json.dumps(sorted(events)))
    acts = json.loads((ROOT/'src/pv/cut.json').read_text(encoding='utf8'))
    assert acts[-1]['shots'][-1]['end']==175
    def encode(name,y):
        file = OUT/(name+'.mp3')
        sf.write(file,y,RATE,compression_level=.32)
        check,r = sf.read(file)
        assert check.shape==y.shape and r==RATE and np.max(abs(check))<.96
        print(name,'decoded peak / rms',round(db(np.max(abs(check))),2),round(db(np.std(check)),2))
    for a in acts[1:]:
        begin,end = a['shots'][0]['start'],a['shots'][-1]['end']
        encode('music-'+a['id'],stage[sec(begin):sec(end+.25)])
    encode('score',stage[sec(19.4):sec(153)])
    mix = stage.copy()
    for layer in ['fx','air']:
        x,r = sf.read(ROOT/'output/pv-audio'/(layer+'.wav'))
        assert r==RATE and x.shape==mix.shape
        mix += x
    encode('preview',.82*mix)
    meta = dict(title='Above the Straits / R3',cutSeconds=175,scoreExcerpt=[19.4,153],
                instrumentSource='https://github.com/sgossner/VSCO-2-CE/tree/'+PIN,
                licenseOfSamples='CC0-1.0',foleyAndAmbience='../r2/credits.json',
                files={p.name:hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted(OUT.glob('*.mp3'))})
    (OUT/'credits.json').write_text(json.dumps(meta,indent=2)+'\n', encoding='utf8')
    (WORK/'used.json').write_text('[\n'+',\n'.join(json.dumps(r) for r in bank if r[0] in used)+'\n]\n')

if __name__=='__main__':
    harbour()
    chart()
    blockade()
    home()
    print_master()
