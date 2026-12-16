import {decodeAssetImage,releaseAssetImage} from '../asset-network';
import {TITLE_ANCHOR} from '../sortie-timeline';
import {idle} from './wind';
import type {Cel,Reply} from './cels/types';

const fps=30;
export function exposure(time:number,reduced:boolean){
 return reduced?0:Math.floor(Math.max(0,time-TITLE_ANCHOR)*fps+1e-7)%360;
}

// Each worker can have one outstanding cel. Coalesce skipped frames during
// playback and always service the latest requested pose after a seek.
export class PortraitCast {
 private art=new Image();
 private ctx:CanvasRenderingContext2D;
 private worker?:Worker;
 private local?:Cel;
 private requested=0;
 private busy=false;
 private disposed=false;
 private ready?:()=>void;
 private tone!:CanvasGradient;
 private fade!:CanvasGradient;
 constructor(canvas:HTMLCanvasElement,private rose:boolean,private strong=false,private seated=false){
  this.ctx=canvas.getContext('2d',{willReadFrequently:true})!;
  canvas.style.transformOrigin=rose?'62% 95%':'54% 96%';
  this.art.src=import.meta.env.BASE_URL+'op/cast-v2/'+(rose?'operator':'pilot')+'-ink.png';
 }
 async prepare(){
  await decodeAssetImage(this.art);
  if(this.disposed)return;
  const c=this.ctx,dst=c.canvas;
  // Preserve U2's scale, bottom registration and 10px inset. The pilot's
  // lifted crest needs another 45 source pixels above the old plate.
  dst.width=this.art.naturalWidth;dst.height=this.rose?960:1005;
  if(!this.rose)dst.dataset.crest='extended';
  const y=this.rose?10:55;
  this.tone=c.createLinearGradient(0,y,0,y+960);
  this.tone.addColorStop(0,'#ffe4ba0a');this.tone.addColorStop(.52,'#00112a00');this.tone.addColorStop(1,'#071b367a');
  this.fade=c.createLinearGradient(0,y+960*(this.rose?.87:.9),0,dst.height);
  this.fade.addColorStop(0,'#000');this.fade.addColorStop(1,'#0000');
  if(!this.rose){c.drawImage(this.art,0,y);this.grade()}
  if(typeof Worker==='undefined'||typeof OffscreenCanvas==='undefined'||typeof createImageBitmap==='undefined'){
   return this.fallback()
  }
  try{
   const ink=await createImageBitmap(this.art);
   if(this.disposed){ink.close();return}
   const w=this.worker=new Worker(new URL('./cels/worker.ts',import.meta.url),{type:'module'});
   await new Promise<void>((ok,fail)=>{
    this.ready=ok;this.busy=true;
    w.onerror=event=>{event.preventDefault();console.warn('Portrait worker',event.message);void this.fallback().catch(fail)};
    w.onmessage=({data:{frame,bitmap}}:MessageEvent<Reply>)=>{
     if(!this.disposed&&this.worker===w){
      this.show(bitmap,frame,true);
      this.busy=false;this.ready?.();this.ready=undefined;
      this.schedule()
     }
     bitmap.close()
    };
    w.postMessage({rose:this.rose,strong:this.strong,ink,frame:0},[ink]);
   })
  }catch(error){if(this.local)throw error;await this.fallback()}
 }
 private async fallback(){
  this.worker?.terminate();this.worker=undefined;this.busy=false;
  const factory=this.rose?(await import('./cels/operator.js')).operatorCels:(await import('./cels/pilot.js')).pilotCels;
  if(this.disposed)return;
  this.local=factory(this.art,this.strong);
  this.show(this.local(this.requested/fps),this.requested,false);
  this.ready?.();this.ready=undefined;
 }
 private grade(){
  // The seated uniform meets a physical belt. Never feather it into the chair.
  if(this.seated)return;
  const c=this.ctx;
  c.globalCompositeOperation='source-atop';c.fillStyle=this.tone;c.fillRect(0,0,c.canvas.width,c.canvas.height);
  c.globalCompositeOperation='destination-in';c.fillStyle=this.fade;c.fillRect(0,0,c.canvas.width,c.canvas.height);
  c.globalCompositeOperation='source-over'
 }
 private show(image:CanvasImageSource,frame:number,cropped:boolean){
  const c=this.ctx,x=this.rose?0:136,y=this.rose?10:0,w=this.rose?820:540,h=this.rose?950:410;
  c.save();c.beginPath();c.rect(x,y,w,h);c.clip();c.clearRect(x,y,w,h);
  c.drawImage(image,cropped?x:-80,y);this.grade();c.restore();
  const a=c.canvas.dataset;
  a.hairCel=String(frame);a.rig=this.rose?'rose-4':'ash-2';
  a.renderer=cropped?'worker':'inline';
  a.blink=(this.rose?[3.74,9.83]:[4.47,10.2]).some(t=>Math.abs(frame/fps-t)<(this.rose?.096:.092))?'closed':'open';
 }
 private schedule(){
  if(this.busy||this.disposed||String(this.requested)===this.ctx.canvas.dataset.hairCel)return;
  if(this.worker){this.busy=true;this.worker.postMessage({frame:this.requested})}
  else if(this.local)this.show(this.local(this.requested/fps),this.requested,false);
 }
 draw(time:number,reduced:boolean){
  const {y,zoom,roll}=idle(Math.max(0,time-TITLE_ANCHOR),this.rose,this.seated),style=this.ctx.canvas.style;
  style.translate=reduced||this.seated?'none':'0 '+y.toFixed(4)+'%';
  style.rotate=reduced||this.seated?'none':roll.toFixed(4)+'deg';
  style.scale=reduced?'none':(this.seated?'1 ':'')+zoom.toFixed(6);
  this.requested=exposure(time,reduced);
  this.schedule()
 }
 dispose(){
  this.disposed=true;this.worker?.terminate();this.worker=undefined;
  this.local=undefined;this.ready?.();releaseAssetImage(this.art);
 }
}
