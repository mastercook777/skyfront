"""Fifth-act R17. Edit B2 at the syllable level, using R16 as the only source."""
import hashlib, json, os, subprocess
from pathlib import Path
import numpy as np
import parselmouth as pm
from parselmouth.praat import call

LAB=Path('public/voice-lab')
BATCH='P04-R17-ASH-RECALL'
out=LAB/BATCH.lower()
out.mkdir(exist_ok=True)
rate=24000
def tick(t): return round(t*rate)
def load(p): return json.loads(p.read_text())
def save(p,obj): p.write_text(json.dumps(obj,indent=2,ensure_ascii=False)+'\n')
def sha(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def decode(p):
    return np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',p,'-ac','1','-ar',str(rate),'-f','f32le','-']),np.float32).copy()
def encode(p,x):
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(rate),'-ac','1','-i','-','-b:a','192k',p],input=x.astype('<f4').tobytes(),check=True)
def meter(p):
    result=subprocess.run(['ffmpeg','-nostats','-i',p,'-af','loudnorm=I=-19:TP=-2:LRA=9:print_format=json','-f','null','-'],capture_output=True,text=True,check=True).stderr
    meter=json.JSONDecoder().raw_decode(result[result.rindex('{'):])[0]
    return dict(lufs=float(meter['input_i']),dbtp=float(meter['input_tp']))
def sound(w): return pm.Sound(w,sampling_frequency=rate)
def rms(w): return np.sqrt(np.mean(np.square(w)))
def reshape(w,lo,hi,speed,fall=False):
    # Keep closures and sibilants short. Give voiced nuclei more time.
    x=w[tick(lo):tick(hi)]
    manip=call(sound(x),'To Manipulation',.005,74,310)
    if fall:
        pitch=call(manip,'Extract pitch tier')
        call(pitch,'Remove points between',4.87-lo,5.34-lo)
        for ts,hz in [(4.87,141),(4.94,135),(5.015,130),(5.07,126),(5.13,120),(5.195,113),(5.24,106),(5.285,96),(5.32,86)]:
            call(pitch,'Add point',ts-lo,hz)
        call([pitch,manip],'Replace pitch tier')
    tier=call('Create DurationTier','timing',0,hi-lo)
    for t,k in speed: call(tier,'Add point',t-lo,k)
    call([tier,manip],'Replace duration tier')
    y=call(manip,'Get resynthesis (overlap-add)').values[0].copy()
    y*=rms(x)/rms(y)
    y[:120]*=np.linspace(0,1,120)
    y[-120:]*=np.linspace(1,0,120)
    return y
def edit(w):
    result=np.zeros_like(w)
    def add(when,y):
        start=tick(when)
        assert not np.any(result[start:start+len(y)])
        result[start:start+len(y)]=y
        print(round(when,3),round(when+len(y)/rate,3))
    add(0,w[:tick(4.38)])
    add(4.38,reshape(w,4.38,5.54,[(4.38,1),(4.98,1),(5.09,1.29),(5.24,1.28),(5.34,1)],True))
    # Cities / supplies / lives. Spread time differently across each thought.
    add(5.94,reshape(w,5.67,8.055,[(5.67,1),(5.88,1.18),(6.01,1.2),(6.12,1.05),
        (6.25,1.2),(6.48,1.25),(6.66,1.25),(6.82,1.03),(7.15,1.13),(7.34,1.33),
        (7.5,1.06),(7.62,1.27),(7.8,1.34),(7.93,1)]))
    add(9.07,reshape(w,8.06,9.46,[(8.06,1),(8.27,1.22),(8.5,1.28),(8.68,1.15),
        (8.85,1.06),(9.01,1.30),(9.22,1.31),(9.35,1)]))
    add(11.14,reshape(w,9.46,10.86,[(9.46,1),(9.66,1.19),(9.86,1.25),(9.94,1.08),
        (10.05,1.31),(10.18,1.28),(10.27,1.18),(10.36,1.43),(10.54,1.42),(10.66,1)]))
    # Join in quiet floor, preserving onset and consonants. Keep the original
    # 19.34 s confession and all of its internal timing.
    now=13.25
    front=w[tick(11.04):tick(12.035)].copy()
    back=w[tick(13.04):tick(16.1)].copy()
    front[-360:]*=np.linspace(1,0,360)
    back[:360]*=np.linspace(0,1,360)
    add(now,front)
    add(now+1.015,back)
    add(18,w[tick(18):])
    return result

src=LAB/'p04-r16-ash-runway'
meta=load(src/'manifest.json')
old,_,prior=load(src/'report.json')
assert old['id']=='ash.runway.act5' and prior['id']=='ash.horizon.act4'
lines=meta['lines']
assert old['text']==' '.join(lines)
def make(key,style,txt,seconds,reviewable):
    return dict(old,id='ash.recall5.'+key,style=style,sceneLabel=style,text=txt,seconds=seconds,
                scene='ash.recall5',eventId='ash.recall5',source_revision=BATCH.lower(),
                files={},encoded_seconds={},reviewable=reviewable)
solo=make('act5','第五幕 · 战名与往事',old['text'],old['seconds'],True)
bridge=make('bridge','第四幕 → 第五幕',prior['text']+' / '+old['text'],43.18,False)
bridge['secondStart']=19.9
hashes={};levels={}
controls=[dict(old,style='R16 · 修改前',reviewable=False),dict(prior,reviewable=False)]
for mode in ('clean','radio'):
    for ref in controls:
        file=ref['files'][mode]
        hashes[file]=sha(LAB/file)
        assert hashes[file]==meta['sha256'][file]
    x=decode(LAB/old['files'][mode])
    earlier=decode(LAB/prior['files'][mode])
    y=edit(x)
    assert len(x)==tick(23.28) and np.max(np.abs(y))<.91
    for row,w in ((solo,y),(bridge,np.r_[earlier,np.zeros(tick(19.90)-len(earlier)),y])):
        path=out/(row['id']+'-'+mode+'.mp3')
        rel=str(path.relative_to(LAB))
        encode(path,w)
        restored=decode(path)
        assert len(restored)==len(w)==tick(row['seconds'])
        hashes[rel]=sha(path)
        row['files'][mode]=rel
        row['encoded_seconds'][mode]=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',path]))
        levels[rel]=meter(path)
        print(rel,levels[rel])
        assert -20<=levels[rel]['lufs']<=-16 and levels[rel]['dbtp']<=-1
        tail=restored[-len(x):]
        assert np.corrcoef(tail[tick(18):],x[tick(18):])[0,1]>.995
        if mode=='clean':
            pitch=sound(tail).to_pitch(.005,74,310)
            f=[pitch.get_value_at_time(t) for t in [5.055,5.13,5.22,5.29]]
            print('War',f)
            assert f[0]>f[1]>f[2]>f[3] and f[0]-f[-1]>12
save(out/'report.json',[solo,bridge,*controls])
save(out/'manifest.json',dict(revision=BATCH,reference=old['id'],lines=lines,sha256=hashes,measured=levels,
    cues=[0,2.59,4.43,5.94,9.07,11.14,13.25,14.99,19.34,20.93],
    secondStart=19.90,status='Voice Lab only',source='R16 dry and radio. Local PSOLA edits, no voice regeneration.'))
catalog=load(LAB/'catalog.json')
assert not any(v['id']==BATCH for v in catalog['versions'])
catalog['versions'].append(dict(id=BATCH,label='PV · Ash · 第五幕 · 战名与往事',run=int(os.environ['GITHUB_RUN_ID']),
    report=BATCH.lower()+'/report.json',items=[solo],comparisons=[bridge,*controls]))
catalog['latest']=BATCH
save(LAB/'catalog.json',catalog)
