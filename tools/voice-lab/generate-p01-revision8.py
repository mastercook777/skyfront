"""P01-R8: seven directed battle alternatives; existing approved takes remain exact."""
import dataclasses,gc,hashlib,json,os,pathlib,subprocess,tempfile,time
import numpy as np
import soundfile as sf
import torch
import parselmouth
from huggingface_hub import snapshot_download
from qwen_tts import Qwen3TTSModel
LAB=pathlib.Path('public/voice-lab'); ROOT=LAB/'p01-r8'; ROOT.mkdir(parents=True,exist_ok=True)
def read(p): return json.loads(p.read_text())
def digest(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def duration(p): return float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','default=noprint_wrappers=1:nokey=1',str(p)],text=True))
base=read(LAB/'p01/manifest.json')
cast={r:read(LAB/v/'manifest.json') for r,v in [('pilot','r06'),('operator','r04')]}
refs=base['references']
for ref in refs.values(): assert digest(pathlib.Path(ref['path']))==ref['sha256']
old=read(LAB/'p01-r4/report.json'); byid={r['id']:r for r in old}
r5={r['id']:r for r in read(LAB/'p01-r5/report.json')};r6={r['id']:r for r in read(LAB/'p01-r6/report.json')}
# Event, variant, exact spoken text, time ceiling, natural expressive reference and director note.
specs=[
 ('op.capture','alt',"We've taken the outpost!",2.0,"Good work. We've taken the outpost!","Professional adult female operator, brief pleased confidence, clear mission confirmation, not an announcer."),
 ('op.post.lost','alt',"The enemy has taken our outpost!",2.8,"We're losing ground. The enemy has taken our outpost!","Alert and concerned, crisp urgent consonants, maintain professional focus."),
 ('op.hq.attack','alt',"Enemy forces are hitting our HQ!",2.8,"Vanguard, watch the base. Enemy forces are hitting our HQ!","Urgent clear tactical warning, stronger stress on HQ, controlled tension."),
 ('op.hq.critical','alt',"Our HQ won't hold much longer!",3.1,"Listen, we need help. Our HQ won't hold much longer!","High stakes, credible fear beneath professional control, urgent stress on WON'T HOLD, not melodramatic."),
 ('op.hero.critical','alt',"Vanguard, you're in serious trouble!",3.3,"Vanguard, watch yourself! You're in serious trouble!","Genuine personal concern for the pilot, sharp warning with a human edge, no flat status delivery."),
 ('pilot.shotdown','alt',"No! Not like this!",2.7,"No! Not like this! I can't regain control!","Adult heroic pilot hit hard, explosive disbelief followed by angry strained refusal. Fierce and raw but intelligible, mature chest resonance. Not a calm report."),
 ('pilot.takedown','c',"Now that's a fight!",3.0,"Now THAT'S a fight! That's what I'm talking about!","Adult mid-twenties pilot after defeating a respected rival ace. Release the breath on Now, strongly stress THAT'S with delighted satisfaction, lightly connect a, then land fight with confident downward closure. Give THAT'S the main accent, not NOW or FIGHT. A hint of a grin, strong rhythmic energy, adult chest resonance, never childlike or shrill.")
]
torch.set_num_threads(4);torch.set_num_interop_threads(1)
def load(m,rev):return Qwen3TTSModel.from_pretrained(snapshot_download(m,revision=rev),device_map='cpu',dtype=torch.float32,attn_implementation='sdpa')
def pitch(w,sr):
    f=parselmouth.Sound(w,sampling_frequency=sr).to_pitch(time_step=.01,pitch_floor=65,pitch_ceiling=500).selected_array['frequency'];f=f[f>0]
    return (float(np.median(f)),float(np.percentile(f,90))) if len(f)>=5 else (None,None)
def valid(w,sr,limit):return np.isfinite(w).all() and np.max(np.abs(w))>.01 and .35<len(w)/sr<limit
def role_of(event):return byid[event]['role']
filters={'clean':'highpass=f=70,loudnorm=I=-18:TP=-2:LRA=7','radio':'highpass=f=300,lowpass=f=3400,acompressor=threshold=0.12:ratio=3,loudnorm=I=-18:TP=-2:LRA=7'}
new=[];hashes={};references={}
with tempfile.TemporaryDirectory() as tmp:
    tmp=pathlib.Path(tmp)
    # Both casting references were authored for the same VoiceDesign model.
    assert cast['pilot']['model']==cast['operator']['model']
    design=load(cast['pilot']['model'],cast['pilot']['model_revision'])
    for i,(event,suffix,text,limit,reftext,direction) in enumerate(specs):
        role=role_of(event); key=event+'.'+suffix
        identity=cast[role]['voices']['B'][1]
        if role=='pilot': identity="Native General American English man in his mid twenties, unmistakably adult Pilot B, grounded middle register, mature resonant chest voice, energetic but never childlike. Emotion through stress, breath, rhythm and intensity, not pitch elevation."
        torch.manual_seed(20261230+i*100)
        with torch.inference_mode(): ws,sr=design.generate_voice_design(text=reftext,language='English',instruct=identity+' Performance: '+direction,max_new_tokens=256)
        w=np.asarray(ws[0],dtype=np.float32).reshape(-1);assert valid(w,sr,10),key
        p=tmp/(key+'.wav');sf.write(p,w,sr,subtype='PCM_16');references[key]=dict(path=p,text=reftext,sha256=digest(p))
        print('Directed reference',key,len(w)/sr,flush=True)
    del design;gc.collect()
    model=load(base['model'],base['model_revision'])
    masters={role:model.create_voice_clone_prompt(ref_audio=ref['path'],ref_text=ref['text'],x_vector_only_mode=False)[0] for role,ref in refs.items()}
    master_pitch={}
    for role,ref in refs.items():
        w,sr=sf.read(ref['path']);master_pitch[role]=pitch(np.asarray(w).reshape(-1),sr)
        assert master_pitch[role][0] is not None
    for i,(event,suffix,text,limit,reftext,direction) in enumerate(specs):
        role=role_of(event);key=event+'.'+suffix;meta=references[key];started=time.monotonic()
        expressive=model.create_voice_clone_prompt(ref_audio=str(meta['path']),ref_text=reftext,x_vector_only_mode=False)[0]
        master=masters[role]
        prompt=dataclasses.replace(expressive,ref_spk_embedding=master.ref_spk_embedding)
        assert torch.equal(prompt.ref_spk_embedding,master.ref_spk_embedding)
        wav=tmp/'candidate.wav'; candidates=[]
        for trial in range(4):
            torch.manual_seed(20261310+i*100+trial)
            with torch.inference_mode(): ws,sr=model.generate_voice_clone(text=text,language='English',voice_clone_prompt=[prompt],max_new_tokens=256)
            w=np.asarray(ws[0],dtype=np.float32).reshape(-1)
            if not valid(w,sr,limit-.08): continue
            sf.write(wav,w,sr)
            sp=model.create_voice_clone_prompt(ref_audio=str(wav),ref_text=text,x_vector_only_mode=True)[0]
            similarity=float(torch.nn.functional.cosine_similarity(sp.ref_spk_embedding.flatten().float(),master.ref_spk_embedding.flatten().float(),dim=0))
            f=pitch(w,sr)
            if f[0] is None:continue
            m=master_pitch[role]
            excess=max(0,f[0]/m[0]-1.12)+max(0,f[1]/m[1]-1.25)
            score=similarity-.35*excess
            candidates.append((score,w.copy(),sr,similarity,f,trial))
            print('Candidate',key,trial,round(similarity,4),f,round(score,4),flush=True)
        if not candidates:raise RuntimeError('No valid '+key)
        score,w,sr,sim,f,trial=max(candidates,key=lambda x:x[0]);sf.write(wav,w,sr)
        files={};encoded={}
        for mode,flt in filters.items():
            p=ROOT/(key+'-'+mode+'.mp3')
            subprocess.run(['ffmpeg','-v','error','-y','-i',str(wav),'-af',flt,'-ar','24000','-ac','1','-b:a','64k',str(p)],check=True)
            subprocess.run(['ffmpeg','-v','error','-i',str(p),'-f','null','-'],check=True)
            d=duration(p);assert 0<d<=limit,(key,d);files[mode]='p01-r8/'+p.name;encoded[mode]=round(d,3);hashes[files[mode]]=digest(p)
        row=dict(byid[event],id=key,eventId=event,text=text,shortText=text,files=files,encoded_seconds=encoded,seconds=round(len(w)/sr,3),maxSeconds=limit,voice='B',style='directed',direction=direction,identity='Original role B embedding + directed prosody reference',source_revision='p01-r8',speaker_similarity=round(sim,4),pitch_median_hz=round(f[0],1),pitch_p90_hz=round(f[1],1),wall=round(time.monotonic()-started,2))
        new.append(row);print(key,text,encoded,flush=True)
# Existing files referenced directly and verified byte-for-byte, not re-encoded.
def reuse(event,source,variant,revision):
    manifest=read(LAB/revision/'manifest.json')
    for rel in source['files'].values():
        p=LAB/rel;assert digest(p)==manifest['sha256'][p.name],rel;hashes[rel]=digest(p)
    return dict(byid[event],id=event+'.'+variant,eventId=event,text=source['text'],shortText=source['text'],files=source['files'],encoded_seconds=source['encoded_seconds'],seconds=source['seconds'],maxSeconds=source['maxSeconds'],source_revision=revision,style='retained',wall=0)
rows=[reuse(r['id'],r,'original','p01-r4') if r['phase']=='battle' else dict(r) for r in old if r['id'] not in ('pilot.takedown','pilot.shotdown')]
for r in rows:
    if r['phase']!='battle':
        for rel in r['files'].values():
            p=LAB/rel;assert digest(p)==read(LAB/'p01-r4/manifest.json')['sha256'][p.name];hashes[rel]=digest(p)
rows.extend([reuse('pilot.takedown',r6['pilot.how-that-a'],'a','p01-r6'),reuse('pilot.takedown',r6['pilot.not-this-time-b'],'b','p01-r6'),reuse('pilot.shotdown',r5['pilot.shotdown-b'],'b','p01-r5')])
rows+=new
assert len(rows)==23 and len({r['id'] for r in rows})==23 and len(hashes)==46
from collections import Counter
counts=Counter(r['eventId'] for r in rows if r['phase']=='battle')
assert len(counts)==7 and all(n>=2 for n in counts.values()) and counts['pilot.takedown']==3
(ROOT/'report.json').write_text(json.dumps(rows,indent=2,ensure_ascii=False))
(ROOT/'manifest.json').write_text(json.dumps(dict(revision='P01-R8',status='experimental battle voice pools; no default game integration',references=refs,model=base['model'],model_revision=base['model_revision'],sha256=hashes,counts=counts,approved_reused=['pilot.takedown.a','pilot.takedown.b','pilot.shotdown.b']),indent=2,ensure_ascii=False))
(ROOT/'LICENSE-NOTES.txt').write_text('Qwen3-TTS Apache-2.0. Original synthetic Skyfront voices. Audition and opt-in experiment only.')
(ROOT/'index.html').write_text('<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>P01-R8</title><a href="../?version=P01-R8">Voice Lab P01-R8</a></html>')
# Each event has separate cards, with explicit dialogue in card title.
items=[]
for r in rows:
    if r['phase']!='battle':continue
    items.append(dict(r,scene=r['eventId'],sceneLabel=byid[r['eventId']]['label'],voice=r['id'],voiceLabel=r['text'],style='新演绎' if r['source_revision']=='p01-r8' else '保留',wall=r.get('wall',0)))
c=read(LAB/'catalog.json')
c['versions']=[v for v in c['versions'] if v['id']!='P01-R8']+[dict(id='P01-R8',label='战斗语音池 · 七种事件',run=int(os.environ['GITHUB_RUN_ID']),archive='p01-r8/',report='p01-r8/report.json',items=items)]
c['latest']='P01-R8';(LAB/'catalog.json').write_text(json.dumps(c,indent=2,ensure_ascii=False))
print('PASS seven event pools, 15 battle variants, 7 new and 8 retained, 8 unchanged non-battle cues',dict(counts),flush=True)
