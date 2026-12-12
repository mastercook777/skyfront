import {HubTurntables} from './hangar-turntable';
import type {Object3D} from 'three';
// Live display projection registered to the accepted 1672 x 941 cabin painting.
 // The canvas uses the very same cover crop as the foreground; only screen interiors are repainted.
const REF_W=1672,REF_H=941,W=180,H=80;
type Screen={x:number;y:number;ux:number;uy:number;vx:number;vy:number};
const screens:Screen[]=[
 {x:320,y:646,ux:166,uy:-3,vx:36,vy:77},
 {x:1130,y:640,ux:166,uy:-3,vx:42,vy:71},
];
// Three physical overhead monitor interiors, measured in the same reference image coordinates.
// Preserve the beveled borders; all rendered surfaces stay inside the original glass.
const overhead:Screen[]=[
 {x:723,y:-1,ux:102,uy:10,vx:-29,vy:96},
 {x:840,y:11,ux:103,uy:10,vx:-33,vy:97},
 {x:957,y:24,ux:101,uy:10,vx:-32,vy:96}
];
export class HubDisplays{
 private models:HubTurntables|null=null;
 private overheadTick=-1;
 private readonly upper=document.createElement('canvas');
 private readonly upperCtx=this.upper.getContext('2d')!;
 private readonly glassCtx:CanvasRenderingContext2D;
 private readonly c:CanvasRenderingContext2D;
 private last=-1;
 constructor(private readonly canvas:HTMLCanvasElement,glass:HTMLCanvasElement){
  canvas.width=836;canvas.height=471;this.c=canvas.getContext('2d')!;
  this.upper.width=836;this.upper.height=76;
  glass.width=836;glass.height=471;this.glassCtx=glass.getContext('2d')!;
  this.drawGlass(0);
 }
 setModels(root:Object3D){
  try{this.models=new HubTurntables(root);this.canvas.dataset.turntableFaces=this.models.counts.join(',');}
  catch(e){console.warn('Hub diagnostic models unavailable',e);this.canvas.dataset.turntableFaces='fallback';}
 }
 private drawGlass(time:number){
  // This layer is BEHIND the opaque cabin painting: its actual alpha apertures
  // occlude all reflections at beams, mullion and sill without a guessed polygon.
  const c=this.glassCtx;c.setTransform(.5,0,0,.5,0,0);c.clearRect(0,0,REF_W,REF_H);
  const grade=c.createLinearGradient(0,110,0,660);grade.addColorStop(0,'rgba(144,192,221,.060)');grade.addColorStop(.55,'rgba(96,151,185,.012)');grade.addColorStop(1,'rgba(108,181,204,.045)');
  c.fillStyle=grade;c.fillRect(0,0,REF_W,REF_H);
  // Low-energy reflected strips echo the warm overhead luminaires, not a moving glare across the mech.
  c.save();c.translate(775,197);c.rotate(.085);c.scale(1,.13);
  const warm=c.createRadialGradient(0,0,8,0,0,235);warm.addColorStop(0,'rgba(255,185,107,.095)');warm.addColorStop(1,'rgba(255,185,107,0)');
  c.fillStyle=warm;c.fillRect(-235,-235,470,470);c.restore();
  c.save();c.translate(1060,600);c.scale(1,.20);
  const cool=c.createRadialGradient(0,0,8,0,0,260);cool.addColorStop(0,'rgba(105,205,231,'+(.055+.009*Math.sin(time*.6))+')');cool.addColorStop(1,'rgba(105,205,231,0)');
  c.fillStyle=cool;c.fillRect(-260,-260,520,520);c.restore();
 }
 private drawOverhead(time:number,reduced:boolean){
  const tick=reduced?0:Math.floor(time*10);
  if(tick===this.overheadTick)return;this.overheadTick=tick;
  const c=this.upperCtx,t=tick/10;
  c.setTransform(.5,0,0,.5,0,0);c.clearRect(0,0,REF_W,152);
  // Soft spill on the monitor's lower metal lip, not the display face or window.
  c.save();c.translate(851,126);c.rotate(.10);c.scale(1,.10);
  const spill=c.createRadialGradient(0,0,8,0,0,155);spill.addColorStop(0,'rgba(77,191,217,.10)');spill.addColorStop(1,'rgba(77,191,217,0)');
  c.fillStyle=spill;c.fillRect(-155,-155,310,310);c.restore();
  overhead.forEach((p,i)=>{
   c.save();c.transform(p.ux/100,p.uy/100,p.vx/100,p.vy/100,p.x,p.y);
   c.beginPath();c.rect(2,2,96,96);c.clip();
   c.fillStyle='#0b2636';c.fillRect(0,0,100,100);
   c.strokeStyle='rgba(91,178,213,.18)';c.lineWidth=.65;c.beginPath();
   for(let x=5;x<100;x+=12){c.moveTo(x,0);c.lineTo(x,100);}
   for(let y=5;y<100;y+=12){c.moveTo(0,y);c.lineTo(100,y);}c.stroke();
   c.fillStyle='#94c6d7';c.font='6px monospace';
   c.fillText(i===0?'01 / FIGHTER':i===1?'02 / MECH':'FRAME / 01',6,11);
   if(i<2){
    c.strokeStyle='rgba(102,190,213,.42)';c.beginPath();c.ellipse(50,76,32,7,0,0,Math.PI*2);c.stroke();
    c.beginPath();c.moveTo(50,16);c.lineTo(50,79);c.strokeStyle='rgba(105,181,209,.18)';c.stroke();
    if(this.models)this.models.draw(c,i,t*(i===0?.36:-.29),50,48,i===0?38:34);
    else{c.fillStyle='#79b6ca';c.fillText('FRAME DATA',17,45);}
    const y=18+(t*12)%57;c.fillStyle='rgba(143,228,236,.15)';c.fillRect(7,y,86,1);
    c.fillStyle='#71a4b4';c.fillText('VANGUARD',6,92);c.fillText('3D',82,92);
   }else{
    c.fillStyle='#b1dbe0';c.font='7px monospace';c.fillText('VANGUARD',6,25);
    c.font='5.5px monospace';c.fillStyle='#74b5c8';c.fillText('DUAL FORM',6,36);c.fillText('FIGHTER / MECH',6,46);
    c.strokeStyle='#4b869c';c.beginPath();c.moveTo(6,52);c.lineTo(94,52);c.stroke();
    c.fillStyle='#8ed0ca';c.fillText('SERVICE BAY',6,63);c.fillText('STANDBY',6,74);
    for(let j=0;j<6;j++){c.fillStyle=j===Math.floor(t*2)%6?'#9de1d9':'#285668';c.fillRect(6+j*15,83,10,4);}
   }
   c.restore();
  });
  this.canvas.dataset.overheadTick=String(tick);
 }
 draw(t:number,reduced=false){
  const tick=reduced?0:Math.floor(t*15);
  if(tick===this.last)return;this.last=tick;
  const c=this.c,s=this.canvas.width/REF_W,h=this.canvas.height/REF_H,time=tick/15;
  c.setTransform(s,0,0,h,0,0);c.clearRect(0,0,REF_W,REF_H);
  screens.forEach((p,index)=>{
   // Soft emitted cyan spill on the adjacent console lip, not an animated image.
   const gx=p.x+(p.ux+p.vx)/2,gy=p.y+p.vy+3;
   c.save();c.translate(gx,gy);c.scale(1,.30);
   const spill=c.createRadialGradient(0,0,4,0,0,115);
   spill.addColorStop(0,'rgba(69,178,220,.13)');spill.addColorStop(1,'rgba(69,178,220,0)');
   c.fillStyle=spill;c.fillRect(-115,-115,230,230);c.restore();
   c.save();c.transform(p.ux/W,p.uy/W,p.vx/H,p.vy/H,p.x,p.y);
   c.beginPath();c.rect(1,1,W-2,H-2);c.clip();
   const bg=c.createLinearGradient(0,0,0,H);bg.addColorStop(0,'#0b2537');bg.addColorStop(1,'#123d50');
   c.fillStyle=bg;c.fillRect(0,0,W,H);
   c.strokeStyle='rgba(91,182,216,.19)';c.lineWidth=.6;
   c.beginPath();for(let x=4;x<W;x+=15){c.moveTo(x,0);c.lineTo(x,H);}for(let y=4;y<H;y+=12){c.moveTo(0,y);c.lineTo(W,y);}c.stroke();
   c.fillStyle='#91d3e5';c.font='5px monospace';c.fillText(index?'FRAME / DIAGNOSTIC BUS':'BAY / SURVEILLANCE',7,9);
   c.fillStyle='#5c9fb7';c.fillText('LINK',W-23,9);
   const scan=(time*24)%(W-12)+6;
   const trace=(x:number)=>.5+.20*Math.sin(x*.22+time*1.9+index)+.14*Math.sin(x*.49-time*2.3)+.09*Math.cos(x*.91+time*.7);
   const left=7,right=index?125:83,top=index?19:29,bottom=70;
   c.beginPath();c.moveTo(left,bottom);
   for(let x=left;x<=right;x+=2)c.lineTo(x,bottom-(bottom-top)*trace(x));
   c.lineTo(right,bottom);c.closePath();c.fillStyle='rgba(73,188,223,.26)';c.fill();
   c.beginPath();for(let x=left;x<=right;x+=2){const y=bottom-(bottom-top)*trace(x);if(x===left)c.moveTo(x,y);else c.lineTo(x,y);}
   c.strokeStyle='#76c8e0';c.lineWidth=1.1;c.stroke();
   if(!index){
    const cx=132,cy=44,r=28,a=time*1.05;
    c.strokeStyle='rgba(105,190,221,.64)';c.lineWidth=.7;
    for(const radius of [10,19,r]){c.beginPath();c.arc(cx,cy,radius,0,Math.PI*2);c.stroke();}
    c.beginPath();c.moveTo(cx-r,cy);c.lineTo(cx+r,cy);c.moveTo(cx,cy-r);c.lineTo(cx,cy+r);c.stroke();
    c.beginPath();c.moveTo(cx,cy);c.arc(cx,cy,r,a-.52,a);c.closePath();c.fillStyle='rgba(95,215,230,.23)';c.fill();
    c.beginPath();c.moveTo(cx,cy);c.lineTo(cx+Math.cos(a)*r,cy+Math.sin(a)*r);c.strokeStyle='#a6ebef';c.stroke();
    for(const [bx,by] of [[-12,8],[9,-16],[18,5]]){c.fillStyle='rgba(151,229,230,.8)';c.fillRect(cx+bx-1,cy+by-1,2,2);}
   }else{
    for(let j=0;j<5;j++){const y=20+j*10,level=.45+.27*Math.sin(time*.9+j*1.2);
     c.fillStyle='#26556a';c.fillRect(134,y,37,4);c.fillStyle='#69bdd4';c.fillRect(134,y,37*level,4);}
    c.fillStyle='rgba(130,224,242,.32)';c.fillRect(scan,14,1,56);
   }
   c.fillStyle='rgba(145,220,237,.21)';c.fillRect(5,74,W-10,1);c.restore();
  });
  this.drawOverhead(time,reduced);
  c.setTransform(1,0,0,1,0,0);c.drawImage(this.upper,0,0);this.drawGlass(time);
  this.canvas.dataset.displayTick=String(tick);
 }
}
