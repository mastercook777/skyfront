import hashlib, html, json, pathlib, subprocess, tempfile, time
import numpy as np
import soundfile as sf
import torch
from huggingface_hub import snapshot_download
from qwen_tts import Qwen3TTSModel

MODEL='Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign'
VOICES={
 'A': ('军事管制员 / Tactical', 'Native General American English speaking woman in her late twenties. Medium to slightly lower register, focused resonant clear voice, crisp consonants, natural American rhotic vowels, grounded professional military radio operator. Quiet confidence and subtle warmth, no regional accent, no non-native pronunciation, no breathy glamour.'),
 'B': ('机甲动画英配 / Heroic', 'Native General American English speaking woman in her mid twenties. Bright mid to upper-middle register, youthful but adult, clear lively warm timbre, articulate natural American rhotic vowels, expressive professional English-language sci-fi animation voice actor. Friendly, courageous and emotionally present, not squeaky, not exaggerated, no non-native accent.')
}
torch.set_num_threads(4)
torch.set_num_interop_threads(1)
root=pathlib.Path('public/voice-lab/r04')
root.mkdir(parents=True,exist_ok=True)
start=time.monotonic()
snapshot=snapshot_download(MODEL)
revision=pathlib.Path(snapshot).name
print('Model snapshot',revision,'download seconds',round(time.monotonic()-start,2),flush=True)
model=Qwen3TTSModel.from_pretrained(snapshot,device_map='cpu',dtype=torch.float32,attn_implementation='sdpa')
print('VoiceDesign loaded on CPU',flush=True)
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
    for voice,(voice_label,identity) in VOICES.items():
      for cue,label,line,direction in cues:
        print('Generating',cue,flush=True)
        begin=time.monotonic()
        torch.manual_seed(20261213 + (0 if voice=='A' else 1))
        with torch.inference_mode():
            wavs,sr=model.generate_voice_design(text=line,language='English',instruct=identity+' Performance: '+direction,max_new_tokens=256)
        audio=np.asarray(wavs[0],dtype=np.float32).reshape(-1)
        assert np.isfinite(audio).all() and np.max(np.abs(audio))>.01
        seconds=len(audio)/sr
        assert .7<seconds<22,(cue,seconds)
        sf.write(wav,audio,sr)
        if cue=='launch':
            sf.write(root/f'{voice}-reference.wav',audio,sr,subtype='PCM_16')
        for mode,filt in filters.items():
            name=f'{voice}-{cue}-{mode}.mp3'
            out=root/name
            subprocess.run(['ffmpeg','-v','error','-y','-i',str(wav),'-af',filt,'-ar','24000','-ac','1','-b:a','64k',str(out)],check=True)
            subprocess.run(['ffmpeg','-v','error','-i',str(out),'-f','null','-'],check=True)
            assert 1000<out.stat().st_size<250000
            manifest[name]=hashlib.sha256(out.read_bytes()).hexdigest()
        row=dict(cue=cue,label=label,text=line,direction=direction,voice=voice,voice_label=voice_label,identity=identity,seconds=round(seconds,2),wall_seconds=round(time.monotonic()-begin,2))
        report.append(row)
        print(json.dumps(row,ensure_ascii=False),flush=True)
assert len(report)==8 and len(manifest)==16
(root/'report.json').write_text(json.dumps(report,indent=2,ensure_ascii=False))
(root/'manifest.json').write_text(json.dumps({'revision':'R04','model':MODEL,'model_revision':revision,'voices':VOICES,'sha256':manifest},indent=2))
(root/'LICENSE-NOTES.txt').write_text('Qwen3-TTS model and code: Apache-2.0. https://huggingface.co/'+MODEL+' ; https://github.com/QwenLM/Qwen3-TTS . Original designed voices; no third-party voice reference; English original Skyfront text, candidate only. No production approval.')
template=pathlib.Path('tools/voice-lab/r04-template.html').read_text()
(root/'index.html').write_text(template.replace('__CUE_DATA__',json.dumps(report,ensure_ascii=False).replace('</','<\\/')))
print('PASS 16 decoded MP3s, total bytes',sum((root/n).stat().st_size for n in manifest),flush=True)
