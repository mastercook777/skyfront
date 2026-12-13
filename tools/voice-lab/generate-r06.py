import hashlib, html, json, pathlib, subprocess, tempfile, time
import numpy as np
import soundfile as sf
import torch
from huggingface_hub import snapshot_download
from qwen_tts import Qwen3TTSModel

MODEL='Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign'
VOICES={
 'A': ('冷静王牌 / Ace', 'Native General American English speaking man in his late twenties. Clear grounded mid-low register, youthful adult military pilot, controlled intensity, precise natural diction, confident but modest, warm underneath. Cinematic English-language sci-fi animation acting. No exaggerated gravel, no non-native accent.'),
 'B': ('热血先锋 / Vanguard', 'Native General American English speaking man in his mid twenties. Clear energetic middle register, youthful adult heroic fighter pilot, bright forward resonance, natural American diction, a lively courageous personality and sincere warmth. Expressive Japanese-style mecha animation English dubbing, never cartoonish or shouting by default, no non-native accent.')
}
torch.set_num_threads(4)
torch.set_num_interop_threads(1)
root=pathlib.Path('public/voice-lab/r06')
root.mkdir(parents=True,exist_ok=True)
start=time.monotonic()
snapshot=snapshot_download(MODEL)
revision=pathlib.Path(snapshot).name
print('Model snapshot',revision,'download seconds',round(time.monotonic()-start,2),flush=True)
model=Qwen3TTSModel.from_pretrained(snapshot,device_map='cpu',dtype=torch.float32,attn_implementation='sdpa')
print('VoiceDesign loaded on CPU',flush=True)
cues=[
 ('launch','出击 / Launch',"Vanguard, launching. I'll take point.","A pilot acknowledging launch clearance. Calm focus, confident resolve, slight lift on the last phrase. Spoken as cockpit dialogue, not a narrator."),
 ('warning-neutral','紧急战况 · 默认 / Neutral',"I'm taking heavy fire! Need to pull back!","Read the words evenly without urgency, natural everyday speaking voice."),
 ('warning-urgent','紧急战况 · 导演 / Urgent',"I'm taking heavy fire! Need to pull back!","React to sudden danger mid-battle, sharp breath, forceful clipped first phrase and urgent decision in the second. Determined rather than panicked. Remain intelligible over radio, do not scream."),
 ('return','胜利归来 / Relief',"All clear. Nice work down there. Let's head home.","The same pilot after a hard-fought victory. Release the tension, audible relief and a small warm smile, restrained satisfaction, not a triumphant announcer.")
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
        torch.manual_seed(20261214 + (0 if voice=='A' else 1))
        with torch.inference_mode():
            wavs,sr=model.generate_voice_design(text=line,language='English',instruct=identity+' Performance: '+direction,max_new_tokens=256)
        audio=np.asarray(wavs[0],dtype=np.float32).reshape(-1)
        assert np.isfinite(audio).all() and np.max(np.abs(audio))>.01
        seconds=len(audio)/sr
        assert .7<seconds<22,(cue,seconds)
        sf.write(wav,audio,sr)
        if cue=='launch':
            refs=pathlib.Path('tools/voice-lab/references/r06'); refs.mkdir(parents=True,exist_ok=True)
            sf.write(refs/f'{voice}-reference.wav',audio,sr,subtype='PCM_16')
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
(root/'manifest.json').write_text(json.dumps({'revision':'R06','model':MODEL,'model_revision':revision,'voices':VOICES,'sha256':manifest},indent=2))
(root/'LICENSE-NOTES.txt').write_text('Qwen3-TTS model and code: Apache-2.0. https://huggingface.co/'+MODEL+' ; https://github.com/QwenLM/Qwen3-TTS . Original designed male Pilot voices; no third-party voice reference; English original Skyfront text, candidate only. No production approval.')
(root/'index.html').write_text('<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Voice Lab R06</title></head><body><h1>Voice Lab R06 · Pilot</h1><p><a href="../?version=R06">打开统一评审工作台</a></p><p><a href="report.json">生成报告</a></p><p><a href="manifest.json">校验清单</a></p></body></html>')
print('PASS 16 decoded MP3s, total bytes',sum((root/n).stat().st_size for n in manifest),flush=True)
