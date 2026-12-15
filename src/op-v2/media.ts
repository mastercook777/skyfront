// Fallback for browsers that expose HTML audio but no Web Audio context.
// Use the same verified full file, including its tail, and follow the media
// clock through seeks and stalls. Do not estimate playback from wall time.
export class TakeOneMedia{
 private player=new Audio();
 private active=false;
 private pending?:()=>void;
 async prepare(url:string){
  this.use(null);
  const a=this.player;
  this.active=true;
  await new Promise<void>((resolve,reject)=>{
   const finish=(ok:boolean)=>{
    a.onloadedmetadata=null;a.onerror=null;this.pending=undefined;
    if(ok)resolve();else reject(Error('Take 1 metadata unavailable'));
   };
   this.pending=()=>finish(false);
   a.onloadedmetadata=()=>finish(Math.abs(a.duration-104.712)<.3);
   a.onerror=this.pending;
   a.preload='auto';a.src=url;a.load();
  });
 }
 use(_empty:null){
  this.pending?.();
  this.stop();
  if(this.active){
   this.player.removeAttribute('src');this.player.load();
   this.active=false;
  }
 }
 get end(){return this.player.duration}
 get time(){return this.player.ended?this.end:this.player.currentTime}
 get running(){return this.player.ended||!this.player.paused}
 setMuted(muted:boolean){this.player.muted=muted}
 resume(){return this.player.play()}
 startAt(offset:number){this.playAt(offset);return this.resume()}
 playAt(offset:number,_fade=0){this.player.currentTime=Math.min(this.end,Math.max(0,offset))}
 stop(){this.player.pause()}
 depart(){this.stop()}
 fadeOut(_seconds:number){this.stop()}
}
