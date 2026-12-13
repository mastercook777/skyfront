"""P01-R6: audition only. Use original B embedding with directed prosody prompts."""
import dataclasses,gc,hashlib,json,os,pathlib,subprocess,tempfile
import numpy as np
import parselmouth
import time
import soundfile as sf
import torch
from huggingface_hub import snapshot_download
from qwen_tts import Qwen3TTSModel
LAB=pathlib.Path('public/voice-lab'); ROOT=LAB/'p01-r6'; ROOT.mkdir(parents=True,exist_ok=True)
def digest(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def read(p): return json.loads(p.read_text())
def duration(p): return float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','default=noprint_wrappers=1:nokey=1',str(p)],text=True))
base=read(LAB/'p01/manifest.json'); cast=read(LAB/'r06/manifest.json'); ref=base['references']['pilot']
assert digest(pathlib.Path(ref['path']))==ref['sha256']
identity="Native General American English speaking adult man in his mid twenties. Same energetic, youthful but unmistakably adult Pilot B identity. Grounded middle register, mature resonant chest voice, clear natural American diction. Keep age, vocal weight and register stable. Never a childlike or high squeaky voice. Express confidence through stress, breath, vocal energy and rhythm rather than pitch elevation."
directions={
 'how-that':("A · How's that?!","How's that?!","That was a tough fight. How's that?!",2.5,{
  'A':'Just defeated a formidable rival ace after a hard fight. A sudden satisfied, confident challenge, with a firm accented HOW and decisive THAT, grounded adult resonance and a slight grin. Strong and energetic, not a squeal or a high rising question. No extra words.'}),
 'not-this-time':('B · Not this time!',"Not this time!","You almost had me. Not this time!",2.5,{
  'B':'After a close duel against an equally skilled rival ace, a triumphant release of determination. Punch NOT, then drive THIS TIME with firm adult vocal weight and a decisive fall. Energetic and defiant, no smug contempt, no high pitch, no extra words.'}),
 'now-fight':("C · Now that's a fight!","Now that's a fight!","That was close! Now that's a fight!",3.0,{
  'C':'A hard-fought victory against a respected rival ace. Catch the breath and release the tension in a forceful, delighted, confident reaction. Stress NOW and FIGHT, strong adult chest resonance, genuine satisfaction and admiration, energetic Japanese mecha dub but not childish or overly shrill. No extra words.'})
}
def pitch_stats(w,sr):
    f=parselmouth.Sound(w,sampling_frequency=sr).to_pitch(time_step=.01,pitch_floor=65,pitch_ceiling=500).selected_array['frequency']
    f=f[f>0]
    return (float(np.median(f)),float(np.percentile(f,90))) if len(f)>=5 else (None,None)
master_w,master_sr=sf.read(ref['path'])
master_pitch=pitch_stats(np.asarray(master_w).reshape(-1),master_sr)
assert master_pitch[0] is not None
print('Original Pilot B F0 median/p90',master_pitch,flush=True)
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
            torch.manual_seed(20261215+list(directions).index(scene)*100)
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
            started=time.monotonic(); candidates=[]
            for trial in range(4):
                torch.manual_seed(20261220+trial+list(directions).index(scene)*100)
                with torch.inference_mode():
                    ws,sr=model.generate_voice_clone(text=text,language='English',voice_clone_prompt=[prompt],max_new_tokens=256)
                w=np.asarray(ws[0],dtype=np.float32).reshape(-1)
                if not valid(w,sr,.35,limit):continue
                sf.write(wav,w,sr)
                generated=model.create_voice_clone_prompt(ref_audio=str(wav),ref_text=text,x_vector_only_mode=True)[0]
                similarity=float(torch.nn.functional.cosine_similarity(generated.ref_spk_embedding.flatten().float(),master.ref_spk_embedding.flatten().float(),dim=0))
                pitch=pitch_stats(w,sr)
                # Prefer high identity similarity and adult-range F0, not the highest-pitched take.
                if pitch[0] is None: continue
                excess=max(0,pitch[0]/master_pitch[0]-1.12)+max(0,pitch[1]/master_pitch[1]-1.25)
                score=similarity-0.35*excess
                candidates.append((score,trial,w.copy(),sr,similarity,pitch))
                print('Candidate',key,trial,round(similarity,4),pitch,round(score,4),flush=True)
            if not candidates: raise RuntimeError('No valid candidate '+key)
            score,trial,w,sr,similarity,pitch=max(candidates,key=lambda x:x[0])
            sf.write(wav,w,sr)
            for mode,filt in filters.items():
                p=ROOT/f'{key}-{mode}.mp3'
                subprocess.run(['ffmpeg','-v','error','-y','-i',str(wav),'-af',filt,'-ar','24000','-ac','1','-b:a','64k',str(p)],check=True)
                files[mode]='p01-r6/'+p.name; encoded[mode]=round(duration(p),3)
            assert all(0<d<=limit for d in encoded.values()),key
            for f in files.values():
                p=LAB/f
                subprocess.run(['ffmpeg','-v','error','-i',str(p),'-f','null','-'],check=True)
                hashes[p.name]=digest(p)
            row=dict(id=key,role='pilot',voice=style,voiceLabel=label,scene=scene,sceneLabel=label,style='王牌对决 · 情绪演绎',text=text,direction=direction,identity='Original Pilot B speaker embedding + directed expressive reference tokens; experimental, listening required',seconds=round(len(w)/sr,3),encoded_seconds=encoded,maxSeconds=limit,files=files,speaker_similarity=round(similarity,4),attempts=len(candidates),selected_seed_index=trial,wall=round(time.monotonic()-started,2),pitch_median_hz=round(pitch[0],1),pitch_p90_hz=round(pitch[1],1),reference_text=meta['text'],reference_sha256=meta['sha256'])
            rows.append(row); print(json.dumps(row,ensure_ascii=False),flush=True)
assert len(rows)==3 and len(hashes)==6
assert len(set(hashes.values()))==6
manifest=dict(revision='P01-R6',status='Voice Lab audition only; R4 runtime stays unchanged',model=base['model'],model_revision=base['model_revision'],design_model=cast['model'],design_revision=cast['model_revision'],original_pilot_reference=ref,original_pitch_median_hz=master_pitch[0],original_pitch_p90_hz=master_pitch[1],approved_shotdown_reference='p01-r5/pilot.shotdown-b-radio.mp3 (retained unchanged)',sha256=hashes,reference_hashes={k:v['sha256'] for k,v in references.items()})
(ROOT/'report.json').write_text(json.dumps(rows,indent=2,ensure_ascii=False))
(ROOT/'manifest.json').write_text(json.dumps(manifest,indent=2,ensure_ascii=False))
(ROOT/'LICENSE-NOTES.txt').write_text('Qwen3-TTS Apache-2.0. Original synthetic Skyfront Pilot B, no third-party voice source. Experimental acting only.')
(ROOT/'index.html').write_text('<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>P01-R6</title><a href="../?version=P01-R6">Voice Lab P01-R6 · 王牌对决</a></html>')
catalog=read(LAB/'catalog.json')
catalog['versions']=[v for v in catalog['versions'] if v['id']!='P01-R6']+[dict(id='P01-R6',label='男主 · 王牌对决台词',run=int(os.environ['GITHUB_RUN_ID']),archive='p01-r6/',report='p01-r6/report.json',items=rows)]
catalog['latest']='P01-R6'
(LAB/'catalog.json').write_text(json.dumps(catalog,indent=2,ensure_ascii=False))
print('PASS three distinct lines, six decoded MP3s; R4 and accepted R5 shotdown B untouched',flush=True)
