"""Skyfront / Above the Straits. Original cue sketch in D, scored to the R2 shot boundaries."""
from stems import *
from struct import pack
rng=np.random.default_rng(720416)
dry=buffer()
events=[]
def voice(at,n,d,vol,inst='key',pan=0):
    if not n:return
    freq=440*2**((n-69)/12)
    at+=rng.uniform(-.009,.009)
    events.append((at,inst,n,d,vol))
    t=clock(d)
    if inst in ('key','bell'):
        # Felt hammer, slightly stretched octaves and beating unisons.
        y=0
        for k,g in enumerate([1,.44,.19,.09,.047,.027,.015,.009],1):
            ph=TAU*freq*k*(1+.000097*k*k)*t
            y+=g*(.59*np.sin(ph)+.41*np.sin(ph*1.00145))*np.exp(-t*(.57+.28*k))
        y+=.055*filt(rng.standard_normal(len(t)),2600)*np.exp(-58*t)
        if inst=='bell':y+=.15*np.sin(TAU*freq*3.98*t)*np.exp(-4*t)
        env=(1-np.exp(-t*330))*np.minimum(1,(d-t)/.28)
    else:
        # Three independent bows per pitch. Noise breath is strongest on attacks.
        bow=inst=='strings'
        y=0
        for u in range(3 if bow else 1):
            vib=rng.uniform(4.5,5.7)
            phase=TAU*(freq*(1+rng.uniform(-.0027,.0027))*t+
                .000064*freq*np.sin(TAU*vib*t+rng.uniform(0,6))*(1-np.exp(-3*t)))+rng.uniform(0,6)
            for h in range(1,13 if bow else 5):
                amp=np.exp(-freq*h/3200)/h**(1.18 if bow else 1.95)
                y+=amp*np.sin(h*phase+rng.uniform(0,1))
        y=unit(y)+(.06 if bow else .12)*filt(rng.standard_normal(len(t)),2700)
        atk=min(.72 if bow else .17,.29*d)
        env=np.sin(np.minimum(1,t/atk)*np.pi/2)**2*np.sin(np.minimum(1,(d-t)/min(d*.43,.96 if bow else .41))*np.pi/2)**2
        env*=.9+.09*np.sin(TAU*t*.58+rng.uniform(0,6))
    add(dry,at,y*env*vol,pan)
def chord(at,notes,d,v):
    for i,n in enumerate(notes):
        voice(at+.046*i,n,d+.48-i*.053,v*(.94 if i else 1.26),'strings',[0,-.45,.52,-.24,.33][i])
def line(at,beat,phrase,v,inst='key',pan=.09):
    for n,beats in phrase:
        if n: voice(at,n,beats*beat+(.32 if inst=='flute' else 2.1),v*rng.uniform(.87,1.1),inst,pan)
        at+=beats*beat
D=[38,50,57,64,66]; G=[31,50,59,62,69]; B=[35,50,57,61,66]; A=[33,52,57,62,64]
E=[40,47,55,62,66]; F=[30,49,57,62,66]; GM=[31,47,55,62,66]
theme=[(69,1),(74,1.5),(76,.5),(78,3),(76,1),(73,1),(69,2),(71,2),(66,3)]
answer=[(66,1),(69,1),(74,2),(73,1.5),(71,.5),(69,2),(64,1),(66,1),(62,4)]
# The freight pulse starts outside the score. Half-second subdivisions converge with the rails.
for j,notes in enumerate([D,F,G,A,B,F,G,A]):
    st=20+3*j
    chord(st,notes,3,.019+j*.001)
    for k,q in enumerate([0,2,3,4,2,3]):
        voice(st+.5*k,notes[q]+(12 if q<2 else 0),1.75,.065 if k==0 else .032,'key',-.29)
line(22,.75,theme,.116)
line(28,.75,theme,.052,'flute',.22)
line(34,.75,answer,.106)
# Three variations of the rising fourth, same interval structure for each coast.
for st,shift,notes in [(43,0,[D,A,B]),(54,-5,[G,E,B]),(61,0,[G,F,A])]:
    span={43:11,54:7,61:8}[st];bar=span/3
    for j,h in enumerate(notes):
        chord(st+j*bar,h,bar,.024)
        line(st+j*bar,bar/4,[(h[1]+12,1),(h[2]+12,2),(h[3]+12,1)],.042,'key',-.24)
    line(st+.3,span/12,[(n+shift,k) for n,k in theme[:7]],.059,'flute' if st!=54 else 'key',.19)
# Leave a missing downbeat and then a widening tritone before the silent flash.
for st,notes,d in [(69,B,3),(72,[34,50,56,61],2.5),(76,[35,47,54,62],4),(80,[31,47,54,61],5),(85,[30,45,52,60],4)]:
    chord(st,notes,d,.025)
    voice(st+.1,notes[0]+12,4,.085)
line(69,1,[(69,1),(74,1),(75,3)],.082)
for i in range(8):voice(81.5+i,47-(i//4),1.5,.064,'key')
# No music under the intertitle and matched hydraulic action.
for j,h in enumerate([[35,47,54,61],[31,47,54,62],[30,45,52,60]]):
    st=106.5+j*3
    chord(st,h,3,.038)
    for i in range(4):
        t=clock(1.8)
        add(dry,st+i*.75,(np.sin(TAU*(51*t-2.3*np.exp(-18*t)))+.4*filt(rng.normal(size=t.size),780))*np.exp(-4.9*t)*(.19 if not i else .071))
        voice(st+.75*i,h[1],.51,.064,'strings',-.21)
# The old contour comes home in full, now played against the relative minor.
for j,h in enumerate([B,G,D,A,E,F,GM,A,D]):
    st=119+j*3.75
    chord(st,h,3.75,.027 if j<4 else .034)
    if j<8:
        for i,index in enumerate([0,2,3,4,2,3]):
            voice(st+i*.625,h[index]+(12 if not index else 0),2.9,.069 if not i else .045,'key',-.34)
line(119.55,.93,theme,.125)
line(126.45,.88,answer,.055,'flute',.26)
line(135.6,.94,theme,.074,'flute',.21)
line(135.6,.94,[(n-12,k) for n,k in theme],.12)
line(148,.75,[(69,1),(73,1),(74,3)],.09,'bell')
# Actual stereo reflections with predelay, sparse early taps and a diffuse late field.
mix=dry.copy()
for c in [0,1]:
    t=clock(3.9)
    ir=unit(filt(rng.normal(size=len(t)),4100))*np.exp(-2.1*t)*np.minimum(t*16,1)
    ir[:sec(.024)]=0
    ir*=.48/np.linalg.norm(ir)
    for pos,level in [(.048,.15),(.085,.10),(.138,.075)]:ir[sec(pos+.009*c)]+=level
    mix[:,c]+=signal.oaconvolve(.8*dry[:,c]+.2*dry[:,1-c],ir)[:len(dry)]
mix=filt(mix,33,'highpass')
g=np.interp(clock(175),[0,18.1,20.5,74,76,87,89.82,106.4,106.7,115,116,119,120,147,150,152.4,175],[0,0,1,1,.62,.9,0,0,1,1,0,0,.92,1,.8,0,0])
music=.42*np.tanh(mix*g[:,None]*1.52)
export('music',music)
# Editable type-1 MIDI. 960 ticks per second, bar boundaries follow the picture markers.
def vlq(i):
    b=[i&127]
    while i>127:
        i>>=7;b.insert(0,(i&127)|128)
    return bytes(b)
def track(rows):
    last=0;body=b''
    for tick,ev in sorted(rows):
        body+=vlq(tick-last)+ev;last=tick
    body+=b'\0\xff\x2f\0'
    return b'MTrk'+pack('>I',len(body))+body
tracks=[track([(0,b'\xff\x51\x03\x07\xa1\x20')]+[(960*n,b'\xff\x06'+vlq(len(s))+s) for n,s in [(18,b'Rail'),(43,b'Straits'),(75,b'Closure'),(95,b'Black'),(106,b'Grip'),(119,b'Wings'),(153,b'Radio')]])]
for ch,(name,pg) in enumerate([('key',0),('bell',8),('strings',48),('flute',73)]):
    rows=[(0,bytes([192+ch,pg]))]
    for at,i,n,d,v in events:
        if i==name:
            rows.extend([(round(at*960),bytes([144+ch,n,min(120,int(35+560*v))])),(round(960*(at+d)),bytes([128+ch,n,0]))])
    tracks.append(track(rows))
(OUT/'straits.mid').write_bytes(b'MThd'+pack('>IHHH',6,1,len(tracks),480)+b''.join(tracks))
