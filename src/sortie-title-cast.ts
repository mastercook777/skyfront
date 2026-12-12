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
const rects=[[[313,179],[423,77],[51,128],[226,94]],[[357,158],[389,273],[458,110],[196,100],[245,317]]];
export const titleLockCounts=rects.map(r=>r.length);
export class TitleCast{
 private readonly open=new Image();
 private readonly closed=new Image();
 private readonly layers:HTMLImageElement[];
 private readonly ctx:CanvasRenderingContext2D;
 private previous='';
 constructor(private readonly canvas:HTMLCanvasElement,private readonly index:number,base:string){
  this.ctx=canvas.getContext('2d')!;const name=index===0?'pilot':'operator';this.layers=rects[index].map(()=>new Image());
  this.open.src=base+'op/title/'+name+'-p3.5-open.webp';this.closed.src=base+'op/title/'+name+'-p3.5-closed.webp';
  this.layers.forEach((im,i)=>im.src=base+'op/title/'+name+'-lock'+i+'-p3.8.webp');
 }
 async prepare(){await Promise.all([this.open.decode(),this.closed.decode(),...this.layers.map(im=>im.decode())]);this.canvas.dataset.art='p3.8';this.canvas.dataset.hairLocks=String(this.layers.length);}
 draw(t:number,reduced=false){
  const q=titleCastPose(t,this.index),blink=q.blink&&!reduced,poses=reduced?q.locks.map(()=>3):q.locks,key=poses.join(':')+':'+blink;
  if(key===this.previous)return;this.previous=key;
  const c=this.ctx,w=this.canvas.width,h=this.canvas.height;c.clearRect(0,0,w,h);c.drawImage(this.open,0,0,w,h);
  this.layers.forEach((im,i)=>{const cel=poses[i];if(cel===3)return;const [x,y]=rects[this.index][i],pw=im.naturalWidth/7,ph=im.naturalHeight/2;
   c.save();c.globalCompositeOperation='destination-out';c.drawImage(im,cel*pw,ph,pw,ph,x*w/600,y*h/600,pw*w/600,ph*h/600);
   c.globalCompositeOperation='source-over';c.drawImage(im,cel*pw,0,pw,ph,x*w/600,y*h/600,pw*w/600,ph*h/600);c.restore();
  });
  if(blink){
   const eyes=this.index===0?[[410,250,102,54],[562,294,62,52]]:[[460,270,105,61],[617,306,58,58]];
   for(const [x,y,ew,eh] of eyes){const sx=x*600/887,sy=y*600/887,sw=ew*600/887,sh=eh*600/887;c.drawImage(this.closed,sx,sy,sw,sh,x*w/887,y*h/887,ew*w/887,eh*h/887);}
  }
  this.canvas.dataset.hairCel=poses.join(',');this.canvas.dataset.blink=blink?'closed':'open';this.canvas.dataset.hair=poses.join(',');this.canvas.style.setProperty('--breath','0');
 }
}
