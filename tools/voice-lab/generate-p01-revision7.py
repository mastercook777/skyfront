"""P01-R7: audition only. Use original B embedding with directed prosody prompts."""
import dataclasses,gc,hashlib,json,os,pathlib,subprocess,tempfile
import numpy as np
import parselmouth
import time
import soundfile as sf
import torch
from huggingface_hub import snapshot_download
from qwen_tts import Qwen3TTSModel
LAB=pathlib.Path('public/voice-lab'); ROOT=LAB/'p01-r7'; ROOT.mkdir(parents=True,exist_ok=True)
def digest(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def read(p): return json.loads(p.read_text())
def duration(p): return float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','default=noprint_wrappers=1:nokey=1',str(p)],text=True))
base=read(LAB/'p01/manifest.json'); cast=read(LAB/'r04/manifest.json'); ref=base['references']['operator']
assert digest(pathlib.Path(ref['path']))==ref['sha256']
identity="Native General American English speaking woman in her mid twenties. Bright mid to upper-middle register, youthful but adult, clear lively warm timbre, articulate natural American rhotic vowels, expressive professional English-language sci-fi animation voice actor. Friendly, courageous and emotionally present, not squeaky, not exaggerated, no non-native accent. Preserve the original Skyfront Operator B identity."
directions={
 'launch-a':("A · 坚定放行","Vanguard, cleared for launch.","All systems ready. Vanguard, cleared for launch.",2.5,{
  'A':"A capable carrier operator authorizes the hero aircraft amid a repeating launch alarm. Clear, forward, focused projection, brisk and firmly confident, a small lift in energy on CLEARED, decisive downbeat on LAUNCH. Natural animated military sci-fi dialogue, emotionally engaged but not a shout, no long pause, no extra words."}),
 'launch-b':("B · 战时指令","Vanguard, cleared for launch.","Stand by. Vanguard, cleared for launch.",2.5,{
  'B':"Urgent operational launch clearance, eyes on instruments, controlled tension and authority. Compact phrasing, sharply articulated callsign, strong clean stress on LAUNCH, firm falling finish. Project through the alarm with intent rather than pitch elevation. No screaming, no robotic announcement, no added words."}),
 'launch-c':("C · 信任与期待","Vanguard, cleared for launch.","You're ready. Vanguard, cleared for launch.",2.5,{
  'C':"A trusted operator sends her ace into battle. Warm confident recognition of the callsign, a quick natural breath, purposeful clear authorization with an energized but grounded ending. Subtle personal encouragement inside a professional command, not sentimental, not sing-song, no drawn-out vowels or extra words."})
}
def pitch_stats(w,sr):
    f=parselmouth.Sound(w,sampling_frequency=sr).to_pitch(time_step=.01,pitch_floor=120,pitch_ceiling=650).selected_array['frequency']
    f=f[f>0]
    return (float(np.median(f)),float(np.percentile(f,90))) if len(f)>=5 else (None,None)
master_w,master_sr=sf.read(ref['path'])
master_pitch=pitch_stats(np.asarray(master_w).reshape(-1),master_sr)
assert master_pitch[0] is not None
print('Original Operator B F0 median/p90',master_pitch,flush=True)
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
            key=f'op.{scene}'
            torch.manual_seed(20261225+list(directions).index(scene)*100)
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
            key=f'op.{scene}'; meta=references[key]
            emotional=model.create_voice_clone_prompt(ref_audio=str(meta['path']),ref_text=meta['text'],x_vector_only_mode=False)[0]
            # Preserve original B speaker embedding exactly, use only the expressive acoustic
            # tokens and matching transcript from the directed reference.
            prompt=dataclasses.replace(emotional,ref_spk_embedding=master.ref_spk_embedding)
            assert torch.equal(prompt.ref_spk_embedding,master.ref_spk_embedding)
            wav=tmp/'cue.wav'; files={}; encoded={}
            started=time.monotonic(); candidates=[]
            for trial in range(3):
                torch.manual_seed(20261230+trial+list(directions).index(scene)*100)
                with torch.inference_mode():
                    ws,sr=model.generate_voice_clone(text=text,language='English',voice_clone_prompt=[prompt],max_new_tokens=256)
                w=np.asarray(ws[0],dtype=np.float32).reshape(-1)
                if not valid(w,sr,.65,limit-.06):continue
                sf.write(wav,w,sr)
                generated=model.create_voice_clone_prompt(ref_audio=str(wav),ref_text=text,x_vector_only_mode=True)[0]
                similarity=float(torch.nn.functional.cosine_similarity(generated.ref_spk_embedding.flatten().float(),master.ref_spk_embedding.flatten().float(),dim=0))
                pitch=pitch_stats(w,sr)
                # Prefer high identity similarity and adult-range F0, not the highest-pitched take.
                if pitch[0] is None: continue
                excess=max(0,pitch[0]/master_pitch[0]-1.12)+max(0,pitch[1]/master_pitch[1]-1.25)
                score=similarity-0.15*excess
                candidates.append((score,trial,w.copy(),sr,similarity,pitch))
                print('Candidate',key,trial,round(similarity,4),pitch,round(score,4),flush=True)
            if not candidates: raise RuntimeError('No valid candidate '+key)
            score,trial,w,sr,similarity,pitch=max(candidates,key=lambda x:x[0])
            sf.write(wav,w,sr)
            for mode,filt in filters.items():
                p=ROOT/f'{key}-{mode}.mp3'
                subprocess.run(['ffmpeg','-v','error','-y','-i',str(wav),'-af',filt,'-ar','24000','-ac','1','-b:a','64k',str(p)],check=True)
                files[mode]='p01-r7/'+p.name; encoded[mode]=round(duration(p),3)
            assert all(0<d<=limit for d in encoded.values()),key
            for f in files.values():
                p=LAB/f
                subprocess.run(['ffmpeg','-v','error','-i',str(p),'-f','null','-'],check=True)
                hashes[p.name]=digest(p)
            row=dict(id=key,role='operator',voice=style,voiceLabel=label,scene='launch',sceneLabel='出击许可',style='出击许可 · '+label,text=text,direction=direction,identity='Original Operator B speaker embedding + directed expressive reference tokens; experimental, listening required',seconds=round(len(w)/sr,3),encoded_seconds=encoded,maxSeconds=limit,files=files,speaker_similarity=round(similarity,4),attempts=len(candidates),selected_seed_index=trial,wall=round(time.monotonic()-started,2),pitch_median_hz=round(pitch[0],1),pitch_p90_hz=round(pitch[1],1),reference_text=meta['text'],reference_sha256=meta['sha256'])
            rows.append(row); print(json.dumps(row,ensure_ascii=False),flush=True)
assert len(rows)==3 and len(hashes)==6
assert len(set(hashes.values()))==6
manifest=dict(revision='P01-R7',status='Voice Lab audition only; R4 runtime stays unchanged',model=base['model'],model_revision=base['model_revision'],design_model=cast['model'],design_revision=cast['model_revision'],original_operator_reference=ref,original_pitch_median_hz=master_pitch[0],original_pitch_p90_hz=master_pitch[1],comparison_reference='p01-r4/op.launch-radio.mp3 (retained unchanged)',sha256=hashes,reference_hashes={k:v['sha256'] for k,v in references.items()})
(ROOT/'report.json').write_text(json.dumps(rows,indent=2,ensure_ascii=False))
(ROOT/'manifest.json').write_text(json.dumps(manifest,indent=2,ensure_ascii=False))
(ROOT/'LICENSE-NOTES.txt').write_text('Qwen3-TTS Apache-2.0. Original synthetic Skyfront Operator B, no third-party voice source. Experimental acting only.')
(ROOT/'index.html').write_text('<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>P01-R7</title><a href="../?version=P01-R7">Voice Lab P01-R7 · 女主出击许可</a></html>')
catalog=read(LAB/'catalog.json')
catalog['versions']=[v for v in catalog['versions'] if v['id']!='P01-R7']+[dict(id='P01-R7',label='女主 · 出击许可三版',run=int(os.environ['GITHUB_RUN_ID']),archive='p01-r7/',report='p01-r7/report.json',items=rows)]
catalog['latest']='P01-R7'
(LAB/'catalog.json').write_text(json.dumps(catalog,indent=2,ensure_ascii=False))
print('PASS same clearance line in three distinct performances, six decoded MP3s; R4 untouched',flush=True)
