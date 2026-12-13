"""P01-R5: audition only. Use original B embedding with directed prosody prompts."""
import dataclasses,gc,hashlib,json,os,pathlib,subprocess,tempfile
import numpy as np
import soundfile as sf
import torch
from huggingface_hub import snapshot_download
from qwen_tts import Qwen3TTSModel
LAB=pathlib.Path('public/voice-lab'); ROOT=LAB/'p01-r5'; ROOT.mkdir(parents=True,exist_ok=True)
def digest(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def read(p): return json.loads(p.read_text())
def duration(p): return float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','default=noprint_wrappers=1:nokey=1',str(p)],text=True))
base=read(LAB/'p01/manifest.json'); cast=read(LAB/'r06/manifest.json'); ref=base['references']['pilot']
assert digest(pathlib.Path(ref['path']))==ref['sha256']
identity=cast['voices']['B'][1]
directions={
 'takedown':('击坠敌方主角机','Got him!',"Yes! That's what I'm talking about!",1.8,{
  'A':'A sudden victorious burst during a fierce dogfight. Audible delighted adrenaline, punchy rising attack, stress the first word and snap the final consonant. Strong, not conversational. No laughter or extra words.',
  'B':'High-energy Japanese mecha anime English dub: young hero finally defeats the rival. Fierce bright triumphant shout with a sharp attack, soaring confident pitch and decisive clipped release. Much more intensity than ordinary speech; no extra words.'}),
 'shotdown':('自身被击坠',"Damn it! I'm going down!","Damn it! I can't hold her steady!",3.2,{
  'A':'A violent sudden impact in the cockpit. Explosive angry frustrated first exclamation, short breath, then rapid strained urgent words as the craft falls. Fight against the loss of control, not a calm status report. No extra words.',
  'B':'High-intensity Japanese mecha anime English dub: the brave young hero is hit hard. An explosive raw shout of furious disbelief, a tiny broken breath, then desperate forceful strained falling delivery as he loses control. Still intelligible, no cartoon voice, no extra words.'})
}
torch.set_num_threads(4); torch.set_num_interop_threads(1)
def load(m,rev): return Qwen3TTSModel.from_pretrained(snapshot_download(m,revision=rev),device_map='cpu',dtype=torch.float32,attn_implementation='sdpa')
def valid(w,sr,lo,hi): return np.isfinite(w).all() and np.max(np.abs(w))>.01 and lo<len(w)/sr<hi
filters={'clean':'highpass=f=70,loudnorm=I=-18:TP=-2:LRA=7','radio':'highpass=f=300,lowpass=f=3400,acompressor=threshold=0.12:ratio=3,loudnorm=I=-18:TP=-2:LRA=7'}
rows=[]; hashes={}; references={}
with tempfile.TemporaryDirectory() as tmp:
    tmp=pathlib.Path(tmp)
    design=load(cast['model'],cast['model_revision'])
    for scene,(label,text,reference_text,limit,styles) in directions.items():
        for style,direction in styles.items():
            key=f'pilot.{scene}-{style.lower()}'
            torch.manual_seed(20261215+(0 if scene=='takedown' else 100)+(0 if style=='A' else 10))
            # Same original B casting description; only prosody reference is redesigned.
            instruction=identity.replace('never cartoonish or shouting by default','never cartoonish')+' Performance: '+direction
            with torch.inference_mode():
                ws,sr=design.generate_voice_design(text=reference_text,language='English',instruct=instruction,max_new_tokens=256)
            w=np.asarray(ws[0],dtype=np.float32).reshape(-1)
            assert valid(w,sr,.6,9),key
            p=tmp/(key+'-reference.wav');sf.write(p,w,sr,subtype='PCM_16')
            references[key]=dict(path=p,text=reference_text,sha256=digest(p),seconds=round(len(w)/sr,3))
            print('Directed reference',key,references[key]['seconds'],flush=True)
    del design; gc.collect()
    model=load(base['model'],base['model_revision'])
    master=model.create_voice_clone_prompt(ref_audio=ref['path'],ref_text=ref['text'],x_vector_only_mode=False)[0]
    for scene,(label,text,reference_text,limit,styles) in directions.items():
        for style,direction in styles.items():
            key=f'pilot.{scene}-{style.lower()}'; meta=references[key]
            emotional=model.create_voice_clone_prompt(ref_audio=str(meta['path']),ref_text=meta['text'],x_vector_only_mode=False)[0]
            # Preserve original B speaker embedding exactly, use only the expressive acoustic
            # tokens and matching transcript from the directed reference.
            prompt=dataclasses.replace(emotional,ref_spk_embedding=master.ref_spk_embedding)
            assert torch.equal(prompt.ref_spk_embedding,master.ref_spk_embedding)
            wav=tmp/'cue.wav'; files={}; encoded={}
            for trial in range(5):
                torch.manual_seed(20261220+trial+(0 if scene=='takedown' else 100)+(0 if style=='A' else 10))
                with torch.inference_mode():
                    ws,sr=model.generate_voice_clone(text=text,language='English',voice_clone_prompt=[prompt],max_new_tokens=256)
                w=np.asarray(ws[0],dtype=np.float32).reshape(-1)
                if not valid(w,sr,.35,limit):continue
                sf.write(wav,w,sr)
                for mode,filt in filters.items():
                    p=ROOT/f'{key}-{mode}.mp3'
                    subprocess.run(['ffmpeg','-v','error','-y','-i',str(wav),'-af',filt,'-ar','24000','-ac','1','-b:a','64k',str(p)],check=True)
                    files[mode]='p01-r5/'+p.name; encoded[mode]=round(duration(p),3)
                if all(0<d<=limit for d in encoded.values()):break
            else:raise RuntimeError('duration budget: '+key)
            # Speaker similarity is diagnostic, not a substitute for listening.
            generated=model.create_voice_clone_prompt(ref_audio=str(wav),ref_text=text,x_vector_only_mode=True)[0]
            similarity=float(torch.nn.functional.cosine_similarity(generated.ref_spk_embedding.flatten().float(),master.ref_spk_embedding.flatten().float(),dim=0))
            for f in files.values():
                p=LAB/f
                subprocess.run(['ffmpeg','-v','error','-i',str(p),'-f','null','-'],check=True)
                hashes[p.name]=digest(p)
            row=dict(id=key,role='pilot',voice=style,voiceLabel=('A · 战斗激情' if style=='A' else 'B · 日式机甲动画感'),scene=scene,sceneLabel=label,style=style,text=text,direction=direction,identity='Original Pilot B speaker embedding + directed expressive reference tokens; experimental, listening required',seconds=round(len(w)/sr,3),encoded_seconds=encoded,maxSeconds=limit,files=files,speaker_similarity=round(similarity,4),attempts=trial+1,reference_text=meta['text'],reference_sha256=meta['sha256'])
            rows.append(row); print(json.dumps(row,ensure_ascii=False),flush=True)
assert len(rows)==4 and len(hashes)==8
assert len(set(hashes.values()))==8
manifest=dict(revision='P01-R5',status='Voice Lab audition only; R4 runtime stays unchanged',model=base['model'],model_revision=base['model_revision'],design_model=cast['model'],design_revision=cast['model_revision'],original_pilot_reference=ref,sha256=hashes,reference_hashes={k:v['sha256'] for k,v in references.items()})
(ROOT/'report.json').write_text(json.dumps(rows,indent=2,ensure_ascii=False))
(ROOT/'manifest.json').write_text(json.dumps(manifest,indent=2,ensure_ascii=False))
(ROOT/'LICENSE-NOTES.txt').write_text('Qwen3-TTS Apache-2.0. Original synthetic Skyfront Pilot B, no third-party voice source. Experimental acting only.')
(ROOT/'index.html').write_text('<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>P01-R5</title><a href="../?version=P01-R5">Voice Lab P01-R5 · 情绪演绎</a></html>')
catalog=read(LAB/'catalog.json')
catalog['versions']=[v for v in catalog['versions'] if v['id']!='P01-R5']+[dict(id='P01-R5',label='男主 · 情绪演绎实验',run=int(os.environ['GITHUB_RUN_ID']),archive='p01-r5/',report='p01-r5/report.json',items=rows)]
catalog['latest']='P01-R5'
(LAB/'catalog.json').write_text(json.dumps(catalog,indent=2,ensure_ascii=False))
print('PASS four distinct acting candidates, eight decoded MP3s; R4 untouched',flush=True)
