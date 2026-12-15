import {decodeAssetImage,releaseAssetImage} from '../asset-network';
import {TITLE_ANCHOR} from '../sortie-timeline';
import {bangs,brow} from './bangs';
import {lids} from './lids';
import {back,wind,cycle,idle} from './wind';
import {silk} from './silk';
import {band,fringe} from './fringe';
import {book} from './ink-cast';
import {layers} from './locks';

type C=CanvasRenderingContext2D;
function surface(w:number,h:number){
 const a=document.createElement('canvas');a.width=w;a.height=h;
 return a.getContext('2d')!;
}
const scale=960/760,top=10;
function cut(c:C,shape:string){
 c.save();c.globalCompositeOperation='destination-out';c.fill(new Path2D(shape));c.restore();
}
// The holdout is stationary. Its edge follows the inner hair mass, leaving
// the full headset, mic, face, collar and shoulder above the rear drawings.
function holdout(c:C,firstTake:boolean){
 if(firstTake)cut(c,'M72 138H331L337 155Q325 201 303 289Q296 326 278 374Q259 411 219 440L147 432Z');
 c.save();c.globalCompositeOperation='destination-out';
 const taper=c.createLinearGradient(0,158,0,196);
 taper.addColorStop(0,'#0000');taper.addColorStop(1,'#000');
 c.fillStyle=taper;
 c.fill(new Path2D('M716 151Q737 212 735 249Q734 268 729 285L799 293V151Z'));
 c.restore();
 if(!firstTake)return;
 c.save();
 c.strokeStyle='#362030';c.lineWidth=1.3;
 c.stroke(new Path2D('M337 155Q325 201 303 289Q296 326 278 374'));
 c.restore();
 // Follow the bright outer fold where the lower loop passes behind it.
 cut(c,'M185 351H263L269 394Q238 433 208 451L180 448Z');
}
export class WindCast{
 private art=new Image();
 private plate!:HTMLCanvasElement;
 private ctx:C;
 private tips:ReturnType<typeof book>[]=[];
 private front=surface(134,150);
 private frame=-1;
 private blink=-1;
 constructor(canvas:HTMLCanvasElement,private rose:boolean,private firstTake=false){
  this.ctx=canvas.getContext('2d')!;
  if(!firstTake)canvas.style.transformOrigin=rose?'62% 95%':'54% 96%';
  this.art.src=import.meta.env.BASE_URL+'op/cast-v2/'+(rose?'operator':'pilot')+'-ink.png';
 }
 async prepare(){
  await decodeAssetImage(this.art);
  const h=this.art.naturalHeight,w=this.art.naturalWidth;
  const dst=this.ctx.canvas;dst.width=w;dst.height=h;
  const base=surface(w,h);
  base.drawImage(this.art,0,0);
  const tone=base.createLinearGradient(0,0,0,h);
  tone.addColorStop(0,'#ffe4ba0a');tone.addColorStop(.52,'#00112a00');tone.addColorStop(1,'#071b367a');
  base.globalCompositeOperation='source-atop';base.fillStyle=tone;base.fillRect(0,0,w,h);
  const feather=base.createLinearGradient(0,h*(this.rose?.87:.9),0,h-top);
  feather.addColorStop(0,'#000');feather.addColorStop(1,'#0000');
  base.globalCompositeOperation='destination-in';base.fillStyle=feather;base.fillRect(0,0,w,h);
  base.globalCompositeOperation='source-over';
  if(this.rose){holdout(base,this.firstTake);band(base)}
  else{
   // Reuse the short rigidly registered tips. 31 exposures keep every strip
   // below 4096 pixels and avoid rasterizing four sets of strokes per frame.
   this.tips=layers(false).map(l=>book(base.canvas,l,scale,31,i=>(i-4)/20));
  }
  this.plate=base.canvas;
  this.ctx.drawImage(this.plate,0,top);
  this.draw(TITLE_ANCHOR,true);
 }
 draw(time:number,reduced:boolean){
  const age=reduced?0:Math.max(0,time-TITLE_ANCHOR);
  if(!this.firstTake){
   const style=this.ctx.canvas.style;
   const {y,zoom,roll}=idle(age,this.rose);
   style.translate=reduced?'none':'0 '+y.toFixed(4)+'%';
   style.rotate=reduced?'none':roll.toFixed(4)+'deg';
   style.scale=reduced?'none':zoom.toFixed(6);
  }
  const a=age%(this.rose?10.85:12.4);
  const lid=Math.max(...(this.rose?[2.8,7.24]:[4.45,9.63]).map(t=>a<t||a>=t+.154?0:a<t+.029||a>t+.115?1:2));
  const frame=reduced?-2:Math.floor(age*30)%(cycle*30);
  if(this.frame===frame&&this.blink===lid)return;
  this.frame=frame;this.blink=lid;
  const c=this.ctx,w=c.canvas.width,h=this.rose?650:288,t=frame/30;
  c.save();c.translate(0,top);
  c.clearRect(0,0,w,h);
  // U2 keeps the original, continuous fall leading into the shoulder.
  // Only the short free temple lock passes behind the fixed head.
  if(this.rose)for(const lock of back){
   if(this.firstTake||lock.name==='temple')silk(c,lock,t,reduced);
  }
  c.drawImage(this.plate,0,0,w,h,0,0,w,h);
  for(const [i,b] of this.tips.entries()){
   const phase=t-[.13,.23,.32,.04][i];
   const u=reduced?0:wind(phase)*1.22-.11;
   const k=Math.max(0,Math.min(30,Math.round(u*20)+4));
   const {x,y,width:tw,height:th}=b;
   c.clearRect(x,y,tw,th);c.drawImage(b.strip,k*tw,0,tw,th,x,y,tw,th);
  }
  if(this.rose)fringe(c,t,reduced);
  if(lid){c.save();c.scale(scale,scale);lids(c,this.rose,lid===2);c.restore()}
  const front=this.front,x=this.rose?526:394;
  front.clearRect(0,0,134,150);front.save();front.translate(-x,-127);
  brow(front,this.rose);
  bangs(front,this.rose,t,reduced);
  const fade=front.createLinearGradient(0,148,0,190);
  fade.addColorStop(0,'#0000');fade.addColorStop(1,'#000');
  front.globalCompositeOperation='destination-in';front.fillStyle=fade;front.fillRect(x,127,134,150);
  front.restore();c.drawImage(front.canvas,x,127);
  c.restore();
  c.canvas.dataset.hairCel=String(frame);
  c.canvas.dataset.blink=lid?'closed':'open';
 }
 dispose(){
  if(this.plate)this.plate.width=0;
  this.front.canvas.width=0;
  this.tips.length=0;
  releaseAssetImage(this.art);
 }
}
