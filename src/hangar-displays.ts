import {HubTurntables} from './hangar-turntable';
import type {Object3D} from 'three';
import type {HubMode} from './hangar-modes';
import {LANES,HQ_X,CHANNELS} from './map';
import {OVERHEAD,CONSOLES,paintScreen} from './hangar-screen-fit';
// Live display projection registered to the accepted 1672 x 941 cabin painting.
 // The canvas uses the very same cover crop as the foreground; only screen interiors are repainted.
const REF_W=1672,REF_H=941,W=180,H=80;
export class HubDisplays{
 private models:HubTurntables|null=null;
 private overheadTick=-1;
 private readonly texture=document.createElement('canvas');
 private readonly textureCtx=this.texture.getContext('2d')!;
 private readonly upper=document.createElement('canvas');
 private readonly upperCtx=this.upper.getContext('2d')!;
 private readonly glassCtx:CanvasRenderingContext2D;
 private readonly c:CanvasRenderingContext2D;
 private last=-1;private mode:HubMode='hangar';
 constructor(private readonly canvas:HTMLCanvasElement,glass:HTMLCanvasElement){
  canvas.width=836;canvas.height=471;this.c=canvas.getContext('2d')!;
  this.upper.width=836;this.upper.height=76;
  this.texture.width=360;this.texture.height=200;
  canvas.dataset.screenFit='quad-p13';
  glass.width=836;glass.height=471;this.glassCtx=glass.getContext('2d')!;
  this.drawGlass(0);
 }
 get diagnosticModels(){return this.models;}
 setModels(root:Object3D){
  try{this.models=new HubTurntables(root);this.canvas.dataset.turntableFaces=this.models.counts.join(',');this.canvas.dataset.projectionFaces=this.models.projectionCounts.join(',');}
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
  const warm=c.createRadialGradient(0,0,8,0,0,235),rgb=this.mode==='hangar'?'255,185,107':this.mode==='operation'?'88,168,184':'164,209,238';warm.addColorStop(0,'rgba('+rgb+','+(this.mode==='hangar'?.095:.045)+')');warm.addColorStop(1,'rgba('+rgb+',0)');
  c.fillStyle=warm;c.fillRect(-235,-235,470,470);c.restore();
  c.save();c.translate(1060,600);c.scale(1,.20);
  const cool=c.createRadialGradient(0,0,8,0,0,260);cool.addColorStop(0,'rgba(105,205,231,'+(.055+.009*Math.sin(time*.6))+')');cool.addColorStop(1,'rgba(105,205,231,0)');
  c.fillStyle=cool;c.fillRect(-260,-260,520,520);c.restore();
 }
 private drawOverhead(time:number,reduced:boolean){
  const tick=reduced?0:Math.floor(time*10);
  if(tick===this.overheadTick)return;this.overheadTick=tick;
  const target=this.upperCtx,c=this.textureCtx,t=tick/10;
  target.setTransform(.5,0,0,471/REF_H,0,0);target.clearRect(0,0,REF_W,152);
  OVERHEAD.forEach((p,i)=>{
   c.setTransform(3.6,0,0,2,0,0);
   c.clearRect(0,0,100,100);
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
    c.fillStyle='#8ed0ca';c.fillText(this.mode==='hangar'?'RIFLE / SABER':this.mode==='operation'?'MISSION PREVIEW':'SIMULATION',6,63);c.fillText(this.mode==='hangar'?'MISSILE SALVO':this.mode==='operation'?'3 OUTPOSTS':'FREE PRACTICE',6,74);
    for(let j=0;j<6;j++){c.fillStyle=j===Math.floor(t*2)%6?'#9de1d9':'#285668';c.fillRect(6+j*15,83,10,4);}
   }
   c.fillStyle='rgba(128,200,222,.045)';c.fillRect(0,0,100,2);
   paintScreen(target,this.texture,p);
  });
  this.canvas.dataset.overheadTick=String(tick);
 }
 draw(t:number,reduced=false,mode:HubMode='hangar',drill='none'){
  if(mode!==this.mode){this.mode=mode;this.last=-1;this.overheadTick=-1;}this.canvas.dataset.mode=mode;
  const tick=reduced?0:Math.floor(t*15);
  if(tick===this.last)return;this.last=tick;
  const target=this.c,c=this.textureCtx,s=this.canvas.width/REF_W,h=this.canvas.height/REF_H,time=tick/15;
  target.setTransform(s,0,0,h,0,0);target.clearRect(0,0,REF_W,REF_H);
  CONSOLES.forEach((p,index)=>{
   c.setTransform(2,0,0,2.5,0,0);c.clearRect(0,0,W,H);
   const bg=c.createLinearGradient(0,0,0,H);bg.addColorStop(0,'#0b2537');bg.addColorStop(1,'#123d50');
   c.fillStyle=bg;c.fillRect(0,0,W,H);
   c.strokeStyle='rgba(91,182,216,.19)';c.lineWidth=.6;
   c.beginPath();for(let x=4;x<W;x+=15){c.moveTo(x,0);c.lineTo(x,H);}for(let y=4;y<H;y+=12){c.moveTo(0,y);c.lineTo(W,y);}c.stroke();
   if(mode!=='hangar'){
    c.fillStyle='#91d3e5';c.font='6px monospace';c.fillText(mode==='operation'?(index?'OBJECTIVE / ORDER':'SECTOR / FRONTLINE'):(index?'SYSTEMS / PRACTICE':'VR / EXERCISE'),7,10);
    if(mode==='operation'&&!index){const mx=(x:number)=>90+x*1.12,mz=(z:number)=>43+z*.67;c.strokeStyle='#508a9c';c.strokeRect(19,18,142,51);for(const x of CHANNELS){c.fillStyle='#245b80';c.fillRect(mx(x)-3,18,6,51);}for(const z of LANES){c.strokeStyle='#6aa5b5';c.beginPath();c.moveTo(25,mz(z));c.lineTo(155,mz(z));c.stroke();c.fillStyle='#b9e5ef';c.fillRect(87,mz(z)-2,6,4);}c.fillStyle='#68cfff';c.fillRect(mx(-HQ_X)-3,39,7,8);c.fillStyle='#ffad71';c.fillRect(mx(HQ_X)-3,39,7,8);c.strokeStyle='#9cdeea';c.strokeRect(24+(time*12)%125,18,2,51);}
    else{const labels=mode==='operation'?['CAPTURE OUTPOSTS','BREAK ENEMY HQ','5 UNIT SLOTS']:index?['FLIGHT / TRANSFORM','MISSILE / AIRLIFT','FREE PRACTICE']:['FLIGHT PATH','TARGET LOCK','CARGO RELEASE'];labels.forEach((label,i)=>{const y=26+i*17,hot=mode==='simulator'&&!index?i===['flight','lock','airlift'].indexOf(drill):false;c.fillStyle=hot?'#b0eaf1':'#6999ac';c.fillRect(8,y-5,4,4);c.font='7px monospace';c.fillText(label,18,y);c.strokeStyle='rgba(101,177,201,.3)';c.beginPath();c.moveTo(8,y+5);c.lineTo(171,y+5);c.stroke();});}
    paintScreen(target,this.texture,p);return;
   }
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
   c.fillStyle='rgba(145,220,237,.21)';c.fillRect(5,74,W-10,1);paintScreen(target,this.texture,p);
  });
  this.drawOverhead(time,reduced);
  target.setTransform(1,0,0,1,0,0);target.drawImage(this.upper,0,0);this.drawGlass(time);
  this.canvas.dataset.displayTick=String(tick);
 }
}
