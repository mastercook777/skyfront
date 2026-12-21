import {director} from './director';
import {SceneScope} from '../scene-scope';
import {activateAudio} from '../runtime-audio';
import {at,end,zh,type Shot} from './edit';
import {Mix} from './mix';
import {Picture} from './picture';
export class Player{
 time=0;
 playing=false;
 loop=false;
 subtitles=zh;
 muted=false;
 errors:string[]=[];
 frames:number[]=[];
 picture:Picture;
 mix?:Mix;
 private stamp=0;
 private resume=false;
 private waiting=false;
 private pending=0;
 private serial=0;
 private prepared='';
 private primed=0;
 private preload(next:number){
  this.primed=0;
  const serial=this.serial;
  void this.picture.warm(next).then(()=>{
   if(!this.closed&&this.serial===serial)this.primed=next;
  }).catch(()=>{});
 }
 private audioRequest=0;
 private current='';
 private closed=false;
 private seen=new Set<string>();
 private start=performance.now();
 readyMs=0;
 constructor(private owner:SceneScope,readonly canvas:HTMLCanvasElement,private update:(shot:Shot)=>void,
  private finish:()=>void,private fail:(err:unknown)=>void,private studioMix=false){
  try{this.muted=localStorage.getItem('skyfront.opening.muted')==='1'}catch{}
  const width=matchMedia('(pointer:coarse)').matches?960:1280;
  canvas.width=width;canvas.height=width*9/16;
  this.picture=new Picture(canvas.getContext('2d',{alpha:false})!);
  owner.own(()=>{this.closed=true;this.serial++;this.mix?.dispose();this.picture.dispose()});
  const pause=()=>{this.resume=this.resume||this.playing;this.pause()};
  const resume=()=>{if(this.resume&&!document.hidden){this.resume=false;this.play()}};
  owner.events(window).addEventListener('blur',pause);
  owner.events(window).addEventListener('focus',resume);
  owner.events(document).addEventListener('visibilitychange',()=>document.hidden?pause():resume());
 }
 sound(){
  if(!this.mix)try{this.mix=new Mix(this.muted,m=>this.errors.push(m),this.studioMix||director,!!this.picture.review);this.mix.warm(at(this.time))}catch{this.errors.push('Web Audio unavailable')}
  return this.mix;
 }
 pause(){
  this.playing=false;this.audioRequest++;this.owner.cancelFrame(this.pending);this.mix?.pause();this.stamp=0;
  this.update(at(this.time));
 }
 play(){
  if(this.closed||this.playing)return;
  if(document.hidden){this.resume=true;return}
  activateAudio();this.sound();this.playing=true;
  if(this.time>=end)this.seek(0);
  else if(!this.waiting)this.render();
 }
 seek(t:number){
  this.audioRequest++;this.owner.cancelFrame(this.pending);this.mix?.pause();this.stamp=0;
  this.time=Math.min(end,Math.max(0,t));this.render();
 }
 private error(err:unknown){
  this.errors.push(String(err));this.pause();this.fail(err);
 }
 private render(){
  if(this.closed)return;
  const s=at(this.time);
  if(s.id!==this.current){
   // A warm cut keeps the clock, even across acts. Admit the new stems
   // before the first draw. A seek, loop or cold cut still waits for media.
   const crossing=this.prepared!==s.act;
   if(this.stamp&&this.primed===+s.id&&!this.waiting&&(!crossing||this.mix?.primed(s))){
    this.prepared=s.act;
    this.current=s.id;this.paint(s,crossing);this.preload(+s.id+1);
    return;
   }
   this.waiting=true;this.mix?.pause();
   const serial=++this.serial;
   const timer=this.owner.later(()=>{if(serial===this.serial){this.serial++;this.error('PV media timeout')}},12000);
   this.picture.warm(+s.id).then(()=>{
    if(serial!==this.serial||this.closed)return;
    this.owner.clearLater(timer);this.current=s.id;this.waiting=false;
    this.mix?.warm(s);this.stamp=0;this.paint(s);
    this.preload(+s.id+1);
   }).catch(e=>{this.owner.clearLater(timer);if(serial===this.serial&&!this.closed)this.error(e)});
  }else{
   if(this.waiting){this.serial++;this.waiting=false}
   this.paint(s);
  }
 }
 private paint(s:Shot,crossing=false){
  const p=(this.time-s.start)/(s.end-s.start);
  if(crossing)this.mix?.update(s,this.time,p);
  try{this.picture.draw(+s.id,p,this.time,this.subtitles.find(l=>l.start<=this.time&&this.time<l.end))}
  catch(e){this.error(e);return}
  if(!this.readyMs)this.readyMs=performance.now()-this.start;
  this.seen.add(s.id);
  this.canvas.dataset.shot=s.id;
  this.canvas.dataset.time=String(this.time);
  this.update(s);
  if(!this.playing)return;
  if(this.time>=end){this.pause();this.finish();return}
  if(!this.stamp&&this.prepared!==s.act&&this.mix){
   const wait=this.mix.ready(s);
   if(wait){
    const id=++this.audioRequest;
    let finished=false;
    const resume=()=>{
     if(finished||this.closed||id!==this.audioRequest||!this.playing||this.current!==s.id||this.waiting)return;
     finished=true;this.prepared=s.act;this.paint(s);
    };
    const deadline=this.owner.later(resume,2800);
    void wait.then(()=>{this.owner.clearLater(deadline);resume()});
    return;
   }
  }
  if(!crossing)this.mix?.update(s,this.time,p);
  if(!this.stamp)this.stamp=performance.now();
  const tick=(now:number)=>{
   if(!this.playing||this.closed)return;
   const ms=now-this.stamp;
   if(ms<1000/30-1){this.pending=this.owner.frame(tick);return}
   this.frames.push(ms);if(this.frames.length>20000)this.frames.splice(0,5000);
   this.stamp=now;
   // During a cold Studio cut the first draw can take over 250 ms.
   // Let the picture catch up with the playing stems on the next frame.
   // Bound long stalls below the shortest shot. Backgrounding pauses playback.
   const next=this.time+Math.min(ms*.001,(this.studioMix||director)&&this.mix?1:.25);
   if(this.loop&&next>=s.end){this.seek(s.start);return}
   this.time=Math.min(end,next);this.render();
  };
  this.pending=this.owner.frame(tick);
  if(this.stamp&&!this.waiting){
   try{this.picture.prepareHold(this.time)}
   catch(err){this.error(err)}
  }
 }
 stats(){
  const sorted=[...this.frames].sort((x,y)=>x-y);
  return {seen:[...this.seen],readyMs:this.readyMs,frames:sorted.length,p50:sorted[Math.floor(sorted.length*.5)],p95:sorted[Math.floor(sorted.length*.95)],peak:this.picture.peak,errors:this.errors};
 }
}
