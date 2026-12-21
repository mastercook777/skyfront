"""Rebuild P10 from the offline renders and lossless R2 handles. No score or dialogue export."""
import hashlib
import sys
from stems import ROOT, TEMP, Path, RATE, sec, clock, json, np, sf, signal, buffer, add, filt, unit, db

HERE = Path(__file__).resolve().parent
out = ROOT/'public/pv-review/p10'
out.mkdir(exist_ok=True)
sources, records, events = {}, {}, []
for folder, queue in zip(sys.argv[1:], ['jobs', 'spot-jobs', 'detail-jobs', 'p10-jobs'], strict=True):
    for j in json.loads((HERE/(queue+'.json')).read_text(encoding='utf8')):
        path = Path(folder)/(j['id']+'.wav')
        meta = json.loads(path.with_suffix('.json').read_text(encoding='utf8'))
        assert all(meta[k]==v for k,v in j.items()), path
        assert hashlib.sha256(path.read_bytes()).hexdigest()==meta['sha256']
        samples, sr = sf.read(path, dtype='float32')
        assert samples.ndim==1 and np.isfinite(samples).all()
        k = j['id'][5:] if queue!='p10-jobs' else 'NEW_'+j['id'][5:]
        sources[k] = signal.resample_poly(samples, RATE//np.gcd(sr,RATE), sr//np.gcd(sr,RATE))
        records[k] = {field:meta[field] for field in ('id','steps','seed','revision','model','seconds','sha256')}

air, fx = buffer(), buffer()
rng = np.random.default_rng(72010)

def taper(n, attack, release):
    t = np.arange(n)/RATE
    return (np.sin(np.minimum(1,t/attack)*np.pi/2)*np.sin(np.minimum(1,t[::-1]/release)*np.pi/2))**2

def cue(k, at, length, level, pan=0, offset=0, band=(70,7400), fade=(.012,.12),
        speed=1, room=0, bed=False, sweep=0):
    # Variable playback rate and pan describe a moving source. Each reflection
    # gets a separate arrival, a darker spectrum and the opposite wall.
    x = sources[k]
    t = clock(length)
    phase = offset + speed*t + sweep*t*(1-t/length)
    assert phase.min()>=0 and phase.max()<=len(x)/RATE+.00005, (k, at, phase.max(), len(x)/RATE)
    y = np.interp(phase*RATE, np.arange(len(x)), x)
    y = unit(filt(y,band,'bandpass'))
    y = np.tanh(y*.34)*(level/.34)*taper(len(y),*fade)
    dest = air if bed else fx
    if isinstance(pan,tuple):
        pan = pan[0]+(pan[1]-pan[0])*(.5-.5*np.cos(np.pi*t/length))
    add(dest, at, y, pan)
    if room:
        reflected = filt(y,2600)
        for delta, gain, side in [(.029,.26,-.57),(.054,.19,.63),(.093,.12,.39),(.143,.072,-.44),(.206,.042,.27)]:
            add(dest, at+delta, reflected*gain*room, side)
    events.append(dict(bus='air' if bed else 'fx',source=k,start=round(at,6),seconds=round(length,6),
                       offset=round(offset,6),rate=speed))

def detail(k, at, near, length, level, pan=0, speed=1, band=(100,7200), room=.55):
    # Seat the onset on the picture, independently of each recording's lead-in.
    x = sources[k]
    first = sec(max(0,near-.055))
    window = x[first:sec(near+.075)]
    peak = first+np.argmax(abs(filt(window,band,'bandpass')))
    offset = max(0,peak/RATE-.012*speed)
    cue(k,at-.012,length,level,pan,offset,band,(.006,min(.12,length*.42)),speed,room)

def wind(at,length,level,band,fade):
    # Decorrelate only the diffuse air. The direct sound stays mono compatible.
    for pan in (-.78,.78):
        t = clock(length)
        x = unit(filt(rng.standard_normal(len(t)),band,'bandpass'))
        add(air,at,x*level*taper(len(t),*fade)*(.63+.09*np.sin(1.9*t+pan)),pan)

def handle(bus, path, start, stop, fade):
    data,r = sf.read(TEMP/path,start=sec(start),stop=sec(stop),dtype='float32')
    assert r==RATE
    if fade:
        data *= taper(len(data),*fade)[:,None]
    add(bus,start,data)

# Restore only approved handles, never the R2/P5 tracks underneath the recut.
handle(air,'air.wav',0,9.6,(.02,2.1))
for track,filename in [(air,'air.wav'),(fx,'fx.wav')]:
    handle(track,filename,93.5,99.75,None)
    handle(track,filename,171.90,175,(.5,.008))

# 01–05. Cabin pressure softens the pass. A single uninterrupted interior
# recording straddles both handles of the first edit at 18.00.
wind(6.3,8.2,.012,(165,3800),(2.7,1.1))
cue('NEW_PASS',7.64,6.96,.049,(-.75,.64),.05,(48,3300),(1.48,.96),sweep=.13)
cue('TURBINE',8.63,5.71,.042,(-.68,.52),.32,(210,5600),(1.25,.78),sweep=.095)
cue('NEW_WINDOW',13.7,5.65,.028,.06,.28,(52,1380),(.52,1.31),bed=True)
cue('WINDOW',14,3.98,.016,-.19,0,(80,660),(.36,.59),bed=True)
wind(17.6,6.71,.012,(150,1800),(1.14,1.03))
cue('AIR',17.92,5.86,.024,(-.28,.42),.91,(81,2070),(.84,1.19),.94,sweep=.058)
cue('TURBINE',18.26,5.22,.019,(-.57,.46),1.07,(145,4000),(.67,1.25),.96,sweep=.104)

# Train travels 45 scene units from railIn to shot 06. At a fixed rail
# joint the two axles of each bogie arrive 0.5 units apart. Perspective
# keeps the wheels under the rolling sound and avoids a metronomic ostinato.
rail = 23+16/24
speed = 45/(26-rail)
# Cut before the unrelated clang in the last third of the passing locomotive.
cue('NEW_FREIGHT',rail,2.44,.025,(-.73,.65),.19,(63,430),(.19,.78),.95,sweep=.125)
cue('ORE',rail+.018,2.58,.059,(-.51,.49),.54,(47,5300),(.15,.52),1.14)
cue('NEW_BOGIE',rail+.09,2.29,.009,(-.62,.55),.51,(96,1980),(.32,.44),.89)
cue('NEW_BALLAST',rail+.32,2.16,.0045,(-.49,.4),.46,(350,4450),(.39,.49))
cue('NEW_BLOCK',rail+.18,1.89,.009,(-.42,.62),.32,(290,3200),(.55,.74),.65,sweep=.077)
for car in range(7):
    for j,position in enumerate((1.68,1.18,-1.18,-1.68)):
        crossing = rail+(14+4.38*car-position)/speed
        # Separate only the leading axle at this distance. Let the close
        # pair live in the field recording instead of machine-gunning clicks.
        if j%2 or crossing>25.98:
            continue
        near = [1.465,2.565,2.02,1.73][(j//2+car)%4]
        detail('NEW_BOGIE',crossing,near,.117,.022*(1-.062*car),-.33,
               rng.uniform(.59,.81),(73,2210),.44)

# 06–08. A winch takes tension before the suspended engine rises. Its
# brake seats on the same frame as the first bounce of the lifting shoe.
cue('HANGAR',25.78,7.13,.019,.11,.25,(80,1950),(.55,.73),bed=True)
cue('HYD',27.08,3.31,.02,-.13,.5,(78,1980),(.36,.44),.8,.71)
cue('NEW_BLOCK',26.82,3.49,.009,(-.26,.11),0,(92,2500),(.37,.29),speed=.68,room=.65)
cue('SERVO',27.27,2.81,.021,(.36,-.08),0,(140,1800),(.37,.24))
detail('DROP',26+6.625*.685,.1,.45,.032,.08,.83,(57,1070),.63)
detail('NEW_LATCH',26+6.625*.685,1.80,.31,.031,.07,.92,(57,3610),.98)
for t,d in [(30.87,.19),(31.14,.55),(31.82,.13)]:
    cue('ARC',t,d,.024,-.09,rng.uniform(.1,1.5),(760,8900),(.011,.061),room=.42)
cue('NEW_WAKE',32.43,6.27,.021,(.41,-.21),.04,(80,4350),(.71,1.07),bed=True)
cue('HORN',32.96,4.31,.019,-.51,0,(65,2440),(.51,.92),.92,room=.68)
cue('CHAIN',35.21,1.42,.013,.42,.09,(250,3900),(.2,.36),.86)
cue('CITY',37.63,5.44,.02,(.34,-.05),.26,(71,4350),(.58,1.11),bed=True)
cue('NEW_PASS',39.09,4.7,.035,(-.79,.69),1.43,(61,3100),(.83,1.03),1.16,.46,.18)

# 09–13. The flight dissolves into altitude. Each reveal briefly brings
# back a recognizable place; leave the treaties and the narrator room.
wind(42.12,32.37,.009,(109,1280),(1.36,1.66))
cue('AIR',42.9,5.95,.011,(.37,-.34),.6,(61,1430),(.53,3.27),1.13,bed=True)
cue('CITY',49.87,4.36,.014,(-.41,.15),.68,(143,3020),(.89,.83),.8,bed=True)
cue('NEW_BAY',55.56,5.63,.012,(.09,.36),.31,(110,1740),(.94,1.38),bed=True)
cue('WAVES',63.55,5.6,.014,(.51,.09),0,(114,3400),(.63,.93),bed=True)
cue('PORT',64.55,3.41,.009,-.41,.2,(132,1210),(.64,.94),1.12)
cue('NEW_WAKE',64.89,4.06,.012,-.32,1.1,(130,2500),(.61,1.14),.89,bed=True)
cue('RADIO',72.91,.38,.013,.09,.32,(490,3650),(.021,.17))

# 14–17. Successive rows of the board stop in an empty terminal. Rain,
# a chain taking up, then the escorts cutting across the passenger plane.
cue('NEW_BAY',74.68,5.57,.015,.03,.06,(68,1840),(.54,.89),.91,bed=True)
for at,offset,d,pan in [(75.32,.01,.73,-.6),(75.91,.89,1.3,-.28),(76.87,2.21,1.49,.11)]:
    cue('BOARD',at,d,.024,pan,offset,(270,5950),(.04,.11),room=.96)
detail('SWITCH',78.48,2.1,.22,.022,.1,.78,room=1.1)
cue('RAIN',79.88,4.99,.019,-.12,0,(255,6270),(.42,.51),bed=True)
cue('NEW_WAKE',79.9,5.28,.02,(.33,.12),.4,(42,1520),(.57,.88),.79,bed=True)
cue('CHAIN',80.58,3.49,.032,(-.36,.12),.18,(88,3900),(.19,.47),.84,.5)
cue('HORN',81.48,3.72,.015,.49,.44,(79,1010),(.47,.92),.79)
wind(84.27,5.88,.012,(137,1840),(.85,.29))
cue('TURBINE',84.72,5.43,.037,(.09,-.4),.72,(59,3400),(.6,.49))
cue('NEW_CANOPY',85.34,4.75,.054,(-.76,.61),0,(67,6900),(.29,.52),1.04,sweep=.14)
cue('ESCORT',87.07,3.07,.031,(.68,-.78),.7,(238,6500),(.46,.53),1.28,sweep=.17)
# The flash and the delayed 93.51 s shock use the original mix unchanged.

# 19–22. The same ram in both hands, with a shorter attack under load.
# Reserve the low end for the cannon. Ruins swallow the tail of the battle.
wind(100,11.45,.012,(76,810),(.46,.85))
cue('HYD',100.34,1.1,.022,.32,1.1,(135,2700),(.32,.27),.88)
detail('DROP',101.02,.1,.39,.044,.03,.91,(56,980),.74)
detail('NEW_LATCH',101.02,1.545,.29,.037,.01,.78,(58,4120),.9)
cue('NEW_PISTON',101.28,2.13,.039,(-.19,.23),.37,(80,4510),(.22,.31),.83,.55)
cue('DEBRIS',100.83,2.55,.029,(-.16,.27),0,(175,4300),(.24,.52),.83,.62)
cue('NEW_RUBBLE',103.16,1.81,.019,(-.37,.16),.02,(181,4800),(.031,.36),.59,.71)
cue('CHAIN',103.24,1.67,.026,-.19,1.48,(143,4800),(.043,.44),1.13,.55)
cue('SERVO',103.76,1.91,.017,(.24,-.17),.46,(201,2700),(.19,.39),1.13)
detail('LOCK',106.46,.65,.45,.043,-.18,.89,(139,5340))
detail('DROP',106.46,.55,.37,.041,-.13,.96,(58,1220),.52)
detail('NEW_LATCH',106.49,1.80,.18,.039,-.14,.68,(63,1700))
cue('NEW_PISTON',106.65,2.64,.025,(.49,-.23),.15,(106,2560),(.34,.45),1.23,.34)
detail('SWITCH',109.46,.85,.13,.024,-.18,.84)
cue('NEW_REPORT',109.575,3.08,.083,-.57,0,(41,8400),(.003,1.12),.94,room=.72)
detail('NEW_LATCH',109.73,1.225,.21,.035,.22,.98)
cue('NEW_CANOPY',110.95,4.32,.048,(-.71,.37),.49,(79,6610),(.44,.71),.93,sweep=.19)
cue('CLAMP',112.86,1.75,.028,(.25,-.09),.17,(140,4140),(.16,.38),.87)
for i,at in enumerate([111.7,113.68,113.96,114.49]):
    detail('NEW_REPORT',at,.06,.55,.046 if not i else .036,(-.55,.48,-.31,.57)[i],
           (1.4,1.78,1.57,1.31)[i],(89,5400),.48)
cue('DROP',114.87,.87,.063,.08,0,(49,3000),(.008,.6),1.03,.86)
wind(115.56,4.03,.016,(124,1390),(.69,1.21))
detail('GLASS',116.15,.1,.82,.018,-.42,.82,(580,6150),.57)
# The visor shuts out the wind.
cue('NEW_RADAR',117.45,1.71,.013,.1,.38,(123,1300),(.41,.32),bed=True)
# 23–26. Power and mass outside the carrier, then quieter details close
# enough to hear cloth, glove contact, Rose's three bursts and the helmet.
cue('CARRIER',118.95,6.54,.031,(-.46,.38),.11,(44,1660),(.52,.77),bed=True)
cue('NEW_PASS',120.08,4.98,.024,(.59,-.48),.16,(180,3600),(.84,.97),1.29,sweep=.17)
cue('NEW_BAY',124.64,6.87,.019,.01,.16,(70,2750),(.63,1.02),.88,bed=True)
cue('TOOLS',125.71,3.85,.011,-.54,.19,(315,4600),(.41,.67),.9,.97)
cue('NEW_SUIT',129.29,1.22,.008,-.27,.36,(171,3010),(.074,.3),.95,.31)
cue('HANGAR',130.27,3.16,.011,.31,2.2,(100,1530),(.88,.59),bed=True)
cue('NEW_SUIT',131.75,.91,.009,(-.47,.03),1.67,(120,3200),(.08,.24),1.1,.4)
detail('GLOVE',132.47,.01,.29,.063,0,1,(60,4110),.84)
cue('NEW_SUIT',132.51,.57,.007,(.09,.43),.13,(235,3200),(.021,.21),.88,.37)
cue('NEW_RADAR',132.91,5.95,.013,.02,0,(69,1810),(.4,1.54),.8,bed=True)
wind(137.35,3.49,.007,(85,470),(.63,.67))
for at,near in zip((134.57,134.69,134.8,135.13,135.23,135.34,135.72,135.87),
                   (.22,.71,1.0,1.4,1.81,2.33,2.56,2.82)):
    detail('KEYS',at,near,.104,rng.uniform(.02,.032),.14,.98,(152,5950),.17)
cue('NEW_SUIT',136.5,.66,.006,(.23,.36),1.84,(190,3300),(.084,.31),.93)
cue('NEW_BAY',139.4,6.37,.01,-.11,.11,(78,1890),(.79,.67),.9,bed=True)
cue('NEW_FLAG',139.93,3.71,.017,-.56,.27,(98,3160),(.41,.71),.94,.58)
cue('NEW_SUIT',141.79,1.94,.012,(.33,.11),.45,(144,3960),(.14,.36),.91)
detail('HELMET',143.85,.45,.45,.016,.09,.98,(156,6600),.4)
detail('HELMET',144.52,1.46,.39,.042,.04,.91,(83,5200),.23)
cue('NEW_SEAL',144.43,1.13,.018,.03,1.65,(127,3680),(.022,.5),1.16)
cue('BAY',145.37,6.7,.028,(-.21,.24),.04,(52,2580),(.57,1.24),.82,.54,bed=True)
cue('NEW_BAY',146.18,6.32,.017,-.12,.1,(94,2400),(.91,1.01),.94,bed=True)
for i in range(5):
    at = 140+13*(.48+i*.058)
    detail('NEW_PANEL',at,(.77,1.685,2.64,.77,1.685)[i],.16,.022-.002*i,.39-.16*i,.72+i*.073,(219,4760),1.18)
cue('NEW_PISTON',148.29,2.71,.019,-.28,.6,(79,1580),(.58,.87),.87,.7)
# 27–28. Let the break breathe. The first radio gate belongs to the halted
# convoy. Leave the launch transient to the live deck after the film.
cue('NEW_RADAR',153.11,5.59,.012,.14,.08,(110,1350),(.93,.65),.79,bed=True)
cue('CARRIER',157.86,5.44,.011,-.28,.43,(76,860),(.71,.99),.92,bed=True)
detail('SWITCH',159.1,.87,.23,.023,-.13,.94,(390,5200),.26)
cue('RADIO',159.12,.26,.010,-.11,.46,(431,3900),(.013,.11))
cue('RADIO',161.69,.34,.013,.04,1.21,(341,4300),(.012,.24))
cue('NEW_RADAR',162.57,4.97,.018,.04,.1,(67,3120),(.82,.42),.92,bed=True)
cue('NEW_SUIT',165.92,.87,.011,(.33,.18),.05,(261,3180),(.17,.24),1.11)
detail('NEW_PANEL',166.54,2.64,.24,.031,.29,.93)
cue('SERVO',166.59,1.26,.013,(.31,.1),.67,(130,2040),(.16,.46),.79)
detail('SWITCH',167.77,.1,.29,.033,.09,.83,(226,5560))
cue('RADIO',168.68,.24,.012,.01,.09,(400,4680),(.019,.19))
cue('CARRIER',167.05,6.51,.017,-.04,.04,(62,1390),(.62,1.27),.98,bed=True)

acts = json.loads((ROOT/'src/pv/cut.json').read_text(encoding='utf8'))
files = {}
for bus, track in [('air',air),('fx',fx)]:
    assert track.shape==(sec(175),2) and np.isfinite(track).all()
    assert not np.any(track[sec(90.5):sec(93.5)])
    for act in acts:
        block = track[sec(act['shots'][0]['start']):sec(act['shots'][-1]['end']+.25)]
        dest = out/(bus+'-'+act['id']+'.mp3')
        sf.write(dest,block,RATE,compression_level=.32)
        decoded,r = sf.read(dest,dtype='float32')
        print(dest.name,round(db(abs(decoded).max()),1),round(db(np.std(decoded)),1))
        assert r==RATE and block.shape==decoded.shape and np.max(abs(decoded))<.94
        assert np.std(block-decoded)<.01
        files[dest.name] = hashlib.sha256(dest.read_bytes()).hexdigest()
assert np.max(abs(air+fx))<.94
sf.write(TEMP/'p10-foley.wav',air+fx,RATE,subtype='FLOAT')
used = sorted({x['source'] for x in events})
manifest = dict(sources={k:records[k] for k in used},events=sorted(events,key=lambda e:e['start']),files=files)
(out/'foley.json').write_text(json.dumps(manifest,indent=2)+'\n',encoding='utf8')
print(len(events),'events',len(used),'sources',round(db(np.max(abs(air+fx))),1),'dB peak')
