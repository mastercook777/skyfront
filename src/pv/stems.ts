import {acts,type Shot} from './edit';
import type {Bus} from './mix';

type Stem={controller:AbortController,buffer?:AudioBuffer,pending?:Promise<void>};
type Voice={src:AudioBufferSourceNode,level:GainNode,origin:number,driftSince?:number};
export const layers=['music','air','fx'] as const;
export type Score='r2'|'r3';
export const selectedScore=():Score=>new URLSearchParams(location.search).get('score')==='r2'?'r2':'r3';
export function stemPaths(index:number,score:Score='r3'){
 const id=acts[index].id;
 return layers.filter(b=>b!=='music'||index!==0).map(bus=>({bus,path:'./pv-review/'+(bus==='music'?score:'r2')+'/'+bus+'-'+id+'.mp3'}));
}
// The picture remains the only clock. Retain at most two acts and never attach a
// late decode directly to the output. A subsequent playing frame admits it.
export class ReviewStems{
 private cache=new Map<string,Stem>();
 private voices=new Map<string,Voice>();
 private index=-1;
 private score=selectedScore();
 private requested=this.score;
 select(score:Score,s:Shot){
  this.requested=score;
  this.index=-1;
  this.warm(s);
 }
 private active=true;
 constructor(private ctx:AudioContext,private gains:Map<Bus,GainNode>,private report:(msg:string)=>void){}
 warm(s:Shot){
  const index=Number(s.act)-1;
  if(!this.active||index===this.index)return;
  this.index=index;
  const wanted=stemPaths(index,this.requested);
  if(index+1<acts.length)wanted.push(...stemPaths(index+1,this.requested));
  if(this.requested!==this.score)wanted.push(...stemPaths(index,this.score).filter(x=>x.bus==='music'));
  for(const [path,job] of this.cache)if(!wanted.some(part=>part.path===path)){
   job.controller.abort();this.cache.delete(path);
  }
  for(const {path} of wanted)if(!this.cache.has(path)){
   const job:Stem={controller:new AbortController()};
   this.cache.set(path,job);
   job.pending=this.load(path,job);
  }
 }
 ready(s:Shot){
  this.warm(s);
  return Promise.all(stemPaths(this.index,this.requested).map(({path})=>this.cache.get(path)?.pending));
 }
 private async load(path:string,job:Stem){
  const {signal}=job.controller;
  try{
   const r=await fetch(path,{signal});
   if(!r.ok)throw Error(String(r.status));
   const data=await r.arrayBuffer();
   if(signal.aborted)return;
   const decoded=await this.ctx.decodeAudioData(data);
   if(!signal.aborted)job.buffer=decoded;
  }catch{if(!signal.aborted)this.report('Audio unavailable: '+path)}
 }
 private release(key:string,v:Voice){
  const now=this.ctx.currentTime;
  v.level.gain.cancelScheduledValues(now);
  v.level.gain.setTargetAtTime(0,now,.003);
  v.src.stop(now+.02);this.voices.delete(key);
 }
 update(s:Shot,t:number,files:Map<Bus,AudioBuffer>){
  this.warm(s);
  const now=this.ctx.currentTime;
  const offset=acts[this.index].shots[0].start;
  // Keep the old cue playing until its replacement can start on this frame.
  if(this.score!==this.requested){
   const music=stemPaths(this.index,this.requested).find(x=>x.bus==='music');
   if(!music||this.cache.get(music.path)?.buffer){
    this.score=this.requested;this.index=-1;this.warm(s);
   }
  }
  const entries=stemPaths(this.index,this.score);
  const valid=new Set<string>();
  const play=(key:string,bus:Bus,buffer:AudioBuffer|undefined,position:number)=>{
   if(!buffer||position<0||position>=buffer.duration)return;
   valid.add(key);
   const old=this.voices.get(key);
   if(old){
    // A slow first draw can leave this frame's timestamp stale. The next
    // frame catches up. Only resync persistent drift, never a single stall.
    if(Math.abs(now-old.origin-position)<.145){old.driftSince=undefined;return}
    old.driftSince??=now;
    if(now-old.driftSince<.12)return;
    this.release(key,old);
   }
   const level=this.ctx.createGain(),src=this.ctx.createBufferSource();
   level.gain.setValueAtTime(0,now);level.gain.linearRampToValueAtTime(1,now+.013);
   src.buffer=buffer;src.connect(level).connect(this.gains.get(bus)!);
   const v={src,level,origin:now-position};
   this.voices.set(key,v);
   src.onended=()=>{src.disconnect();level.disconnect();if(this.voices.get(key)===v)this.voices.delete(key)};
   src.start(now,position);
  };
  for(const {bus,path} of entries)if(!files.has(bus))play(path,bus,this.cache.get(path)?.buffer,t-offset);
  for(const [bus,buf] of files)play('local/'+bus,bus,buf,t);
  for(const [key,v] of this.voices)if(!valid.has(key))this.release(key,v);
 }
 pause(){for(const [key,v] of this.voices)this.release(key,v)}
 dispose(){this.active=false;this.pause();for(const job of this.cache.values())job.controller.abort();this.cache.clear()}
}
