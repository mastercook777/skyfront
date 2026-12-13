import hashlib,json,os,pathlib,shutil,subprocess,tempfile,time
import numpy as np
import soundfile as sf
import torch
from huggingface_hub import snapshot_download
from qwen_tts import Qwen3TTSModel
LAB=pathlib.Path('public/voice-lab')
ROOT=LAB/'p01-r2';ROOT.mkdir(parents=True,exist_ok=True)
def digest(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def duration(p): return float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','default=noprint_wrappers=1:nokey=1',str(p)],text=True).strip())
def read(v,name): return json.loads((LAB/v/name).read_text())
versions=['p01','p01-r1']
rows={v:{r['id']:r for r in read(v,'report.json')} for v in versions}
manifests={v:read(v,'manifest.json') for v in versions}
m=manifests['p01']
ref=m['references']['operator'];ref_path=pathlib.Path(ref['path'])
assert digest(ref_path)==ref['sha256']
torch.set_num_threads(4);torch.set_num_interop_threads(1)
t=time.monotonic();snapshot=snapshot_download(m['model'],revision=m['model_revision']);download=time.monotonic()-t
t=time.monotonic();model=Qwen3TTSModel.from_pretrained(snapshot,device_map='cpu',dtype=torch.float32,attn_implementation='sdpa');load=time.monotonic()-t
prompt=model.create_voice_clone_prompt(ref_audio=str(ref_path),ref_text=ref['text'],x_vector_only_mode=False)
filters={'clean':'highpass=f=70,loudnorm=I=-18:TP=-2:LRA=7','radio':'highpass=f=300,lowpass=f=3400,acompressor=threshold=0.12:ratio=3,loudnorm=I=-18:TP=-2:LRA=7'}
report=[];hashes={}
with tempfile.TemporaryDirectory() as temp:
    wav=pathlib.Path(temp)/'victory.wav'
    for key,old in rows['p01-r1'].items():
        start=time.monotonic()
        source='p01' if old['role']=='pilot' else 'p01-r1'
        row=dict(rows[source][key]);files={};encoded={}
        names={mode:key+'-'+mode+'.mp3' for mode in filters}
        if key=='op.victory':
            line='Mission complete. We did it!'
            ok=False
            for trial in range(4):
                torch.manual_seed(20261213+trial)
                with torch.inference_mode():
                    wavs,sr=model.generate_voice_clone(text=line,language='English',voice_clone_prompt=prompt,max_new_tokens=256)
                audio=np.asarray(wavs[0],dtype=np.float32).reshape(-1)
                if not np.isfinite(audio).all() or np.max(np.abs(audio))<=.01 or not .45<len(audio)/sr<=row['maxSeconds']:continue
                sf.write(wav,audio,sr)
                for mode,filt in filters.items():
                    subprocess.run(['ffmpeg','-v','error','-y','-i',str(wav),'-af',filt,'-ar','24000','-ac','1','-b:a','64k',str(ROOT/names[mode])],check=True)
                if all(duration(ROOT/n)<=row['maxSeconds'] for n in names.values()):
                    ok=True;break
            if not ok:raise RuntimeError('Revised victory cue could not fit budget')
            row.update(text=line,shortText=line,seconds=round(len(audio)/sr,2),method='new victory wording only',direction='Warm victory; original R04-B launch master, no trailing callsign. No native instruct.',attempts=trial+1)
            for field in ['previous_features','selected_features','candidates','synthesisText','synthesisShortText','fallbackTexts','revisionReference','performanceTarget']:
                row.pop(field,None)
            source='new'
        else:
            for mode,n in names.items():
                p=LAB/source/n
                assert digest(p)==manifests[source]['sha256'][n]
                shutil.copyfile(p,ROOT/n)
            row.update(method='exact P01 rollback' if source=='p01' else 'exact P01-R1 retained',attempts=0)
        for mode,n in names.items():
            p=ROOT/n
            subprocess.run(['ffmpeg','-v','error','-i',str(p),'-f','null','-'],check=True)
            assert 0<duration(p)<=row['maxSeconds']
            hashes[n]=digest(p);files[mode]='p01-r2/'+n;encoded[mode]=round(duration(p),3)
        row.update(source_revision=source,files=files,encoded_seconds=encoded,wall=round(time.monotonic()-start,2))
        report.append(row);print(json.dumps(row,ensure_ascii=False),flush=True)
assert len(report)==13 and len(hashes)==26
assert sum(r['source_revision']=='p01' for r in report)==3
assert sum(r['source_revision']=='p01-r1' for r in report)==9
assert sum(r['source_revision']=='new' for r in report)==1
manifest={'revision':'P01-R2','model':m['model'],'model_revision':m['model_revision'],'locale':'en-US','status':'targeted producer feedback revision; no runtime bindings','reference':ref,'source_manifests':{v:digest(LAB/v/'manifest.json') for v in versions},'download_seconds':round(download,2),'load_seconds':round(load,2),'sha256':hashes}
(ROOT/'manifest.json').write_text(json.dumps(manifest,indent=2,ensure_ascii=False))
(ROOT/'report.json').write_text(json.dumps(report,indent=2,ensure_ascii=False))
(ROOT/'LICENSE-NOTES.txt').write_text('Qwen3-TTS Apache-2.0; original synthetic Skyfront reference voices and scripts.')
(ROOT/'index.html').write_text('<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>P01-R2</title><h1>P01-R2 · 选用最佳版本</h1><p><a href="../?version=P01-R2">打开统一试听工作台</a></p><p><a href="report.json">台词及来源报告</a></p></html>')
catalog=json.loads((LAB/'catalog.json').read_text())
catalog['versions']=[v for v in catalog['versions'] if v['id']!='P01-R2']+[dict(id='P01-R2',label='正式配音 · 优选修订',run=int(os.environ['GITHUB_RUN_ID']),archive='p01-r2/',report='p01-r2/report.json',items=report)]
catalog['latest']='P01-R2'
(LAB/'catalog.json').write_text(json.dumps(catalog,indent=2,ensure_ascii=False))
print('PASS 12 exact reused lines, 1 revised victory line, 26 decoded clips',flush=True)
