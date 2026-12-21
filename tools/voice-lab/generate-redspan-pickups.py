"""Mission 01, D02. Targeted pickups for West Bank, Highwatch, Lifter 06 and Duncan. No changes to the shipped sound bank."""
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

BATCH = 'P05-R3-LIFELINE'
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


script = Path('public/lifeline-script/d02.html')
pattern = r'<article id="([^"]+)"><b>([^<]+)</b>.*?· ([\d.]+)s</a>\s*<p lang="en-US">([^<]+)</p>\s*<p>([^<]+)</p>'
cues = re.findall(pattern, script.read_text(encoding='utf-8'))
assert len(cues) == 11


prior = LAB/'p05-r2-lifeline'
old = read(prior/'manifest.json')
original, *rows = read(prior/'report.json')
for row,(key, _, _, line, _) in zip(rows, cues):
    assert row['text']==line and row['id']=='lifeline.part-i.valley.'+key
    for rel in row['files'].values():
        assert sha(LAB/rel)==old['sha256'][rel]
hashes = {rel:old['sha256'][rel] for j,r in enumerate(rows) if j not in (0,2,8) for rel in r['files'].values()}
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


def pinned(i):
    r=rows[i]
    rel=r['files']['clean']
    return guide(r['id'],LAB/rel,old['sha256'][rel],r['text'])


dA=guide('Duncan A1', LAB/'p03-r4-bastion/bastion.voice.r4a1-clean.mp3',
         '958e8c34f1ce670b5e3511661f8362cb6dd7ce0c1e31e408dd701f8aa2e87b89',
         "Bastion ready. Take your time, Rose. I'm not going anywhere.")
dB=guide('Duncan victory', LAB/'p03-r7-bastion/bastion.victory.r7-clean.mp3',
         '902a32ab551f67322c9c036963383fe563c62c45800f52ebae892ac970ecce9d',
         "Good work, everyone. Let's head home.")
rose=guide('Rose',Path('tools/voice-lab/references/p02/op.hq.critical.original.b3.wav'),
           'c93d69a8a90c66462c323026cdac6154d69f6837ad52dca25995be228f479202',
           'HQ critical! We need you back.')
h=pinned(2)
urgent=guide('R06 A urgent',LAB/'r06/A-warning-urgent-clean.mp3',
    '98cd3e7bc16eb8cca627016471eda72fa652d2738823e4086d147d1b8b1f3e11',
    "I'm taking heavy fire! Need to pull back!")
r8=guide('R8 A',LAB/'p02-r8-last-stand/op.rally.r8a-clean.mp3',
    '5fc6350ffa42abbf468de13e0d119e9328d1a68a50d50e5edd990dbbcc0cfbe7',
    'All units, regroup at HQ! Prepare for a counterattack!')
shot=guide('Bastion distress', LAB/'p03-r5-bastion/bastion.shotdown.r5a-clean.mp3',
    read(LAB/'p03-r9-bastion/manifest.json')['sha256']['p03-r5-bastion/bastion.shotdown.r5a-clean.mp3'],
    'Bastion down.')
delivery={'rally':r8,'rose':rose,'high':h,'urgent':urgent,'A1':dA,'victory':dB,'shot':shot}
anchors={'Rose':rose,'Highwatch':h,'Duncan':dA,'DuncanB':dB,'Lifter 06':urgent,'05':pinned(4),'06':pinned(5)}
checks={}


def performance(x):
    f=parselmouth.Sound(x,sampling_frequency=SR).to_pitch(time_step=.01,pitch_floor=63,pitch_ceiling=460).selected_array['frequency']
    f=f[f>0]
    return [round(float(v),2) for v in np.percentile(f,[25,50,90])] if len(f) else [0,0,0]


def score_voice(x):
    m=tts.create_voice_clone_prompt(ref_audio=(x, SR),x_vector_only_mode=True)[0]
    return {name:round(float(torch.nn.functional.cosine_similarity(m.ref_spk_embedding.flatten().float(),
            p.ref_spk_embedding.flatten().float(),dim=0)),5) for name,p in anchors.items()}


def prior_audio(i):
    rel=rows[i]['files']['clean']
    return audio(LAB/rel,old['sha256'][rel])


baseline={rows[i]['speaker']:dict(pitch=performance(prior_audio(i)),match=score_voice(prior_audio(i))) for i in [0,2,8]}
for k in ['Duncan A1','Duncan victory']:
    a=references[k]
    baseline[k]=dict(pitch=performance(audio(Path(a['path']),a['sha256'])))
print('R2 and approved voices',baseline,flush=True)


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
        if person=='Highwatch':
            sim=.55*sim+.225*(sims['05']+sims['06'])
        if person.startswith('Duncan'):
            sim=.65*sim+.35*sims['DuncanB' if person=='Duncan' else 'Duncan']
        cost=40*(1-difflib.SequenceMatcher(None,textkey(heard),textkey(meta['text'])).ratio())+abs(length-target)*.24
        cost+=10*max(0,length-limit)+8*max(0,1.35-length)+(1-sim)*18
        if person in ('Rose','Highwatch'):
            before=baseline[person]['pitch']
            cost+=min(.7,max(0,before[2]*1.13-pitch[2])*.014)+max(0,pitch[1]-before[1]*1.45)*.015
        if person.startswith('Duncan'):
            cost+=abs(pitch[1]-baseline['Duncan A1' if person=='Duncan' else 'Duncan victory']['pitch'][1])*.012
        info=dict(seed=seed,anchor=person,guide=p,spoken=spoken,seconds=round(length,3),
                  heard=heard,exact=exact,pitch=pitch,similarity=sims,score=round(cost,4))
        print(key, info,flush=True)
        options.append((cost,x,info))
        if i+1>=count and any(z[2]['exact'] and 1.5<z[2]['seconds']<=limit for z in options):
            break
    good=[z for z in options if z[2]['exact'] and 1.35<z[2]['seconds']<=limit]
    _,x,check=min(good or options,key=lambda z:z[0])
    assert 1<len(x)/SR<8
    checks[key]=dict(selected=check,attempts=[z[2] for z in options])
    return publish(key,x,dict(meta,transcript=check['heard'],seed=check['seed'],
        wall=round(time.monotonic()-dur,1),direction=meta['direction'],maxSeconds=9))


rows[0]=record(dict(rows[0],style='护卫车中弹 · 急切',direction='护卫车刚刚挨了一发，迅速切进频道，急促强调后半句。'),
    'Rose',['rally','rose'],['They hit the escort! Those trucks are sitting ducks!',
    'They hit the escort! Those trucks are SITTING DUCKS!'],2.65,3.25,64170)
rows[2]=record(dict(rows[2],style='断桥 · 火线急报',direction='爆炸打断通联，急促报出人数，最后半句压出恐惧。'),
    'Highwatch',['urgent','high','shot'],['High Watch here! Three of us! No way down!',
    'High Watch here! Three of us, NO WAY DOWN!','High Watch here! Three of us! NO WAY DOWN!'],2.58,3.12,64260,3)
line="Mayday! Lifter Zero Six! Three pinned down at the tail!"
rescue=record(dict(id='lifeline.part-i.valley.05.mayday',role='pilot',voice='Lifter 06',
    voiceLabel='07B · Lifter 06',style='迫降机组求援',scene='05.mayday',sceneLabel='林谷 · 机尾',
    text=line,translation='紧急求援！这里是运输六号！我们三个人被压在机尾，动不了！',shortText='运输六号求援',
    direction='枪声中抢出求援呼号，说明还有三个人困在机尾。',identity='Lifter 06',
    speaker='Lifter 06',locale='en-US',maxSeconds=9,targetSeconds=4.0),
    'Lifter 06',['urgent'],[line,'Mayday! Lifter Zero Six, three pinned down at the tail!'],3.8,4.95,64370)
dline=rows[8]['text']
other=record(dict(rows[8],id=rows[8]['id']+'.b',voiceLabel='09 B · Duncan',style='原声 B · 结算',
    direction='从通过的结算声线直接读同一句，保留口语感。'),'DuncanB',['victory'],[dline],3.0,3.85,64520)
rows[8]=record(dict(rows[8],voiceLabel='09 A · Duncan',style='原声 A · 日常',
    direction='听得出彼此熟悉，用已定的日常嗓音替山口的伙伴问。'),'Duncan',['A1'],[dline],3.0,3.85,64440,3)
rows.insert(7,rescue)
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
    inherited='P05-R2-LIFELINE',inheritedReport=sha(prior/'report.json'),references=references,
    model=old['model'],model_revision=old['model_revision'],filters=filters,baseline=baseline,
    diagnostics=checks,sourceScript=sha(script)))
catalog=read(LAB/'catalog.json')
catalog['versions'].append(dict(id=BATCH,label='生命线 D03 · 急报、机组求援、Duncan 原声 A/B',
    archive=BATCH.lower()+'/',report=BATCH.lower()+'/report.json',run=int(os.environ['GITHUB_RUN_ID']),items=rows))
catalog['latest']=BATCH
write(LAB/'catalog.json',catalog)
print('Review ready',mix['seconds'],flush=True)
