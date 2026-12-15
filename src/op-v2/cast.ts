import {decodeAssetImage,releaseAssetImage} from '../asset-network';
import {ease,TITLE_ANCHOR} from '../sortie-timeline';
import {pilotPose} from '../sortie-clearance';

type C=CanvasRenderingContext2D;
export function glow(c:C,x:number,y:number,rx:number,ry:number,color:string,alpha:number){
 if(alpha<.001)return;
 c.save();c.translate(x,y);c.scale(rx,ry);c.globalCompositeOperation='screen';
 const g=c.createRadialGradient(0,0,0,0,0,1);
 g.addColorStop(0,color);g.addColorStop(.27,color+'81');g.addColorStop(1,color+'00');
 c.globalAlpha*=Math.min(1,alpha);c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
}
function fill(c:C,d:string,color:string){c.fillStyle=color;c.fill(new Path2D(d))}
// Registration is in 760-high unpadded master space. Separate lash, lid and mouth
// drawings let the face hold its volume through the short exposures.
export function blink(c:C,operator:boolean,phase:number){
 if(phase<0||phase>.15)return;
 const shut=phase>.028&&phase<.102;
 c.save();c.globalAlpha=shut?1:.58;
 if(operator){
  fill(c,'M375 174 Q396 164 426 179 L438 191 Q423 207 395 198Z M478 203 Q498 182 523 194 L513 215 Q491 222 478 209Z','#f1c3af');
  fill(c,'M376 175 Q405 202 435 190 Q410 207 387 188 L382 187 L387 185Z M481 204 Q500 219 522 195 L516 205 L520 203 Q502 221 481 204','#301d28');
 }else{
  fill(c,'M289 171 Q310 166 335 178 L338 188 Q306 194 289 177Z M374 189 Q390 175 414 182 L408 196 Q386 201 374 194Z','#dda891');
  fill(c,'M288 172 Q309 187 335 183 Q307 192 288 172 M375 191 Q396 195 413 183 Q397 200 375 191','#341f23');
 }
 c.restore();
}
function voice(c:C,t:number){
 const step=Math.floor(t*24);
 const mark=[0,1,3,2,0,0,2,1,0,1,3,3,2,1,0,0,0][step];
 if(!mark)return;
 fill(c,mark===1?'M435 269 Q451 266 466 271 Q452 277 435 269':mark===2?'M436 269 Q449 265 464 271 Q452 287 436 269':'M435 269 Q448 264 466 271 Q455 296 435 269','#5d2836');
 if(mark>1)fill(c,'M438 269 Q449 267 464 271 L461 273 Q449 270 441 272Z','#fff1e4');
 if(mark===3)fill(c,'M444 277 Q451 274 459 278 Q452 284 444 277','#de7e84');
}
export function catchlight(c:C,x:number,y:number,intensity:number){
 glow(c,x,y,6,5,'#a3e4ff',intensity);
 c.fillStyle='#fffaff';c.beginPath();c.arc(x,y,1.55,0,Math.PI*2);c.fill();
}
function hair(c:C,t:number,op:boolean){
 // Tapered flyaways attached to the crown and the windward side.
 const locks=op?[[286,130,182,293,95,505],[246,238,181,385,52,465],[158,403,46,538,20,631],[460,18,375,-20,303,83],[527,66,597,98,595,211]]:
 [[286,56,216,64,173,112],[256,92,181,167,137,151],[224,128,176,152,165,199],[290,54,235,56,212,20],[357,30,318,-4,262,15]];
 locks.forEach(([x,y,u,v,a,b],i)=>{
  const wind=Math.sin(t*2.1-i*.58)+.4*Math.sin(3.7*t+i),dx=wind*(op?12:6),dy=wind*(op?9:5);
  fill(c,'M'+x+' '+y+' Q'+(u+dx*.4)+' '+v+' '+(a+dx)+' '+(b+dy)+' Q'+(u+dx*.4+6)+' '+(v+4)+' '+x+' '+y,op?'#673e56':'#352632');
 });
}
export class Portrait{
 private readonly image=new Image();
 private readonly base=document.createElement('canvas');
 private key=-1;
 constructor(private canvas:HTMLCanvasElement,private operator:boolean){
  this.image.src=import.meta.env.BASE_URL+'op/cast-v2/'+(operator?'operator':'pilot')+'.webp';
 }
 async prepare(){
  await decodeAssetImage(this.image);
  const b=this.base;
  b.width=this.canvas.width=this.image.naturalWidth;
  b.height=this.canvas.height=this.image.naturalHeight;
  const c=b.getContext('2d')!;
  c.drawImage(this.image,0,0);c.globalCompositeOperation='source-atop';
  const g=c.createLinearGradient(0,0,0,b.height);
  g.addColorStop(0,'#f9d6bc20');g.addColorStop(.42,'#627cb300');g.addColorStop(1,'#0b254c91');
  c.fillStyle=g;c.fillRect(0,0,b.width,b.height);
  // Thin painted rim from the actual alpha silhouette, including negative hair spaces.
  const rim=document.createElement('canvas');rim.width=b.width;rim.height=b.height;
  const r=rim.getContext('2d')!;r.drawImage(this.image,0,0);
  r.globalCompositeOperation='destination-out';r.drawImage(this.image,-3,4);
  r.globalCompositeOperation='source-in';r.fillStyle='#fff2c7';r.fillRect(0,0,b.width,b.height);
  c.globalAlpha=.8;c.drawImage(rim,0,0);
 }
 draw(time:number,reduced:boolean){
  const op=this.operator,n=reduced?0:Math.floor((time-TITLE_ANCHOR)*24);
  if(n===this.key)return;
  this.key=n;
  const t=n/24,age=t%(op?10.85:12.4);
  const c=this.canvas.getContext('2d')!,s=this.canvas.height/760;
  c.clearRect(0,0,this.canvas.width,this.canvas.height);c.save();c.scale(s,s);
  const breath=reduced?0:Math.sin(t*(op?1.68:1.4)+Number(op));
  c.translate(320,760);c.rotate(.003*breath);c.translate(-320,-760+2*breath);
  c.drawImage(this.base,0,0,this.base.width/s,760);
  if(!reduced){
   hair(c,t,op);
   const delay=op?[2.8,7.24]:[4.45,9.63];
   if(!delay.some(a=>age>=a&&age<a+.16)){
    const glint=.22+.5*Math.pow(Math.max(0,Math.cos(t*2+Number(op))),8);
    if(op){catchlight(c,412,185,glint);catchlight(c,499,202,glint)}
    else{catchlight(c,318,177,glint);catchlight(c,395,188,glint)}
   }
   delay.forEach(a=>blink(c,op,age-a));
   glow(c,op?517:401,53,187,160,'#ffdea0',.09+.06*breath);
   if(op)glow(c,332,197,14,22,'#88efff',.48+.24*Math.sin(t*2.4));
  }
  c.restore();
 }
 dispose(){releaseAssetImage(this.image);this.base.width=0}
}

export function pilot(c:C,guide:HTMLImageElement,cockpit:HTMLImageElement,helmet:HTMLImageElement,operator:HTMLImageElement,p:number,t:number){
 const pose=pilotPose(p),push=ease(p),pulse=.5+.5*Math.cos(t*9.2);
 c.save();c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';
 c.drawImage(guide,-184-42*push,-70,1680,945);
 c.fillStyle='#05112da8';c.fillRect(0,0,1280,720);
 c.drawImage(cockpit,-93+45*push,-56,1500,915);
 glow(c,87,334,485,300,'#ff4c30',.32);
 // Seat rails and out-of-focus warning lamps, behind the flight suit.
 c.save();c.translate(845-30*push,335);c.rotate(-.025+.022*push);
 fill(c,'M-335 540 L-255 -110 L-191 -218 L145 -211 L259 -85 L288 530Z','#101926');
 fill(c,'M-296 350 L-246 -108 L-188 -202 L-164 -202 L-218 -88 L-267 346Z','#354458');
 for(let i=0;i<4;i++){c.fillStyle=i===3?'#874237':'#ff9964';c.fillRect(-246+i*3,3-i*17,14,6)}
 c.restore();
 c.save();
 const z=1.43+.23*push;
 c.translate(875+15*push,310-16*push+2*Math.sin(t*4));c.scale(z,z);c.rotate(.017-.036*ease((p-.54)/.37));c.translate(-444,-253);
 c.drawImage(helmet,0,0,711,760);
 c.save();c.clip(new Path2D('M316 213 L337 188 L508 234 Q545 235 582 215 Q556 336 494 378 L466 369 L437 383 L400 359 L394 340 L327 279Z'));
 const x=261+410*ease((p-.02)/.88);
 c.globalCompositeOperation='screen';
 c.fillStyle='#79dfff1b';c.fillRect(313,180,276,219);
 c.translate(x,178);c.transform(1,.16,-.45,1,0,0);
 c.fillStyle='#b7e7ff30';c.fillRect(0,0,36,220);c.fillRect(43,0,4,220);
 for(let i=0;i<7;i++){c.fillStyle='#ff735a85';c.fillRect(i*29-60,115+i*3,13-i,3)}
 c.restore();
 catchlight(c,411,245,.52);catchlight(c,505,257,.48);
 glow(c,301,236,138,188,'#ff5129',.19+.15*pulse);
 glow(c,553,284,95,163,'#9de6ff',.36);
 c.restore();
 const shade=c.createLinearGradient(0,440,0,720);shade.addColorStop(0,'#080e2100');shade.addColorStop(1,'#070d209c');c.fillStyle=shade;c.fillRect(0,440,1280,280);
 glow(c,1195,612,251,160,'#ff6242',.19+.16*pulse);
 if(pose.link>0){
  c.save();c.translate(-571*(1-pose.link),0);
  const cut=new Path2D('M0 0H554L373 720H0Z');
  c.save();c.clip(cut);c.fillStyle='#0b2337';c.fillRect(0,0,560,720);
  glow(c,236,230,390,580,'#6ba1c1',.59);
  c.save();c.translate(218-19*push,286+3*Math.sin(t*6));c.scale(1.23,1.23);c.rotate(-.047+.036*push);c.translate(-420,-192);
  c.drawImage(operator,0,0,649,760);
  voice(c,t-.64);blink(c,true,t-1.31);
  glow(c,332,196,28,32,'#7feaff',.52+.33*Math.sin(24*t));
  c.restore();
  c.fillStyle=shade;c.fillRect(0,440,555,280);
  c.fillStyle='#96e4ff10';for(let y=0;y<720;y+=5)c.fillRect(0,y,555,1);
  for(let i=0;i<17;i++){const h=(6+24*Math.abs(Math.sin(i*32+t*18)))*pose.talk+2;c.fillStyle='#a7faff';c.fillRect(47+i*6,645-h*.5,3,h)}
  c.restore();c.beginPath();c.moveTo(554,0);c.lineTo(373,720);c.lineWidth=7;c.strokeStyle='#091324';c.stroke();c.lineWidth=2;c.strokeStyle='#c1f6ff';c.stroke();
  glow(c,485,275,72,520,'#97e8ff',.35*(1-pose.link));c.restore();
 }
 c.restore();return pose;
}
