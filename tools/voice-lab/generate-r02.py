import hashlib, html, json, pathlib, subprocess, tempfile, time
import numpy as np
import soundfile as sf
import torch
from kokoro import KPipeline

torch.set_num_threads(4)
root=pathlib.Path('public/voice-lab/r02')
root.mkdir(parents=True,exist_ok=True)
roles=json.loads(pathlib.Path('tools/voice-lab/r02-direction.json').read_text())
pipe=KPipeline(lang_code='a',device='cpu',repo_id='hexgrad/Kokoro-82M')
rate=24000
def render(text,voice,speed):
    chunks=[np.asarray(a,dtype=np.float32) for _,_,a in pipe(text,voice=voice,speed=speed) if a is not None]
    assert chunks,(text,voice)
    a=np.concatenate(chunks)
    assert len(a)>2400 and np.isfinite(a).all() and np.max(np.abs(a))>.01
    return a
def phrase(text,voice,speed,gain):
    a=render(text,voice,speed)
    # Preserve low-energy consonants with a conservative guard around detected activity.
    active=np.flatnonzero(np.abs(a)>max(.0015,float(np.max(np.abs(a)))*.008))
    if len(active):
        a=a[max(0,active[0]-1440):min(len(a),active[-1]+1441)].copy()
    n=min(120,len(a)//2)
    a[:n]*=np.linspace(0,1,n)
    a[-n:]*=np.linspace(1,0,n)
    return a*10**(gain/20)
report=[]
manifest={}
filters={'clean':'highpass=f=70,loudnorm=I=-18:TP=-2:LRA=7','radio':'highpass=f=300,lowpass=f=3400,acompressor=threshold=0.12:ratio=3,loudnorm=I=-18:TP=-2:LRA=7'}
with tempfile.TemporaryDirectory() as tmp:
    wav=pathlib.Path(tmp)/'temp.wav'
    for role,info in roles.items():
        for voice in info['voices']:
            for cue in info['cues']:
                for style in ('neutral','directed'):
                    start=time.monotonic()
                    if style=='neutral':
                        audio=render(cue['text'],voice,1)
                    else:
                        chunks=[]
                        for text,speed,pause,gain in cue['parts']:
                            chunks.append(phrase(text,voice,speed,gain))
                            if pause: chunks.append(np.zeros(round(rate*pause/1000),dtype=np.float32))
                        audio=np.concatenate(chunks)
                    audio=np.pad(audio,(960,1440))
                    audio=audio/max(1,float(np.max(np.abs(audio)))/.97)
                    sf.write(wav,audio,rate)
                    for mode,filt in filters.items():
                        name=f"{role}-{voice}-{cue['id']}-{style}-{mode}.mp3"
                        out=root/name
                        subprocess.run(['ffmpeg','-v','error','-y','-i',str(wav),'-af',filt,'-ar','24000','-ac','1','-b:a','64k',str(out)],check=True)
                        subprocess.run(['ffmpeg','-v','error','-i',str(out),'-f','null','-'],check=True)
                        assert 1000<out.stat().st_size<200000
                        manifest[name]=hashlib.sha256(out.read_bytes()).hexdigest()
                    row=dict(role=role,voice=voice,cue=cue['id'],style=style,seconds=round(len(audio)/rate,2),wall_seconds=round(time.monotonic()-start,2))
                    report.append(row)
                    print(json.dumps(row),flush=True)
assert len(report)==32 and len(manifest)==64
(root/'report.json').write_text(json.dumps(report,indent=2))
(root/'manifest.json').write_text(json.dumps({'revision':'R02','model':'hexgrad/Kokoro-82M','sha256':manifest},indent=2))
(root/'LICENSE-NOTES.txt').write_text('Kokoro-82M model/library: Apache-2.0. https://huggingface.co/hexgrad/Kokoro-82M ; https://github.com/hexgrad/kokoro . Original Skyfront scripts. Audition only; no approved production bindings.')
template=pathlib.Path('tools/voice-lab/r02-template.html').read_text()
(root/'index.html').write_text(template.replace('__ROLE_DATA__',json.dumps(roles,ensure_ascii=False).replace('</','<\\/')))
print('PASS 64 decoded MP3s, bytes:',sum((root/n).stat().st_size for n in manifest))
