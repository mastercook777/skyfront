"""R12: direct synthesis from the R10-C acting reference; three launch wordings.
No pitch/time edits, no third-party references, no game runtime modifications.
"""
import hashlib,json,os,pathlib,subprocess,tempfile,time
import numpy as np
import soundfile as sf
import torch,parselmouth
from huggingface_hub import snapshot_download
from qwen_tts import Qwen3TTSModel
LAB=pathlib.Path('public/voice-lab');ROOT=LAB/'p01-r12';ROOT.mkdir(parents=True,exist_ok=False)
def read(p):return json.loads(p.read_text())
def write(p,x):p.write_text(json.dumps(x,ensure_ascii=False,indent=2))
def digest(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def duration(p):return float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','default=noprint_wrappers=1:nokey=1',str(p)],text=True))
base=read(LAB/'p01/manifest.json');ref=base['references']['operator'];assert digest(pathlib.Path(ref['path']))==ref['sha256']
old=next(r for r in read(LAB/'p01-r10/report.json') if r['id']=='op.launch-c')
old_manifest=read(LAB/'p01-r10/manifest.json')
anchor_rel=old['files']['clean'];anchor_path=LAB/anchor_rel
assert digest(anchor_path)==old_manifest['sha256'][anchor_rel]=='ca8307ad4c64cb91f2d6727606eefc0b9ef06ee50a7eb989c876a687ad306b28'
specs=[
 ('a','A · 原台词 · 呼号停顿','Vanguard, cleared for launch.','Vanguard. Cleared for launch.','保留原台词，呼号之后自然短停，再清楚地给出许可。'),
 ('b','B · 自然交流 · you\'re',"Vanguard, you're cleared for launch.","Vanguard. You're cleared for launch.",'优先方向：呼号之后短停，you’re 自然带入，cleared 发音坚定，尾句利落。'),
 ('c','C · 正式授权 · you are','Vanguard, you are cleared for launch.','Vanguard. You are cleared for launch.','正式、成熟的舰载战斗管制员，呼号与指令分开，不拖长音，不增加戏剧感。')
]
torch.set_num_threads(4);torch.set_num_interop_threads(1)
model=Qwen3TTSModel.from_pretrained(snapshot_download(base['model'],revision=base['model_revision']),device_map='cpu',dtype=torch.float32,attn_implementation='sdpa')
def pitch(w,sr):
    f=parselmouth.Sound(np.asarray(w).reshape(-1),sampling_frequency=sr).to_pitch(time_step=.01,pitch_floor=85,pitch_ceiling=650).selected_array['frequency'];f=f[f>0]
    return (float(np.median(f)),float(np.percentile(f,90))) if len(f)>=5 else None
def sim(a,b):return float(torch.nn.functional.cosine_similarity(a.ref_spk_embedding.flatten().float(),b.ref_spk_embedding.flatten().float(),dim=0))
def pause_proxy(w,sr):
    # Approximate early internal low-energy gap after the callsign. This is not
    # forced alignment and does not certify the exact word boundary.
    n=max(1,int(sr*.01));v=np.sqrt(np.mean(w[:len(w)//n*n].reshape(-1,n)**2,axis=1))
    active=np.flatnonzero(v>max(.004,float(v.max())*.055))
    if len(active)<3:return 0.,None
    gaps=[]
    for a,b in zip(active[:-1],active[1:]):
        start=(a-active[0])*.01;length=(b-a-1)*.01
        if .27<=start<=.95 and length>=.06 and (active[-1]-b)*.01>.4:gaps.append((length,start))
    if not gaps:return 0.,None
    return max(gaps,key=lambda g:g[0])
filters={'clean':'highpass=f=70,loudnorm=I=-18:TP=-2:LRA=7','radio':'highpass=f=300,lowpass=f=3400,acompressor=threshold=0.12:ratio=3,loudnorm=I=-18:TP=-2:LRA=7'}
rows=[];hashes={};diagnostics={}
with tempfile.TemporaryDirectory() as d:
    tmp=pathlib.Path(d);apath=tmp/'anchor.wav'
    subprocess.run(['ffmpeg','-v','error','-y','-i',str(anchor_path),'-ar','24000','-ac','1',str(apath)],check=True)
    aw,ar=sf.read(apath);ap=pitch(aw,ar);assert ap
    anchor=model.create_voice_clone_prompt(ref_audio=str(apath),ref_text=old['text'],x_vector_only_mode=False)[0]
    master=model.create_voice_clone_prompt(ref_audio=ref['path'],ref_text=ref['text'],x_vector_only_mode=False)[0]
    for i,(suffix,label,text,spoken,direction) in enumerate(specs):
        key='op.launch-'+suffix;started=time.monotonic();candidates=[];trials=[]
        # Period is a synthesis prompt only, not a change to the displayed wording.
        # Fallback comma prompt preserves the exact words if the split phrasing is too long.
        for trial in range(12):
            prompt_text=spoken if trial<8 else text
            torch.manual_seed(20261800+i*100+trial)
            with torch.inference_mode():ws,sr=model.generate_voice_clone(text=prompt_text,language='English',voice_clone_prompt=[anchor],max_new_tokens=256)
            w=np.asarray(ws[0],dtype=np.float32).reshape(-1);seconds=len(w)/sr
            if not(np.isfinite(w).all() and np.max(np.abs(w))>.01 and 1.1<seconds<2.44):
                print('Rejected duration/level',key,trial,seconds,flush=True);continue
            f=pitch(w,sr)
            if not f:continue
            gap,start=pause_proxy(w,sr);p=tmp/'take.wav';sf.write(p,w,sr)
            g=model.create_voice_clone_prompt(ref_audio=str(p),ref_text=text,x_vector_only_mode=True)[0]
            sm=sim(g,master);sa=sim(g,anchor)
            excess=max(0,f[0]/ap[0]-1.10)+max(0,f[1]/ap[1]-1.15)
            # Prefer a short callsign-like gap, preserve the accepted C timbre and
            # avoid high F0. Actual stress, pause position and acting need human review.
            score=.35*sm+.65*sa-.18*excess-.18*abs(gap-.23)-.02*abs(seconds-2.22)
            detail=dict(trial=trial,spoken_prompt=prompt_text,seconds=round(seconds,3),early_gap_seconds=round(gap,3),early_gap_start_seconds=None if start is None else round(start,3),master_similarity=round(sm,4),anchor_similarity=round(sa,4),pitch_median_hz=round(f[0],1),pitch_p90_hz=round(f[1],1),score=round(float(score),4))
            trials.append(detail);candidates.append((score,w.copy(),sr,detail));print(key,detail,flush=True)
            # At least six fresh samples per wording; stop early only on multiple
            # plausible timing candidates. Keep the original 2.5s encoded ceiling.
            if trial>=5 and sum(.15<=x[3]['early_gap_seconds']<=.35 for x in candidates)>=2:break
        assert candidates,key+' no natural-duration take'
        _,w,sr,detail=max(candidates,key=lambda x:x[0]);p=tmp/'chosen.wav';sf.write(p,w,sr);files={};encoded={}
        for mode,flt in filters.items():
            dst=ROOT/(key+'-'+mode+'.mp3')
            subprocess.run(['ffmpeg','-v','error','-y','-i',str(p),'-af',flt,'-ar','24000','-ac','1','-b:a','64k',str(dst)],check=True)
            subprocess.run(['ffmpeg','-v','error','-i',str(dst),'-f','null','-'],check=True)
            rel='p01-r12/'+dst.name;files[mode]=rel;encoded[mode]=round(duration(dst),3);assert 0<encoded[mode]<=2.5;hashes[rel]=digest(dst)
        rows.append(dict(id=key,role='operator',voice=suffix.upper(),voiceLabel=label,scene='launch',sceneLabel='出击许可',style='呼号停顿 · '+label,text=text,direction=direction,identity='Direct R10-C same-character reference; no pitch or time processing; pause/stress require listening.',seconds=round(len(w)/sr,3),encoded_seconds=encoded,maxSeconds=2.5,files=files,source_revision='p01-r12',speaker_similarity=detail['master_similarity'],anchor_similarity=detail['anchor_similarity'],pitch_median_hz=detail['pitch_median_hz'],pitch_p90_hz=detail['pitch_p90_hz'],reference_id='P01-R10/op.launch-c',reference_text=old['text'],wall=round(time.monotonic()-started,2)))
        diagnostics[key]=dict(selected=detail,trials=trials)
assert len(rows)==3 and len(set(hashes.values()))==6
write(ROOT/'report.json',rows)
write(ROOT/'manifest.json',dict(revision='P01-R12',status='audition only; R10-C reference unchanged; runtime untouched',model=base['model'],model_revision=base['model_revision'],reference={'batch':'P01-R10','id':old['id'],'path':anchor_rel,'sha256':digest(anchor_path),'text':old['text']},sha256=hashes,diagnostics=diagnostics))
(ROOT/'LICENSE-NOTES.txt').write_text('Qwen3-TTS Apache-2.0. Original synthetic Skyfront Operator B; audition only.')
catalog=read(LAB/'catalog.json');assert not any(v['id']=='P01-R12' for v in catalog['versions'])
catalog['versions'].append(dict(id='P01-R12',label='女主出击 · 呼号停顿与台词三版',run=int(os.environ['GITHUB_RUN_ID']),report='p01-r12/report.json',items=rows));catalog['latest']='P01-R12';write(LAB/'catalog.json',catalog)
print('PASS three fresh R10-C-derived launch readings; ready for independent draft publication',flush=True)
