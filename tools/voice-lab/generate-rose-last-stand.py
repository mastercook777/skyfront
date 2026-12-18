"""Rose Last Stand audition. Fixed P02-R2 master + approved P02-R7 acoustic guide.
Do not promote these takes without creative acceptance."""
import dataclasses, hashlib, json, os, pathlib, subprocess, tempfile, time
import numpy as np
import soundfile as sf
import torch
from huggingface_hub import snapshot_download
from qwen_tts import Qwen3TTSModel

BATCH = json.loads(pathlib.Path('tools/voice-lab/draft-request.json').read_text())['batch']
assert BATCH == 'P02-R8-LAST-STAND'
LAB = pathlib.Path('public/voice-lab')
ROOT = LAB / BATCH.lower()
ROOT.mkdir(exist_ok=False)
BANK = pathlib.Path('public/voice-review/p02-r7')
MODEL = 'Qwen/Qwen3-TTS-12Hz-1.7B-Base'
REVISION = 'fd4b254389122332181a7c3db7f27e918eec64e3'
MASTER = pathlib.Path('tools/voice-lab/references/p02/op.hq.critical.original.b3.wav')
MASTER_ID = 'P02-R2/op.hq.critical.original.b3'
MASTER_HASH = 'c93d69a8a90c66462c323026cdac6154d69f6837ad52dca25995be228f479202'
def digest(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def write(p,x): p.write_text(json.dumps(x,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
assert digest(MASTER)==MASTER_HASH
tracks={r['runtimeId']:r for r in json.loads((BANK/'playlist.json').read_text())['tracks']}
guides={
 'hq':('op.hq.attack.original','Our HQ is under attack.'),
 'urgent':('op.hq.attack.alt','Enemy forces are hitting our HQ!'),
 'launch':('op.launch',"Vanguard! You're cleared for launch!"),
 'critical':('op.hq.critical.original','HQ critical! We need you back.'),
}
scripts=[
 ('rally','A','镇定集结','hq','All units, regroup at HQ! Prepare for a counterattack!',7),
 ('rally','B','紧急集结','urgent','All units, regroup at HQ! Prepare for a counterattack!',7),
 ('charge','A','坚定反击','launch','Counterattack! Now!',3.5),
 ('charge','B','紧迫反击','critical','Counterattack! Now!',3.5),
]
filters={'clean':'highpass=f=70,loudnorm=I=-18:TP=-2:LRA=7',
 'radio':'highpass=f=300,lowpass=f=3400,acompressor=threshold=0.12:ratio=3,loudnorm=I=-18:TP=-2:LRA=7'}
for key,(runtime_id,_) in guides.items():
    f=tracks[runtime_id]['files']['clean']
    assert digest(BANK/f['path'])==f['sha256'],key
torch.set_num_threads(4)
torch.set_num_interop_threads(1)
model=Qwen3TTSModel.from_pretrained(snapshot_download(MODEL,revision=REVISION),device_map='cpu',dtype=torch.float32,attn_implementation='sdpa')
master=model.create_voice_clone_prompt(ref_audio=str(MASTER),ref_text='HQ critical! We need you back.',x_vector_only_mode=True)[0]
rows, hashes, provenance = [], {}, {}
with tempfile.TemporaryDirectory(prefix='rose-last-stand-') as tmp:
    temp=pathlib.Path(tmp)
    prompts={}
    for key,(runtime_id,transcript) in guides.items():
        track=tracks[runtime_id]
        f=track['files']['clean']
        wav=temp/(key+'.wav')
        subprocess.run(['ffmpeg','-v','error','-y','-i',str(BANK/f['path']),'-ar','24000','-ac','1',str(wav)],check=True)
        guide=model.create_voice_clone_prompt(ref_audio=str(wav),ref_text=transcript,x_vector_only_mode=False)[0]
        prompts[key]=dataclasses.replace(guide,ref_spk_embedding=master.ref_spk_embedding)
        assert torch.equal(prompts[key].ref_spk_embedding,master.ref_spk_embedding)
        provenance[key]=dict(runtimeId=runtime_id,source_take=track['take'],sha256=f['sha256'],text=transcript)
    for i,(name,letter,label,key,line,limit) in enumerate(scripts):
        uid='op.'+name+'.r8'+letter.lower()
        candidates=[]
        for trial in range(3):
            seed=261218389+i*10+trial
            torch.manual_seed(seed)
            with torch.inference_mode():
                waves,sr=model.generate_voice_clone(text=line,language='English',voice_clone_prompt=[prompts[key]],max_new_tokens=185 if name=='rally' else 96)
            x=np.asarray(waves[0],dtype=np.float32).reshape(-1)
            if not len(x) or not np.isfinite(x).all() or np.max(np.abs(x))<.01:continue
            active=np.flatnonzero(np.abs(x)>np.max(np.abs(x))*.003)
            x=x[max(0,active[0]-int(.06*sr)):active[-1]+int(.095*sr)+1]
            seconds=len(x)/sr
            if not (1<=seconds<=limit-.10):continue
            wav=temp/'test.wav'
            sf.write(wav,x,sr,subtype='PCM_16')
            sp=model.create_voice_clone_prompt(ref_audio=str(wav),ref_text=line,x_vector_only_mode=True)[0]
            sim=float(torch.nn.functional.cosine_similarity(sp.ref_spk_embedding.flatten().float(),master.ref_spk_embedding.flatten().float(),dim=0))
            candidates.append((sim,seed,x,sr,seconds))
            if sim>=.95:break
        assert candidates,(uid,'no valid take')
        sim,seed,x,sr,seconds=max(candidates,key=lambda c:c[0])
        wav=temp/(uid+'.wav')
        sf.write(wav,x,sr,subtype='PCM_16')
        files,encoded={},{}
        for mode,filt in filters.items():
            dst=ROOT/(uid+'-'+mode+'.mp3')
            subprocess.run(['ffmpeg','-v','error','-y','-i',str(wav),'-af',filt,'-ar','24000','-ac','1','-b:a','64k',str(dst)],check=True)
            rel=dst.relative_to(LAB).as_posix()
            files[mode]=rel; hashes[rel]=digest(dst)
            encoded[mode]=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',str(dst)]))
            assert 0<encoded[mode]<=limit,(uid,encoded)
        rows.append(dict(id=uid,runtimeId='op.'+name,eventId='op.'+name,role='operator',voice=letter,voiceLabel=letter,scene='op.'+name,sceneLabel='Last Stand',phase='battle',style=label,label=label,text=line,synthesisText=line,files=files,maxSeconds=limit,encoded_seconds=encoded,seconds=round(seconds,3),identity=MASTER_ID,reference_id=MASTER_ID,guide=key,guide_take=provenance[key]['source_take'],seed=seed,speaker_similarity=round(sim,4),wav_sha256=digest(wav),source_revision=BATCH.lower(),trials=[dict(seed=c[1],similarity=round(c[0],4),seconds=round(c[4],3)) for c in candidates]))
        print(uid,encoded,'speaker similarity',sim,flush=True)
assert len(rows)==4 and len(hashes)==8
write(ROOT/'report.json',rows)
write(ROOT/'manifest.json',dict(revision=BATCH,model=MODEL,model_revision=REVISION,status='audition only',reference_id=MASTER_ID,reference_sha256=MASTER_HASH,guide_bank='P02-R7',guides=provenance,filters=filters,sha256=hashes))
write(ROOT/'review.json',dict(batch=BATCH,decisions={r['id']:dict(status='pending',issues=[],note='待制作人试听确认。') for r in rows}))
catalog=json.loads((LAB/'catalog.json').read_text())
assert not any(v['id']==BATCH for v in catalog['versions'])
catalog['versions'].append(dict(id=BATCH,label='Rose · Last Stand 声线修正',run=int(os.environ['GITHUB_RUN_ID']),report=BATCH.lower()+'/report.json',review=BATCH.lower()+'/review.json',items=rows))
catalog['latest']=BATCH
write(LAB/'catalog.json',catalog)
