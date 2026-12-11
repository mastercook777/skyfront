import {ease,TITLE_ANCHOR} from './sortie-timeline';
/** Nonperiodic-looking deterministic blink schedule, anchored to the music
 * clock. No shared blink times, no face mesh distortion. */
export function titleCastPose(t:number,index:number){
 const age=Math.max(0,t-TITLE_ANCHOR),phase=index*2.7;
 const period=index===0?11.7:13.3;
 const local=age%period;
 const moments=index===0?[4.35,9.12]:[2.85,7.7,11.3];
 const blink=moments.some(at=>local>=at&&local<at+.105);
 const gain=ease(age/.7);
 return {blink,breath:gain*(.12*Math.sin(age*1.16+phase)+.035*Math.sin(age*2.2+phase)),hair:gain*(.68*Math.sin(age*1.63+phase)+.32*Math.sin(age*2.71+phase+1.2))};
}
export class TitleCast {
 private readonly open=new Image();
 private readonly closed=new Image();
 private readonly hairAtlas=new Image();
 private readonly ctx:CanvasRenderingContext2D;
 private frame=-1;
 constructor(private readonly canvas:HTMLCanvasElement,private readonly index:number,base:string){
  this.ctx=canvas.getContext('2d')!;
  const name=index===0?'pilot':'operator';
  this.open.src=base+'op/title/'+name+'-p3.3-open.webp';
  this.closed.src=base+'op/title/'+name+'-p3.3-closed.webp';
  this.hairAtlas.src=base+'op/title/'+name+'-hair-p3.4.webp';
 }
 async prepare(){await Promise.all([this.open.decode(),this.closed.decode(),this.hairAtlas.decode()]);this.canvas.dataset.art='p3.4';}
 draw(t:number,reduced=false){
  const frame=Math.floor(t*24);
  if(frame===this.frame&&!reduced)return;
  this.frame=frame;
  const q=titleCastPose(t,this.index),w=this.canvas.width,h=this.canvas.height;
  const blink=q.blink&&!reduced;
  const c=this.ctx;c.clearRect(0,0,w,h);
  // Cached full-silhouette hair cels, no displaced horizontal strips.
  // Only tapered hair regions were warped offline; eyes/face/headset stay registered.
  const cel=reduced?4:Math.max(0,Math.min(8,Math.round(4+4*q.hair)));
  const size=600;
  c.drawImage(this.hairAtlas,(cel%3)*size,Math.floor(cel/3)*size,size,size,0,0,w,h);
  if(blink){
   // Two small registered eyelid patches, independent of the hair exposure.
   const eyes=this.index===0?[[410,250,102,54],[562,294,62,52]]:[[460,270,105,61],[617,306,58,58]];
   for(const [x,y,ew,eh] of eyes){
    const sx=x*720/887,sy=y*720/887,sw=ew*720/887,sh=eh*720/887;
    c.drawImage(this.closed,sx,sy,sw,sh,x*w/887,y*h/887,ew*w/887,eh*h/887);
   }
  }
  this.canvas.dataset.hairCel=String(cel);
  this.canvas.dataset.blink=blink?'closed':'open';
  this.canvas.dataset.hair=(reduced?0:q.hair).toFixed(2);
  this.canvas.style.setProperty('--breath',String(reduced?0:q.breath));
 }
}
