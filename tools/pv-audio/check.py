"""Check decoded timing, stereo safety, MP3 seams and asset identity without the model."""
from stems import *
from hashlib import sha256
meta=json.loads((OUT/'credits.json').read_text(encoding='utf8'))
for file,signature in meta['files'].items():
    assert signature==sha256((OUT/file).read_bytes()).hexdigest()
edit=json.loads((ROOT/'src/pv/cut.json').read_text(encoding='utf8'))
total=buffer()
for bus in ['music','fx','air']:
    tail=None
    for a in edit:
        if bus=='music' and a['id']=='01':continue
        y,r=sf.read(OUT/(bus+'-'+a['id']+'.mp3'),dtype='float32')
        assert r==RATE and y.ndim==2 and y.shape[1]==2 and np.isfinite(y).all()
        start=sec(a['shots'][0]['start']);end=sec(a['shots'][-1]['end'])
        assert len(y)==min(end+sec(.25),len(total))-start
        if tail is not None:assert np.std(tail-y[:len(tail)])<.009,(bus,a['id'])
        total[start:end]+=y[:end-start]
        tail=y[end-start:]
mix,r=sf.read(OUT/'preview.mp3',dtype='float32')
assert r==RATE and mix.shape==total.shape
assert np.isfinite(mix).all() and np.max(np.abs(mix))<.94
assert np.std(total*.82-mix)<.01
assert len(meta['foley'])==12 and len(meta['files'])==21
print('20 synchronized MP3 stems, 175s mix and hashes OK, peak/RMS',db(np.max(abs(mix))),db(np.std(mix)))
r3=OUT.parent/'r3'
score=json.loads((r3/'credits.json').read_text(encoding='utf8'))
assert set(score['files'])=={'music-'+a['id']+'.mp3' for a in edit[1:]}|{'score.mp3','preview.mp3'}
for file,signature in score['files'].items():
    assert signature==sha256((r3/file).read_bytes()).hexdigest()
music=buffer()
tail=None
for act in edit[1:]:
    name='music-'+act['id']+'.mp3'
    y,r=sf.read(r3/name,dtype='float32')
    previous,_=sf.read(OUT/name,dtype='float32')
    assert r==RATE and y.shape==previous.shape and np.isfinite(y).all()
    if tail is not None:assert np.std(tail-y[:len(tail)])<.009
    start=sec(act['shots'][0]['start'])
    end=sec(act['shots'][-1]['end'])
    music[start:end]=y[:end-start]
    total[start:end]+=(y-previous)[:end-start]
    tail=y[end-start:]
for a,b in [(0,19.4),(90,106.4),(116,118.8),(152.5,175)]:
    assert np.max(np.abs(music[sec(a):sec(b)]))<.001
for a,b in [(21,23),(29,33),(48,55),(83,89),(107,112),(119,123),(125,133),(140,149)]:
    assert np.std(music[sec(a):sec(b)])>.012
solo,r=sf.read(r3/'score.mp3')
a,b=score['scoreExcerpt']
assert r==RATE and np.std(solo-music[sec(a):sec(b)])<.009
new_mix,r=sf.read(r3/'preview.mp3')
assert r==RATE and new_mix.shape==total.shape and np.max(np.abs(new_mix))<.94
assert np.std(new_mix-total*.82)<.01
print('R3 decoded timing, joins, rests and mix OK, peak/RMS',db(np.max(abs(new_mix))),db(np.std(new_mix)))
for a,b in [(0,4),(9,14),(28,35),(91.5,93.44),(93.6,95),(105.86,106.12),(116,119),(119,127),(152.65,153),(161,161.56),(162,168.7),(173,175)]:
    print(a,b,round(db(np.std(mix[sec(a):sec(b)])),2))
