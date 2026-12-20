"""Above the Straits R4. Run after chamber.py using the same local VSCO CE bank."""
import hashlib
import json
import numpy as np
import soundfile as sf
import chamber as c
from chamber import ROOT, RATE, sec, stage, play, wash, line, filt

OUT = ROOT/'public/pv-review/r4'
WORK = ROOT/'output/pv-score4'
OUT.mkdir(parents=True,exist_ok=True)
WORK.mkdir(parents=True,exist_ok=True)
rng = np.random.default_rng(7204)


def drum(t, strength, snare=False):
    # Two inharmonic heads and an independently decaying wire or mallet noise.
    t += rng.uniform(-.005,.005)
    x = np.arange(sec(.38 if snare else 1.12))/RATE
    pitch = rng.uniform(.97,1.03)*(182 if snare else 54)
    ph = 2*np.pi*pitch*(x-.009*np.exp(-57*x))
    body = np.sin(ph)+.46*np.sin(1.59*ph+.2)+.28*np.sin(2.18*ph)
    noise = rng.normal(size=len(x))
    noise = filt(filt(noise,7600 if snare else 950),550 if snare else 65,'highpass')
    body *= np.exp(-x*(31 if snare else 5.6))
    body += noise*np.exp(-x*(15 if snare else 32))*(1.3 if snare else 2.1)
    body *= strength*np.minimum(1,x*700)
    stage[sec(t):sec(t)+len(x)] += body[:,None]*([.87,1] if snare else [1,1])


def pulse(t,bar,bass,third,power,pattern):
    # Low strings push in groups of 3+3+2. Interior notes answer the accents.
    v = [bass+12,bass+19,third,bass+24]
    for i,index in enumerate(pattern):
        if index<0:
            continue
        hit = i in (0,3,6)
        play('sp',t+bar*i/8,v[index],bar*(.155 if hit else .114),
             power*([.83,.38,.51,.73,.44,.37,.75,.43][i]))
        if hit:
            play('cb',t+bar*i/8,bass,bar*.184,power*.56,.94)
    play('ti',t,bass+5 if bass<35 else bass,bar*.62,power*.51)
    drum(t,power*.98)


def blockade():
    # Double the pulse for the last five seconds before the flash.
    arc=[(38,53,57),(36,52,55),(34,50,57),(31,46,53),
         (28,43,50),(29,45,52),(33,49,55),(33,49,58)]
    for j,(r,m,h) in enumerate(arc):
        t=75+j*2.5 if j<4 else 85+(j-4)*1.25
        bar=2.5 if j<4 else 1.25
        v=.67+.057*j
        pulse(t,bar,r,m,v,[0,-1,1,0,2,-1,1,-1] if j==0 else [0,1,2,0,1,3,0,1])
        play('va',t,m,bar,.42*v,.66)
        play('tr',t,h+12,bar,.25*v,.26)
        if j>0:
            play('hn',t+.02,h,bar*(.63 if j%2 else .86),.73*v,.78)
        if j>=2:
            drum(t+bar*.375,v*.74)
            drum(t+bar*.75,v*.35,True)
        if j>=3:
            for k in [2,5,7]:
                play('sp',t+k*bar/8,r+24,bar*.097,.45*v)
    line('vc',75,84.91,[(0,50,.56),(1.5,57,.65),(2,53,.67),(2.5,52,.81),
                       (4,55,.65),(5,57,.83),(6.25,58,.83),(7.5,55,.75),(8.38,53,.7),(9.11,50,.6)])
    line('vn',80,89.85,[(0,69,.39),(1.88,70,.61),(2.5,69,.63),(3.75,67,.55),
                        (5,70,.67),(6.25,72,.65),(7.5,73,.81),(8.75,76,.87)])
    play('cy',80,57,3.2,.36)
    play('cy',87.5,58,2.2,.42)
    for j in range(7):
        drum(89.23+.081*j,.13+.053*j,True)


def combat():
    # No attack on the match cut. Let the servo lock, then answer the gun.
    for j,(t,e,r,m,h) in enumerate([(106.52,108.05,35,50,54),(108.05,109.58,31,47,54),
                                    (109.58,111,30,46,52),(111,112.68,35,50,57),
                                    (112.68,114.33,31,47,54),(114.33,115.88,30,46,52)]):
        length=e-t
        level=[.88,1.02,.76,1.18,1.21,1.26][j]
        pulse(t,length,r,m,level,[0,1,0,2,1,0,2,1])
        play('tr',t,h+12,length,.4*level,.65)
        for k in [0,3,6]:
            dt=t+length*k/8
            if j!=2 or k:
                play('hn',dt,h,length*(.29 if k==0 else .19),(.92 if k==0 else .7)*level,.98)
            if k:
                drum(dt,level*.74)
        if j>=1:
            for k in [2,5,6.52,7]:
                drum(t+length*k/8,level*(.42 if k==2 else .22),True)
        if j>=3:
            play('cy',t,58,1.5,.43 if j==3 else .28)
            for k in range(8):
                play('sp',t+k*length/8+length/16,[h,m,h,m+7][k%4],.094,.39)
    line('vn',110.59,115.91,[(0,66,.49),(.41,71,.76),(1.04,73,.55),(1.68,74,.81),
                              (2.09,78,.86),(2.97,76,.71),(3.74,73,.81),(4.56,70,.74)])
def squadron():
    # Six seconds over the carrier, four bars at the rail. Keep the offbeat moving
    # under Rose, switch to minor, then shorten the bars as the hangar comes alive.
    stops = [119,121,123,125,127,129,131,133,134.75,136.5,138.25,140,
             141.6,143.2,144.8,146.4,148,149.6,151.2]
    harmony = [(38,54,57),(31,47,54),(33,49,57),(35,50,54),(31,47,55),
               (38,54,57),(33,49,52),(35,50,54),(31,47,54),(40,55,59),
               (34,50,57),(35,50,54),(31,47,54),(28,43,50),(30,46,52),
               (35,50,57),(31,47,54),(30,46,52)]
    for j,(r,m,h) in enumerate(harmony):
        t=stops[j]
        bar=stops[j+1]-t
        power=[.98,.86,.95,.78,.78,.8,.85,.74,.81,.83,.93,1,.97,1.05,1.09,1.12,1.16,1.23][j]
        pulse(t,bar,r,m,power,[0,-1,1,2,0,1,3,-1] if j<7 else [0,1,2,0,1,2,0,1])
        play('va',t,m,bar,.42*power,.56)
        play('vc',t,r+19,bar*.83,.37*power,.63)
        if j<11:
            for k,n in [(1,h+12),(4,m+12),(5,h+12),(7,m+12)]:
                play('pz',t+bar*k/8,n,.29,.39*power)
        else:
            play('tr',t,h+12,bar,.34*power,.61)
            for k in [1,3,5,7]:
                play('sp',t+k*bar/8+bar/16,h,.13,.39*power)
            drum(t+bar*.375,power*.64)
            drum(t+bar*.75,power*.52)
        # The military cadence never drops out for a piano interlude.
        for k,v in [(2,.27),(5.55,.14),(6,.37),(7.5,.13)]:
            drum(t+bar*k/8,v*power,True)
        if j in [0,3,11,14,17]:
            play('cy',t,60,2.8,.57 if j==0 else .31)
    line('hn',119,125,[(0,57,.79),(.5,62,1.04),(1.25,64,.82),(1.5,66,.94),
                       (2.5,62,.83),(3.25,59,.75),(4,57,.87),(5,61,.94),(5.5,64,.82)])
    line('vn',119,125,[(0,69,.58),(.5,74,.79),(1.25,76,.76),(1.5,78,.8),
                         (2.5,79,.7),(3,78,.58),(3.5,74,.71),(4,76,.89),(5.5,73,.66)])
    line('cl',125,133,[(0,74,.84),(.75,73,.63),(1,71,.64),(1.5,69,.55),(2,67,.69),
                        (2.75,69,.55),(3,71,.73),(4,69,.8),(4.75,74,.72),(5.5,78,.71),
                        (6,76,.8),(6.75,73,.68),(7.5,69,.51)])
    line('hn',125,132.9,[(0,54,.67),(1.5,57,.56),(2,59,.67),(3,55,.61),
                          (4,54,.71),(5,57,.64),(6,61,.69),(7.25,64,.74)])
    line('vn',132.55,140,[(0,69,.55),(.45,74,.8),(1.325,76,.74),(1.76,78,.71),
                          (2.2,79,.8),(3.07,78,.63),(3.95,76,.71),(4.82,71,.66),
                          (5.7,70,.83),(6.58,69,.67)])
    line('hn',136.53,144.8,[(0,55,.63),(1.72,53,.8),(2.56,52,.6),(3.47,50,.89),
                             (3.87,54,.76),(4.67,57,.9),(5.06,59,.87),(5.86,55,.65),
                             (6.67,52,.84),(7.87,55,.79)])
    line('vn',140,151.12,[(0,71,.65),(.8,74,.75),(1.6,71,.65),(2.4,69,.73),
                          (3.2,67,.83),(4.4,71,.65),(4.8,70,.73),(5.6,73,.89),
                          (6.4,74,.9),(7.6,78,.91),(8,79,.89),(8.8,78,.87),
                          (9.6,76,.98),(10.4,73,.81)])
    for t,n in [(144.8,54),(145.4,58),(146,61),(146.4,62),(147.6,57),
                (148,59),(148.8,55),(149.6,54),(150.4,58)]:
        play('hn',t,n,.63,1,.87)
    for j in range(9):
        drum(150.28+.091*j,.14+.041*j,True)
    play('ti',151.18,35,1.2,.86)
    play('cb',151.19,35,.96,.86,.96)
    play('hn',151.19,54,.79,.98,.94)
    drum(151.19,1.21)


def render():
    blockade()
    combat()
    squadron()
    c.hall()
    # Leave R3 intact through the first three acts, including the hand-off.
    master=np.zeros_like(stage)
    acts=json.loads((ROOT/'src/pv/cut.json').read_text(encoding='utf8'))
    for a in acts[1:4]:
        x,r=sf.read(c.OUT/('music-'+a['id']+'.mp3'))
        assert r==RATE
        k=sec(a['shots'][0]['start'])
        master[k:k+len(x)]=x
    master[sec(75):sec(75.36)]*=np.linspace(1,0,sec(.36))[:,None]
    master[sec(75.36):]=0
    for a,b,v,tail in [(75,89.98,.069,.23),(106.48,115.96,.084,.22),
                       (119,152.38,.073,.87)]:
        section=stage[sec(a):sec(b)]
        section*=v/np.std(section)
        section[:sec(.02)]*=np.linspace(0,1,sec(.02))[:,None]
        section[-sec(tail):]*=np.linspace(1,0,sec(tail))[:,None]
        master[sec(a):sec(b)]+=.68*np.tanh(section/.68)
    def encode(name,audio):
        file=OUT/(name+'.mp3')
        sf.write(file,audio,RATE,compression_level=.27)
        x,r=sf.read(file)
        assert r==RATE and x.shape==audio.shape and np.max(abs(x))<.96
        print(name,len(x)/RATE,round(c.db(np.max(abs(x))),2),round(c.db(np.std(x)),2))
    mix=master.copy()
    for a in acts:
        i=a['id']
        k,e=sec(a['shots'][0]['start']),sec(a['shots'][-1]['end'])
        if i in ['04','05','06']:
            encode('music-'+i,master[k:e+sec(.25)])
        for bus in ('fx','air'):
            file=bus+'-'+i+'.mp3'
            p=OUT.parent/'plates'/file
            x,r=sf.read(p if p.exists() else OUT.parent/'r2'/file)
            assert r==RATE
            mix[k:e]+=x[:e-k]
    encode('preview',mix*min(.82,.87/np.max(abs(mix))))
    encode('score',master[sec(75):sec(153)])
    print(len(c.events),'notes',len(c.used),'samples')
    (WORK/'events.json').write_text(json.dumps(sorted(c.events)))
    meta=dict(title='Above the Straits / R4',cutSeconds=175,scoreExcerpt=[75,153],
              instrumentSource='https://github.com/sgossner/VSCO-2-CE/tree/'+c.PIN,
              licenseOfSamples='CC0-1.0',foleyAndAmbience='../plates/spots.json',
              files={p.name:hashlib.sha256(p.read_bytes()).hexdigest() for p in sorted(OUT.glob('*.mp3'))})
    (OUT/'credits.json').write_text(json.dumps(meta,indent=2)+'\n',encoding='utf8')


if __name__=='__main__':
    render()
