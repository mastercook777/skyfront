import {smooth} from './edit';
import type {C} from './atlas';
import {rand} from './stage';

type Get=(name:string)=>HTMLImageElement;
function gleam(c:C,x:number,y:number,r:number,col:string,alpha:number){
 c.save();c.globalCompositeOperation='screen';c.globalAlpha*=alpha;
 const g=c.createRadialGradient(x,y,0,x,y,r);
 g.addColorStop(0,col);g.addColorStop(1,col+'00');
 c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);c.restore();
}
export function morning(c:C,n:number,p:number,get:Get){
 const elapsed=n===2?p*5:n===3?5+5*p:n===5?14+5.67*p:4+p*6;
 const x=-(18+elapsed*10),y=n===2?-188+171*smooth(p):n===3?-17-86*p:-134;
 c.drawImage(get('dawn'),x,y,1890,1063);
 gleam(c,87,201,676,'#ffe8b7',n===2?.16+.53*Math.sin(p*Math.PI):.24);
}
// Long lens from a parallel flight. Keep one attitude and let the nose
// overtake the camera. No dolly through the wing or artificial banking.
export function flyby(c:C,p:number,get:Get){
 const art=get('passenger');
 const zoom=.49/(1-.353*p);
 // Camera accelerates to match the cabin. The wingtip settles on
 // the left third where the next view finds it through the window.
 const x=-379+2317*p-924*p*p,y=656-348*p+212*p*p;
 c.save();c.translate(x,y);c.scale(zoom,zoom);c.translate(-900,-451);
 c.drawImage(art,0,0);
 // Hub, intake and spinner axes stay in the drawing's perspective.
 for(const [x,y,w,h] of [[569,326,33,46],[862,426,35,49],[1350,636,31,47],[1546,715,28,41]]){
  c.save();c.translate(x,y);c.rotate(.096);c.scale(w,h);
  c.fillStyle='#1f223767';c.beginPath();c.arc(0,0,1,0,7);c.fill();
  c.rotate(63*p);
  for(let j=0;j<15;j++){
   c.rotate(Math.PI*2/15);c.beginPath();c.moveTo(.11,0);c.quadraticCurveTo(.77,.06,.99,-.13);
   c.strokeStyle='#efd1aa31';c.lineWidth=.033;c.stroke();
  }
  c.fillStyle='#302e3a';c.beginPath();c.arc(0,0,.18,0,7);c.fill();c.restore();
 }
 const flare=smooth(p,.62,.98);
 gleam(c,1235-562*flare,364+169*flare,48+164*flare,'#ffdda3',.15+.85*flare);
 gleam(c,68,107,30,'#ffe4ba',Math.pow(Math.max(0,Math.cos(p*24)),18));
 c.restore();
 gleam(c,1130,482,749,'#ffebbd',.32*flare);
}
export function onDeck(c:C,get:Get,p:number){
 const u=smooth(p,.42,1),z=1.37-.29*u;
 const lift=1-smooth(p,.685,.845);
 c.save();c.translate(0,-Math.min(133*lift,392*(z-1)));
 c.drawImage(get('dock'),(1-z)*840,(1-z)*399,z*1600,z*900);
 c.restore();
 const live=smooth(p,.46,.86);
 c.fillStyle='rgba(5,12,28,'+(.49-.31*live)+')';c.fillRect(0,0,1600,900);
 c.save();c.translate(800,789+41*(1-u));c.scale(1,.226);
 const shade=c.createRadialGradient(0,0,60,0,0,430);
 shade.addColorStop(0,'#040812ee');shade.addColorStop(1,'#04081200');c.fillStyle=shade;c.fillRect(-450,-450,900,900);
 c.restore();
 for(const k of [-1,1]){
  for(let i=0;i<5;i++){
   const light=smooth(p,.46+i*.058,.5+i*.058);
   gleam(c,800+k*(434-34*i)*z,(68+i*46)*z+(1-z)*399,146,'#bbecff',light*.43);
  }
 }
}
export function contactDust(c:C,p:number){
 const r=smooth(p,.688,.897);
 if(r<=0)return;
 c.save();
 for(let i=0;i<135;i++){
  const side=i%2?1:-1;
  const x=800+side*(117+rand(i+35)*717*r),y=752-r*rand(i)*249;
  const radius=44+rand(i+127)*104*r;
  const g=c.createRadialGradient(x,y,2,x,y,radius);
  g.addColorStop(0,'#d6a48d');g.addColorStop(1,'#95605b00');
  c.globalAlpha=r*.26;c.fillStyle=g;c.fillRect(x-radius,y-radius,2*radius,2*radius);
 }
 c.restore();
}
export function consoleInsert(c:C,get:Get,p:number){
 const f=smooth(p,.25,.52),z=1.17-.133*f;
 c.drawImage(get('throttle'),(1-z)*1203,(1-z)*512,1600*z,900*z);
 gleam(c,1210+(1-z)*7,360,104,'#ff3e2d',.55*(1-smooth(f,.46,.57)));
 gleam(c,122,337,426,'#00e5ff',.42*smooth(f,.51,.7));
 for(let i=0;i<5;i++)gleam(c,(1-z)*1203+z*(170+46*i),(1-z)*512+z*(375-30*i),56,'#59fff5',.86*Math.exp(-Math.pow((f-.53-.076*i)*17,2)));
}
export function strike(c:C,t:number){
 const dt=t-109.58;
 if(dt<0||dt>.66)return;
 c.save();c.globalCompositeOperation='screen';
 for(let i=0;i<54;i++){
  const a=rand(i+332),x=132-dt*320+dt*a*501,y=385-dt*315+211*dt*rand(i);
  c.globalAlpha=.14*Math.sin(Math.PI*dt/.66);
  c.fillStyle='#ad8b78';c.beginPath();c.arc(x,y,16+dt*rand(i+157)*86,0,7);c.fill();
 }
 c.restore();
}
// Foreground shadows and moving route markers carry the eyes across the map.
export function trace(c:C,x:number,y:number,x1:number,y1:number,t:number){
 const f=t%1;
 c.save();c.lineCap='round';
 const a=x+(x1-x)*f,b=y+(y1-y)*f;
 c.strokeStyle='#b2ecff8a';c.lineWidth=2.4;c.beginPath();c.moveTo(a,b);
 c.lineTo(a-(x1-x)*.06,b-(y1-y)*.06);c.stroke();
 gleam(c,a,b,16,'#9eeaff',.8);
 c.fillStyle='#effaff';c.beginPath();c.arc(a,b,2.6,0,7);c.fill();c.restore();
}