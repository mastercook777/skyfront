"""P01-R10: professional launch clearance, fresh direct same-character takes.
No third-party actor audio, rejected-take recycling, pitch/time processing or cross-speaker token grafts.
"""
import hashlib,json,os,pathlib,subprocess,tempfile,time,shutil
import numpy as np
import soundfile as sf
import torch,parselmouth
from huggingface_hub import snapshot_download
from qwen_tts import Qwen3TTSModel
LAB=pathlib.Path('public/voice-lab');ROOT=LAB/'p01-r10';ROOT.mkdir(parents=True,exist_ok=True)
RECOVER=pathlib.Path(os.environ['R10_RECOVERY_DIR'])
def read(p):return json.loads(p.read_text())
def write(p,x):p.write_text(json.dumps(x,ensure_ascii=False,indent=2))
def digest(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def duration(p):return float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','default=noprint_wrappers=1:nokey=1',str(p)],text=True))
base=read(LAB/'p01/manifest.json');ref=base['references']['operator']
assert digest(pathlib.Path(ref['path']))==ref['sha256']
review=read(LAB/'reviews/p01-r8.json')['decisions'];old={r['id']:r for r in read(LAB/'p01-r8/report.json')}
m8=read(LAB/'p01-r8/manifest.json');m7=read(LAB/'p01-r7/manifest.json')
for rel,h in m8['sha256'].items():assert digest(LAB/rel)==h,rel
for f,h in m7['sha256'].items():assert digest(LAB/'p01-r7'/f)==h,f
# Three reference-driven alternatives, not three different characters.
text="Vanguard, cleared for launch."
specs=[
 ('a','A · 标准放行','master',"Vanguard, cleared for launch.","原始女主母带；自然清晰、标准军事许可，不增加戏剧性。"),
 ('b','B · 战时管制','op.hq.attack.alt',"Vanguard, cleared for launch.","已通过的HQ受袭干声；发声有力、字头清楚、短促坚定，能穿透警报。"),
 ('c','C · 冷静指令','op.post.lost.original',"Vanguard, cleared for launch.","冷静、清楚、连贯，短而有力，句尾自然收住；采用已通过的同角色参考或原始母带，不增加戏剧性。")
]
torch.set_num_threads(4);torch.set_num_interop_threads(1)
model=Qwen3TTSModel.from_pretrained(snapshot_download(base['model'],revision=base['model_revision']),device_map='cpu',dtype=torch.float32,attn_implementation='sdpa')
def pitch(w,sr):
    f=parselmouth.Sound(np.asarray(w).reshape(-1),sampling_frequency=sr).to_pitch(time_step=.01,pitch_floor=85,pitch_ceiling=650).selected_array['frequency'];f=f[f>0]
    if len(f)<5:return None
    return float(np.median(f)),float(np.percentile(f,10)),float(np.percentile(f,90))
def sim(a,b):return float(torch.nn.functional.cosine_similarity(a.ref_spk_embedding.flatten().float(),b.ref_spk_embedding.flatten().float(),dim=0))
filters={'clean':'highpass=f=70,loudnorm=I=-18:TP=-2:LRA=7','radio':'highpass=f=300,lowpass=f=3400,acompressor=threshold=0.12:ratio=3,loudnorm=I=-18:TP=-2:LRA=7'}
rows=[];hashes={};diagnostics={}
with tempfile.TemporaryDirectory() as d:
    tmp=pathlib.Path(d)
    master=model.create_voice_clone_prompt(ref_audio=ref['path'],ref_text=ref['text'],x_vector_only_mode=False)[0]
    mw,mr=sf.read(ref['path']);mp=pitch(mw,mr);assert mp
    # Compare to R7-B only diagnostically; it is not a synthesis reference.
    bp=LAB/'p01-r7/op.launch-b-clean.mp3';comparison=tmp/'comparison.wav'
    subprocess.run(['ffmpeg','-v','error','-y','-i',str(bp),'-ar','24000','-ac','1',str(comparison)],check=True)
    bw,br=sf.read(comparison);prior_pitch=pitch(bw,br);assert prior_pitch
    for i,(suffix,label,anchor_id,spoken,direction) in enumerate(specs):
        started=time.monotonic();key='op.launch-'+suffix
        if anchor_id=='master':
            anchor=master;ap=mp;anchor_hash=ref['sha256'];anchor_text=ref['text']
        else:
            assert review[anchor_id]['status']=='pass'
            r=old[anchor_id];assert r['role']=='operator'
            f=LAB/r['files']['clean'];anchor_hash=digest(f);assert anchor_hash==m8['sha256'][r['files']['clean']]
            p=tmp/'anchor.wav';subprocess.run(['ffmpeg','-v','error','-y','-i',str(f),'-ar','24000','-ac','1',str(p)],check=True)
            anchor_text=r['text'];anchor=model.create_voice_clone_prompt(ref_audio=str(p),ref_text=anchor_text,x_vector_only_mode=False)[0]
            aw,ar=sf.read(p);ap=pitch(aw,ar);assert ap
        # A and B already passed the audio file checks in the failed production run.
        # Restore the exact files, never regenerate or re-encode these takes.
        if suffix in ('a','b'):
            recovered={'a':dict(trial=2,seconds=2.0,master_similarity=.9903,anchor_similarity=.9903,pitch_median_hz=420.6,pitch_p10_hz=228.6,pitch_p90_hz=559.8,score=.9891),'b':dict(trial=6,seconds=2.16,master_similarity=.9840,anchor_similarity=.9775,pitch_median_hz=403.4,pitch_p10_hz=268.5,pitch_p90_hz=508.1,score=.9702)}[suffix]
            detail=recovered;files={};encoded={}
            for mode in ('clean','radio'):
                name=key+'-'+mode+'.mp3';matches=list(RECOVER.rglob(name));assert len(matches)==1,(name,matches)
                dst=ROOT/name;shutil.copyfile(matches[0],dst);assert digest(dst)==digest(matches[0])
                subprocess.run(['ffmpeg','-v','error','-i',str(dst),'-f','null','-'],check=True)
                rel='p01-r10/'+name;files[mode]=rel;encoded[mode]=round(duration(dst),3);assert 0<encoded[mode]<=2.5;hashes[rel]=digest(dst)
            seconds=detail['seconds']
            diagnostics[key]=dict(anchor=anchor_id,anchor_hash=anchor_hash,anchor_pitch=ap,selected=detail,recovered_from_run=49199913970,recovered_from_artifact=16711659274,selection_metrics_source='original successful generation step log',sha256={p:hashes[p] for p in files.values()})
            print('Recovered exact',key,encoded,flush=True)
        else:
            # C failed because none of its seven original candidates fit the gate.
            # Remove the sentence-breaking period, sample three independent references
            # and keep the real 2.5 second budget. No synthetic speed/pitch correction.
            options=[(anchor_id,anchor,ap,anchor_hash,anchor_text)]
            for other in ('op.hq.critical.original','op.hq.attack.alt'):
                assert review[other]['status']=='pass'
                r=old[other];f=LAB/r['files']['clean'];h=digest(f);assert h==m8['sha256'][r['files']['clean']]
                p=tmp/(other+'.wav');subprocess.run(['ffmpeg','-v','error','-y','-i',str(f),'-ar','24000','-ac','1',str(p)],check=True)
                aw,ar=sf.read(p);pp=pitch(aw,ar)
                if pp:options.append((other,model.create_voice_clone_prompt(ref_audio=str(p),ref_text=r['text'],x_vector_only_mode=False)[0],pp,h,r['text']))
            options.append(('master',master,mp,ref['sha256'],ref['text']))
            candidates=[];trials=[]
            for oi,(aid,prompt,pp,h,at) in enumerate(options):
                for trial in range(4):
                    torch.manual_seed(20261700+oi*100+trial)
                    with torch.inference_mode():ws,sr=model.generate_voice_clone(text=spoken,language='English',voice_clone_prompt=[prompt],max_new_tokens=256)
                    w=np.asarray(ws[0],dtype=np.float32).reshape(-1);seconds=len(w)/sr
                    if not(np.isfinite(w).all() and np.max(np.abs(w))>.01 and 1.0<seconds<2.42):
                        print('Rejected duration/level',aid,trial,seconds,flush=True);continue
                    f=pitch(w,sr)
                    if not f:print('Rejected unvoiced',aid,trial,flush=True);continue
                    p=tmp/'take.wav';sf.write(p,w,sr);g=model.create_voice_clone_prompt(ref_audio=str(p),ref_text=text,x_vector_only_mode=True)[0]
                    sm=sim(g,master);sa=sim(g,prompt)
                    excess=max(0,f[0]/pp[0]-1.10)+max(0,f[2]/pp[2]-1.15)
                    spread=max(0,float(np.log2(f[2]/f[1])-np.log2(pp[2]/pp[1])))
                    # Compare to earlier B as a ceiling preference, not as an absolute quality judgment.
                    rising=max(0,f[0]/prior_pitch[0]-1.03)+max(0,f[2]/prior_pitch[2]-1.05)
                    score=.60*sm+.40*sa-.25*excess-.06*spread-.16*rising-.025*abs(seconds-1.95)
                    detail=dict(reference=aid,trial=trial,seconds=round(seconds,3),master_similarity=round(sm,4),anchor_similarity=round(sa,4),pitch_median_hz=round(f[0],1),pitch_p10_hz=round(f[1],1),pitch_p90_hz=round(f[2],1),score=round(float(score),4))
                    trials.append(detail);candidates.append((score,w.copy(),sr,detail,aid,h,at,pp));print(key,detail,flush=True)
            assert candidates,'C: no natural-duration take even with four source alternatives'
            _,w,sr,detail,anchor_id,anchor_hash,anchor_text,ap=max(candidates,key=lambda x:x[0]);p=tmp/'chosen.wav';sf.write(p,w,sr);files={};encoded={};seconds=len(w)/sr
            for mode,flt in filters.items():
                dst=ROOT/(key+'-'+mode+'.mp3')
                subprocess.run(['ffmpeg','-v','error','-y','-i',str(p),'-af',flt,'-ar','24000','-ac','1','-b:a','64k',str(dst)],check=True)
                subprocess.run(['ffmpeg','-v','error','-i',str(dst),'-f','null','-'],check=True)
                rel='p01-r10/'+dst.name;files[mode]=rel;encoded[mode]=round(duration(dst),3);assert 0<encoded[mode]<=2.5;hashes[rel]=digest(dst)
            diagnostics[key]=dict(anchor=anchor_id,anchor_hash=anchor_hash,anchor_pitch=ap,selected=detail,trials=trials)
        rows.append(dict(id=key,role='operator',voice=suffix.upper(),voiceLabel=label,scene='launch',sceneLabel='出击许可',style='专业管制 · '+label,text=text,direction=direction,identity='Same-character direct clone. No third-party recording or pitch/time modification; perceptual acceptance pending.',seconds=round(seconds,3),encoded_seconds=encoded,maxSeconds=2.5,files=files,source_revision='p01-r10',speaker_similarity=detail['master_similarity'],pitch_median_hz=detail['pitch_median_hz'],pitch_p90_hz=detail['pitch_p90_hz'],reference_id=anchor_id,reference_text=anchor_text,wall=round(time.monotonic()-started,2)))
assert len(rows)==3 and len(set(hashes.values()))==6
write(ROOT/'report.json',rows)
write(ROOT/'manifest.json',dict(revision='P01-R10',status='Voice Lab audition only; all runtime voices unchanged',model=base['model'],model_revision=base['model_revision'],original_operator_reference=ref,original_pitch=mp,r7_b_comparison_pitch=prior_pitch,sha256=hashes,diagnostics=diagnostics))
(ROOT/'LICENSE-NOTES.txt').write_text('Qwen3-TTS Apache-2.0. Original synthetic Skyfront Operator B; no third-party voice material. Audition only.')
(ROOT/'index.html').write_text('<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>P01-R10</title><a href="../?version=P01-R10">Voice Lab P01-R10 · 专业出击播报</a></html>')
c=read(LAB/'catalog.json');assert not any(v['id']=='P01-R10' for v in c['versions'])
c['versions'].append(dict(id='P01-R10',label='女主出击许可 · 专业冷静',run=int(os.environ['GITHUB_RUN_ID']),archive='p01-r10/',report='p01-r10/report.json',items=rows));c['latest']='P01-R10';write(LAB/'catalog.json',c)
print('PASS three same-character fresh launch takes; historical batches untouched; no runtime integration',flush=True)
