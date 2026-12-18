import {BATTLE_MUSIC_TRACKS,buildLoopAudition,type BattleMusicTrack} from './battle-music-loop';
import {audioContext} from './runtime-audio';
const byId=<T extends HTMLElement>(id:string)=>document.getElementById(id) as T;
const tracks=byId('tracks'),status=byId('status'),now=byId('now'),stopButton=byId<HTMLButtonElement>('stop'),progress=byId('progress'),bar=progress.querySelector<HTMLElement>('.bar')!;
const labels=['原版 · 整曲循环','候选 A · 原版','候选 A+ · 音量平衡','候选 B · 备选'];
let generation=0,active:AudioBufferSourceNode|null=null,gain:GainNode|null=null,raf=0,cache:{id:string,buffer:AudioBuffer}|null=null,abort:AbortController|null=null;
const clock=(sec:number)=>Math.floor(sec/60)+':'+(sec%60).toFixed(2).padStart(5,'0');
function displayProgress(fraction:number){const p=Math.min(100,Math.max(0,fraction*100));bar.style.width=p+'%';progress.setAttribute('aria-valuenow',String(Math.round(p)));}
function stop(reset=true){
 generation++;abort?.abort();abort=null;cancelAnimationFrame(raf);
 if(active){const source=active,g=gain;source.onended=null;
  const t=source.context.currentTime;
  if(g){g.gain.cancelScheduledValues(t);g.gain.setTargetAtTime(0,t,.007);}
  source.onended=()=>{source.disconnect();g?.disconnect();};
  try{source.stop(t+.035);}catch{source.disconnect();g?.disconnect();}
 }
 active=null;gain=null;stopButton.disabled=true;
 document.querySelectorAll('button.active').forEach(b=>b.classList.remove('active'));
 if(reset){status.textContent='已停止';displayProgress(0);}
}
async function play(track:BattleMusicTrack,index:number,button:HTMLButtonElement){
 stop(false);const ticket=generation;now.textContent=track.title+' · '+labels[index];status.textContent='正在加载音频…';displayProgress(0);
 button.classList.add('active');stopButton.disabled=false;
 const controller=new AbortController();abort=controller;
 try{
  const ctx=audioContext();await ctx.resume();
  if(ticket!==generation)return;
  let buffer=cache?.id===track.id?cache.buffer:null;
  if(!buffer){
   const response=await fetch(import.meta.env.BASE_URL+track.path,{signal:controller.signal});
   if(!response.ok)throw Error('HTTP '+response.status);
   buffer=await ctx.decodeAudioData(await response.arrayBuffer());
   if(ticket!==generation)return;
   cache={id:track.id,buffer};
  }
  const sample=buildLoopAudition(buffer,index===0?null:track.choices[index-1]);
  const clip=ctx.createBuffer(sample.channels.length,sample.channels[0].length,sample.sampleRate);
  sample.channels.forEach((channel,c)=>clip.copyToChannel(channel,c));
  const source=ctx.createBufferSource(),level=ctx.createGain();source.buffer=clip;source.connect(level).connect(ctx.destination);
  const begin=ctx.currentTime+.025;level.gain.setValueAtTime(0,begin);level.gain.linearRampToValueAtTime(1,begin+.04);level.gain.setValueAtTime(1,begin+clip.duration-.04);level.gain.linearRampToValueAtTime(0,begin+clip.duration);
  active=source;gain=level;abort=null;
  source.onended=()=>{source.disconnect();level.disconnect();if(ticket!==generation)return;active=null;gain=null;cancelAnimationFrame(raf);displayProgress(1);status.textContent='试听结束 · 可重播或切换版本';stopButton.disabled=true;button.classList.remove('active');};
  const tick=()=>{if(ticket!==generation)return;const elapsed=Math.max(0,ctx.currentTime-begin);displayProgress(elapsed/clip.duration);status.textContent=elapsed<sample.seamTime?'播放中 · 循环前':'播放中 · 已跨过循环点';if(elapsed<clip.duration)raf=requestAnimationFrame(tick);};
  source.start(begin);tick();
 }catch(error){if(ticket!==generation)return;stop(false);status.textContent='试听失败，请重试：'+(error instanceof Error?error.message:String(error));}
}
BATTLE_MUSIC_TRACKS.forEach((track,i)=>{
 const section=document.createElement('section');section.className='track';
 const heading=document.createElement('h2');heading.textContent=(i===0?'地图 01 · ':'地图 02 · ')+track.title;section.append(heading);
 const caption=document.createElement('p');caption.textContent=track.bpm+' BPM · G minor';section.append(caption);
 const choices=document.createElement('div');choices.className='choices';
 labels.forEach((label,index)=>{
  const button=document.createElement('button');button.type='button';button.dataset.track=track.id;button.dataset.choice=String(index);
  const title=document.createElement('span');title.textContent='▶ '+label;if(index===2)title.className='rec';
  const note=document.createElement('small'),point=track.choices[index-1];note.textContent=point?.level?(point.overlap?'+2 dB · 衔接微调':'+2 dB · 四小节复原'):point?clock(point.end)+' → '+clock(point.start):'曲尾 → 曲首';
  button.append(title,note);button.addEventListener('click',()=>void play(track,index,button));choices.append(button);
 });
 section.append(choices);tracks.append(section);
});
stopButton.addEventListener('click',()=>stop());
window.addEventListener('pagehide',()=>stop());
