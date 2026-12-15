import {decodeAssetImage,releaseAssetImage} from '../asset-network';
import {TITLE_ANCHOR} from '../sortie-timeline';
import {layers,type Layer} from './locks';
import {lids} from './lids';

import {poseIndex,count,rest} from './exposures';

type C=CanvasRenderingContext2D;
const surface=(w:number,h:number)=>{
 const a=document.createElement('canvas');a.width=w;a.height=h;
 return a.getContext('2d')!;
};
export function book(base:HTMLCanvasElement,layer:Layer,scale:number,frames=count,at=(i:number)=>(i-rest)/8){
 const [l,t,w,h]=layer.rect,px=(a:number)=>Math.round(a*scale);
 const x=px(l),y=px(t),width=px(l+w)-x,height=px(t+h)-y;
 const page=surface(width,height),cel=surface(width,height),strip=surface(width*frames,height);
 for(let i=0;i<frames;i++){
  page.clearRect(0,0,width,height);
  page.drawImage(base,-x,-y);
  page.save();page.setTransform(scale,0,0,scale,-x,-y);
  cel.clearRect(0,0,width,height);cel.save();cel.setTransform(scale,0,0,scale,-x,-y);
  layer.draw(page,cel,at(i));
  page.restore();cel.restore();
  cel.drawImage(page.canvas,0,0);
  strip.drawImage(cel.canvas,i*width,0);
 }
 return {x,y,width,height,strip:strip.canvas};
}
export class InkCast{
 private art=new Image();
 private books:ReturnType<typeof book>[]=[];
 private previous:number[]=[];
 private lid=-1;
 private ctx:C;
 private plate!:HTMLCanvasElement;
 private scale=1;
 constructor(canvas:HTMLCanvasElement,private rose:boolean){
  this.ctx=canvas.getContext('2d')!;
  this.art.src=import.meta.env.BASE_URL+'op/cast-v2/'+(rose?'operator':'pilot')+'-ink.png';
 }
 async prepare(){
  await decodeAssetImage(this.art);
  const h=this.art.naturalHeight,w=this.art.naturalWidth,s=this.scale=h/760;
  const dst=this.ctx.canvas;dst.width=w;dst.height=h;
  const base=surface(w,h);
  base.drawImage(this.art,0,0);
  const tone=base.createLinearGradient(0,0,0,h);
  tone.addColorStop(0,'#ffe4ba0a');tone.addColorStop(.52,'#00112a00');tone.addColorStop(1,'#071b367a');
  base.globalCompositeOperation='source-atop';base.fillStyle=tone;base.fillRect(0,0,w,h);
  this.plate=base.canvas;
  // Composite the lower dissolve once, with the portrait's own alpha.
  // No filter/mask passes on rotated Safari canvases.
  const feather=base.createLinearGradient(0,h*(this.rose?.87:.9),0,h-Math.round(8*s));
  feather.addColorStop(0,'#000');feather.addColorStop(1,'#0000');
  base.globalCompositeOperation='destination-in';base.fillStyle=feather;base.fillRect(0,0,w,h);
  this.ctx.drawImage(this.plate,0,Math.round(8*s));
  this.books=layers(this.rose).map(l=>book(this.plate,l,s));
  this.draw(TITLE_ANCHOR,true);
 }
 draw(time:number,reduced:boolean){
  const age=reduced?0:Math.max(0,time-TITLE_ANCHOR),s=this.scale,c=this.ctx;
  const offset=Math.round(8*s);
  let dirty=false;
  for(const [i,b] of this.books.entries()){
   const k=poseIndex(age,this.rose,i);
   if(this.previous[i]===k)continue;
   const {x,y,width:w,height:h}=b;
   c.clearRect(x,y+offset,w,h);c.drawImage(b.strip,k*w,0,w,h,x,y+offset,w,h);
   this.previous[i]=k;dirty=true;
  }
  if(dirty)c.canvas.dataset.hairCel=this.previous.join(',');
  const a=age%(this.rose?10.85:12.4);
  const lid=Math.max(...(this.rose?[2.8,7.24]:[4.45,9.63]).map(t=>a<t||a>=t+.154?0:a<t+.029||a>t+.115?1:2));
  if(this.lid===lid)return;
  this.lid=lid;
  const x=Math.floor((this.rose?369:283)*s),y=Math.floor(158*s),width=Math.ceil((this.rose?162:138)*s);
  c.clearRect(x,y+offset,width,88);c.drawImage(this.plate,x,y,width,88,x,y+offset,width,88);
  if(lid){c.save();c.setTransform(s,0,0,s,0,offset);lids(c,this.rose,lid===2);c.restore()}
  c.canvas.dataset.blink=lid?'closed':'open';
 }
 dispose(){
  this.books.length=0;if(this.plate)this.plate.width=0;
  releaseAssetImage(this.art);
 }
}
