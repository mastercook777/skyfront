import {Vector3,type Group,type PerspectiveCamera} from 'three';
import {ease,clamp,LAUNCH_END,TITLE_ANCHOR,type AnimaticShot} from '../sortie-timeline';
import {RAID_HIT} from '../sortie-raid';
import {salvoTarget,salvoDestruction,SALVO_FIRE,SALVO_WIDE,SALVO_CHASE,SALVO_IMPACT,SALVO_RETURN} from '../sortie-salvo';
import {glow} from './cast';
import type {FlightRig} from '../vehicle';

type C=CanvasRenderingContext2D;
const fract=(n:number)=>n-Math.floor(n);
const bell=(v:number)=>Math.sin(Math.PI*clamp(v));
const hash=(i:number)=>fract(Math.sin(12.137*i+51.8)*16584.217);
const compact=matchMedia('(pointer:coarse)').matches;
function streak(c:C,x:number,y:number,dx:number,dy:number,color:string,w:number){
 c.lineWidth=w;c.strokeStyle=color;c.beginPath();c.moveTo(x,y);c.lineTo(x+dx,y+dy);c.stroke();
}
function wind(c:C,t:number,cx:number,cy:number,power:number,speed:number){
 if(power<.005)return;
 c.save();c.globalCompositeOperation='screen';c.lineCap='round';
 for(let i=0;i<(compact?34:61);i++){
  const a=hash(i)*Math.PI*2,q=fract(t*speed*(1+hash(i+5))+hash(i-3));
  const dx=Math.cos(a)*810,dy=Math.sin(a)*445,d=.15+q;
  c.globalAlpha=bell(q)*power*(.11+.46*hash(3*i+1));
  const length=(.016+.31*q*q)*power;
  streak(c,cx+dx*d,cy+dy*d,dx*length,dy*length,'#def7ff',.55+hash(i+9)*1.9);
 }
 c.restore();
}
function grade(c:C,top:string,bottom:string){
 const wash=c.createLinearGradient(0,0,90,720);
 wash.addColorStop(0,top);wash.addColorStop(.43,'#16213500');wash.addColorStop(.64,'#16213500');wash.addColorStop(1,bottom);
 c.fillStyle=wash;c.fillRect(0,0,1280,720);
}
// An irregular foreground cloud edge at two depths. Seeded once, then translated
// in camera space. No readback, CSS blur or per-frame procedural noise pass.
let bank:HTMLCanvasElement|undefined;
function cloud(){
 if(bank)return bank;
 bank=document.createElement('canvas');bank.width=824;bank.height=270;
 const c=bank.getContext('2d')!;
 for(let i=0;i<450;i++){
  const u=hash(i+5),x=u*745+40,light=i>=325;
  const y=162-63*Math.sin(u*Math.PI)+Math.sin(u*19)*16+(light?-22:14)+hash(i+61)*48;
  const r=(12+hash(i+83)*37)*(.21+.79*Math.sin(u*Math.PI));
  const g=c.createRadialGradient(x,y,0,x,y,r);
  const color=light?'#fff4dd':i<170?'#8aa5ce':'#e9f5ff';
  g.addColorStop(0,color+'a6');g.addColorStop(.37,color+'69');g.addColorStop(1,color+'00');
  c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
 }
 return bank;
}
export function plate(c:C,id:string,p:number,t:number){
 c.save();c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';
 if(id==='fortress'||id==='gate'){
  const wide=id==='fortress';
  grade(c,'#2156a01b','#10194737');
  glow(c,160-100*p,-28,654,527,'#ffdfa6',wide?.42:.18);
  const q=wide?p:1+p*.7;
  c.globalAlpha=wide?.53:.24;
  c.drawImage(cloud(),-110-745*q,489+40*q,1220,371);
  c.globalAlpha=1;
  if(!wide){
   const vent=bell((p-.11)/.72);
   for(let i=0;i<46;i++){
    const r=fract(t*.55+hash(i)),x=780+(i%2?-1:1)*(112+r*427),y=401+(hash(i+2)-.5)*228+136*r;
    c.globalAlpha=vent*bell(r)*.74;streak(c,x,y,(i%2?-1:1)*(2+r*9),r*6,'#d5f1ff',.6+hash(i-5)*1.6);
   }
  }
 }else if(id==='tunnel'){
  grade(c,'#0104155c','#18244017');
  glow(c,640,423,288,153,'#acf0ff',.22+.26*p);
  glow(c,101,346,335,471,'#f74127',.27*ease(p/.35));
  glow(c,1179,346,335,471,'#f74127',.24*ease(p/.35));
  wind(c,t,640,416,.28,.18);
 }else if(id==='throttle'){
  const q=ease((p-.72)/.07);
  glow(c,264,361,441,310,q>.01?'#40ffbd':'#ff4f2e',.14+.16*q);
  glow(c,340,391,394,12,'#8dffdb',.48*bell((p-.72)/.2));
 }else if(id==='launch'){
  wind(c,t,900,371,.99*bell((p-.16)/.77),1.65);
  const exposure=bell((p-.71)/.22);
  glow(c,851,359,842,573,'#ffe6ae',.7*exposure);
  glow(c,851,359,970,31,'#ebfaff',.64*exposure);
 }
 c.restore();
}

export function sky(canvas:HTMLCanvasElement,t:number,id:AnimaticShot,p:number,draw:()=>void){
 const c=canvas.getContext('2d')!;
 c.save();
 // Swing the horizon in counterpoint to the camera. The tracking pass
 // crosses the frame right to left. Pull back to the painted horizon on return.
 const chase=ease((t-SALVO_WIDE)/1.23)*(1-ease((t-SALVO_IMPACT)/.96));
 const race=clamp((t-SALVO_CHASE)/(SALVO_IMPACT-SALVO_CHASE));
 const dive=id==='descent'?ease(p/.51):0;
 const turn=bell((t-TITLE_ANCHOR)/2.06);
 const drift=Math.sin((t-LAUNCH_END)*.68);
 const bank=.043*drift+.122*chase-.19*dive-.043*turn;
 const zoom=1+.08*ease((t-LAUNCH_END)/2)+.52*chase+.55*dive+.09*turn;
 c.translate(640+drift*31+(1-2*race)*265*chase-67*turn,360-154*dive+chase*38);
 c.rotate(bank);c.scale(zoom,zoom);c.translate(-640,-360);
 draw();
 c.restore();c.save();
 grade(c,'#081e593a','#33264e21');
 // Soft shafts drift with respect to the middle cloud deck.
 const x=1030+87*Math.sin(t*.53);
 glow(c,x,64,590,472,'#ffe2a1',id==='title'?.43:.26);
 for(let i=0;i<6;i++){
  const a=x-145+hash(i)*257;
  c.save();c.transform(1,0,-.67,1,0,0);
  const g=c.createLinearGradient(a,0,a+95,0);g.addColorStop(0,'#fff6d300');g.addColorStop(.3,'#fff6d30c');g.addColorStop(1,'#fff6d300');
  c.fillStyle=g;c.fillRect(a,0,95,720);c.restore();
 }
 const q=fract((t-LAUNCH_END)*.119);
 c.globalAlpha=.38*bell(q);c.drawImage(cloud(),1200-2210*q,402+74*q,1180,369);
 c.restore();
}
const projected=new Vector3();
function sparks(c:C,x:number,y:number,age:number,radius:number){
 if(age<0||age>.58)return;
 const p=clamp(age/.57),w=1-Math.pow(p,.42);
 glow(c,x,y,radius*2,radius*1.65,'#ff7938',w*.74);
 glow(c,x,y,radius*4.2,radius*.105,'#ffe596',w*w);
 for(let k=0;k<(compact?17:32);k++){
  const a=hash(k)*Math.PI*2,d=(.36+hash(k+28)*1.29)*radius;
  const u=1-(1-p)**2.3,dx=d*Math.cos(a),dy=d*Math.sin(a);
  c.globalAlpha=(1-p)**2;
  streak(c,x+dx*u,y+dy*u+radius*p*p*.46,-dx*.13*(1-p),-dy*.13*(1-p),k%2?'#ffc46a':'#fffad7',1+hash(k+5)*2);
 }
 c.globalAlpha=1;
}
export function optics(c:C,camera:PerspectiveCamera,ground:boolean,plane:Group,t:number,id:AnimaticShot,p:number,veil:number,field=false){
 c.save();
 const project=(v:Vector3)=>{
  v.project(camera);
  return v.z<1&&v.z>0&&Math.abs(v.x)<1.5&&Math.abs(v.y)<1.5;
 };
 if(ground){
  grade(c,field?'#adcde523':'#adcde54b','#07193261');
  const moment=t-RAID_HIT;
  if(moment>-.03&&moment<.49){
   if(project(projected.set(41,1.65,13))){
    const x=640+projected.x*640,y=360-projected.y*360;
    glow(c,x,y,720,22,'#81eaff',.88*bell((moment+.03)/.18));
    sparks(c,x,y,moment,252);
   }
  }
  wind(c,t,612,321,.69*bell((t-20.18)/2.03)+.66*bell((t-25.03)/1.41),1.28);
 }else{
  const flare=id==='missiles'?bell((t-SALVO_FIRE+.04)/.72):0;
  const chase=bell((t-SALVO_CHASE)/(SALVO_IMPACT-SALVO_CHASE));
  const jet=(field?.155:.31)+(field?.045:.09)*Math.cos(31*t)+.37*flare;
  const rig=plane.userData.flightRig as FlightRig;
  if((!chase&&t<SALVO_IMPACT)||t>=SALVO_RETURN){
   for(const plume of rig.plumes.slice(0,2)){
    plume.getWorldPosition(projected);
    const size=clamp(17/projected.distanceTo(camera.position));
    if(!project(projected))continue;
    const x=640+640*projected.x,y=360-360*projected.y;
    glow(c,x,y,179*size,134*size,'#ff9149',jet*(1-veil));
    glow(c,x,y,204*size,8*size,'#ffdc93',jet*(1-veil));
   }
  }
  if(t>SALVO_CHASE&&t<SALVO_RETURN+.35)for(let i=0;i<4;i++){
   const {age}=salvoDestruction(i,t),e=salvoTarget(i,t);
   projected.set(e.x,e.y,e.z);
   const radius=Math.min(267,2500/projected.distanceTo(camera.position));
   if(project(projected))sparks(c,640+640*projected.x,360-360*projected.y,age,radius);
  }
  const power=.93*bell((t-SALVO_FIRE)/(SALVO_WIDE-SALVO_FIRE))+.89*chase+.82*bell((t-32.85)/1.23);
  wind(c,t,649,311,power,2);
  if(id==='title'||id==='callback'){
   const land=bell((t-TITLE_ANCHOR)/1.29);
   glow(c,831,375,636,84,'#ccecff',.58*land);
   glow(c,831,375,751,9,'#e6faff',.75*land);
  }
 }
 if(veil>.02){
  c.globalAlpha=.72*veil;
  const direction=id==='ascent'?1:-1;
  c.drawImage(cloud(),-271+91*Math.sin(t*3),85+direction*213*Math.sin(t*4),1750,556);
 }
 c.restore();
}
