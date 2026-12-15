import {decodeAssetImage,fetchAssetBlob,releaseAssetImage} from './asset-network';
import {TITLE_ANCHOR,ease} from './sortie-timeline';
// Independent gust envelopes with recovery and quiet holds. Exterior
// locks lag the fringe; each lead has a different cadence.
export function titleHairCel(t:number,index:number,layer=0){
 const age=Math.max(0,t-TITLE_ANCHOR);
 if(age<.7)return 3;
 const lag=[0,.30,.18,.09,.38][layer]??0,period=index===0?4.2:4.8;
 const phase=(age-.7+index*.83-lag+period*2)%period;
 const gust=phase<1.35?Math.sin(Math.PI*phase/1.35):phase>2.25&&phase<3.75?-.84*Math.sin(Math.PI*(phase-2.25)/1.50):0;
 const secondary=.22*Math.sin(age*(2.1+layer*.18)+layer*1.6+index)*Math.abs(gust);
 return Math.max(0,Math.min(6,Math.round(3+(gust+secondary)*ease((age-.7)/.35)*3)));
}
export function titleCastPose(t:number,index:number){
 const age=Math.max(0,t-TITLE_ANCHOR),local=age%(index===0?11.7:13.3),moments=index===0?[4.35,9.12]:[2.85,7.7,11.3];
 return {blink:moments.some(at=>local>=at&&local<at+.105),hair:titleHairCel(t,index),side:titleHairCel(t,index,1),locks:Array.from({length:titleLockCounts[index]},(_,i)=>titleHairCel(t,index,i)),breath:0};
}
export const titleLockCounts=[4,5];
type Patch={file:string;x:number;y:number;w:number;h:number;frames:number;peak:number};
type Manifest={version:string;size:number;locks:Patch[];blink:Patch};
export function validTitlePatch(p:Patch,frames:number){
 return [p.x,p.y,p.w,p.h,p.frames].every(Number.isInteger)&&p.x>=0&&p.y>=0&&p.w>0&&p.h>0&&p.x+p.w<=600&&p.y+p.h<=600&&p.frames===frames&&p.peak>=12&&/^[a-z0-9.-]+\.webp$/.test(p.file);
}
export function useStaticCast(params:URLSearchParams,mounted=false){return !mounted&&params.get('mode')!=='game'&&params.get('cast')==='new';}
export class TitleCast{
 private readonly open=new Image();
 private layers:{meta:Patch;image:HTMLImageElement}[]=[];
 private blinkLayer:{meta:Patch;image:HTMLImageElement}|null=null;
 private readonly ctx:CanvasRenderingContext2D;
 private previous='';private disposed=false;private pendingImages:HTMLImageElement[]=[];
 private readonly name:string;
 constructor(private readonly canvas:HTMLCanvasElement,private readonly index:number,private readonly base:string,private readonly staticReview=false){
  this.ctx=canvas.getContext('2d')!;this.name=index===0?'pilot':'operator';
  this.open.src=base+(staticReview?'op/cast-v2/'+this.name+'.webp':'op/title/'+this.name+'-p3.10-open.webp');
 }
 async prepare(){
  if(this.staticReview){await decodeAssetImage(this.open);if(!this.disposed){this.canvas.dataset.art='cast-v2-static';this.canvas.dataset.blink='open';}return;}
  const url=this.base+'op/title/',blob=await fetchAssetBlob(url+this.name+'-motion-p3.10.json');
  const m:Manifest=JSON.parse(await blob.text());
  if(m.version!=='p3.10'||m.size!==600||m.locks.length!==titleLockCounts[this.index]||!m.locks.every(p=>validTitlePatch(p,7))||(!validTitlePatch(m.blink,1)||m.blink.w>200||m.blink.h>100)||m.locks.some((a,i)=>m.locks.slice(0,i).some(b=>a.x<b.x+b.w&&b.x<a.x+a.w&&a.y<b.y+b.h&&b.y<a.y+a.h)))throw Error('Invalid title motion manifest');
  const load=async(meta:Patch)=>{const image=new Image();if(this.disposed)throw Error('Cast disposed');this.pendingImages.push(image);image.src=url+meta.file;await decodeAssetImage(image);if(image.naturalWidth!==meta.w*meta.frames||image.naturalHeight!==meta.h)throw Error('Bad title atlas size: '+meta.file);return {meta,image};};
  const [layers,blink]=await Promise.all([Promise.all(m.locks.map(load)),load(m.blink),decodeAssetImage(this.open)]);
  if(this.disposed)return;this.layers=layers;this.blinkLayer=blink;
  this.canvas.dataset.art='p3.10';this.canvas.dataset.hairLocks=String(this.layers.length);this.canvas.dataset.hairAudit='registered';this.canvas.dataset.blinkBounds=JSON.stringify(m.blink);
 }
 dispose(){this.disposed=true;releaseAssetImage(this.open);for(const i of this.pendingImages)releaseAssetImage(i);this.pendingImages=[];this.layers=[];this.blinkLayer=null;}
 private patch(layer:{meta:Patch;image:HTMLImageElement},cel:number){
  const c=this.ctx,{meta:m,image}=layer,w=this.canvas.width,h=this.canvas.height;
  const x=m.x*w/600,y=m.y*h/600,pw=m.w*w/600,ph=m.h*h/600;
  c.clearRect(x,y,pw,ph);c.drawImage(image,cel*m.w,0,m.w,m.h,x,y,pw,ph);
 }
 draw(t:number,reduced=false){
  if(this.staticReview){if(this.previous==='static')return;this.previous='static';const c=this.ctx,w=this.canvas.width,h=this.canvas.height,z=Math.min(w/this.open.naturalWidth,h/this.open.naturalHeight),iw=this.open.naturalWidth*z,ih=this.open.naturalHeight*z;c.clearRect(0,0,w,h);c.drawImage(this.open,(w-iw)/2,h-ih,iw,ih);return;}
  const q=titleCastPose(t,this.index),blink=q.blink&&!reduced,poses=reduced?q.locks.map(()=>3):q.locks,key=poses.join(':')+':'+blink;
  if(key===this.previous)return;this.previous=key;
  const c=this.ctx,w=this.canvas.width,h=this.canvas.height;c.clearRect(0,0,w,h);c.drawImage(this.open,0,0,w,h);
  this.layers.forEach((layer,i)=>{if(poses[i]!==3)this.patch(layer,poses[i]);});
  if(blink&&this.blinkLayer){const {meta:r,image}=this.blinkLayer;c.drawImage(image,r.x*w/600,r.y*h/600,r.w*w/600,r.h*h/600);}
  this.canvas.dataset.hairCel=poses.join(',');this.canvas.dataset.blink=blink?'closed':'open';this.canvas.dataset.hair=poses.join(',');this.canvas.style.setProperty('--breath','0');
 }
}
