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
 return {blink,breath:gain*(.12*Math.sin(age*1.16+phase)+.035*Math.sin(age*2.2+phase)),hair:index===0?0:gain*(.68*Math.sin(age*1.35+phase)+.32*Math.sin(age*2.13+phase+1.2))};
}
export class TitleCast {
 private readonly open=new Image();
 private readonly closed=new Image();
 private readonly hairAtlas:HTMLImageElement|null;
 private readonly ctx:CanvasRenderingContext2D;
 private frame=-1;
 constructor(private readonly canvas:HTMLCanvasElement,private readonly index:number,base:string){
  this.ctx=canvas.getContext('2d')!;
  const name=index===0?'pilot':'operator';
  this.open.src=base+'op/title/'+name+'-p3.5-open.webp';
  this.closed.src=base+'op/title/'+name+'-p3.5-closed.webp';
  this.hairAtlas=index===1?new Image():null;
  if(this.hairAtlas)this.hairAtlas.src=base+'op/title/operator-lock-p3.5.webp';
 }
 async prepare(){await Promise.all([this.open.decode(),this.closed.decode(),...(this.hairAtlas?[this.hairAtlas.decode()]:[])]);this.canvas.dataset.art='p3.5';}
 draw(t:number,reduced=false){
  const frame=Math.floor(t*24);
  if(frame===this.frame&&!reduced)return;
  this.frame=frame;
  const q=titleCastPose(t,this.index),w=this.canvas.width,h=this.canvas.height;
  const blink=q.blink&&!reduced;
  const c=this.ctx;c.clearRect(0,0,w,h);
  // Entire original head stays still; only the Operator's loose lock below
  // the jaw is replaced by a small, alpha-correct precomputed patch.
  c.drawImage(blink?this.closed:this.open,0,0,w,h);
  const cel=reduced||!this.hairAtlas?4:Math.max(0,Math.min(8,Math.round(4+4*q.hair)));
  if(this.hairAtlas&&cel!==4){
   const x=414,y=330,pw=92,ph=127;
   c.clearRect(x*w/600,y*h/600,pw*w/600,ph*h/600);
   c.drawImage(this.hairAtlas,(cel%3)*pw,Math.floor(cel/3)*ph,pw,ph,x*w/600,y*h/600,pw*w/600,ph*h/600);
  }
  this.canvas.dataset.hairCel=String(cel);
  this.canvas.dataset.blink=blink?'closed':'open';
  this.canvas.dataset.hair=(reduced?0:q.hair).toFixed(2);
  this.canvas.style.setProperty('--breath','0');
 }
}
