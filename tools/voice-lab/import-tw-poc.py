"""Import exact POC audio artifacts into the independent Voice Lab draft store.
No generation, no game bindings. Original WAV hashes retained; clean MP3 used in both
listening modes so no radio effect obscures accent or acting.
"""
import argparse, hashlib, json, subprocess, pathlib, os, math
ROOT=pathlib.Path(__file__).resolve().parents[2]
LAB=ROOT/'public/voice-lab'
LINES=json.loads((ROOT/'tools/voice-lab/zh-tw-poc/lines.json').read_text())
SCENES={'cast':'角色定装 · 同一参考文本','diagnostic':'台湾华语读音诊断','launch':'出击许可','secured':'据点占领','hq-critical':'基地危机','damage':'机体受损'}
TARGET={l['id']:l['max_seconds'] for l in LINES}
def read(p):return json.loads(p.read_text(encoding='utf-8'))
def write(p,x):p.parent.mkdir(parents=True,exist_ok=True);p.write_text(json.dumps(x,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def duration(p):return float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','default=noprint_wrappers=1:nokey=1',str(p)],text=True))
def main():
 p=argparse.ArgumentParser();p.add_argument('--batch',required=True);p.add_argument('--qwen',type=pathlib.Path,required=True);p.add_argument('--blue',type=pathlib.Path,required=True);p.add_argument('--breezy',type=pathlib.Path);a=p.parse_args()
 batch=a.batch;folder=batch.lower();dest=LAB/folder;dest.mkdir(parents=True,exist_ok=True)
 sources=[];skip=[]
 def add(root,r,engine,candidate,uid,style):
  file=root/r['file']
  if not file.is_file() or sha(file)!=r['sha256']:raise ValueError('Missing file or artifact digest mismatch '+str(file))
  sec=duration(file)
  if sec<.5 or not r.get('valid_audio',True):
   skip.append({'engine':engine,'id':uid,'reason':'invalid audio <0.5s'});return
  sources.append((root,r,engine,candidate,uid,style,file,sec))
 qr=read(a.qwen/'qwen-report.json')
 for r in qr:add(a.qwen,r,'Qwen3-TTS','Qwen',r['id'],'POC-01 · 口音不通过')
 if (a.qwen/'casting/master.json').exists():
  m=read(a.qwen/'casting/master.json');m['file']='casting/master.wav';m['direction']='Qwen 定装参考；仅作失败对照'
  add(a.qwen,m,'Qwen3-TTS','Qwen','cast','POC-01 · 口音不通过')
 br=read(a.blue/'blue-native-report.json')
 if not br:raise ValueError('No native BlueMagpie outputs')
 for r in br:
  if r.get('watermark') is None:raise ValueError('Expected native watermark provenance')
  add(a.blue,r,'BlueMagpie V2',r['candidate'],r['id'],'原生声线 '+r['candidate'])
 if a.breezy:
  rr=read(a.breezy/'breezy-report.json')
  for r in rr:add(a.breezy,r,'BreezyVoice','A-clone',r['id'],'基于蓝鹊 A 的参考克隆')
 if not any(x[2]=='BlueMagpie V2' for x in sources):raise ValueError('No valid BlueMagpie audio')
 if a.breezy and not any(x[2]=='BreezyVoice' for x in sources):raise ValueError('No valid BreezyVoice audio')
 rows=[];provenance=[];hashes={};decisions={}
 order={k:i for i,k in enumerate(SCENES)}
 for root,r,engine,candidate,uid,style,file,sec in sorted(sources,key=lambda x:(order[x[4]],x[2]!='BlueMagpie V2',x[3])):
  ident=engine.lower().replace(' ','-')+'.'+candidate.lower()+'.'+uid
  audio=dest/(ident+'-clean.mp3')
  subprocess.run(['ffmpeg','-y','-v','error','-i',str(file),'-map','0:a:0','-c:a','libmp3lame','-q:a','2',str(audio)],check=True)
  encoded=duration(audio);rel=str(audio.relative_to(LAB));hashes[rel]=sha(audio)
  target=TARGET.get(uid)
  # Audition only: don't hide or truncate an over-length performance. Actual target preserved separately.
  row=dict(id=ident,role='operator',voice=candidate,voiceLabel=engine+' · '+candidate,scene=uid,sceneLabel=SCENES[uid],style=style,text=r['text'],direction=r.get('description',r.get('direction','参考音频定装')),identity='AI 合成候选；仅试听，非正式游戏资产。',seconds=round(sec,3),encoded_seconds={'clean':encoded,'radio':encoded},maxSeconds=math.ceil((encoded+.03)*100)/100,targetMaxSeconds=target,timingPass=None if target is None else sec<=target,files={'clean':rel,'radio':rel},source_revision=batch)
  rows.append(row)
  provenance.append(dict(id=ident,engine=engine,source_wav_sha256=r['sha256'],source_wav=r['file'],artifact_metadata=r,encoded_sha256=hashes[rel],source_run=50003879295 if engine=='Qwen3-TTS' else 50007004276))
  if engine=='Qwen3-TTS':decisions[ident]={'status':'fail','issues':['发音不符'],'note':'制作人反馈：该批出现粤语和普通话，不符合台湾华语。保留为失败对照，未逐条区分具体口音。'}
 report=folder+'/report.json'; manifest=folder+'/manifest.json';review='reviews/'+folder+'.json'
 write(LAB/report,rows);write(LAB/manifest,{'revision':batch,'sha256':hashes,'provenance':provenance,'skipped':skip,'policy':'AI synthetic; clean MP3 both modes; no pitch, timing, or radio modification; source WAV and BlueMagpie watermark retained in source artifact.'})
 write(LAB/review,{'schema':'skyfront.voice-review.v2','batch':batch,'source':'POC-01 producer rejection; POC-02 new candidates pending','decisions':decisions})
 catalog=read(LAB/'catalog.json')
 assert not any(v['id']==batch for v in catalog['versions']),batch
 catalog['versions'].append(dict(id=batch,label='台湾华语 · '+('三模型对比' if a.breezy else '蓝鹊 A/B/C 原生定装 + Qwen 失败对照'),run=int(os.environ.get('GITHUB_RUN_ID','0')),report=report,review=review,items=rows))
 catalog['latest']=batch;write(LAB/'catalog.json',catalog)
 print('Imported',batch,len(rows),'candidates;',len(skip),'invalid skipped')
if __name__=='__main__':main()
