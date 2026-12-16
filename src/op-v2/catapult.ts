import {clamp,ease,VOCAL_ENTRY,SORTIE_SHOTS,LAUNCH_END} from '../sortie-timeline';
import {jet} from '../sortie-launch';
import {glow} from './cast';
type C=CanvasRenderingContext2D;
export const RUN=VOCAL_ENTRY-SORTIE_SHOTS[5].at;
const flight=LAUNCH_END-VOCAL_ENTRY;
const X=480,Y=350;
const peak=(p:number)=>Math.sin(Math.PI*clamp(p));

// A fixed long lens centred on the track. Distance travelled is the integral
// of a rising acceleration followed by constant acceleration. Dolly tracks
// a fraction of it. Project the wheels and both engines with the same depth.
export function roll(t:number){
 const u=clamp((t-.155)/(RUN-.155)),ramp=.26;
 const s=(v:number)=>v<ramp?v**3/(3*ramp):v*v-ramp*v+ramp*ramp/3;
 const travel=s(u)/s(1),zoom=1.018/(1-.138*travel);
 const depth=zoom/(1+10.4*travel);
 const lift=ease((u-.76)/.24);
 return {travel,zoom,width:766*depth,floor:Y+154*depth,lift:lift*13,
  thrust:.12+.88*ease(t/.256),contactSmoke:peak((t-.144)/.52)};
}
function deck(c:C,guide:HTMLImageElement,t:number,rear:HTMLImageElement,satin:boolean){
 const {travel,zoom,width,floor,lift,thrust,contactSmoke}=roll(t);
 const s=width/1672,kick=peak((t-.135)/.29);
 c.save();
 c.translate(0,Math.sin(63*t)*kick*2.35);
 c.save();c.translate(X,Y);c.scale(zoom,zoom);c.translate(-X,-Y);
 c.drawImage(guide,0,0,960,540);
 for(const dir of [-1,1]){
  // Each lamp is registered to the repeated ribs of the original guide.
  for(const [x,y] of [[409,187],[264,251],[188,281],[142,300],[111,311],[91,319],[76,323],[64,328]]){
   const px=X+x*dir,size=x/409;
   c.save();c.translate(px,y);c.rotate(-dir*.397);
   glow(c,0,0,89*size,95*size,'#55ffb3',.77);
   c.fillStyle='#9cffc3';c.fillRect(-8*size,-18*size,16*size,36*size);
   c.fillStyle='#f2fff2';c.fillRect(-6*size,-16*size,12*size,32*size);
   c.restore();
   glow(c,px,Y+(Y-y)*.86,46*size,118*size,'#5affbf',.41);
  }
 }
 c.restore();
 glow(c,X,Y-12,180+travel*360,108+travel*207,'#b9e0ff',.24+travel*.6);
 // Cast shadow is tied to the contact plane. The gap opens only at rotation.
 c.save();c.translate(X,floor);c.scale(width,width*.049);
 const shadow=c.createRadialGradient(0,0,.02,0,0,.54);
 shadow.addColorStop(0,'#030719ed');shadow.addColorStop(1,'#03081600');
 c.fillStyle=shadow;c.fillRect(-.55,-.55,1.1,1.1);c.restore();
 for(const dir of [-1,1]){
  const ex=X+dir*211*s;
  glow(c,ex,floor+17*s,112*s,73*s,'#ff7133',thrust*.9);
  glow(c,ex,floor+18*s,42*s,62*s,'#ffd379',thrust*.79);
  c.fillStyle='rgba(1,6,16,'+(.93*(1-lift/13))+')';
  c.beginPath();c.ellipse(X+dir*322*s,floor,66*s,11*s,0,0,Math.PI*2);c.fill();
 }
 c.save();c.translate(X,floor-lift);c.scale(s,s);c.translate(-836,-929);
 // Fold each strut about its trunnion after lift-off. Draw the lower
 // legs behind the fixed body so the tires disappear into their bays.
 const gear=ease((t-RUN+.166)/.155);
 if(!gear)c.drawImage(rear,0,0,1672,941);
 else{
  for(const sign of [-1,1]){
   const x=836+sign*281;
   c.save();c.translate(x,669);c.rotate(sign*gear*1.67);c.translate(-x,-669);
   c.drawImage(rear,x-107,667,214,274,x-107,667,214,274);c.restore();
  }
  c.drawImage(rear,0,0,1672,670,0,0,1672,670);
  c.drawImage(rear,662,670,348,64,662,670,348,64);
 }
 for(const x of [624,1048]){
  const core=thrust*(.96+.04*Math.sin(t*59+x));
  glow(c,x,552,satin?254:360,satin?258:365,'#ff451c',(satin?.57:.91)*core);
  glow(c,x,552,158,158,'#ffb03e',1.3*core);
  glow(c,x,552,109,109,'#fff9d6',1.1*core);
  glow(c,x,552,satin?378:517,16,'#ffd697',core*core*(satin?.67:1));
  const plume=c.createRadialGradient(x,552,2,x,552,101);
  plume.addColorStop(0,'#fff');plume.addColorStop(.42,'#fff9e9');
  plume.addColorStop(.77,'#ffb851ac');plume.addColorStop(1,'#fea12400');
  c.globalAlpha=core*core;c.fillStyle=plume;c.fillRect(x-103,449,206,206);c.globalAlpha=1;
 }
 c.restore();
 if(contactSmoke>0)for(const side of [-1,1])for(let j=0;j<13;j++){
  const age=clamp((t-.148-.007*j)/.55),x=X+side*(148+age*(154+(j*73)%211));
  glow(c,x,505-age*(40+(j*31)%93),25+age*236,12+age*81,'#c4d9e6',contactSmoke*.39);
 }
 c.restore();
 return {x:X,width,attitude:0,thrust,contactSmoke,exit:0};
}
// Cut to a second camera outside the hangar. The jet crosses this lens at
// speed then banks into the established 3D handoff (397,111 in 640 x 360).
export function outside(t:number){
 const v=clamp(t/flight);
 const f=.88*(1-Math.exp(-3.85*v))/(1-Math.exp(-3.85))+.12*v;
 const bank=peak(v);
 return {x:-165+760.5*f,y:572-405.5*f-20*bank,
  width:114+835*((1-v)**3/(1+5*v)),attitude:-.026+(.11-.22*ease(v/.17))*bank,
  thrust:1-.31*ease(v/.65),contactSmoke:0,exit:1};
}
function skyPass(c:C,sky:HTMLImageElement,plane:HTMLImageElement,t:number){
 const a=outside(t),v=clamp(t/flight);
 const h=540*1.08,w=h*sky.naturalWidth/sky.naturalHeight;
 c.drawImage(sky,(960-w)*(.44+.19*(1-(1-v)**3)),-39*(1-v)**2,w,h);
 const s=a.width/1672;
 c.save();c.translate(a.x,a.y);c.rotate(a.attitude);c.scale(s,s);c.translate(-836,-470.5);
 for(const [x,y] of [[34,461],[1584,727]]){
  const haze=c.createLinearGradient(x,y,x-965,y+485);
  haze.addColorStop(0,'#e8f6ff98');haze.addColorStop(1,'#dfedff00');
  c.fillStyle=haze;c.beginPath();c.moveTo(x,y);
  c.lineTo(x-965,y+485+10);c.lineTo(x-965,y+485-16);c.fill();
 }
 c.drawImage(plane,0,0,1672,941);
 // The luminous turbine sits deeper than the near lip. Start the efflux
 // inside that lip and follow the angle of each cylinder in this cel.
 for(const [i,[x,y]] of [[341,643],[713,730]].entries()){
  jet(c,x,y,82,980,a.thrust,t,i,-.445);
  glow(c,x+24,y-10,120,134,'#ffa255',.85*a.thrust);
  glow(c,x+19,y-5,68,71,'#fffdd3',.94*a.thrust);
 }
 c.restore();
 return a;
}
export function launch(c:C,rear:HTMLImageElement,guide:HTMLImageElement,plane:HTMLImageElement,sky:HTMLImageElement,t:number,satin=false){
 c.save();c.setTransform(c.canvas.width/960,0,0,c.canvas.height/540,0,0);
 const age=t-RUN;
 const a=age<0?deck(c,guide,t,rear,satin):skyPass(c,sky,plane,age);
 const iris=age<0?ease((age+.083)/.083):1-ease(age/.173);
 if(iris>0){
  glow(c,480,336,1020,776,'#e8fbff',iris);
  c.globalAlpha=iris*.82;c.fillStyle='#f3fbff';c.fillRect(0,0,960,540);
 }
 c.restore();return {...a,x:a.x/1.5,width:a.width/1.5};
}
