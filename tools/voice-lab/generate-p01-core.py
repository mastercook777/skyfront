import hashlib, json, os, pathlib, subprocess, tempfile, time
import numpy as np
import soundfile as sf
import torch
from huggingface_hub import snapshot_download
from qwen_tts import Qwen3TTSModel

TOOLS=pathlib.Path('tools/voice-lab')
LAB=pathlib.Path('public/voice-lab')
ROOT=LAB/'p01'
ROOT.mkdir(parents=True,exist_ok=True)
script=json.loads((TOOLS/'production-p01-core.json').read_text())
MODEL='Qwen/Qwen3-TTS-12Hz-1.7B-Base'
REVISION='fd4b254389122332181a7c3db7f27e918eec64e3'
references={
 'operator':(TOOLS/'references/r04/B-reference.wav',"Vanguard, you're cleared for launch. Good luck out there."),
 'pilot':(TOOLS/'references/r06/B-reference.wav',"Vanguard, launching. I'll take point.")
}
def digest(p): return hashlib.sha256(p.read_bytes()).hexdigest()
torch.set_num_threads(4)
torch.set_num_interop_threads(1)
t=time.monotonic()
snapshot=snapshot_download(MODEL,revision=REVISION)
download_seconds=time.monotonic()-t
t=time.monotonic()
model=Qwen3TTSModel.from_pretrained(snapshot,device_map='cpu',dtype=torch.float32,attn_implementation='sdpa')
load_seconds=time.monotonic()-t
t=time.monotonic()
prompts={role:model.create_voice_clone_prompt(ref_audio=str(ref),ref_text=transcript,x_vector_only_mode=False) for role,(ref,transcript) in references.items()}
prompt_seconds=time.monotonic()-t
report=[]
hashes={}
reused=0
prior=pathlib.Path(os.environ.get('P01_RESERVE_DIR','/tmp/p01-reserve'))
prior_rows={}
prior_manifest={}
if (prior/'report.json').is_file() and (prior/'manifest.json').is_file():
    prior_rows={r['id']:r for r in json.loads((prior/'report.json').read_text())}
    prior_manifest=json.loads((prior/'manifest.json').read_text())
    assert prior_manifest['model_revision']==REVISION
    assert all(prior_manifest['references'][role]['sha256']==digest(ref) for role,(ref,_) in references.items())

def clip_seconds(p):
    return float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','default=noprint_wrappers=1:nokey=1',str(p)],text=True).strip())
filters={'clean':'highpass=f=70,loudnorm=I=-18:TP=-2:LRA=7','radio':'highpass=f=300,lowpass=f=3400,acompressor=threshold=0.12:ratio=3,loudnorm=I=-18:TP=-2:LRA=7'}
with tempfile.TemporaryDirectory() as temp:
    wav=pathlib.Path(temp)/'clip.wav'
    for cue in script['lines']:
        t=time.monotonic()
        cap=cue['maxSeconds']
        old=prior_rows.get(cue['id'])
        chosen=None
        files={}
        method='generated'
        attempts=0
        inference_seconds=0.
        seconds=0.
        if old and old['text']==cue['text'] and old['role']==cue['role']:
            names=[cue['id']+'-'+mode+'.mp3' for mode in filters]
            if all((prior/n).is_file() and digest(prior/n)==prior_manifest['sha256'].get(n) and clip_seconds(prior/n)<=cap for n in names):
                for mode,name in zip(filters,names):
                    (ROOT/name).write_bytes((prior/name).read_bytes())
                    files[mode]='p01/'+name
                seconds=old['seconds']
                chosen=cue['text']
                method='reused exact P01 reserve asset'
                reused+=1
        if chosen is None:
            variants=list(dict.fromkeys([cue['text'],cue['shortText']]))
            # Retry at most once per text. Never speed up, cut speech or publish an over-budget clip.
            for trial,text in enumerate(variants+[variants[-1]]):
                attempts+=1
                torch.manual_seed(20261213+trial)
                infer_start=time.monotonic()
                with torch.inference_mode():
                    wavs,sr=model.generate_voice_clone(text=text,language='English',voice_clone_prompt=prompts[cue['role']],max_new_tokens=256)
                inference_seconds+=time.monotonic()-infer_start
                audio=np.asarray(wavs[0],dtype=np.float32).reshape(-1)
                if not np.isfinite(audio).all() or np.max(np.abs(audio))<=.01:
                    continue
                seconds=len(audio)/sr
                if not .45<seconds<=cap:
                    print('Over budget or invalid',cue['id'],seconds,cap,'attempt',attempts,flush=True)
                    continue
                sf.write(wav,audio,sr)
                files={}
                for mode,filt in filters.items():
                    name=cue['id']+'-'+mode+'.mp3'
                    out=ROOT/name
                    subprocess.run(['ffmpeg','-v','error','-y','-i',str(wav),'-af',filt,'-ar','24000','-ac','1','-b:a','64k',str(out)],check=True)
                    files[mode]='p01/'+name
                if any(clip_seconds(ROOT/pathlib.Path(f).name)>cap for f in files.values()):
                    print('Encoded duration exceeds budget',cue['id'],flush=True)
                    continue
                chosen=text
                break
        if chosen is None:
            raise RuntimeError('Unable to fit whole utterance in budget: '+cue['id'])
        encoded_seconds={}
        for mode,f in files.items():
            name=pathlib.Path(f).name
            out=ROOT/name
            subprocess.run(['ffmpeg','-v','error','-i',str(out),'-f','null','-'],check=True)
            encoded_seconds[mode]=round(clip_seconds(out),3)
            assert 0<clip_seconds(out)<=cap and 1000<out.stat().st_size<200000
            hashes[name]=digest(out)
        row=dict(cue,text=chosen,voice='B',voiceLabel='B · '+('Operator' if cue['role']=='operator' else 'Pilot'),sceneLabel=cue['label'],style='default',identity='Fixed original B reference master',direction='Reference-conditioned Base ICL, not native instruct. '+cue['trigger'],seconds=round(seconds,2),wall=round(time.monotonic()-t,2),inference_seconds=round(inference_seconds,2),encoded_seconds=encoded_seconds,method=method,attempts=attempts,files=files)
        report.append(row)
        print(json.dumps(report[-1],ensure_ascii=False),flush=True)
assert len(report)==13 and len(hashes)==26
manifest={'revision':'P01','model':MODEL,'model_revision':REVISION,'locale':'en-US','status':'core production batch awaiting in-context creative acceptance and runtime binding','script_sha256':digest(TOOLS/'production-p01-core.json'),'reused':reused,'references':{role:{'path':str(ref),'text':transcript,'sha256':digest(ref)} for role,(ref,transcript) in references.items()},'download_seconds':round(download_seconds,2),'load_seconds':round(load_seconds,2),'prompt_seconds':round(prompt_seconds,2),'sha256':hashes}
(ROOT/'manifest.json').write_text(json.dumps(manifest,indent=2,ensure_ascii=False))
(ROOT/'report.json').write_text(json.dumps(report,indent=2,ensure_ascii=False))
(ROOT/'LICENSE-NOTES.txt').write_text('Qwen3-TTS Apache-2.0; original synthetic Skyfront B reference voices, original English scripts. No third-party reference.')
(ROOT/'index.html').write_text('<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Voice Lab P01</title><h1>正式配音 P01</h1><p><a href="../?version=P01">打开统一工作台</a></p><p><a href="report.json">台词与生成报告</a></p><p><a href="manifest.json">校验清单</a></p></html>')
catalog=json.loads((LAB/'catalog.json').read_text())
catalog['versions']=[v for v in catalog['versions'] if v['id']!='P01']+[dict(id='P01',label='正式配音 · 首批精简版',run=int(os.environ['GITHUB_RUN_ID']),archive='p01/',report='p01/report.json',items=report)]
catalog['latest']='P01'
(LAB/'catalog.json').write_text(json.dumps(catalog,indent=2,ensure_ascii=False))
print('PASS P01 core 13 renditions / 26 MP3',sum(x['seconds'] for x in report),sum(x['wall'] for x in report),'reused',reused,flush=True)
