"""P5 diegetic stems. Run with both original spot and continuity MOSS directories."""
import spots as bed
from spots import ROOT, OUT, Path, RATE, sec, sys, hashlib, json, signal, np, sf, db

out = OUT.parent/'p5'
out.mkdir(exist_ok=True)
records = []
for job in json.loads(Path(__file__).with_name('detail-jobs.json').read_text(encoding='utf8')):
    path = Path(sys.argv[2])/(job['id']+'.wav')
    meta = json.loads(path.with_suffix('.json').read_text(encoding='utf8'))
    assert all(meta[k] == v for k,v in job.items())
    assert hashlib.sha256(path.read_bytes()).hexdigest() == meta['sha256']
    x, sr = sf.read(path, dtype='float32')
    assert sr == 48000 and x.ndim == 1 and np.isfinite(x).all()
    bed.raw[job['id'][5:]] = signal.resample_poly(x, 2, 3)
    records.append({k:meta[k] for k in ('id','steps','seed','revision','model','seconds','sha256')})

def cue(name, start, length, level, pan=(0,0), offset=0, band=(90,6800), fade=(.015,.09), bus='fx'):
    assert offset+length <= len(bed.raw[name])/RATE+.0001, name
    bed.spot(bus,name,start,length,level,pan,band,fade,offset)

# Flyover, cabin attenuation, second aircraft and industrial waterfront.
cue('TURBINE',8.51,6.12,.041,(-.44,.62),0,(76,6200),(.78,1.58))
cue('CARRIER',13.71,4.67,.016,(.11,.19),.4,(49,650),(.65,.9),'air')
cue('TURBINE',18.07,4.94,.023,(-.32,.27),1.1,(125,3300),(.8,1.15))
cue('SERVO',28.12,1.95,.013,(-.22,.24),.27,(185,2800),(.14,.38))
cue('WAVES',32.74,5.23,.018,(.43,-.08),.5,(95,4700),(.59,.78),'air')
cue('HORN',33.12,4.32,.021,(-.47,-.27),0,(76,2200),(.34,.84))
cue('CITY',37.73,4.87,.019,(.17,-.43),0,(123,4900),(.45,.83),'air')
cue('TURBINE',38.82,5.75,.033,(-.66,.55),0,(87,3900),(.59,1.54))
# Regional echoes. The last active route breaks before the terminal board.
cue('CITY',51.2,3.4,.011,(.23,.12),.12,(120,2700),(.51,.67),'air')
cue('WAVES',64.25,4.55,.017,(-.41,-.23),.73,(90,3950),(.55,.66),'air')
cue('RADIO',72.91,.48,.019,(.04,.01),.27,(330,3850),(.018,.29))
cue('BOARD',75.42,3.29,.031,(-.52,-.38),0,(179,6750),(.1,.23))
cue('WAVES',80.02,4.41,.017,(-.51,.09),.67,(74,2380),(.54,.65),'air')
cue('HORN',80.46,3.68,.018,(.39,.24),.49,(59,1050),(.28,.98))
cue('TURBINE',84.7,5.48,.032,(.38,-.51),.2,(80,5400),(.58,.73))
# Preserve the silence and the original blast. Change from rescue to combat on the lock.
cue('SERVO',102.23,2.47,.024,(-.08,.28),.06,(108,3150),(.25,.29))
cue('CLAMP',105.21,2.68,.042,(-.22,.17),0,(87,5900),(.14,.4))
cue('SERVO',107.22,1.12,.015,(.31,.07),.68,(97,2160),(.12,.24))
cue('DROP',114.4,1.34,.052,(-.12,.18),0,(48,3200),(.008,.67))
cue('GLASS',115.92,3.02,.021,(-.26,.32),0,(370,7600),(.009,.72))
# Ship, the glove meeting, Rose's two bursts, the helmet and the lift.
cue('CARRIER',119,6.44,.032,(-.54,.54),0,(43,1900),(.62,1.11),'air')
cue('GLOVE',132.41,.37,.051,(.02,.01),0,(95,5100),(.004,.08))
for i,t in enumerate([134.57,134.69,134.80,135.13,135.23,135.34,135.72,135.87]):
    lo=sec(.21+.36*i)
    peak=lo+int(np.argmax(np.abs(bed.raw['KEYS'][lo:lo+sec(.26)])))
    cue('KEYS',t-.031,.103,.039 if i%3==0 else .028,(.13,.17),round(peak/RATE-.031,5),(210,7550),(.012,.03))
cue('HELMET',143.43,1.99,.039,(-.05,.13),0,(112,6600),(.03,.21))
cue('BAY',145.72,5.49,.031,(-.25,.16),0,(70,3750),(.13,.88))
cue('CARRIER',146.81,5.28,.019,(.03,.14),.77,(70,1350),(.7,.83),'air')
# Distress, cockpit lock and throttle. Preserve the last exit.
cue('RADIO',157.32,.57,.015,(.14,.18),.08,(520,4200),(.012,.16))
cue('CARRIER',164.58,6.4,.016,(-.22,.15),0,(56,940),(.84,1.2),'air')
cue('SWITCH',166.55,.49,.035,(.47,.33))
cue('SERVO',166.94,1.05,.018,(.28,.13),.45,(79,1870),(.13,.25))
cue('SWITCH',168.12,.51,.038,(.22,.12),.77)
files={}
for bus,y in bed.mix.items():
    assert y.shape==(sec(175),2) and np.isfinite(y).all() and np.max(abs(y))<.92
    assert np.array_equal(bed.original[bus][sec(90.5):sec(100)],y[sec(90.5):sec(100)])
    for a in bed.acts:
        data=y[sec(a['shots'][0]['start']):sec(a['shots'][-1]['end']+.25)]
        dest=out/(bus+'-'+a['id']+'.mp3')
        sf.write(dest,data,RATE,compression_level=.42)
        dec,r=sf.read(dest,dtype='float32')
        assert r==RATE and data.shape==dec.shape and np.max(abs(dec))<.97
        assert np.std(data-dec)<.01
        files[dest.name]=hashlib.sha256(dest.read_bytes()).hexdigest()
        print(dest.name,len(dec)/r,round(db(abs(dec).max()),1))
mixdown=bed.mix['fx']+bed.mix['air']+sf.read(ROOT/'output/pv-score3/orchestra.wav',dtype='float32')[0]
print('music + air + fx peak',db(abs(mixdown).max()))
assert np.max(abs(mixdown))<1
(out/'foley.json').write_text(json.dumps(dict(jobs=bed.records+records,events=bed.events,files=files),indent=2)+'\n',encoding='utf8')
