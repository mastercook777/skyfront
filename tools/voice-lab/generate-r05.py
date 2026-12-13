import hashlib, json, pathlib, subprocess, tempfile, time
import numpy as np
import soundfile as sf
import torch
from huggingface_hub import snapshot_download
from qwen_tts import Qwen3TTSModel

MODEL='Qwen/Qwen3-TTS-12Hz-1.7B-Base'
lab=pathlib.Path('public/voice-lab')
root=lab/'r05'
root.mkdir(parents=True,exist_ok=True)
refs=pathlib.Path('tools/voice-lab/references/r04')
ref_text="Vanguard, you're cleared for launch. Good luck out there."
urgent_text="Vanguard! Break left! Incoming missiles!"
new_urgent="Vanguard, enemy armor is closing in! Pull up, now!"
# No instruct on Base. Reference-conditioned delivery, not native direction.
jobs=[
 ('lock','B · 固定出击母带','warning','紧急警告',urgent_text,'urgent'),
 ('lock','B · 固定出击母带','return','胜利归来',"You made it... Welcome home, Vanguard.",'default'),
 ('lock','B · 固定出击母带','new-calm','新台词 · 常态',"Vanguard, the eastern outpost is secure. Continue to the next objective.",'default'),
 ('lock','B · 固定出击母带','new-urgent','新台词 · 紧急',new_urgent,'urgent'),
 ('urgent-ref','B · 紧急参考对照','new-urgent','新台词 · 紧急',new_urgent,'urgent')
]
torch.set_num_threads(4)
torch.set_num_interop_threads(1)
start=time.monotonic()
snapshot=snapshot_download(MODEL)
download_s=time.monotonic()-start
revision=pathlib.Path(snapshot).name
start=time.monotonic()
model=Qwen3TTSModel.from_pretrained(snapshot,device_map='cpu',dtype=torch.float32,attn_implementation='sdpa')
load_s=time.monotonic()-start
print('Model',revision,'download',round(download_s,2),'load',round(load_s,2),flush=True)
report=[]
manifest={}
filters={'clean':'highpass=f=70,loudnorm=I=-18:TP=-2:LRA=7','radio':'highpass=f=300,lowpass=f=3400,acompressor=threshold=0.12:ratio=3,loudnorm=I=-18:TP=-2:LRA=7'}
with tempfile.TemporaryDirectory() as tmp:
    wav=pathlib.Path(tmp)/'temp.wav'
    urgent_wav=pathlib.Path(tmp)/'urgent-ref.wav'
    subprocess.run(['ffmpeg','-v','error','-y','-i',str(lab/'r04/B-warning-urgent-clean.mp3'),str(urgent_wav)],check=True)
    reference={'lock':(refs/'B-reference.wav',ref_text),'urgent-ref':(urgent_wav,urgent_text)}
    prompts={}
    for key,(path,transcript) in reference.items():
        prompts[key]=model.create_voice_clone_prompt(ref_audio=str(path),ref_text=transcript,x_vector_only_mode=False)
    for voice,label,scene,scene_label,line,style in jobs:
        print('Generating',voice,scene,flush=True)
        begin=time.monotonic()
        torch.manual_seed(20261213)
        with torch.inference_mode():
            wavs,sr=model.generate_voice_clone(text=line,language='English',voice_clone_prompt=prompts[voice],max_new_tokens=256)
        audio=np.asarray(wavs[0],dtype=np.float32).reshape(-1)
        assert np.isfinite(audio).all() and np.max(np.abs(audio))>.01
        seconds=len(audio)/sr
        assert .7<seconds<22,(scene,seconds)
        sf.write(wav,audio,sr)
        stem=f'{voice}-{scene}'
        files={}
        for mode,filt in filters.items():
            name=f'{stem}-{mode}.mp3'
            out=root/name
            subprocess.run(['ffmpeg','-v','error','-y','-i',str(wav),'-af',filt,'-ar','24000','-ac','1','-b:a','64k',str(out)],check=True)
            subprocess.run(['ffmpeg','-v','error','-i',str(out),'-f','null','-'],check=True)
            assert 1000<out.stat().st_size<250000
            manifest[name]=hashlib.sha256(out.read_bytes()).hexdigest()
            files[mode]='r05/'+name
        direction='Base ICL clone; no instruct. '+('R04-B launch lossless reference, fixed for all four main trials.' if voice=='lock' else 'R04-B urgent clean MP3 decoded as alternate reference; possible voice drift and reference-quality confound.')
        row=dict(id=stem,role='operator',voice=voice,voiceLabel=label,scene=scene,sceneLabel=scene_label,style=style,text=line,direction=direction,identity='R04-B original synthetic character',seconds=round(seconds,2),wall=round(time.monotonic()-begin,2),files=files)
        report.append(row)
        print(json.dumps(row,ensure_ascii=False),flush=True)
assert len(report)==5 and len(manifest)==10
(root/'report.json').write_text(json.dumps(report,indent=2,ensure_ascii=False))
(root/'manifest.json').write_text(json.dumps({'revision':'R05','model':MODEL,'model_revision':revision,'reference_sha256':{str(refs/'B-reference.wav'):hashlib.sha256((refs/'B-reference.wav').read_bytes()).hexdigest(),'r04/B-warning-urgent-clean.mp3':hashlib.sha256((lab/'r04/B-warning-urgent-clean.mp3').read_bytes()).hexdigest()},'download_seconds':round(download_s,2),'load_seconds':round(load_s,2),'sha256':manifest},indent=2))
(root/'LICENSE-NOTES.txt').write_text('Qwen3-TTS Apache-2.0. Original synthetic R04-B reference only, no human imitation. Candidate only.')
(root/'index.html').write_text('<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Voice Lab R05</title></head><body><h1>Voice Lab R05</h1><p>固定声线实验</p><p><a href="../?version=R05">打开统一评审工作台</a></p><p><a href="report.json">生成报告</a></p><p><a href="manifest.json">校验清单</a></p></body></html>')
catalog=json.loads((lab/'catalog.json').read_text())
catalog['versions']=[v for v in catalog['versions'] if v['id']!='R05']+[dict(id='R05',label='Qwen · B 声线固定',run=int(__import__('os').environ['GITHUB_RUN_ID']),archive='r05/',report='r05/report.json',items=report)]
catalog['latest']='R05'
(lab/'catalog.json').write_text(json.dumps(catalog,indent=2,ensure_ascii=False))
print('PASS 10 decoded clips',sum(x['seconds'] for x in report),sum(x['wall'] for x in report),flush=True)
