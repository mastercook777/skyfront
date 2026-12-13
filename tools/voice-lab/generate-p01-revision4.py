import hashlib,json,os,pathlib,shutil,subprocess,tempfile
import numpy as np
import soundfile as sf
import torch
from huggingface_hub import snapshot_download
from qwen_tts import Qwen3TTSModel
LAB=pathlib.Path('public/voice-lab')
ROOT=LAB/'p01-r4';ROOT.mkdir(parents=True,exist_ok=True)
def digest(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def read(v,n): return json.loads((LAB/v/n).read_text())
def duration(p): return float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','default=noprint_wrappers=1:nokey=1',str(p)],text=True))
m=read('p01','manifest.json'); prior=read('p01-r3','manifest.json')
rows=read('p01-r3','report.json')
refs=m['references']
for ref in refs.values(): assert digest(pathlib.Path(ref['path']))==ref['sha256']
torch.set_num_threads(4);torch.set_num_interop_threads(1)
model=Qwen3TTSModel.from_pretrained(snapshot_download(m['model'],revision=m['model_revision']),device_map='cpu',dtype=torch.float32,attn_implementation='sdpa')
prompts={role:model.create_voice_clone_prompt(ref_audio=ref['path'],ref_text=ref['text'],x_vector_only_mode=False) for role,ref in refs.items()}
filters={'clean':'highpass=f=70,loudnorm=I=-18:TP=-2:LRA=7','radio':'highpass=f=300,lowpass=f=3400,acompressor=threshold=0.12:ratio=3,loudnorm=I=-18:TP=-2:LRA=7'}
new={
 'op.hero.critical':dict(role='operator',scene='hero-critical',label='主角机告急',text="Watch out! You're taking too much damage!",maxSeconds=3.6,priority=3,trigger='living player crosses 25% HP; rearm above 40%',cooldown=0,maxPerMatch=99),
 'pilot.takedown':dict(role='pilot',scene='hero-takedown',label='击坠敌方主角机',text='Got him!',maxSeconds=1.6,priority=3,trigger='authoritative rival takedown count increases while alive',cooldown=0,maxPerMatch=99),
 'pilot.shotdown':dict(role='pilot',scene='hero-shotdown',label='自身被击坠',text="I'm hit! Going down!",maxSeconds=2.5,priority=5,trigger='player health transitions from alive to zero; precedes other battle calls',cooldown=0,maxPerMatch=99)
}
rows += [dict(id=k) for k in new if k.startswith('pilot.')]
report=[];hashes={}
with tempfile.TemporaryDirectory() as tmp:
    wav=pathlib.Path(tmp)/'cue.wav'
    for old in rows:
        key=old['id']; names={mode:key+'-'+mode+'.mp3' for mode in filters}
        if key in new:
            row=dict(id=key,phase='battle',window=None,voice='B',style='default',identity='Fixed original role-specific B reference master',**new[key])
            row.update(shortText=row['text'],voiceLabel='B · '+row['role'].title(),sceneLabel=row['label'])
            for trial in range(5):
                torch.manual_seed(20261213+trial)
                with torch.inference_mode():
                    wavs,sr=model.generate_voice_clone(text=row['text'],language='English',voice_clone_prompt=prompts[row['role']],max_new_tokens=256)
                audio=np.asarray(wavs[0],dtype=np.float32).reshape(-1)
                if not np.isfinite(audio).all() or np.max(np.abs(audio))<=.01 or not .45<len(audio)/sr<=row['maxSeconds']: continue
                sf.write(wav,audio,sr)
                for mode,filt in filters.items():
                    subprocess.run(['ffmpeg','-v','error','-y','-i',str(wav),'-af',filt,'-ar','24000','-ac','1','-b:a','64k',str(ROOT/names[mode])],check=True)
                if all(duration(ROOT/n)<=row['maxSeconds'] for n in names.values()): break
            else: raise RuntimeError('Could not generate '+key+' within budget')
            row.update(seconds=round(len(audio)/sr,2),attempts=trial+1,method='new role-locked voice clone',source_revision='new',direction='Short urgent combat reaction, punctuation-conditioned original B voice')
        else:
            row=dict(old)
            for mode,n in names.items():
                p=LAB/old['files'][mode]
                assert digest(p)==prior['sha256'][n],n
                shutil.copyfile(p,ROOT/n)
            row.update(source_revision='p01-r3',method='exact P01-R3 retained',attempts=0)
        files={};encoded={}
        for mode,n in names.items():
            p=ROOT/n
            subprocess.run(['ffmpeg','-v','error','-i',str(p),'-f','null','-'],check=True)
            assert 0<duration(p)<=row['maxSeconds'],n
            hashes[n]=digest(p);files[mode]='p01-r4/'+n;encoded[mode]=round(duration(p),3)
        row.update(files=files,encoded_seconds=encoded)
        report.append(row)
        print(key,row['text'],encoded,flush=True)
assert len(report)==15 and len(hashes)==30 and sum(r['source_revision']=='new' for r in report)==3
manifest=dict(revision='P01-R4',model=m['model'],model_revision=m['model_revision'],locale='en-US',references=refs,sha256=hashes,source_manifest=digest(LAB/'p01-r3/manifest.json'))
(ROOT/'manifest.json').write_text(json.dumps(manifest,indent=2,ensure_ascii=False))
(ROOT/'report.json').write_text(json.dumps(report,indent=2,ensure_ascii=False))
(ROOT/'LICENSE-NOTES.txt').write_text('Qwen3-TTS Apache-2.0; original synthetic Skyfront reference voices and scripts.')
(ROOT/'index.html').write_text('<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>P01-R4</title><a href="../?version=P01-R4">Voice Lab P01-R4</a></html>')
catalog=json.loads((LAB/'catalog.json').read_text())
catalog['versions']=[v for v in catalog['versions'] if v['id']!='P01-R4']+[dict(id='P01-R4',label='战斗语音补充',run=int(os.environ['GITHUB_RUN_ID']),archive='p01-r4/',report='p01-r4/report.json',items=report)]
catalog['latest']='P01-R4'
(LAB/'catalog.json').write_text(json.dumps(catalog,indent=2,ensure_ascii=False))
print('PASS 12 exact retained cues, 3 new cues, 30 decoded and duration-checked MP3s',flush=True)
