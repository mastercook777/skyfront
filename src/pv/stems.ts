import {campaignRelease} from '../campaign-release';
import {director,extended,breathing,pictureTime,directorRoute,directorGain,cabinGain,cabinOffset} from './director';
import {acts,ashStart,memoryStart,visionsStart,horizonStart,airwayStart,type AshReview,type Shot} from './edit';
import {calls,conformVoice,crewGain} from './voice-edit';
import type {Bus} from './mix';

type Stem={controller:AbortController,buffer?:AudioBuffer,pending?:Promise<void>};
type Voice={gain:number,src:AudioBufferSourceNode,level:GainNode,origin:number,driftSince?:number};
export const layers=['music','air','fx'] as const;
export type Score='r2'|'r3'|'r4'|'ace-a'|'ace-b'|'b3';
export const groundedLab=(url:Pick<Location,'pathname'|'search'>=location)=>{
 const query=new URLSearchParams(url.search);
 return url.pathname?.endsWith('/campaign-pv-studio.html')&&query.get('lab')==='grounded'&&query.get('cut')!=='165';
};
export function selectedScore(url:Pick<Location,'pathname'|'search'>=location):Score{
 const query=new URLSearchParams(url.search),score=query.get('score');
 if(directorRoute(url)&&(!score||score==='b3'))return 'b3';
 if(groundedLab(url))return score==='ace-a'||score==='ace-b'?score:'r3';
 if(score==='b3'&&query.get('plates')==='1'&&query.get('cut')!=='165'){
  return url.pathname?.endsWith('/campaign-pv-studio.html')?'b3':'r4';
 }
 if(query.get('cut')!=='165'&&(score==='r4'||(!score&&query.get('plates')==='1')))return 'r4';
 return score==='r2'?'r2':'r3';
}
export const baseScore=(score:Score)=>score==='r4'||score==='b3'?'r4':score==='r2'?'r2':'r3';
export function ashReview(url:Pick<Location,'pathname'|'search'>):AshReview{
 if(directorRoute(url))return 7;
 const q=new URLSearchParams(url.search);
 if(!url.pathname?.endsWith('/campaign-pv-studio.html')||q.get('plates')!=='1'||q.get('cut')==='165'||groundedLab(url))return 0;
 return q.get('ash')==='r23'?7:q.get('ash')==='r16'?5:q.get('ash')==='r14'?4:0;
}
type Part={bus:Bus,path:string,start?:number,callback?:boolean};
export function stemPaths(index:number,score:Score='r3',ash=false,plates:boolean|'p5'|'p10'=false,review:AshReview=0):Part[]{
 const id=acts[index].id;
 const music=score==='b3'?'b3':score==='r4'?(['04','05','06'].includes(id)?'r4':'r3'):id==='04'?score:baseScore(score);
 const parts:Part[]=layers.filter(b=>b!=='music'||(score==='b3'?id!=='07':index!==0)).map(bus=>{
  if(extended&&review===7&&(index===3||index===4)){
   // Keep the B3 endings on the horizon cut and the landing. The room
   // and distant blast tail play alone before each score entry.
   const recut=breathing&&(bus==='fx'||(index===4&&bus==='air'));
   const folder=bus==='music'?music:recut?'p15':'p14';
   return {bus,path:'./pv-review/'+folder+'/'+bus+'-'+id+'.mp3',start:bus==='music'?(index===3?3:4):0};
  }
  const spot=plates&&(bus==='air'?index<4:bus==='fx'&&[1,4,5,6].includes(index));
  const folder=bus==='music'?music:typeof plates==='string'?plates:spot?'plates':'r2';
  return {bus,path:'./pv-review/'+folder+'/'+bus+'-'+id+'.mp3'};
 });
 if(ash&&index===0)parts.push({bus:'voice',path:'./pv-review/voice/ash-01-r6b.mp3',start:ashStart});
 if(ash&&index===1)parts.push({bus:'voice',path:'./pv-review/voice/ash-02-r9.mp3',start:memoryStart});
 if(ash&&index===2)parts.push({bus:'voice',path:'./pv-review/voice/ash-03-r10.mp3',start:visionsStart});
 if(ash&&plates&&review>=4&&index===3)parts.push({bus:'voice',path:'./pv-review/voice/ash-04-r14.mp3',start:horizonStart});
 if(ash&&plates&&review===7){
  const folder='./pv-review/r23/';
  if(index===4||index===5)parts.push({bus:'voice',path:folder+(index===4?'ash-05-r19b':'ash-06-r21')+'.mp3'});
  if(director&&index===5)parts.push({bus:'air',path:'./pv-review/p10/air-01.mp3',start:cabinOffset,callback:true});
  if(index===6)for(const {bus,file,start} of calls)parts.push({bus,path:folder+file+'.mp3',start});
 }
 if(ash&&plates&&review===5&&index===4)parts.push({bus:'voice',path:'./pv-review/voice/ash-05-r16.mp3',start:airwayStart});
 return parts;
}
// The picture remains the only clock. Retain at most two acts and never attach a
// late decode directly to the output. A subsequent playing frame admits it.
export class ReviewStems{
 private cache=new Map<string,Stem>();
 private voices=new Map<string,Voice>();
 private endedNarration?:string;
 private endedRadio=new Set<string>();
 private index=-1;
 private score:Score=campaignRelease?'b3':selectedScore();
 private requested=this.score;
 private review:AshReview=campaignRelease?7:ashReview(location);
 select(score:Score,s:Shot){
  this.requested=score;
  this.index=-1;
  this.warm(s);
 }
 private active=true;
 constructor(private ctx:AudioContext,private gains:Map<Bus,GainNode>,private report:(msg:string)=>void,private ash=false,private plates=false){}
 private parts(index:number,score:Score){return stemPaths(index,score,this.ash,this.plates?'p10':false,this.review)}
 warm(s:Shot){
  const index=Number(s.act)-1;
  if(!this.active||index===this.index)return;
  this.index=index;
  const wanted=this.parts(index,this.requested);
  if(index+1<acts.length)wanted.push(...this.parts(index+1,this.requested));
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
 primed(s:Shot){
  return this.active&&this.parts(Number(s.act)-1,this.requested).every(({path})=>this.cache.get(path)?.buffer);
 }
 ready(s:Shot){
  this.warm(s);
  return Promise.all(this.parts(this.index,this.requested).map(({path})=>this.cache.get(path)?.pending));
 }
 private async load(path:string,job:Stem,retry=false):Promise<void>{
  const {signal}=job.controller;
  try{
   const r=await fetch(path,{signal,...(retry?{cache:'reload' as const}:{})});
   if(!r.ok)throw Error(String(r.status));
   const data=await r.arrayBuffer();
   if(signal.aborted)return;
   const decoded=await this.ctx.decodeAudioData(data);
   if(!signal.aborted)job.buffer=conformVoice(this.ctx,decoded,path);
  }catch{
   if(signal.aborted)return;
   if(!retry&&this.active)return await this.load(path,job,true);
   this.report('Audio unavailable: '+path);
   // The legacy opening has rail joints under the airliner. Never
   // import those handles when a P10 action track cannot be fetched.
   if(path.includes('/p10/')&&!path.endsWith('/fx-01.mp3')&&!path.endsWith('/fx-02.mp3'))
    await this.load(path.replace('/p10/','/p5/'),job);
   if(path.includes('/r4/'))await this.load(path.replace('/r4/','/r3/'),job);
   if(/\/(plates|p5)\//.test(path))await this.load(path.replace(/\/(plates|p5)\//,'/r2/'),job);
  }
 }
 get launchAir(){
  if(this.index!==6)return;
  const path=this.parts(this.index,this.requested).find(part=>part.bus==='air')?.path;
  return path?this.cache.get(path)?.buffer:undefined;
 }
 private release(key:string,v:Voice,overlap=false){
  const now=this.ctx.currentTime;
  v.level.gain.cancelScheduledValues(now);
  if(overlap){
   v.level.gain.setValueAtTime(v.level.gain.value,now);
   v.level.gain.linearRampToValueAtTime(0,now+.013);
  }else v.level.gain.setTargetAtTime(0,now,.003);
  v.src.stop(now+.02);this.voices.delete(key);
 }
 update(s:Shot,t:number,files:Map<Bus,AudioBuffer>){
  const previous=this.index;
  this.warm(s);
  const now=this.ctx.currentTime;
  const offset=acts[this.index].shots[0].start;
  // Air and effects have matching handles on adjacent acts. Use the
  // outgoing audio sample position for the splice, even on a late frame.
  const crossing=previous>=0&&this.index===previous+1;
  if(crossing){
   const air=this.parts(previous,this.score).find(x=>x.bus==='air');
   const tail=air&&this.voices.get(air.path);
   if(tail){
    const clock=acts[previous].shots[0].start+now-tail.origin;
    if(clock>=offset&&Math.abs(clock-t)<.145)t=clock;
   }
  }
  // Never let the placeholder leak into a B3 audition, even if its load fails.
  if(this.score!==this.requested){
   const music=stemPaths(this.index,this.requested).find(x=>x.bus==='music');
   if(!music||this.cache.get(music.path)?.buffer||this.requested==='b3'){
    this.score=this.requested;this.index=-1;this.warm(s);
   }
  }
  const entries=this.parts(this.index,this.score);
  const narration=entries.find(e=>e.bus==='voice');
  const voiced=narration&&!files.has('voice')&&this.cache.get(narration.path)?.buffer&&
   (this.gains.get('voice')?.gain.value??1)>.001;
  const valid=new Set<string>();
  const play=(key:string,bus:Bus,buffer:AudioBuffer|undefined,position:number,gain=1)=>{
   // The audio clock can finish a frame before the picture reaches the
   // out point. A natural ending stays final until a seek, pause or loop.
   const radio=bus==='radio'&&!files.has('radio');
   const speech=radio||key===narration?.path;
   if(radio?this.endedRadio.has(key):key===narration?.path&&this.endedNarration===key)return;
   // A cold draw can span the first syllable. Schedule narration on the
   // audio clock before the cut, retaining the normal offset after a seek.
   const ahead=speech?1.2:0;
   if(!buffer||position < -ahead||position>=buffer.duration)return;
   valid.add(key);
   const old=this.voices.get(key);
   if(old){
    if(old.gain!==gain){
     old.level.gain.setTargetAtTime(gain,now,.025);
     old.gain=gain;
    }
    // Keep the spoken take continuous under load. Explicit seeks, loops
    // and pauses release it before the next playback position is admitted.
    if(speech)return;
    // A slow first draw can leave this frame's timestamp stale. The next
    // frame catches up. Only resync persistent drift, never a single stall.
    if(Math.abs(now-old.origin-position)<.145){old.driftSince=undefined;return}
    old.driftSince??=now;
    if(now-old.driftSince<.12)return;
    this.release(key,old);
   }
   const level=this.ctx.createGain(),src=this.ctx.createBufferSource();
   const start=now+Math.max(0,-position);
   level.gain.setValueAtTime(0,start);level.gain.linearRampToValueAtTime(gain,start+.013);
   src.buffer=buffer;src.connect(level).connect(this.gains.get(bus)!);
   const v={src,level,gain,origin:now-position};
   this.voices.set(key,v);
   src.onended=()=>{
    src.disconnect();level.disconnect();
    if(this.voices.get(key)!==v)return;
    this.voices.delete(key);
    if(radio)this.endedRadio.add(key);
    else if(key===narration?.path)this.endedNarration=key;
   };
   src.start(start,Math.max(0,position));
  };
  for(const {bus,path,start=0,callback} of entries)if(!files.has(bus)){
   if(callback){
    if(pictureTime(t)>=149.84)play(path,bus,this.cache.get(path)?.buffer,t-offset-start,cabinGain(t));
    continue;
   }
   // The transport pass peaks under “high enough, far enough”. Leave the wind alone.
   if(director&&this.score==='b3'){
    const dialogue=(this.gains.get('voice')?.gain.value??1)>.001||(this.gains.get('radio')?.gain.value??1)>.001;
    // Replace rehearsal ducking. Do not stack two faders on one stem.
    const gain=dialogue||bus==='voice'||bus==='radio'?directorGain(bus,t):1;
    play(path,bus,this.cache.get(path)?.buffer,t-offset-start,gain);
    continue;
   }
   let gain=voiced&&bus==='fx'&&s.id==='03'?.43:1;
   // Keep the score and port machinery behind Ash. Solo stems stay at unity.
   if(voiced&&this.index===1&&this.endedNarration!==narration.path){
    if(bus==='music'&&this.score!=='b3')gain=.55;
    if(bus==='fx')gain=.6;
   }
   // Leave the map reveal at full level. Fade under the first words.
   // B3 already carries the narration envelope for acts II and III.
   if(this.score!=='b3'&&voiced&&this.index===2&&this.endedNarration!==narration.path&&bus==='music'&&t-offset>=visionsStart-.12)gain=.58;
   // Keep the authorization ping and escort audible under the narrator.
   // The 90 s music cut and the 93.51 s impact retain the P7 master levels.
   if(voiced&&this.index===3&&s.id!=='17'){
    if(bus==='music')gain=this.score==='b3'?.53:.46;
    if(bus==='fx')gain=s.id==='16'?.38:.62;
   }
   // Carry the hydraulic movement through the cut but keep the rifle and
   // flyover behind Ash. Leave the runway wind and solo stems untouched.
   if(voiced&&this.index===4){
    const admission=s.id==='21'&&t>=114.26;
    if(bus==='music'){
     // B3 peaks on the lead-in to Ash's admission. Leave room for
     // the flyby, then ease down before the first quiet syllable.
     gain=this.score==='b3'?.64-.32*Math.min(1,Math.max(0,(t-112.80)/.56)):admission?.18:.40;
    }
    if(bus==='fx')gain=admission?.14:s.id==='19'?.60:s.id==='22'?1:.33;
   }
   if(this.review===7){
    if(voiced&&this.index===5&&bus==='music')gain=crewGain(t-offset);
    if(bus==='voice'&&this.index>=4)gain=this.index===4?1.09:1.22;
    if(this.index===6&&bus==='fx'&&(this.gains.get('radio')?.gain.value??1)>.001&&t>161.74)gain=.61;
   }
   play(path,bus,this.cache.get(path)?.buffer,t-offset-start,gain);
  }
  for(const [bus,buf] of files)play('local/'+bus,bus,buf,t);
  for(const [key,v] of this.voices)if(!valid.has(key))this.release(key,v,crossing);
 }
 pause(){this.endedRadio.clear();this.endedNarration=undefined;for(const [key,v] of this.voices)this.release(key,v)}
 dispose(){this.active=false;this.pause();for(const job of this.cache.values())job.controller.abort();this.cache.clear()}
}
