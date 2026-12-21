import type {DepartureLink} from './departure-link';
import {releaseAssetImage} from './asset-network';
// Scene-owned events, render loops, timers and resources. Standalone labs
// use the same mount contract; the persistent runtime disposes on exit.
export class SceneScope{
 // Set only on committed navigation between the Hub and VR practice.
 keepReadyRoom=false;
 departureLink?:DepartureLink;
 // Transfer one painted standby frame, never a second WebGL scene.
 pvRail?:{cover:HTMLDivElement;release:()=>void};

 private closed=false;
 private cleanups:(()=>void)[]=[];
 private departure:((defer:boolean)=>void)[]=[];
 private snapshots:(()=>void)[]=[];
 onDeparture(fn:(defer:boolean)=>void){if(!this.closed)this.departure.push(fn);}
 fadeDeparture(defer=false){for(const fn of this.departure.splice(0))try{fn(defer);}catch(e){console.warn('Scene departure audio',e);}}
 onSnapshot(fn:()=>void){if(!this.closed)this.snapshots.push(fn);}
 refreshSnapshot(){for(const fn of this.snapshots)try{fn();}catch(e){console.warn('Scene snapshot',e);}}
 private frames=new Set<number>();
 private timers=new Set<number>();
 constructor(readonly runtime=false){}
 get active(){return !this.closed;}
 own(fn:()=>void){if(this.closed){fn();return;}this.cleanups.push(fn);}
 events<T extends EventTarget|null>(target:T):T{
  if(!target)return target;
  const scope=this;
  return {addEventListener(type:string,listener:EventListenerOrEventListenerObject|null,options?:boolean|AddEventListenerOptions){
   if(!scope.active||!listener)return;
   target.addEventListener(type,listener,options);
   scope.own(()=>target.removeEventListener(type,listener,typeof options==='boolean'?options:options?.capture??false));
  }} as unknown as T;
 }
 frame=(cb:FrameRequestCallback)=>{
  if(this.closed)return 0;
  const id=requestAnimationFrame(t=>{this.frames.delete(id);if(this.active)cb(t);});this.frames.add(id);return id;
 };
 cancelFrame=(id:number)=>{cancelAnimationFrame(id);this.frames.delete(id);};
 later=(cb:()=>void,ms=0)=>{if(this.closed)return 0;const id=window.setTimeout(()=>{this.timers.delete(id);if(this.active)cb();},ms);this.timers.add(id);return id;};
 clearLater=(id:number)=>{clearTimeout(id);this.timers.delete(id);};
 image<T extends HTMLImageElement>(image:T):T{this.own(()=>releaseAssetImage(image));return image;}
 dispose(){
  if(this.closed)return;this.closed=true;
  this.departureLink?.dispose();this.departureLink=undefined;
  for(const id of this.frames)cancelAnimationFrame(id);this.frames.clear();
  for(const id of this.timers)clearTimeout(id);this.timers.clear();
  for(const fn of this.cleanups.reverse()){try{fn();}catch(e){console.warn('Scene cleanup',e);}}this.cleanups=[];
 }
}
