"""Act IV. Two performances of accumulating loss, both in the approved B2 voice."""
import dataclasses, hashlib, json, os, re, subprocess, tempfile
from pathlib import Path
import numpy as np, soundfile as sf, torch, parselmouth as pm
from huggingface_hub import snapshot_download
from qwen_tts import Qwen3TTSModel
from transformers import WhisperProcessor, WhisperForConditionalGeneration
from scipy.signal import resample_poly

lab=Path('public/voice-lab')
batch='P04-R12-ASH-AFTERMATH'
root=lab/batch.lower()
root.mkdir(exist_ok=False)
raw=lab/'p04-r2-ash-read'
def read(p):return json.loads(p.read_text())
def write(p,d):p.write_text(json.dumps(d,ensure_ascii=False,indent=2)+'\n')
def digest(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def ff(*a):return subprocess.check_output(['ffmpeg','-v','error','-y',*map(str,a)])
def pcm(p):return np.frombuffer(ff('-i',p,'-ar',24000,'-ac',1,'-f','f32le','-'),np.float32).copy()
def vec(t):return t/torch.linalg.vector_norm(t)
def normal(t):return re.sub('[^a-z]','',t.lower())
def f0(w):
    f=pm.Sound(w,sampling_frequency=24000).to_pitch(time_step=.01,pitch_floor=73,pitch_ceiling=355).selected_array['frequency']
    return float(np.median(f[f>0])) if (f>0).sum()>5 else 0
def active(w):
    energy=np.sqrt(np.mean(w[:len(w)//240*240].reshape(-1,240)**2,axis=1))
    return np.flatnonzero(energy>max(.0015,.026*float(energy.max())))
meta=read(raw/'manifest.json')
for name,h in meta['sha256'].items():assert digest(lab/name)==h,name
rows=read(raw/'report.json')
byid={r['id'].replace('ash.r2.',''):r for r in rows}
def old(k):return pcm(lab/byid[k]['files']['clean'])
ref=read(lab/'p04-r2-ash/manifest.json')['reference']
assert digest(Path(ref['path']))==ref['sha256']
torch.set_num_threads(4)
torch.set_num_interop_threads(1)
asr_id='openai/whisper-base.en'
rev='911407f4214e0e1d82085af863093ec0b66f9cd6'
asr_dir=snapshot_download(asr_id,revision=rev,allow_patterns=['*.json','*.txt','model.safetensors'])
proc=WhisperProcessor.from_pretrained(asr_dir)
asr=WhisperForConditionalGeneration.from_pretrained(asr_dir).eval()
def hear(w):
    x=proc(resample_poly(w,2,3).astype(np.float32),sampling_rate=16000,return_tensors='pt').input_features
    ids=asr.generate(input_features=x,max_new_tokens=90,num_beams=3,do_sample=False)
    return proc.batch_decode(ids,skip_special_tokens=True)[0].strip()
# New acting references only. Always replace their speaker with B2.
import gc
instructions={
 'a':("American male pilot in his mid twenties speaking privately to someone who was there. The memory of how easily a war began still baffles him. Begin with a small disbelieving breath, a vulnerable upward inflection, then growing regret. Let the second thought press harder and the last word fall. Conversational, warm natural middle register. No dramatic projection, no newsreader tone.",
       "All of that... over something so small. And we let it go on, and on."),
 'a_loss':("American male in his mid twenties, close microphone, reliving the night his home was lost to war. His breath catches in the middle as he sees the flash again. Growing sorrow makes it harder and harder to get the words out. Deep, very personal grief held just short of tears. The last words are soft and low, carried on a dying breath, clearly voiced. No sobbing or whispering.",
       "I can still see the lights along the shore that night... and then, they were gone."),
 'b':("American man, pilot in his mid twenties, talking to one old friend. He is haunted by the part he played. A quiet rueful admission gathers tension, the jaw tightens, the next thought comes out with real frustration at himself and then gives way to remorse. He meant it when he promised to protect them. Natural intimate speech. No cynicism, no military briefing.",
       "We thought we could stop it. Each time we flew out... we told ourselves we were helping."),
 'b_loss':("American male pilot, mid twenties. A difficult confession about the war. At first he is trying to keep his composure, then he struggles with guilt. Let the weight grow through the sentence. His voice catches before the final admission, dropping into a low, quiet, broken-hearted register, supported and intelligible. No theatrical sobs or added sounds.",
       "I knew those people. I was the one who said it would be safe... I was wrong.")}
revs=read(lab/'p04-r1-ash/manifest.json')['models']
design_id=next(k for k in revs if 'VoiceDesign' in k)
design=Qwen3TTSModel.from_pretrained(snapshot_download(design_id,revision=revs[design_id]),device_map='cpu',dtype=torch.float32,attn_implementation='sdpa')
guide_audio,guide_log={},{}
with torch.inference_mode():
    for j,(key,(direction,guide_text)) in enumerate(instructions.items()):
        for n in range(3):
            seed=26132101+10*j+n
            torch.manual_seed(seed)
            wav,rate=design.generate_voice_design(text=guide_text,language='English',instruct=direction,max_new_tokens=130)
            x=np.asarray(wav[0],dtype=np.float32).reshape(-1)
            if rate==24000 and 2.5<len(x)/rate<10 and np.isfinite(x).all() and 81<f0(x)<(170 if n<2 else 210):break
        else:assert 2<len(x)/rate<10.5 and f0(x),key
        if key=='b_loss':
            x=np.pad(x,(0,9600))
        guide_audio[key]=x
        guide_log[key]=dict(seed=seed,text=guide_text,direction=direction,hz=f0(x),pcm_sha256=hashlib.sha256(x.tobytes()).hexdigest())
        print('Guide',key,f0(x),flush=True)
del design
gc.collect()
name=next(k for k in meta['models'] if '1.7B-Base' in k)
model=Qwen3TTSModel.from_pretrained(snapshot_download(name,revision=meta['models'][name]),device_map='cpu',dtype=torch.float32,attn_implementation='sdpa')
def prompt(x,t,only=False):return model.create_voice_clone_prompt(ref_audio=(x,24000),ref_text=t,x_vector_only_mode=only)[0]
master=prompt(pcm(ref['path']),ref['text'],True).ref_spk_embedding
# Use the R2 B2 speaker recipe with B2's own performances as delivery references.
r1=read(lab/'p04-r1-ash/report.json')
b0=[r for r in r1 if r['voice']=='B']
assert len(b0)==3
def embed(x):return vec(prompt(x,'',True).ref_spk_embedding).flatten()
def cosine(x,y):return float(torch.dot(x,y))
b=vec(sum(embed(pcm(lab/r['files']['clean'])) for r in b0))
speaker=vec(.68*vec(master).flatten()+.32*b).reshape_as(master)*torch.linalg.vector_norm(master)
guides=['wings.b2','morning.b2','line.b2']
fingerprints=[embed(old(g)) for g in guides]
identity=vec(sum(fingerprints))
sr=24000
r6=lab/'p04-r6-ash-flight'
prior=read(r6/'report.json')
first=next(t for t in prior if t['id']=='ash.r6.wonder')
tail=next(t for t in prior if t['id']=='ash.r6.wonder.part')
prev=read(r6/'manifest.json')
for t in (first,tail):
    for path in t['files'].values():assert digest(lab/path)==prev['sha256'][path]
assert digest(lab/first['files']['clean'])==digest(Path('public/pv-review/voice/ash-01-r6b.mp3'))
board=read(Path('public/campaign-pv-data.json'))['acts']
lines=board[3]['english']['voice'][0]['lines']
assert len(lines)==8
r10=lab/'p04-r10-ash-visions'
prev2=read(r10/'manifest.json')
second=read(r10/'report.json')[0]
assert second['id']=='ash.visions.act3' and second['text']==' '.join(board[2]['english']['voice'][0]['lines'])
for path in second['files'].values():assert digest(lab/path)==prev2['sha256'][path]
texts=[' '.join(lines[a:b]) for a,b in [(0,3),(3,5),(5,8)]]
ref_vec=embed(pcm(lab/second['files']['clean']))
prompts={k:dataclasses.replace(prompt(x,instructions[k][1]),ref_spk_embedding=speaker) for k,x in guide_audio.items()}
def rests(w):
    a=active(w)
    return [(int(u+1),int(v)) for u,v in zip(a,a[1:]) if v-u>=13]
def words(s):
    return normal(re.sub(r'\bair root\b','air route',s.lower()))
choices={
 'a': ['It began with a dispute over an air route... Then came the sanctions. The blockades.',
       'And one military operation after ANOTHER... all in the name of protection.',
       'When the first shot rang out across the Inland Sea that night... the world we KNEW was gone.'],
 'b': ['It began with a dispute over an air route. Then came the sanctions... The blockades.',
       'And ONE military operation after another... all in the name of protection.',
       'When the first shot rang out, across the Inland Sea that night... the world WE knew was gone.']}
from itertools import product
performances={};trials=[]
with torch.inference_mode():
 for k,variant in enumerate(['a','b']):
    groups=[]
    for j,focus in enumerate(choices[variant]):
        candidates=[]
        # Reproduce the clean reads from the first pass first. Keep the ending
        # connected; speech leaking through from a guide fails the transcript check.
        preferred=[[5,6,0],[0,0,0]][k][j]
        for i in dict.fromkeys([preferred,0,1,2,3,4,5,6,7]):
            guide=variant+('_loss' if j==2 else '')
            if i==3 and not candidates and j==2:
                x=guide_audio[guide]
                # Give a reference with a long trailing consonant a longer release.
                prompts[guide]=dataclasses.replace(prompt(np.pad(x,(0,19200)),instructions[guide][1]),ref_spk_embedding=speaker)
            cue=[focus,texts[j],focus.replace('...','…').replace('ANOTHER','another').replace('ONE','one'),texts[j]][i%4]
            assert words(cue)==words(texts[j]),cue
            seed=26132201+100*k+20*j+i
            torch.manual_seed(seed)
            audio,rate=model.generate_voice_clone(text=cue,language='English',voice_clone_prompt=[prompts[guide]],max_new_tokens=152)
            w=np.asarray(audio[0],dtype=np.float32).reshape(-1)
            if rate!=sr or not np.isfinite(w).all() or not 2.65<len(w)/sr<10.8:continue
            act=active(w)
            if len(act)<150:continue
            w=np.pad(w,(3360,6240))[(act[0]+5)*240:(act[-1]+35)*240].copy()
            w[:240]*=np.linspace(1e-4,1,240)
            w[-480:]*=np.linspace(1,0,480)
            transcript=hear(w)
            if words(transcript)!=words(texts[j]):
                transcript=hear(np.pad(w,(6000,6000)))
                if words(transcript)!=words(texts[j]):
                    print('Reject words',seed,transcript,flush=True);continue
            spk=embed(w);match=cosine(spk,ref_vec)
            hz=f0(w);entry=f0(w[:sr]);end=f0(w[-sr:])
            if match<.947 or not 87<hz<156 or not 73<entry<185:
                print('Reject voice',seed,hz,match,flush=True);continue
            gaps=rests(w)
            turn=next(((u,v) for u,v in gaps if v-u>=34 and .52<(u+v)*120/len(w)<.86),None)
            dur=len(w)/sr;target=[5.9,4.9,6.65][j]
            f=pm.Sound(w,sampling_frequency=sr).to_pitch(time_step=.01,pitch_floor=73,pitch_ceiling=355).selected_array['frequency']
            dynamic=float(np.percentile(f[f>0],85)-np.percentile(f[f>0],15))
            score=5*match-.004*abs(hz-[122,121,107][j])-.12*abs(dur-target)-.1*sum(v-u>135 for u,v in gaps)
            if j==2:score+=.29*bool(turn)+.16*(76<end<entry-7)+.14*(end<119 and end>75)
            else:score+=.002*min(dynamic,65)
            stat=dict(seed=seed,guide=guide,cue=cue,asr=transcript,match=match,hz=hz,entry=entry,ending=end,seconds=dur,rests=gaps,turn=turn,score=score)
            print('Take',stat,flush=True)
            trials.append(stat);candidates.append((w,stat))
            if i==preferred and (k,j)!=(1,2) and match>.97:break
            if match>.972 and abs(dur-target)<.86 and 96<hz<139 and (j!=2 or (turn and 75<end<121 and end<entry)):break
            if j==2 and match>.972 and 75<end<123 and end<entry-5 and turn:break
            if len(candidates)>=3:break
        assert candidates,(variant,j)
        groups.append(candidates)
    spaces=[0,.39,.75]
    def rank(option):
        length=sum(x['seconds'] for w,x in option)+sum(spaces)
        jump=max(abs(a[1]['hz']-b[1]['hz']) for a,b in zip(option,option[1:]))
        return sum(x['score'] for w,x in option)-max(0,length-19.55)*2-.08*abs(18.7-length)-.012*max(0,jump-22)
    parts,selected=zip(*max(product(*groups),key=rank))
    starts=[];segments=[]
    for j,w in enumerate(parts):
        if j:segments.append(np.zeros(round(spaces[j]*sr),np.float32))
        starts.append(sum(map(len,segments))/sr)
        mask=active(w)
        strength=np.sqrt(np.mean(w[mask[0]*240:(mask[-1]+1)*240]**2))
        segments.append(w*([.09,.092,.082][j]/strength))
    performances[variant]=(np.concatenate(segments),starts,selected)
    for stat in selected:print('Selected',variant,stat,flush=True)

def meter(p):
    s=subprocess.run(['ffmpeg','-hide_banner','-nostats','-i',p,'-af','loudnorm=I=-18:TP=-2:LRA=9:print_format=json','-f','null','-'],capture_output=True,text=True,check=True).stderr
    m=json.JSONDecoder().raw_decode(s[s.rindex('{'):])[0]
    return float(m['input_i']),float(m['input_tp'])
levels={}
def register(row,mode,dst):
    rel=dst.relative_to(lab).as_posix()
    row['files'][mode]=rel
    row['encoded_seconds'][mode]=float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','default=noprint_wrappers=1:nokey=1',dst]))
    hashes[rel]=digest(dst)
    loud,peak=meter(dst)
    print(row['id'],mode,loud,peak,flush=True)
    assert -20<=loud<=-16 and peak<=-1
    levels[rel]=dict(lufs=loud,dbtp=peak)
hashes={}
def take(key,title,script,duration,review):
    return dict(id=key,role='pilot',phase='narration',voice='B2',voiceLabel='成熟 Ash · B',style=title,scene='ash.aftermath',sceneLabel=title,
                eventId='ash.aftermath',text=script,files={},encoded_seconds={},seconds=duration,maxSeconds=65,source_revision=batch.lower(),reviewable=review)
previous=read(lab/'p04-r11-ash-fracture/report.json')[0]
assert previous['text']==' '.join(lines)
reference=dict(previous,reviewable=False,style='上版 · R11')
offset=26.79
for row in (reference,second):
    for path in row['files'].values():hashes[path]=digest(lab/path)
items=[];pairs=[];recordings={}
with tempfile.TemporaryDirectory() as tmp:
    tmp=Path(tmp)
    def encode(row,x,mode,filters):
        src=tmp/'in.wav'
        sf.write(src,x,sr,subtype='FLOAT')
        dst=root/(row['id']+'-'+mode+'.mp3')
        gain=0.
        for i in range(5):
            flt=filters+f',volume={gain}dB,aresample=96000,alimiter=limit=0.73:attack=4:release=65:level=false:latency=true,aresample=24000'
            ff('-i',src,'-af',flt,'-ar',sr,'-ac',1,'-b:a','192k',dst)
            loud,peak=meter(dst)
            if abs(loud+19.2)<.28 and peak<=-1.25:break
            gain+=-19.2-loud
        register(row,mode,dst)
        y=pcm(dst)
        assert len(y)==len(x)
        return y
    for key,title in [('a','A · 痛惜'),('b','B · 自责')]:
        wave,starts,selected=performances[key]
        full=take('ash.aftermath.'+key,title,' '.join(lines),len(wave)/sr,True)
        pair=take(full['id']+'.bridge','第三幕 → '+title,second['text']+' / '+full['text'],offset+full['seconds'],False)
        pair['secondStart']=offset
        for mode in ('clean','radio'):
            left=pcm(lab/second['files'][mode])
            chain='highpass=f=65' if mode=='clean' else 'highpass=f=300,lowpass=f=3400,acompressor=threshold=0.12:ratio=3'
            dry=encode(full,wave,mode,chain)
            pos=round(sr*offset)
            both=encode(pair,np.concatenate([left,np.zeros(pos-len(left),np.float32),dry]),mode,'anull')
            assert min(np.corrcoef(left,both[:len(left)])[0,1],np.corrcoef(dry,both[pos:])[0,1])>.98
        items.append(full);pairs.append(pair)
        recordings[key]=dict(starts=starts,selected=selected)
controls=pairs+[reference,dict(second,reviewable=False)]
write(root/'report.json',items+controls)
write(root/'manifest.json',dict(revision=batch,reference=second['id'],models={**meta['models'],design_id:revs[design_id]},lines=lines,recordings=recordings,trials=trials,guides=guide_log,secondStart=offset,measured=levels,sha256=hashes,status='Voice Lab only'))
catalog=read(lab/'catalog.json')
catalog['versions'].append(dict(id=batch,label='PV · Ash · 第四幕 · 痛惜与自责',run=int(os.environ['GITHUB_RUN_ID']),report=batch.lower()+'/report.json',items=items,comparisons=controls))
catalog['latest']=batch
write(lab/'catalog.json',catalog)
