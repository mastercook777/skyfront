import {finalCut} from './director';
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
 const elapsed=n===2?p*5:n===3?5+5*p:n===4?10+4*p:n===5?14+5.67*p:4+p*6;
 const x=-(18+elapsed*10),y=n===2?-188+171*smooth(p):n===3?-17-86*p*smooth(p,0,.19):n===4?-103-31*p:-134;
 c.drawImage(get('dawn'),x,y,1890,1063);
 gleam(c,87,201,676,'#ffe8b7',n===2?.24+.45*Math.sin(p*Math.PI):.24);
}
// Layer the inner seal, bevel and reflections over a single, uncut render.
export function porthole(c:C,p:number,push=0){
 c.save();
 const settle=smooth(p,0,.74);
 c.translate(803+12*settle,450+7*Math.sin(p*3));
 const zoom=1.12-.12*settle+.21*push;
 c.scale(zoom,zoom);
 const rim=(offset:number)=>{
  c.beginPath();c.moveTo(-641-offset,-625);
  c.bezierCurveTo(-746-offset,-396,-745-offset,356,-657-offset,592);
  c.lineTo(673+offset,592);c.bezierCurveTo(746+offset,338,746+offset,-399,650+offset,-624);c.closePath();
 };
 const grad=c.createLinearGradient(-855,0,842,0);
 for(const [d,col] of [[0,'#cbd7db'],[.052,'#536576'],[.12,'#182838'],[.84,'#182838'],[.953,'#435461'],[1,'#182a42']] as const)grad.addColorStop(d,col);
 rim(0);c.rect(-1200,-800,2400,1600);c.fillStyle=grad;c.fill('evenodd');
 for(const [d,w,ink] of [[0,13,'#0e1d34'],[8,5,'#888f93'],[17,12,'#162334'],[25,2,'#effaff91'],[56,2,'#ffffff60']] as const){
  rim(d);c.lineWidth=w;c.strokeStyle=ink;c.stroke();
 }
 rim(-4);c.clip();
 const glass=c.createLinearGradient(-721,0,724,0);
 glass.addColorStop(0,'#16233e99');glass.addColorStop(.086,'#f7faff21');glass.addColorStop(.34,'#cddfff00');
 glass.addColorStop(.8,'#bedcff00');glass.addColorStop(.94,'#c5e6fe31');glass.addColorStop(1,'#112947a1');
 c.fillStyle=glass;c.fillRect(-800,-540,1600,1080);
 gleam(c,336-190*p,-172,489,'#ffe7bc',.24);
 c.rotate(.27);c.fillStyle='#f5f6ff12';
 for(let j=0;j<3;j++)c.fillRect(-630+j*96-p*62,-608,62,1246);
 c.restore();
}
export function onDeck(c:C,get:Get,p:number){
 const u=smooth(p,.42,1),z=1.37-.29*u;
 c.save();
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
// Two bridge warnings reflected in the curved side of the visor.
// The centre of the face and the eye line stay free of display graphics.
export function receive(c:C,pilot:HTMLImageElement,p:number){
 const focus=smooth(p,0,.25),zoom=1.028+.062*focus;
 c.save();c.translate(1060,384);c.scale(zoom,zoom);c.translate(-1060,-384);
 c.drawImage(pilot,0,0,1600,900);
 const level=(1-smooth(p,.1,.235))*(.61+.26*Math.cos(62*p));
 c.save();c.globalCompositeOperation='screen';
 for(const k of [0,1]){
  const x=853+54*k+18*focus,y=378+22*k;
  gleam(c,x,y,79,'#ff6336',level*.42);
  c.save();c.translate(x,y);c.rotate(-.29);
  c.strokeStyle='#ffad7a';c.globalAlpha=level*.33;c.lineWidth=2.7;
  c.beginPath();c.ellipse(0,0,14,31,0,.35,5.98);c.stroke();c.restore();
 }
 gleam(c,834,483,491,'#70d6ff',.09+.14*smooth(p,.15,.25));
 c.restore();c.restore();
}
export function consoleInsert(c:C,get:Get,p:number){
 const f=smooth(p,.25,.52);
 // The press, release and dash confirmation share the relay click.
 const press=finalCut?smooth(p,.372,.427)*(1-smooth(p,.427,.472)):0;
 const z=1.17-.133*f+.029*press;
 c.drawImage(get('throttle'),(1-z)*1203,(1-z)*512,1600*z,900*z);
 gleam(c,1210+(1-z)*7,360,104,'#ff3e2d',.55*(1-smooth(f,.46,.57)));
 gleam(c,122,337,426,'#00e5ff',.42*smooth(f,.51,.7));
 if(finalCut){
  // Wash from the console reaches the glove after the detent.
  const relay=smooth(p,.423,.44)*(1-smooth(p,.462,.521));
  gleam(c,1030,466,552,'#6df4fa',.24*relay);
 }
 for(let i=0;i<5;i++)gleam(c,(1-z)*1203+z*(170+46*i),(1-z)*512+z*(375-30*i),56,'#59fff5',.86*Math.exp(-Math.pow((f-.53-.076*i)*17,2)));
}
export function strike(c:C,t:number,mx:number,my:number){
 const dt=t-109.58;
 if(dt<0||dt>.66)return;
 c.save();c.globalCompositeOperation='screen';
 for(let i=0;i<54;i++){
  const a=rand(i+332),x=mx-dt*(155+a*430),y=my-dt*315+211*dt*rand(i);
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