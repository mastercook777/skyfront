"""Native BlueMagpie Mandarin casting: do not use rejected Qwen voice/reference."""
from pathlib import Path
import argparse, html, json, sys, os, time, hashlib
ROOT=Path(__file__).resolve().parent
LINES=json.loads((ROOT/'lines.json').read_text())
CAST_TEXT="這裡是作戰指揮中心。各部隊請確認通訊狀態，準備執行下一階段任務。"
DIAGNOSTIC="機庫裡的垃圾已經清掉了，通訊品質正常。"
VOICES=[
 ("A","說話者聲音：成年女性，中音域，音色清亮紮實，咬字清楚，語速適中。說話方式：專業軍用無線電通訊員，短促果斷，不拖尾音。情緒：沉著、自信。",1217),
 ("B","說話者聲音：成年女性，中低音域，音色成熟有力量，聲音集中且明亮。說話方式：科幻動畫中的資深作戰通訊官，語調堅定，節奏俐落。情緒：緊張中保持冷靜。",2267),
 ("C","說話者聲音：年輕成年女性，中高音域，音色清晰有活力，不尖細。說話方式：熱血機甲動畫的專業通訊員，語調自然有起伏，結尾果斷。情緒：可靠、有感染力。",3389),
]
def sha(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def main():
 p=argparse.ArgumentParser();p.add_argument('--repo',type=Path,required=True);p.add_argument('--out',type=Path,required=True);a=p.parse_args()
 repo=a.repo.resolve();out=a.out.resolve();out.mkdir(parents=True,exist_ok=True)
 os.chdir(repo);sys.path.insert(0,str(repo/'renderer-v5'))
 import numpy as np, soundfile as sf, torch
 torch.set_num_threads(4)
 from engine import Engine
 eng=Engine(device='cpu')
 rows=[]
 def render(v,desc,seed,uid,text,voice=None,marks=None,rate=1.0):
  started=time.monotonic()
  kw=dict(description=desc,seed=seed,steps=8,rate=rate)
  if voice is None: kw['no_reference']='anchor'
  else: kw['voice']=voice
  y,info=eng.synth(marks or text,**kw)
  if info.get('watermark') is None: raise RuntimeError('Expected native BlueMagpie watermark metadata')
  x=np.asarray(y,dtype=np.float32).reshape(-1)
  if not np.isfinite(x).all() or len(x)<8000 or np.max(np.abs(x))<1e-4: raise ValueError('Invalid waveform')
  dest=out/v/(uid+'.wav');dest.parent.mkdir(exist_ok=True);sf.write(dest,x,16000,subtype='PCM_16')
  row=dict(candidate=v,id=uid,text=text,synthesis_text=marks or text,description=desc,seed=seed,rate=rate,seconds=len(x)/16000,sha256=sha(dest),file=str(dest.relative_to(out)),voice_source=info.get('voice_source'),watermark=info.get('watermark'),elapsed_seconds=round(time.monotonic()-started,2),status='candidate; native speaker review required')
  rows.append(row)
  (out/'blue-native-report.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2,default=str),encoding='utf-8')
  print(v,uid,round(row['seconds'],2),row['elapsed_seconds'],flush=True)
  page()
  return info,row
 def page():
  esc=html.escape
  h=['<!doctype html><html lang="zh-TW"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>台灣華語配音 · POC-02</title><style>body{font:16px/1.6 system-ui;background:#152333;color:#eff7ff;max-width:960px;margin:2rem auto;padding:1rem}section{border:1px solid #4c6278;border-radius:12px;padding:1rem;margin:1rem 0}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:12px}audio{width:100%}small{color:#bacbdc}</style><h1>台灣華語配音 · POC-02</h1><p>BlueMagpie V2 原生定裝，不使用 Qwen 參考。全部為 AI 合成語音，保留原生浮水印，尚未驗收。</p>']
  for uid,text in [('cast',CAST_TEXT),('diagnostic',DIAGNOSTIC)]+[(l['id'],l['text']) for l in LINES]:
   h.append('<section><h2>'+esc(text)+'</h2><div class="grid">')
   for row in [r for r in rows if r['id']==uid]:
    h.append('<div><b>聲線 '+esc(row['candidate'])+'</b><p><small>'+str(round(row['seconds'],2))+' 秒</small></p><audio controls preload="none" src="'+esc(row['file'],quote=True)+'"></audio></div>')
   h.append('</div></section>')
  (out/'index.html').write_text('\n'.join(h),encoding='utf-8')
 for v,desc,seed in VOICES:
  info,cast=render(v,desc,seed,'cast',CAST_TEXT)
  voice=np.asarray(info['voice']);np.save(out/v/'voice.npy',voice)
  (out/v/'cast.json').write_text(json.dumps(cast,ensure_ascii=False,indent=2,default=str),encoding='utf-8')
  render(v,desc,seed+1,'diagnostic',DIAGNOSTIC,voice)
  for n,l in enumerate(LINES):
   marks={
    'launch':'先鋒，已獲准[出擊]{重}！',
    'secured':'據點已成功佔領。',
    'hq-critical':'我方基地快撐不住了！請[立刻]{重}返回！',
    'damage':'[小心]{重}！你的機體受損太嚴重了！',
   }[l['id']]
   render(v,desc+' 說話方式：'+l['direction'],seed+20+n,l['id'],l['text'],voice,marks,1.1 if l['id'] in ('hq-critical','damage') else 1.0)
if __name__=='__main__':main()
