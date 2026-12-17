import {ease} from './departure-time';

// Standalone Flight Deck review only, never the production departure link.
export function bastionReview(url:URL,linked:boolean){
 const q=url.searchParams;
 return !linked&&q.get('departure')==='1'&&q.get('board')==='1'&&
  q.get('pilot')==='bastion'&&!q.has('fold');
}

// P03 R7 Rose, 40 ms frames on the approved radio take.
const call=[[0,0],[2,2],[3,3],[5,2],[6,1],[9,2],[11,1],[13,0],
 [20,1],[21,4],[23,0],[25,1],[27,2],[30,1],[31,0],
 [32,1],[33,4],[35,1],[37,3],[40,2],[42,1],[46,0]];
export function bastionCall(age:number){
 let key=0;
 for(const [tick,cel] of call){if(age<tick*.04)break;key=cel;}
 return key;
}

// First the eyes leave the instruments, then the chin follows. Hold on "ready".
export function veteranBeat(d:number){
 const age=d+1.79;
 return {sight:ease(age,.30,.54),chin:ease(age,.32,.74),
  push:ease(age,.12,.96),glint:ease(age,.42,.58)*(1-ease(age,.63,.87)),
  load:ease(d,-.57,-.37),throw:ease(d,-.31,0)};
}

type Pen=CanvasRenderingContext2D;
// Two separate apertures in the 1672 × 941 cockpit drawing. The iris moves
// behind the lower lid. Use the original cel at rest, including its catchlights.
function instruments(c:Pen,down:number){
 if(down<=0)return;
 const eyes=[
  {x:754,y:371,r:31,white:'M675 371 Q718 351 796 370 L822 392 Q723 391 703 388 Q686 384 675 371Z',
   outer:[653,365],inner:[833,394],a:[690,338],b:[794,355],depth:24},
  {x:1052,y:381,r:30,white:'M997 398 Q1019 372 1064 373 Q1110 373 1126 385 Q1115 402 1093 400Z',
   outer:[1145,383],inner:[988,400],a:[1108,353],b:[1027,360],depth:21}
 ];
 for(const {x,y,r,white,outer,inner,a,b,depth} of eyes){
  c.save();
  c.clip(new Path2D(white));
  const sclera=c.createLinearGradient(0,y-8,0,y+22);
  sclera.addColorStop(0,'#9e8999');sclera.addColorStop(.55,'#e3d5da');
  c.fillStyle=sclera;c.fillRect(x-88,y-35,176,75);
  const u=x-3*down,v=y+15*down;
  const iris=c.createLinearGradient(u,v-21,u,v+r);
  iris.addColorStop(0,'#211515');iris.addColorStop(.56,'#673623');iris.addColorStop(1,'#bb733d');
  c.fillStyle=iris;c.strokeStyle='#150f10';c.lineWidth=4;
  c.beginPath();c.arc(u,v,r,0,Math.PI*2);c.fill();c.stroke();
  c.fillStyle='#150e0e';c.beginPath();c.arc(u,v,12,0,Math.PI*2);c.fill();
  c.fillStyle='#fff5eb';c.beginPath();c.ellipse(u-12,v-6,4,3,0,0,Math.PI*2);c.fill();
  c.restore();
  const drop=depth*down;
  const lid=new Path2D();
  lid.moveTo(outer[0],outer[1]);
  lid.bezierCurveTo(a[0],a[1],b[0],b[1],inner[0],inner[1]);
  lid.bezierCurveTo(b[0],b[1]+drop,a[0],a[1]+drop,outer[0],outer[1]);
  c.fillStyle='#774435';c.fill(lid);
  const lash=new Path2D();
  lash.moveTo(outer[0],outer[1]);
  lash.bezierCurveTo(a[0],a[1]+drop-2,b[0],b[1]+drop-2,inner[0],inner[1]);
  lash.bezierCurveTo(b[0],b[1]+drop+10,a[0],a[1]+drop+12,outer[0],outer[1]);
  c.fillStyle='#140f13';c.fill(lash);
 }
}

export function drawVeteran(c:Pen,w:number,plate:HTMLImageElement,d:number){
 const {sight,chin,push,glint}=veteranBeat(d);
 const s=Math.max(w/1440,.98)*(1+.065*push);
 c.save();
 c.translate(w*.524,101+29*(1-chin));c.rotate(-.045-.025*chin);
 c.scale(s,s);c.translate(-896,-379);
 c.drawImage(plate,0,0,1672,941);
 instruments(c,1-sight);
 // Console light and reflections stay inside the curved visor.
 c.clip(new Path2D('M488 297Q528 236 626 236L1236 256Q1291 259 1306 293L1270 495Q1180 610 993 511Q933 471 855 505Q676 584 514 462Z'));
 c.globalCompositeOperation='screen';
 const lamp=c.createLinearGradient(0,245,0,513);
 lamp.addColorStop(0,'#4acfff00');lamp.addColorStop(1,'#50dfff55');
 c.globalAlpha=.62-.44*chin;c.fillStyle=lamp;c.fillRect(480,230,845,351);
 c.globalAlpha=glint*.68;c.fillStyle='#a2ebff';
 for(const [x,y] of [[739,367],[1039,378]]){
  c.beginPath();c.ellipse(x,y,7,3,-.13,0,Math.PI*2);c.fill();
 }
 c.globalAlpha=.13;c.transform(1,-.12,-.34,1,1360-750*push,248);
 c.fillStyle='#b2f4ff';c.fillRect(0,0,35,340);c.fillRect(45,0,3,340);
 c.restore();
}
