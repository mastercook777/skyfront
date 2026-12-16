import {clamp,ease,RAID_ASCENT_START,RAID_GROUND_START} from '../sortie-timeline';
import {RAID_HIT,raidCamera,raidPose} from '../sortie-raid';
import {pilotPose,throttlePose} from '../sortie-clearance';
import {syncWeapons} from '../mech';
import type {Rig} from '../astra/armor';
import {glow} from './cast';
import {plate} from './optics';
import {TakeOneMedia} from './media';
import {detail,salvo} from './flight';
import {visorVolley} from './inserts';
import {launch} from './catapult';
import type {Studio} from './studio';
import {LivingPortrait} from './portrait';

type C=CanvasRenderingContext2D;
const beat=60/141.5;
const mix=(a:number,b:number,u:number)=>a+(b-a)*u;
const bump=(t:number)=>Math.sin(Math.PI*clamp(t));
function paint(c:C,color:string,path:string){c.fillStyle=color;c.fill(new Path2D(path))}
function cel(name:string){
 const art=new Image();
 art.src=import.meta.env.BASE_URL+'op/direction/'+name+'.webp';
 return art;
}
function frame(c:C){
 c.save();c.setTransform(c.canvas.width/1280,0,0,c.canvas.height/720,0,0);
 c.globalAlpha=1;c.globalCompositeOperation='source-over';
}
function dolly(c:C,z:number,x:number,y:number){
 c.translate(x,y);c.scale(z,z);c.translate(-x,-y);
}
function mouth(c:C,t:number){
 // The original radio key is the open vowel. Draw the two quieter cels in
 // its native coordinates, with the mic and reflected edge left untouched.
 const vowel=[0,0,1,2,2,1,0,0,1,2,1,1,0,1,2,2,2,1,0,0][Math.floor(t*24)]??0;
 if(vowel===2)return;
 const g=c.createLinearGradient(749,730,838,733);
 g.addColorStop(0,'#d6a19c');g.addColorStop(.8,'#d49591');g.addColorStop(1,'#d9aba0');
 c.fillStyle=g;c.fill(new Path2D('M740 737 Q781 704 844 713 L823 758 L770 763Z'));
 if(vowel===1){
  paint(c,'#391d32','M744 740 Q787 717 837 717 Q804 750 744 740');
  paint(c,'#eee6f2','M760 735 Q796 722 827 721 Q806 731 760 735');
 }else paint(c,'#542639','M743 740 Q790 720 837 718 Q799 726 749 743Z');
 paint(c,'#ffe5db','M787 746 L814 739 Q808 746 787 746');
}
function instrument(c:C,q:number,green:boolean){
 c.save();c.transform(.97,.195,-.29,.97,196,271);
 c.globalCompositeOperation='screen';
 const pen=green?'#7dffcf':'#ff674e';
 c.fillStyle=pen+'23';c.fillRect(0,0,532,255);
 c.fillStyle=pen;c.font='bold 23px monospace';c.fillText('CV  /  01     ASTRA   07',32,50);
 c.font='italic 900 74px Arial';c.fillText(green?'LAUNCH':'STANDBY',28,145);
 for(let i=0;i<21;i++){c.globalAlpha=green||i<q*19?1:.21;c.fillRect(35+i*22,188,16,18)}
 c.restore();
}
// All exposure decisions use song time. Cut-ins are drawn inside the parent shot.
export class Reel{
 mediaClock(){return typeof AudioContext==='undefined'?new TakeOneMedia():undefined}
 readonly detail=detail;
 readonly salvo:typeof salvo;
 private signal?:HTMLImageElement;
 private rear=cel('astern');
 private rail=cel('rail');
 private low=cel('ready');
 private up=cel('pilot');
 private radio=cel('radio');
 private hand=cel('arm');
 private console=cel('panel');
 private coil?:HTMLImageElement;
 private swing?:HTMLImageElement;
 readonly images=[this.rear,this.rail,this.low,this.up,this.radio,this.hand,this.console];
 constructor(readonly studio?:Studio){
  this.salvo=studio?.field?(c,t,_console,ready,pressed)=>visorVolley(c,t,this.up,ready,pressed,studio.visorFocus):studio?.volley??salvo;
  if(studio)this.images.push(this.signal=cel('wingbeat'));
  else this.images.push(this.coil=cel('coil'),this.swing=cel('swing'));
 }
 launch(c:C,guide:HTMLImageElement,plane:HTMLImageElement,sky:HTMLImageElement,t:number){return launch(c,this.rear,guide,plane,sky,t,!!this.studio?.field)}
 cast(a:HTMLCanvasElement,b:HTMLCanvasElement){return this.studio?.cast(a,b)??[new LivingPortrait(a,false),new LivingPortrait(b,true)]}
 format(canvas:HTMLCanvasElement,id:string){
  const high=!matchMedia('(pointer:coarse)').matches&&['pilot','throttle','launch','formation'].includes(id);
  const w=high?1664:1280;
  if(canvas.width!==w){canvas.width=w;canvas.height=w*9/16}
 }
 finish(c:C,id:string,p:number,t:number){
  if(id==='pilot'||id==='throttle')return;
  if(id==='tunnel'&&t>=9.28006-2*beat){
   frame(c);
   const u=clamp(1-(9.28006-t)/(2*beat));
   dolly(c,1+.17*u+.12*u**4,640,288);
   c.drawImage(this.rail,0,0,1280,720);
   // Symmetric reflections lead the eye from the red strip to the canopy.
   for(const side of [-1,1]){
    glow(c,640+side*565,180,270,346,'#ff3523',.5*bump(u*1.55));
    glow(c,640+side*237,354,132,80,'#ffb342',.55*ease((u-.21)/.64));
    for(let i=0;i<9;i++){
     const s=(u*1.28+i*.107)%1;
     glow(c,640+side*(243+470*s),566-102*s+15*Math.cos(i*7),155*s+32,54*s+19,'#a2c5e8',.26*bump(s));
    }
   }
   c.restore();return;
  }
  if(id==='launch')return;
  plate(c,id,p,t);
 }
 link(c:C,p:number,t:number){
  const pose=pilotPose(p);
  // Eye lift on the answering beat, with a two-frame anticipation and recoil.
  const answer=beat*2.5,age=t-answer,open=age>=0;
  const link=pose.link*(1-ease((t-1.26)/.22));
  frame(c);
  const punch=ease(age/.18),shiver=age<0?0:Math.sin(age*54)*Math.exp(-age*14);
  c.save();
  dolly(c,1.055+.075*p+.17*punch+Math.max(0,age)*.18,785,323);
  c.translate(44*link,9*shiver+14*bump((age+.14)/.14)-12*bump(age/.155));
  c.scale(1280/1672,720/941);c.drawImage(open?this.up:this.low,0,0,1672,941);
  c.save();
  c.clip(new Path2D(open?'M678 355L722 312Q1085 453 1233 216Q1216 470 1107 590L972 620L870 567L706 455Z':'M684 419L713 397Q1139 607 1248 278Q1206 560 1074 631L971 682L887 647L720 526Z'));
  c.globalCompositeOperation='screen';
  const a=1280-773*ease((t-.3)/1.23);
  c.translate(a,160);c.transform(1,-.29,-.32,1,0,0);
  c.fillStyle='#78dfff27';c.fillRect(0,0,54,700);c.fillRect(65,0,5,700);
  for(let i=0;i<7;i++){c.fillStyle='#ff684947';c.fillRect(15+52*i,373,23,6)}
  c.restore();
  if(open)glow(c,870,416,159,11,'#adf4ff',.68*bump(age/.21));
  c.restore();
  if(link>.001){
   c.save();c.translate((link-1)*625,0);
   const matte=new Path2D('M0 0H529L405 720H0Z');
   c.save();c.clip(matte);c.fillStyle="#0e2036";c.fillRect(0,0,540,720);
   const scale=.615+.045*p;
   c.translate(300-16*p,296-24*p);c.scale(scale,scale);c.translate(-692,-530);
   c.drawImage(this.radio,0,0,1086,1448);mouth(c,t-.532);
   glow(c,483,545,88,103,'#57eeff',.21+.15*Math.sin(t*23));c.restore();
   c.strokeStyle='#091327';c.lineWidth=10;c.stroke(matte);
   c.strokeStyle='#aeddf5';c.lineWidth=2;c.stroke(matte);c.restore();
  }
  c.restore();return {...pose,link};
 }
 throttle(c:C,p:number){
  const pose=throttlePose(p),hold=bump((p-.05)/.21);
  // A small take-up of the slack, a hard stop and a damped return. The
  // fingers stay planted on the handle through the entire sweep.
  const stop=Math.max(0,p-.69),kick=Math.exp(-stop*27)*Math.sin(57*stop);
  const q=.14*pose.travel+.86*ease((p-.24)/.46);
  const angle=.57+.04*hold-.82*q-.05*kick;
  frame(c);dolly(c,1.02+.035*q+.012*kick,650,440);c.translate(2*kick,7*kick);
  c.scale(1280/1672,720/941);
  c.drawImage(this.console,0,0,1672,941);instrument(c,q,pose.green);
  // Physical lever pivot rides in the guide slot, occluded by the sill.
  const x=1148-174*q,y=901+47*q;
  c.save();c.translate(x,y);c.rotate(angle);c.scale(1.28,1.28);c.translate(-399,-842);
  c.drawImage(this.hand,0,0,1774,887);c.restore();
  glow(c,368,463,595,436,pose.green?'#3fffb3':'#ff3629',pose.green?.24:.115);
  glow(c,x-207,485,422,460,pose.green?'#6affd4':'#ff593d',pose.green?.23:.08);
  c.restore();return {...pose,travel:q,angle};
 }
 track(id:Parameters<typeof raidCamera>[0],p:number,t:number){
  if(this.studio)return this.studio.track(id,p,t);
  const a=raidCamera(id,p),h=raidPose(id,p);
  const u=ease((t-20.4)/2.45)*(1-ease((t-RAID_ASCENT_START)/1.23));
  const turn=ease((t-22.78)/1.75),lift=ease((t-RAID_ASCENT_START)/.91);
  const dive=ease((t-23.48)/.78)*(1-ease((t-24.68)/.67));
  const radius=29.5-4.2*turn+4*lift-5.4*dive,orbit=.54+.39*turn-.58*lift+.33*dive;
  return {x:mix(a.x,h.x-radius*Math.cos(orbit),u),y:mix(a.y,h.y+16-7.2*turn+4*lift-4.2*dive,u),
   z:mix(a.z,h.z-radius*Math.sin(orbit),u),tx:mix(a.tx,h.x+2,u),
   ty:mix(a.ty,h.y-1.5+3*turn,u),tz:mix(a.tz,h.z,u),fov:mix(a.fov,42.5-3.5*dive,u),fog:mix(a.fog,.015,u)};
 }
 swingTime(t:number,source:number){
  if(t<RAID_GROUND_START+.51||t>RAID_HIT+.49)return source;
  const age=t-RAID_HIT;
  if(this.studio)return this.studio.action(age);
  return age<-.12?.16*ease((age+.76)/.64):age<.1?.16+.56*ease((age+.12)/.22):.72+.28*ease((age-.1)/.39);
 }
 body(r:Rig,t:number){
  const age=t-RAID_HIT;
  if(age<-.90||age>.61)return;
  const land=bump((age+.90)/.38),brace=ease((age+.75)/.44)*(1-ease((age+.14)/.17));
  const lunge=ease((age+.12)/.14)*(1-ease((age-.21)/.4));
  const grip=this.studio?.wrist(r);
  const crouch=.4*land+.27*brace+.53*lunge;
  r.pelvis.position.y-=crouch;
  r.pelvis.position.z+=.38*lunge-.26*brace;
  r.body.rotation.x+=.23*land+.17*brace+.34*lunge;
  r.body.rotation.y+=.41*brace-.39*lunge;
  r.head.rotation.y-=.25*brace-.28*lunge;
  r.head.rotation.x-=.18*land+.15*brace+.22*lunge;
  r.arms[0].rotation.x+=.54*lunge-.24*brace;
  for(let i=0;i<2;i++){
   const bend=crouch*(i===0?1.06:.67),stride=(i===0?-.45:.56)*lunge;
   r.legs[i].rotation.x+=stride-bend;
   r.knees[i].rotation.x+=bend*1.94;
   r.feet[i].rotation.x-=stride+bend*.94;
  }
  grip?.();
  this.studio?.plant(r,t);
  syncWeapons(r);
 }
 strike(c:C,t:number){
  if(this.signal)return this.studio!.signal(c,t,this.signal);
  if(!this.coil||!this.swing)return;
  const a=t-RAID_HIT;
  if(a< -beat||a>.195)return;
  frame(c);
  if(a<-.068){
   const u=clamp((a+beat)/(beat-.068));
   dolly(c,1.018+.32*u*u,213,331);
   c.drawImage(this.coil,0,0,1280,720);
   glow(c,282,309,240,13,'#42fbff',.93*bump(u));
   c.fillStyle='#ffe2a4';
   for(let i=0;i<27;i++){
    const x=1550*((u*.82+i*.618)%1)-130,y=692-(i*43%675);
    c.fillRect(x,y,3+25*u*u,1+i%3);
   }
  }else if(a<-.012){
   // Two fast ink exposures describe the tip travelling from high right
   // to low left. Hold the full contact drawing on the downbeat.
   const u=ease((a+.068)/.056);
   c.fillStyle='#061e3b';c.fillRect(0,0,1280,720);
   c.translate(345*(1-u),-201*(1-u));
   c.translate(657,338);c.rotate(.42*(1-u)-.2*u);c.translate(-657,-338);
   for(let i=0;i<37;i++){
    const x=(i*791+1000*(1-u))%1760-94,y=719-i*23;
    const len=162+124*Math.sin(i*7);
    paint(c,i%3?'#183e65':'#387ca8',`M${x} ${y}l${len} ${-len*.4}l-18 15Z`);
   }
   paint(c,'#4187c2','M-380 768Q420 274 1399 54Q920 333 -380 768');
   paint(c,'#d6fdff','M-380 768Q314 389 1399 54Q756 343 -380 768');
   paint(c,'#fff','M-388 811Q126 553 1387 92L-388 769Z');
  }else{
   const u=clamp((a+.012)/.207);
   dolly(c,1+.137*(1-u)**3,73,655);c.drawImage(this.swing,0,0,1280,720);
   glow(c,57,661,714,371,'#fff1bf',.77*(1-u)**3);
   for(let i=0;i<52;i++){
    const k=i*1.751,v=(i%9)*62+123;
    c.strokeStyle=i%2?'#fff3bb':'#ffb64a';c.lineWidth=1+i%3;
    const x=46+u*v*Math.abs(Math.cos(k)),y=684-u*v*Math.abs(Math.sin(k));
    c.beginPath();c.moveTo(x,y);c.lineTo(x+22*Math.abs(Math.cos(k)),y-24*Math.abs(Math.sin(k)));c.stroke();
   }
  }
  c.restore();
 }
}
