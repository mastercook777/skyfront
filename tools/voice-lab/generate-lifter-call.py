"""Mission 01, D02. Separate the Lifter 06 call sign from the count. No changes to the shipped sound bank."""
import copy
import difflib
import parselmouth
import hashlib
import json
import os
from pathlib import Path
import re
import subprocess
import time

from huggingface_hub import snapshot_download
import numpy as np
import soundfile as sf
import torch
import torchaudio
from qwen_tts import Qwen3TTSModel
from transformers import WhisperForConditionalGeneration, WhisperProcessor

BATCH = 'P05-R4-LIFELINE'
LAB = Path('public/voice-lab')
DEST = LAB / BATCH.lower()
WAV = DEST / 'masters'
WAV.mkdir(parents=True)
SR = 24000
torch.set_num_threads(4)
torch.set_num_interop_threads(1)


def read(path):
    return json.loads(path.read_text(encoding='utf-8'))


def write(path, data):
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def audio(path, expected):
    assert sha(path) == expected, path
    if path.suffix == '.wav':
        x, sr = sf.read(path, dtype='float32')
        assert sr == SR and x.ndim == 1
        return x
    raw = subprocess.check_output(['ffmpeg', '-v', 'error', '-i', str(path),
                                   '-ar', str(SR), '-ac', '1', '-f', 'f32le', '-'])
    return np.frombuffer(raw, dtype='<f4').copy()


def model(name, revision):
    return Qwen3TTSModel.from_pretrained(snapshot_download(name, revision=revision),
        device_map='cpu', dtype=torch.float32, attn_implementation='sdpa')


def textkey(s):
    s = s.lower().replace("they are", "they're").replace("i have", "i've")
    s = s.replace("i will", "i'll").replace('tell them', "tell 'em")
    s = s.replace("first one is", "first one's").replace('3', 'three').replace('6', 'six')
    s=s.replace('0','zero').replace('oh six','zero six').replace('we are',"we\'re")
    return re.sub('[^a-z]', '', s)


def hear(x):
    raw = torchaudio.functional.resample(torch.from_numpy(x.copy()), SR, 16000)
    inputs = processor(raw.numpy(), sampling_rate=16000, return_tensors='pt').input_features
    with torch.inference_mode():
        tokens = recognizer.generate(inputs, max_new_tokens=44, num_beams=3)
    return processor.batch_decode(tokens, skip_special_tokens=True)[0].strip()


def trim(samples):
    x = np.asarray(samples, dtype=np.float32).reshape(-1)
    assert np.isfinite(x).all() and np.max(np.abs(x)) > .01
    active = np.flatnonzero(np.abs(x) > max(.0018, np.max(np.abs(x))*.009))
    return x[max(0, active[0]-1440):active[-1]+2640].copy()



prior=LAB/'p05-r3-lifeline'
old=read(prior/'manifest.json')
original,*rows,other=read(prior/'report.json')
assert len(rows)==12 and rows[7]['scene']=='05.mayday'
hashes={rel:old['sha256'][rel] for r in rows+[other] if r!=rows[7] for rel in r['files'].values()}
filters=old['filters']
def publish(key, x, meta):
    source = WAV/(key+'.wav')
    sf.write(source, x, SR, subtype='PCM_24')
    files, lengths = {}, {}
    for mode, chain in filters.items():
        mp3 = DEST/(key+'-'+mode+'.mp3')
        subprocess.run(['ffmpeg','-v','error','-y','-i',str(source),'-af',chain,
                        '-ar','24000','-ac','1','-b:a','96k',str(mp3)], check=True)
        seconds = float(subprocess.check_output(['ffprobe','-v','error','-show_entries',
            'format=duration','-of','default=noprint_wrappers=1:nokey=1',str(mp3)]))
        files[mode] = mp3.relative_to(LAB).as_posix()
        lengths[mode] = round(seconds, 3)
        hashes[files[mode]] = sha(mp3)
    return dict(meta,id=key,files=files,seconds=round(len(x)/SR,3),encoded_seconds=lengths,
                wav_sha256=sha(source),source_revision=BATCH)



processor = WhisperProcessor.from_pretrained('openai/whisper-base.en')
recognizer = WhisperForConditionalGeneration.from_pretrained('openai/whisper-base.en').eval()
tts = model(old['model'], old['model_revision'])



# A reference is always a real, previously generated Skyfront take. No VoiceDesign reroll.
references={}
def guide(name,path,digest,text):
    x=audio(path,digest)
    references[name]=dict(path=str(path),sha256=digest,text=text)
    return tts.create_voice_clone_prompt(ref_audio=(x,SR),ref_text=text,x_vector_only_mode=False)[0]


urgent=guide('R06 A urgent',LAB/'r06/A-warning-urgent-clean.mp3',
    '98cd3e7bc16eb8cca627016471eda72fa652d2738823e4086d147d1b8b1f3e11',
    "I'm taking heavy fire! Need to pull back!")

anchors={'Lifter 06':urgent}
delivery={'urgent':urgent}
checks={}
def performance(x):
    f=parselmouth.Sound(x,sampling_frequency=SR).to_pitch(time_step=.01,pitch_floor=63,pitch_ceiling=460).selected_array['frequency']
    f=f[f>0]
    return [round(float(v),2) for v in np.percentile(f,[25,50,90])] if len(f) else [0,0,0]


def score_voice(x):
    m=tts.create_voice_clone_prompt(ref_audio=(x, SR),x_vector_only_mode=True)[0]
    return {name:round(float(torch.nn.functional.cosine_similarity(m.ref_spk_embedding.flatten().float(),
            p.ref_spk_embedding.flatten().float(),dim=0)),5) for name,p in anchors.items()}


def record(meta, person, prompts, texts, target, limit, seed0, count=2):
    # Prefer transcript integrity and the actual approved speaker. Use pitch as
    # a diagnostic for urgency, never to pitch-shift, stretch, or force an accent.
    options=[]
    key=meta['id']
    dur=time.monotonic()
    for i in range(max(count+3,5)):
        seed=seed0+i
        torch.manual_seed(seed)
        p=prompts[i%len(prompts)]
        source=copy.copy(delivery[p])
        source.ref_spk_embedding=anchors[person].ref_spk_embedding.clone()
        spoken=texts[i%len(texts)]
        with torch.inference_mode():
            waves,sr=tts.generate_voice_clone(text=spoken,language='English',voice_clone_prompt=[source],max_new_tokens=144)
        assert sr==SR
        x=trim(waves[0])
        length=len(x)/SR
        heard=hear(x)
        exact=textkey(heard)==textkey(meta['text'])
        pitch=performance(x)
        sims=score_voice(x)
        sim=sims[person]
        cost=40*(1-difflib.SequenceMatcher(None,textkey(heard),textkey(meta['text'])).ratio())+abs(length-target)*.24
        cost+=10*max(0,length-limit)+8*max(0,1.35-length)+(1-sim)*18
        info=dict(seed=seed,anchor=person,guide=p,spoken=spoken,seconds=round(length,3),
                  heard=heard,exact=exact,pitch=pitch,similarity=sims,score=round(cost,4))
        print(key, info,flush=True)
        options.append((cost,x,info))
        if i+1>=count and any(z[2]['exact'] and 1.5<z[2]['seconds']<=limit for z in options):
            break
    good=[z for z in options if z[2]['exact'] and 1.35<z[2]['seconds']<=limit]
    assert good
    _,x,check=min(good,key=lambda z:z[0])
    assert 1<len(x)/SR<8
    checks[key]=dict(selected=check,attempts=[z[2] for z in options])
    return publish(key,x,dict(meta,transcript=check['heard'],seed=check['seed'],
        wall=round(time.monotonic()-dur,1),direction=meta['direction'],maxSeconds=9))



line="Mayday! Lifter Zero Six! We're pinned down at the tail! Three of us!"
cn='紧急求援！这里是运输六号！我们被火力压在机尾，三个人！'
rows[7]=record(dict(rows[7],text=line,translation=cn,shortText=cn,direction='呼号和人数之间先报被困位置，最后喊出人数，让 Ash 接话。'),
    'Lifter 06',['urgent'],[line,"Mayday! Lifter Zero Six, we're pinned down at the tail! Three of us!"],4.25,5.27,65120,2)
timeline=[]
mixfiles={}
encoded={}
for mode in ('clean','radio'):
    parts=[]
    position=0
    for row,gap in zip(rows,[.2,.22,1.26,.86,1.08,1.85,.36,1.38,.58,1.36,1.82,.65]):
        path=row['files'][mode]
        x=audio(LAB/path,hashes[path])
        frames=round(gap*SR)
        parts.extend([np.zeros(frames,np.float32),x])
        position+=frames
        start=position/SR
        position+=len(x)
        if mode=='clean':
            timeline.append(dict(id=row['id'],start=round(start,3),end=round(position/SR,3)))
        else:
            assert abs(position/SR-timeline[len(parts)//2-1]['end'])<.003
    reel = np.concatenate(parts)
    reel *= min(1.,.97/np.max(np.abs(reel)))
    master=WAV/('reel-'+mode+'.wav')
    sf.write(master,reel,SR,subtype='PCM_24')
    mp3=DEST/('lifeline.d03.read-'+mode+'.mp3')
    subprocess.run(['ffmpeg','-v','error','-y','-i',str(master),'-b:a','128k',str(mp3)],check=True)
    path=mp3.relative_to(LAB).as_posix()
    hashes[path]=sha(mp3)
    mixfiles[mode]=path
    encoded[mode]=round(float(subprocess.check_output(['ffprobe','-v','error','-show_entries',
        'format=duration','-of','default=noprint_wrappers=1:nokey=1',str(mp3)])),3)
mix = dict(original,files=mixfiles,encoded_seconds=encoded,seconds=timeline[-1]['end'],
           source_revision=BATCH,timeline=timeline)
mix.pop('wav_sha256',None)

mix.update(id='lifeline.d03.read',style='D03 · 12 句',text='Lifeline / Red Span · Duncan A · Full radio read')
rows=[mix]+rows+[other]
write(DEST/'report.json',rows)
write(DEST/'manifest.json',dict(revision=BATCH,status='audition only',sha256=hashes,
    inherited='P05-R3-LIFELINE',inheritedReport=sha(prior/'report.json'),references=references,
    model=old['model'],model_revision=old['model_revision'],filters=filters,
    diagnostics=checks))
catalog=read(LAB/'catalog.json')
catalog['versions'].append(dict(id=BATCH,label='生命线 D03 · 运输六号求援定序、Duncan A/B',
    archive=BATCH.lower()+'/',report=BATCH.lower()+'/report.json',run=int(os.environ['GITHUB_RUN_ID']),items=rows))
catalog['latest']=BATCH
write(LAB/'catalog.json',catalog)
print('Review ready',mix['seconds'],flush=True)
