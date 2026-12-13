import hashlib,json,os,pathlib,subprocess,tempfile,time,shutil
import numpy as np
import soundfile as sf
import parselmouth
import torch
from huggingface_hub import snapshot_download
from qwen_tts import Qwen3TTSModel

TOOLS=pathlib.Path('tools/voice-lab')
LAB=pathlib.Path('public/voice-lab')
ROOT=LAB/'p01-r1'
ROOT.mkdir(parents=True,exist_ok=True)
old=LAB/'p01'
script=json.loads((TOOLS/'production-p01-revision1.json').read_text())
prior={r['id']:r for r in json.loads((old/'report.json').read_text())}
prior_manifest=json.loads((old/'manifest.json').read_text())
MODEL='Qwen/Qwen3-TTS-12Hz-1.7B-Base'
REVISION=prior_manifest['model_revision']
def digest(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def clip_seconds(p):
    return float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','default=noprint_wrappers=1:nokey=1',str(p)],text=True).strip())
def features(audio,sr):
    p=parselmouth.Sound(np.asarray(audio,dtype=float),sampling_frequency=sr).to_pitch(time_step=.01,pitch_floor=65,pitch_ceiling=500)
    f=p.selected_array['frequency']; t=p.xs()
    voiced=f>0
    if sum(voiced)<12:return {'median_f0':None,'tail_semitones':None}
    f=f[voiced];t=t[voiced]
    # Compare the last voiced 120ms with its preceding 250ms; a screening heuristic, not an emotion/identity classifier.
    tail=f[t>=t[-1]-.12]; prev=f[(t>=t[-1]-.37)&(t<t[-1]-.12)]
    return {'median_f0':round(float(np.median(f)),2),'tail_semitones':round(float(12*np.log2(np.median(tail)/np.median(prev))),2) if len(tail)>=3 and len(prev)>=5 else None}
def decode(p):
    return np.frombuffer(subprocess.check_output(['ffmpeg','-v','error','-i',str(p),'-f','f32le','-ar','24000','-ac','1','-']),dtype=np.float32).copy()
def checked_ref(version,name):
    p=LAB/version/name
    m=json.loads((LAB/version/'manifest.json').read_text())['sha256']
    assert digest(p)==m[name]
    return p
torch.set_num_threads(4);torch.set_num_interop_threads(1)
t=time.monotonic()
snapshot=snapshot_download(MODEL,revision=REVISION)
download_seconds=time.monotonic()-t
t=time.monotonic()
model=Qwen3TTSModel.from_pretrained(snapshot,device_map='cpu',dtype=torch.float32,attn_implementation='sdpa')
load_seconds=time.monotonic()-t
filters={'clean':'highpass=f=70,loudnorm=I=-18:TP=-2:LRA=7','radio':'highpass=f=300,lowpass=f=3400,acompressor=threshold=0.12:ratio=3,loudnorm=I=-18:TP=-2:LRA=7'}
report=[];hashes={};ref_report={}
with tempfile.TemporaryDirectory() as temp:
    temp=pathlib.Path(temp)
    wav=temp/'clip.wav'
    refs={}
    for role in ['operator','pilot']:
        item=prior_manifest['references'][role]
        p=pathlib.Path(item['path']);assert digest(p)==item['sha256']
        refs[role]=(p,item['text'])
    # R04 B return was explicitly accepted as the same voice as launch. Use its restrained delivery for serious calls.
    op_return=checked_ref('r04','B-return-clean.mp3')
    op_wav=temp/'operator-return.wav';sf.write(op_wav,decode(op_return),24000,subtype='PCM_16')
    # Pilot: original B return performance, no new character or pitch manipulation.
    pilot_launch=refs['pilot'][0]
    pilot_return=checked_ref('r06','B-return-clean.mp3')
    pilot_wav=temp/'pilot-combined.wav'
    pilot_audio=decode(pilot_return)
    sf.write(pilot_wav,pilot_audio,24000,subtype='PCM_16')
    references={
      'briefing':(op_wav,"You made it... Welcome home, Vanguard.",[op_return]),
      'serious':(op_wav,"You made it... Welcome home, Vanguard.",[op_return]),
      'pilot':(pilot_wav,"All clear. Nice work down there. Let's head home.",[pilot_return])
    }
    prompts={}
    for key,(p,transcript,sources) in references.items():
        if key=='serious':prompts[key]=prompts['briefing']
        else:prompts[key]=model.create_voice_clone_prompt(ref_audio=str(p),ref_text=transcript,x_vector_only_mode=False)
        ref_report[key]={'sources':{str(src):digest(src) for src in sources},'text':transcript,'features':features(decode(p),24000)}
    for cue in script['lines']:
        start=time.monotonic()
        ref=cue['revisionReference'];cap=cue['maxSeconds'];files={};attempts=0
        oldrow=prior[cue['id']]
        old_features=features(decode(LAB/oldrow['files']['clean']),24000)
        if ref=='preserve':
            chosen=oldrow['text'];seconds=oldrow['seconds'];method='preserved exact P01 clip'
            for mode in filters:
                name=cue['id']+'-'+mode+'.mp3';src=old/name
                assert digest(src)==prior_manifest['sha256'][name]
                shutil.copyfile(src,ROOT/name);files[mode]='p01-r1/'+name
            selected_features=old_features
            candidates=[]
        else:
            method='context reference regeneration'
            candidates=[];best=None
            texts=list(dict.fromkeys([cue['synthesisText']]+cue.get('fallbackTexts',[cue['synthesisShortText']])))
            for trial,text in enumerate([texts[0],texts[0]]+texts[1:]+[texts[-1]]):
                attempts+=1
                torch.manual_seed(20261215+trial)
                with torch.inference_mode():
                    wavs,sr=model.generate_voice_clone(text=text,language='English',voice_clone_prompt=prompts[ref],max_new_tokens=256)
                audio=np.asarray(wavs[0],dtype=np.float32).reshape(-1)
                dur=len(audio)/sr
                if not np.isfinite(audio).all() or np.max(np.abs(audio))<=.01 or not .45<dur<=cap:
                    candidates.append({'trial':trial,'text':text,'seconds':round(dur,3),'accepted_duration':False})
                    continue
                # Check the actual encoded length before ranking close-to-budget candidates.
                sf.write(wav,audio,sr)
                probe=temp/'probe.mp3'
                subprocess.run(['ffmpeg','-v','error','-y','-i',str(wav),'-af',filters['clean'],'-ar','24000','-ac','1','-b:a','64k',str(probe)],check=True)
                if clip_seconds(probe)>cap:
                    candidates.append({'trial':trial,'text':text,'seconds':round(dur,3),'accepted_duration':False})
                    continue
                f=features(audio,sr)
                tail=f['tail_semitones'];median=f['median_f0']
                ref_median=ref_report[ref]['features']['median_f0']
                distance=abs(12*np.log2(median/ref_median)) if median and ref_median else 5
                # Rank only feasible full utterances; preserve original voice without artificial pitch shift.
                score=(distance*.25+max(0,12*np.log2(median/old_features['median_f0']))*3+max(0,(tail if tail is not None else 1)-1)*.4) if ref=='pilot' and median and old_features['median_f0'] else (max(0,tail if tail is not None else 2)*1.5+distance*.20)
                score+=0.65*(text!=texts[0])
                candidates.append({'trial':trial,'text':text,'seconds':round(dur,3),'features':f,'score':round(float(score),3),'accepted_duration':True})
                if best is None or score<best[0]:best=(score,text,audio,sr,f)
                if trial>=1 and best is not None:break
            if best is None:
                method='fallback original - correction unresolved'
                chosen=oldrow['text'];seconds=oldrow['seconds'];selected_features=old_features
                for mode in filters:
                    name=cue['id']+'-'+mode+'.mp3';src=old/name
                    assert digest(src)==prior_manifest['sha256'][name]
                    shutil.copyfile(src,ROOT/name);files[mode]='p01-r1/'+name
            else:
                _,chosen,audio,sr,selected_features=best;seconds=len(audio)/sr
                sf.write(wav,audio,sr)
                for mode,filt in filters.items():
                    name=cue['id']+'-'+mode+'.mp3';out=ROOT/name
                    subprocess.run(['ffmpeg','-v','error','-y','-i',str(wav),'-af',filt,'-ar','24000','-ac','1','-b:a','64k',str(out)],check=True)
                    files[mode]='p01-r1/'+name
        encoded={}
        for mode,f in files.items():
            name=pathlib.Path(f).name;out=ROOT/name
            subprocess.run(['ffmpeg','-v','error','-i',str(out),'-f','null','-'],check=True)
            encoded[mode]=round(clip_seconds(out),3)
            assert 0<clip_seconds(out)<=cap and 1000<out.stat().st_size<200000,(cue['id'],encoded)
            hashes[name]=digest(out)
        row=dict(cue,text=chosen,voice='B',voiceLabel='B · '+('Operator' if cue['role']=='operator' else 'Pilot'),sceneLabel=cue['label'],style='default',identity='Original selected B, context reference',direction=cue['performanceTarget']+' (reference and punctuation conditioning; no native instruct)',seconds=round(seconds,2),wall=round(time.monotonic()-start,2),encoded_seconds=encoded,method=method,attempts=attempts,files=files,previous_features=old_features,selected_features=selected_features,candidates=candidates)
        report.append(row)
        print(json.dumps(row,ensure_ascii=False),flush=True)
assert len(report)==13 and len(hashes)==26
manifest={'revision':'P01-R1','model':MODEL,'model_revision':REVISION,'locale':'en-US','status':'targeted performance revision for producer listening','unresolved':[x['id'] for x in report if x['method'].startswith('fallback original')],'references':ref_report,'download_seconds':round(download_seconds,2),'load_seconds':round(load_seconds,2),'sha256':hashes}
(ROOT/'manifest.json').write_text(json.dumps(manifest,indent=2,ensure_ascii=False))
(ROOT/'report.json').write_text(json.dumps(report,indent=2,ensure_ascii=False))
(ROOT/'LICENSE-NOTES.txt').write_text('Qwen3-TTS Apache-2.0; original synthetic Skyfront B references, original script; no pitch manipulation.')
(ROOT/'index.html').write_text('<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>P01-R1</title><h1>正式配音 P01-R1 · 表演修订</h1><p><a href="../?version=P01-R1">打开统一工作台</a></p><p><a href="../?version=P01">原版对照</a></p><p><a href="report.json">生成报告</a></p></html>')
catalog=json.loads((LAB/'catalog.json').read_text())
catalog['versions']=[v for v in catalog['versions'] if v['id']!='P01-R1']+[dict(id='P01-R1',label='正式配音 · 表演修订',run=int(os.environ['GITHUB_RUN_ID']),archive='p01-r1/',report='p01-r1/report.json',items=report)]
catalog['latest']='P01-R1'
(LAB/'catalog.json').write_text(json.dumps(catalog,indent=2,ensure_ascii=False))
print('PASS P01-R1 13 renditions / 26 MP3; check report for unresolved repairs',sum(x['seconds'] for x in report),sum(x['wall'] for x in report),flush=True)
