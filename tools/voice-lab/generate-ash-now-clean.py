"""R19: De-rustle the pre-voice onset of Now in both approved R18 takes.
No synthesis, no pitch/time edits, no processing of the rest of the read.
"""
import hashlib, json, os, subprocess
from pathlib import Path
import numpy as np

LAB=Path('public/voice-lab')
BATCH='P04-R19-ASH-NOW-CLEAN'
out=LAB/BATCH.lower()
out.mkdir(exist_ok=False)
src=LAB/'p04-r18-ash-retake'
rate=24000
def tick(t): return round(t*rate)
def load(p): return json.loads(p.read_text(encoding='utf-8'))
def save(p,obj): p.write_text(json.dumps(obj,indent=2,ensure_ascii=False)+'\n',encoding='utf-8')
def sha(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def decode(p):
    return np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',p,'-ac','1','-ar',str(rate),'-f','f32le','-']),dtype='<f4').copy()
def encode(p,x):
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(rate),'-ac','1','-i','-','-b:a','192k',p],input=x.astype('<f4').tobytes(),check=True)
def meter(p):
    s=subprocess.run(['ffmpeg','-hide_banner','-nostats','-i',p,'-af','loudnorm=I=-18:TP=-2:LRA=9:print_format=json','-f','null','-'],capture_output=True,text=True,check=True).stderr
    m=json.JSONDecoder().raw_decode(s[s.rindex('{'):])[0]
    return dict(lufs=float(m['input_i']),dbtp=float(m['input_tp']))
def rms(w):return np.sqrt(np.mean(w*w))
# Both R18 A/B carry identical R17 Now onset. Onset spectrogram: aperiodic
# rustle from 13.30 through 13.64, sustained /n/ starts around 13.68.
# Attenuate only pre-voiced material; progressively restore unity before
# the first periodic cycle. Avoid a noise gate across the entire word.
knots=[(13.28,1.0),(13.32,.045),(13.61,.045),(13.685,1.0)]
def edit(w,offset=0):
    y=w.copy()
    for (a,ga),(b,gb) in zip(knots,knots[1:]):
        lo,hi=tick(a+offset),tick(b+offset)
        f=.5-.5*np.cos(np.linspace(0,np.pi,hi-lo,endpoint=False))
        y[lo:hi]*=ga+(gb-ga)*f
    assert np.array_equal(w[:tick(knots[0][0]+offset)],y[:tick(knots[0][0]+offset)])
    assert np.array_equal(w[tick(knots[-1][0]+offset):],y[tick(knots[-1][0]+offset):])
    return y
meta=load(src/'manifest.json')
rows=load(src/'report.json')
indexed={r['id']:r for r in rows}
assert meta['revision']=='P04-R18-ASH-RETAKE'
for p,h in meta['sha256'].items():assert sha(LAB/p)==h,p
fulls=[indexed['ash.retake5.'+tag] for tag in 'ab']
bridges=[indexed['ash.retake5.bridge'+tag] for tag in 'ab']
for mode in ('clean','radio'):
    a,b=[decode(LAB/x['files'][mode]) for x in fulls]
    assert len(a)==len(b)==tick(23.28)
    assert np.corrcoef(a[tick(13.25):],b[tick(13.25):])[0,1]>.999
hashes={};levels={};details=[];items=[];comparisons=[]
def ref(row,style):
    x=dict(row,style=style,reviewable=False)
    for p in x['files'].values():hashes[p]=sha(LAB/p)
    return x
def fresh(row,k,style,review):
    return dict(row,id=k,style=style,sceneLabel=style,scene='ash.nowclean',eventId='ash.nowclean',
                files={},encoded_seconds={},source_revision=BATCH.lower(),reviewable=review)
def process(old,new,offset):
    for mode in ('clean','radio'):
        w=decode(LAB/old['files'][mode])
        y=edit(w,offset)
        dest=out/(new['id']+'-'+mode+'.mp3')
        encode(dest,y)
        z=decode(dest)
        assert len(z)==len(w)==tick(new['seconds']) and np.isfinite(z).all()
        region=slice(tick(13.35+offset),tick(13.60+offset))
        attenuation=float(20*np.log10(rms(z[region])/rms(w[region])))
        # Validate real decoded audio, not merely the gain-envelope setting.
        assert attenuation < -20,attenuation
        lo=tick(13.28+offset);hi=tick(13.685+offset)
        left=float(np.corrcoef(w[:lo-1200],z[:lo-1200])[0,1])
        right=float(np.corrcoef(w[hi+1200:],z[hi+1200:])[0,1])
        vowel=slice(tick(13.70+offset),tick(14.20+offset))
        voice=float(np.corrcoef(w[vowel],z[vowel])[0,1])
        assert min(left,right,voice)>.995,(left,right,voice)
        rel=dest.relative_to(LAB).as_posix()
        new['files'][mode]=rel;hashes[rel]=sha(dest)
        new['encoded_seconds'][mode]=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',dest]))
        levels[rel]=meter(dest)
        assert -22<=levels[rel]['lufs']<=-15 and levels[rel]['dbtp']<=-1
        detail=dict(id=new['id'],mode=mode,noise_reduction_db=attenuation,untouched_before=left,untouched_after=right,vowel_correlation=voice)
        details.append(detail);print(detail,flush=True)
for tag,old,bridge in zip('ab',fulls,bridges):
    label=f'第五幕 · {tag.upper()} · Now 去杂音'
    full=fresh(old,'ash.nowclean.'+tag,label,True)
    pair=fresh(bridge,'ash.nowclean.bridge'+tag,f'第四幕 → 第五幕 {tag.upper()} · 去杂音',False)
    assert pair['secondStart']==19.9
    process(old,full,0);process(bridge,pair,19.9)
    items.append(full);comparisons.append(pair)
    comparisons.append(ref(old,'R18 '+tag.upper()+' · 修改前'))
    comparisons.append(ref(indexed['ash.retake5.pickup'+tag],tag.upper()+' · 原速重录三句（原样）'))
comparisons.append(ref(indexed['ash.horizon.act4'],'第四幕 · 已通过'))
save(out/'report.json',items+comparisons)
save(out/'manifest.json',dict(revision=BATCH,reference=meta['revision'],lines=meta['lines'],sha256=hashes,
    measured=levels,diagnostics=details,knots=knots,status='Voice Lab only',
    method='Local cosine gain envelope on pre-voiced Now rustle, 13.28–13.685 s. All speech and timing retained; no synthesis, speed or pitch edits.'))
catalog=load(LAB/'catalog.json')
assert not any(v['id']==BATCH for v in catalog['versions'])
catalog['versions'].append(dict(id=BATCH,label='PV · Ash · 第五幕 · Now 去杂音',run=int(os.environ['GITHUB_RUN_ID']),
    report=BATCH.lower()+'/report.json',items=items,comparisons=comparisons))
catalog['latest']=BATCH
save(LAB/'catalog.json',catalog)
