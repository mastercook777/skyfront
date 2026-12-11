import {TITLE_ANCHOR} from './sortie-timeline';
/** Independent hand-drawn cel exposures with staggered, uneven holds.
 * No position, scale, mesh or pixel deformation of the original portrait. */
export function titleHairCel(t:number,index:number){
 const age=Math.max(0,t-TITLE_ANCHOR);
 if(age<.7)return 0;
 const phase=(age-.7+index*.71)%3.6;
 const cuts=[.42,.53,.67,.78,.90,1.67,1.79,1.93,2.05,2.16,2.70,2.82,2.96,3.08,3.20,3.6];
 const cels=[0,1,2,1,0,0,3,4,3,0,0,1,2,1,0,0];
 return cels[cuts.findIndex(c=>phase<c)]??0;
}
export function titleCastPose(t:number,index:number){
 const age=Math.max(0,t-TITLE_ANCHOR),local=age%(index===0?11.7:13.3);
 const moments=index===0?[4.35,9.12]:[2.85,7.7,11.3];
 return {blink:moments.some(at=>local>=at&&local<at+.105),hair:titleHairCel(t,index),breath:0};
}
export class TitleCast{
 private readonly open=new Image();
 private readonly closed=new Image();
 private readonly hairAtlas=new Image();
 private readonly ctx:CanvasRenderingContext2D;
 private previous='';
 constructor(private readonly canvas:HTMLCanvasElement,private readonly index:number,base:string){
  this.ctx=canvas.getContext('2d')!;
  const name=index===0?'pilot':'operator';
  this.open.src=base+'op/title/'+name+'-p3.5-open.webp';
  this.closed.src=base+'op/title/'+name+'-p3.5-closed.webp';
  this.hairAtlas.src=base+'op/title/'+name+'-hair-drawn-p3.6.webp';
 }
 async prepare(){await Promise.all([this.open.decode(),this.closed.decode(),this.hairAtlas.decode()]);this.canvas.dataset.art='p3.6';}
 draw(t:number,reduced=false){
  const q=titleCastPose(t,this.index),blink=q.blink&&!reduced,cel=reduced?0:q.hair;
  const key=cel+':'+blink+':'+reduced;if(key===this.previous)return;this.previous=key;
  const c=this.ctx,w=this.canvas.width,h=this.canvas.height;c.clearRect(0,0,w,h);
  if(reduced)c.drawImage(this.open,0,0,w,h);
  else c.drawImage(this.hairAtlas,cel*600,0,600,600,0,0,w,h);
  if(blink){
   const eyes=this.index===0?[[410,250,102,54],[562,294,62,52]]:[[460,270,105,61],[617,306,58,58]];
   for(const [x,y,ew,eh] of eyes){const sx=x*600/887,sy=y*600/887,sw=ew*600/887,sh=eh*600/887;c.drawImage(this.closed,sx,sy,sw,sh,x*w/887,y*h/887,ew*w/887,eh*h/887);}
  }
  this.canvas.dataset.hairCel=String(cel);this.canvas.dataset.blink=blink?'closed':'open';
  this.canvas.dataset.hair=String(cel);this.canvas.style.setProperty('--breath','0');
 }
}
