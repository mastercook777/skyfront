import hashlib, html, json, pathlib, subprocess, tempfile, time
import numpy as np
import soundfile as sf
import torch
from huggingface_hub import snapshot_download
from qwen_tts import Qwen3TTSModel

MODEL='Qwen/Qwen3-TTS-12Hz-1.7B-CustomVoice'
SPEAKER='Serena'
torch.set_num_threads(4)
torch.set_num_interop_threads(1)
root=pathlib.Path('public/voice-lab/r03')
root.mkdir(parents=True,exist_ok=True)
start=time.monotonic()
snapshot=snapshot_download(MODEL)
revision=pathlib.Path(snapshot).name
print('Model snapshot',revision,'download seconds',round(time.monotonic()-start,2),flush=True)
model=Qwen3TTSModel.from_pretrained(snapshot,device_map='cpu',dtype=torch.float32,attn_implementation='sdpa')
print('Loaded on CPU. Speakers:',model.get_supported_speakers(),flush=True)
assert SPEAKER.lower() in [s.lower() for s in model.get_supported_speakers()]
cues=[
 ('launch','出击许可 / Launch',"Vanguard, you're cleared for launch. Good luck out there.","A professional young adult military flight controller. Calm, clear, precise, confidently gives launch clearance; then a subtle sincere warmth on the final sentence. Natural spoken English, restrained cinematic acting, not a narrator."),
 ('warning-neutral','紧急警告 · 默认 / Neutral',"Vanguard! Break left! Incoming missiles!","Read the words in an even, neutral speaking voice. Clear pronunciation, no acting, no urgency."),
 ('warning-urgent','紧急警告 · 导演 / Urgent',"Vanguard! Break left! Incoming missiles!","Act as a military flight controller who suddenly spots an immediate threat. Start with a sharp urgent call, fast clipped commands, a brief breath and strong emphasis on incoming missiles. Alarmed but in control. Project the voice with real urgency, not a flat announcer, not screaming."),
 ('return','胜利归来 / Relief',"You made it... Welcome home, Vanguard.","Act as the same warm young adult flight controller after a tense mission. Genuine relief, an audible softening, a short reflective pause after You made it, then a gentle smile in the voice. Intimate but professional, no melodrama.")
]
report=[]
manifest={}
filters={'clean':'highpass=f=70,loudnorm=I=-18:TP=-2:LRA=7','radio':'highpass=f=300,lowpass=f=3400,acompressor=threshold=0.12:ratio=3,loudnorm=I=-18:TP=-2:LRA=7'}
with tempfile.TemporaryDirectory() as tmp:
    wav=pathlib.Path(tmp)/'temp.wav'
    for cue,label,line,direction in cues:
        print('Generating',cue,flush=True)
        begin=time.monotonic()
        torch.manual_seed(20261213)
        with torch.inference_mode():
            wavs,sr=model.generate_custom_voice(text=line,language='English',speaker=SPEAKER,instruct=direction,max_new_tokens=256)
        audio=np.asarray(wavs[0],dtype=np.float32).reshape(-1)
        assert np.isfinite(audio).all() and np.max(np.abs(audio))>.01
        seconds=len(audio)/sr
        assert .7<seconds<22,(cue,seconds)
        sf.write(wav,audio,sr)
        for mode,filt in filters.items():
            name=f'{cue}-{mode}.mp3'
            out=root/name
            subprocess.run(['ffmpeg','-v','error','-y','-i',str(wav),'-af',filt,'-ar','24000','-ac','1','-b:a','64k',str(out)],check=True)
            subprocess.run(['ffmpeg','-v','error','-i',str(out),'-f','null','-'],check=True)
            assert 1000<out.stat().st_size<250000
            manifest[name]=hashlib.sha256(out.read_bytes()).hexdigest()
        row=dict(cue=cue,label=label,text=line,direction=direction,speaker=SPEAKER,seconds=round(seconds,2),wall_seconds=round(time.monotonic()-begin,2))
        report.append(row)
        print(json.dumps(row,ensure_ascii=False),flush=True)
assert len(report)==4 and len(manifest)==8
(root/'report.json').write_text(json.dumps(report,indent=2,ensure_ascii=False))
(root/'manifest.json').write_text(json.dumps({'revision':'R03','model':MODEL,'model_revision':revision,'speaker':SPEAKER,'sha256':manifest},indent=2))
(root/'LICENSE-NOTES.txt').write_text('Qwen3-TTS model and code: Apache-2.0. https://huggingface.co/'+MODEL+' ; https://github.com/QwenLM/Qwen3-TTS . Preset Serena speaker, English original Skyfront text, candidate only. No production approval.')
template=pathlib.Path('tools/voice-lab/r03-template.html').read_text()
(root/'index.html').write_text(template.replace('__CUE_DATA__',json.dumps(report,ensure_ascii=False).replace('</','<\\/')))
print('PASS 8 decoded MP3s, total bytes',sum((root/n).stat().st_size for n in manifest),flush=True)
