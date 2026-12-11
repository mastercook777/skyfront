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
 return {blink,breath:gain*(.12*Math.sin(age*1.16+phase)+.035*Math.sin(age*2.2+phase)),hair:gain*(2.2*Math.sin(age*2.1+phase)+1.1*Math.sin(age*3.3+phase+1.2))};
}
export class TitleCast {
 private readonly open=new Image();
 private readonly closed=new Image();
 private readonly ctx:CanvasRenderingContext2D;
 private frame=-1;
 constructor(private readonly canvas:HTMLCanvasElement,private readonly index:number,base:string){
  this.ctx=canvas.getContext('2d')!;
  const name=index===0?'pilot':'operator';
  this.open.src=base+'op/title/'+name+'-p3.3-open.webp';
  this.closed.src=base+'op/title/'+name+'-p3.3-closed.webp';
 }
 async prepare(){await Promise.all([this.open.decode(),this.closed.decode()]);this.canvas.dataset.art='p3.3';}
 draw(t:number,reduced=false){
  const frame=Math.floor(t*30);
  if(frame===this.frame&&!reduced)return;
  this.frame=frame;
  const q=titleCastPose(t,this.index),w=this.canvas.width,h=this.canvas.height;
  const blink=q.blink&&!reduced,source=blink?this.closed:this.open;
  const c=this.ctx;c.clearRect(0,0,w,h);
  // Local hair-tip flow only. All rows containing eyes, nose, headset and
  // torso are drawn intact. Taper to zero above the eyebrows, no seams.
  const end=Math.floor(h*.185);
  c.drawImage(source,0,end,w,h-end,0,end,w,h-end);
  for(let y=0;y<end;y+=4){
   const size=Math.min(4,end-y);
   const weight=ease(1-y/end);
   const dx=reduced?0:Math.round(q.hair*weight*Math.sin(y*.024+.8)*w/720);
   c.drawImage(source,0,y,w,size,dx,y,w,size);
  }
  this.canvas.dataset.blink=blink?'closed':'open';
  this.canvas.dataset.hair=(reduced?0:q.hair).toFixed(2);
  this.canvas.style.setProperty('--breath',String(reduced?0:q.breath));
 }
}
