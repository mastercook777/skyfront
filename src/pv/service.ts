import * as T from 'three';
import {createVanguardMech,createVanguardAircraft,createVanguardBridge,createVanguardEscorts,poseVanguardMech} from '../vanguard-production';
import {poseAircraft} from '../vehicle';
import {group,Stage,sides,city,rand} from './stage';
import {pedestrian,airport} from './civil';
import {smooth} from './edit';
const dark=0x192638,steel=0x56647a,ochre=0xe9a43f,white=0xdbe5e8,blue=0x315587;
const pi=Math.PI;
// Identical local palm and lens at the cut. The insert is independent of the play rig.
export function hand(army:boolean,painted=false){
 const s=new Stage(army),g=s.world,{box,tube,beam}=s,paint=army?blue:ochre;
 const hand=group(g),joints:T.Group[]=[];
 hand.rotation.z=-.33;
 box(hand,dark,0,0,0,2.06,1.93,.64);
 box(hand,paint,0,-.26,.01,2.26,1.64,.86);
 box(hand,steel,0,.05,.46,1.7,1.06,.14);
 box(hand,dark,0,.07,.54,1.41,.73,.07);
 for(let j=0;j<5;j++)box(hand,steel,0,.34-j*.14,.59,1.23,.042,.05);
 for(const k of sides){
  tube(hand,steel,k*.57,-1.92,0,.23,2.3);
  box(hand,paint,k*.66,-2.78,0,.93,2.05,1.25,0,0,k*.08);
  tube(hand,dark,k*.77,-.79,.45,.142,.1,pi/2);
 }
 for(let j=0;j<5;j++){
  let parent=group(hand,j<4?(j-1.5)*.55:-1.06,j<4?.78:-.36,.16);
  if(j===4){parent.rotation.z=.74;parent.rotation.y=1.1}
  for(let k=0;k<3;k++){
   const joint=group(parent);joints.push(joint);
   const len=(j===3?.79:1)*[.81,.72,.53][k];
   tube(joint,dark,0,0,0,.225,.49,0,pi/2);
   tube(joint,steel,0,0,0,.13,.52,0,pi/2);
   box(joint,k===2?steel:paint,0,len*.52,0,.477,len*.73,.48);
   box(joint,dark,0,len*.47,.251,.361,len*.47,.054);
   box(joint,white,0,len*.64,-.25,.4,.064,.04);
   parent=group(joint,0,len,0);
  }
 }
 // Extend through the lower frame on the wide end of the insert.
 tube(hand,steel,0,-4.6,0,1.15,2.42);
 for(const k of sides){
  box(hand,paint,k*.66,-4.86,.1,1.21,2.42,1.92,0,0,k*.08);
  box(hand,white,k*.64,-4.32,1.11,1.13,.22,.075);
  beam(hand,dark,k*.93,-5.76,0,k*1.49,-9.6,-2,.56);
  tube(hand,dark,k*1.35,-5.79,.02,.53,.21,0,pi/2);
 }
 const bar=group(hand,0,.57,.99);
 if(army){
  tube(bar,dark,0,0,0,.32,4.3,0,pi/2);
  for(let i=0;i<15;i++)tube(bar,steel,-1.5+i*.2,0,0,.334,.052,0,pi/2);
  box(bar,steel,2.65,0,0,2.13,1.59,1.29);box(bar,dark,3.58,0,0,.37,2.09,1.42);
  box(bar,blue,2.59,.07,.69,1.54,.98,.12);
  for(const k of sides)tube(bar,dark,2.7,2.72,k*.36,.34,4.1);
  tube(bar,steel,2.7,4.6,0,.86,1);
  for(let j=0;j<6;j++)box(bar,steel,2.61,1.22+j*.46,0,1.27,.32,1.31);
  for(let j=0;j<4;j++)box(bar,dark,2.7,1.53+j*.57,.68,1.07,.16,.08);
  box(bar,dark,3.15,-1.42,0,.97,1.41,1);box(bar,steel,3.15,-2.35,0,1.21,.56,1.19);
  box(bar,-0xff9b41,2.6,.11,.77,.91,.09,.04);
 }else{
  box(bar,0x914d2b,0,0,0,16,.78,.24);
  for(const k of sides)box(bar,0xbc7142,0,k*.4,0,16,.13,.86);
  if(!painted)for(let i=0;i<4;i++)pedestrian(s,-3+i*.73,-3,1,i);
 }
 if(!painted)city(s,-36,[0x605a58,0x706251,0x454956],-16);
 if(!painted)for(let i=0;i<34;i++)box(g,0x594e43,rand(i)*39-18,-3.25,-rand(i+1)*18,3,1+rand(i+5)*4,2,i,0,i);
 s.key.position.set(-5,5,army?3:-3);
 s.animate=p=>{
  const u=army?0:1-smooth(p,.41,1),pull=army?smooth(p,.24,1):0;
  bar.visible=army||p<.53;
  if(!army&&!painted)bar.position.set(0,.57+7*smooth(p,.19,.55),.99);
  hand.position.set(u*.9,u*.42,-1.8*u);
  if(painted&&!army){
   // Carry the beam clear of the frame before opening the fingers and reaching down.
   const lift=smooth(p,.14,.49),reach=smooth(p,.54,.91);
   hand.position.x+=1.8*(lift-reach);
   hand.position.y+=-1.3+10.4*lift-9.1*reach;
   bar.visible=p<.53;
  }
  joints.forEach((j,i)=>{j.rotation.x=.18+(army?smooth(p,.02,.36):u)*[1,1.32,.93][i%3];j.rotation.z=i%3===0?(1.5-Math.floor(i/3))*.055:0});
  s.look(-.82+pull*5-u*3,-1.24-1.2*u,6.77+pull*9+u*4,.1,.46,0,43);
 };
 return s;
}
// Project the flight deck at a fixed three-quarter bearing between the two
// escort paths. Their true camera-space depths determine the occlusion.
export function convoy(image:HTMLImageElement){
 const s=new Stage(),hull=s.deck(image,88),wings=createVanguardEscorts();
 for(const w of wings)s.world.add(w);
 s.scene.fog=new T.FogExp2(0xe0d9ca,.003);
 s.animate=p=>{
  const drift=smooth(p);
  hull.position.set(-9+17*p,1+Math.sin(p*2)*.8,0);
  s.look(-2+5*drift,0,63+18*drift,-2+5*drift,0,0,39);
  wings.forEach((jet,i)=>{
   poseAircraft(jet,0,21,p*6000,true);
   jet.position.set(i?-58+112*p:-34+76*p,i?5+12*p:-13+6*p,-19+i*-4+(i?0:47));
   jet.rotation.set(-.05,1.23,-.16+.25*drift,'YXZ');
   jet.scale.setScalar(i?1.22:.91);
  });
 };
 return s;
}
function ship(s:Stage){
 const g=group(s.world),{box,tube}=s;
 s.hull(g,steel,[[-45,.1,.1,1],[-43,8,4,0],[-21,10,6,0],[24,8,5,0],[39,5,3,1],[46,.01,.01,2]],8);
 for(const k of sides){
  box(g,dark,k*9,3,-3,6,2.7,72);box(g,white,k*9,4.34,-3,6.1,.23,71);
  box(g,steel,k*9,4.55,-3,4.9,.23,70);
  box(g,-0xffdfac,k*9,4.71,-3,.14,.14,69);
  box(g,steel,k*14,1,-17,20,2,10,0,-k*.53);
  for(let i=0;i<22;i++){
   box(g,0x93a5b3,k*10,1,-34+i*3,2.7,1.8,2.68);
   box(g,-0xffcf86,k*11.4,1.2,-34+i*3,.1,.23,1.6);
   box(g,-0x96f8ff,k*11.7,4.51,-34+i*3,.3,.27,.57);
  }
  for(const x of [3,9,17]){
   const z=x===17?-18:-34;
   tube(g,steel,k*x,0,z,3.24,18,pi/2);
   tube(g,dark,k*x,0,z-9.2,2.96,.79,pi/2);
   tube(g,-0x65dfff,k*x,0,z-9.63,2.49,.16,pi/2);
   tube(g,-0xfafafa,k*x,0,z-9.81,1.75,.26,pi/2);
  }
 }
 // Gallery ribs, maintenance cutouts, paired launch rails and angled bow armor.
 for(const k of sides){
  for(let j=0;j<17;j++){
   const z=-32+3.8*j;
   box(g,0xb7c3ca,k*10.42,-.71,z,1.41,1.36,3.56,.05,0,k*.32);
   box(g,0x2a4156,k*11.48,2.46,z,1.22,.79,3.48);
   box(g,0xb5c6cf,k*11.98,2.47,z,.27,1.09,.25);
   box(g,0x96643d,k*11.58,3.21,z,.93,.1,3.6);
   box(g,-0xf2e4a6,k*10.33,4.73,z,.1,.09,2.25);
  }
  for(const x of [7.3,8.6,9.4,10.8])box(g,dark,k*x,4.69,0,.19,.06,64);
  box(g,0xa7b6c1,k*5.91,2.47,35.1,4.16,2.28,16,0,-k*.36,.07);
  for(let j=0;j<7;j++)box(g,0x213a51,k*6.96,2.53,32+j*.67,2.15,.76,.36,0,-k*.36);
  box(g,0x3f5166,k*5.12,4.54,-13,1.18,1.74,30);
  for(let i=0;i<6;i++)box(g,0x435165,k*2.36,4.95,i*3,4.51,.41,2.81);
  for(let i=0;i<9;i++)box(g,0x293f54,k*3.92,6.32,-20+i*2,1.25,1.08,1.44);
  for(const z of [-8,-19]){
   tube(g,white,k*3.61,9,z,.83,3);
   s.orb(g,0x8b9fae,k*3.61,10.6,z,.86,.84,.86);
  }
 }
 box(g,white,0,5,-13,9,5,25);box(g,steel,0,9,-15,5.6,5,12);
 for(let j=0;j<3;j++){box(g,white,0,10+j*1.2,-11,8-j,1,8);box(g,0x123651,0,10.4+j*1.2,-11,8.2-j,.6,8.2)}
 for(let j=-1;j<=1;j++)tube(g,steel,j*2,15,-15,.19,11-3*Math.abs(j));
 return g;
}
export function service(n:number,review=false){
 if(n===19||n===20)return hand(n===20,review);
 const s=n===22?airport(true):new Stage(n!==23),g=s.world,{box,beam,tube}=s;
 if(n===23){
  const body=ship(s),wings=createVanguardEscorts();
  const array=group(body,0,16,-15);
  if(review){
   // Separate bridge lookout, radar and flight deck detail from the broad hull.
   box(array,dark,0,0,0,5.1,.29,.65);
   for(let i=-3;i<=3;i++)box(array,0xb5c6cf,i*.72,.34,0,.61,.59,.21);
   for(const k of sides){
    const fairing=group(body,k*9,-.63,0);
    s.hull(fairing,0x495c70,[[-41,.3,.21,0],[-31,2.7,2.5,0],[12,2.54,2.36,-.41],[32,1.8,1.85,1],[39,.11,.1,2]],10);
    box(body,0xa9beca,k*4.28,8,-11,1.87,.45,12);
    box(body,dark,k*4.18,7.23,-12,1.24,.89,9);
    for(const z of [-25,-14,2,14,25]){
     box(body,0x912e28,k*12.12,3.82,z,.14,.54,3);
     for(let i=0;i<4;i++)box(body,0x243743,k*11.53,.43,z+i*.67,.21,.69,.36);
    }
    for(let i=0;i<11;i++)box(body,white,k*9,4.78,25+i*.53,3.63,.04,.18);
    for(let i=0;i<8;i++)box(body,0x22364a,k*4.6,6,-21+i*2.59,.25,.6,1.89);
    for(let i=0;i<4;i++)tube(body,steel,k*(4.8+i*.18),9.7,-18+i*2,.073,3.8+i*.6);
   }
  }
  body.rotation.y=.68;
  wings.forEach(w=>{g.add(w);w.rotation.y=.68;w.scale.setScalar(.86)});
  s.animate=p=>{
   wings.forEach((w,i)=>{poseAircraft(w,0,20,p*6000,true);w.position.set(-24+i*33+p*11,3+i*10+Math.sin(i+p*3),40+i*3-9*p)});
   if(review){
    array.rotation.y=p*9;
    s.look(-39+31*p,11+20*p,73+6*p,0,2,0,38);
   }else s.look(-34+25*p,10+14*p,81,0,2,0,39);
  };
  return s;
 }
 const mech=createVanguardMech(),plane=createVanguardAircraft(),body=group(g);
 body.add(mech.root,plane);const transform=createVanguardBridge(plane,mech,body);
 poseVanguardMech(mech,0,0,1,null);transform.update(1);
 if(n===22){
  body.rotation.z=-1.4;body.position.set(-5,1.39,-6);body.scale.setScalar(1.31);return s;
 }
 if(n===21){
  const wings=createVanguardEscorts(),tracers=group(g);
  for(const w of wings)g.add(w);
  if(!review){
   city(s,-50,[0x67575b,0x4e5a66,0x856451],-4);
   box(g,dark,0,-.24,0,164,.45,140);
  }else s.key.color.set(0xffd0a2);
  for(let i=0;i<36;i++)beam(tracers,-0xffac54,rand(i)*90-45,i%17,-15-i,rand(i)*90-44,i%17+1,-15-i,.044);
  s.animate=p=>{
   const f=smooth(p,.38,.74),u=smooth(p,.09,.88),height=16*(1-u);
   body.position.set(0,height,32*u-23);
   if(review){
    const land=smooth(p,.756,.802)*(1-smooth(p,.806,.927));
    body.position.y+=3.2*(1-smooth(p,.38,.8))-.25*land;
    body.rotation.x=.14*land;
   }body.rotation.y=.23-.57*p;
   poseAircraft(plane,f,21,p*5000,true);poseVanguardMech(mech,p*4,0,f,null);transform.update(f);
   wings.forEach((w,i)=>{poseAircraft(w,0,22,p*5000,true);w.position.set(sides[i]*(5+p*19),height+2+p*12,62*p-31)});
   tracers.position.set(7*p,18*p,18*p);
   s.look(6-11*p,height+1.29,body.position.z+12+p*3,0,height+1.56+(review?1.22*smooth(p,.53,.91):0),body.position.z,41-14*p-(review?7*smooth(p,.5,.95):0));
  };
  return s;
 }
 if(review&&n===26){
  const power=new T.PointLight(0x73cbff,0,13);
  power.position.set(-2,6,3);g.add(power);
  s.key.position.set(-3,9,1);s.fill.groundColor.set(0x394362);
  body.scale.setScalar(1.51);body.rotation.y=-.22;
  s.animate=p=>{
   const u=smooth(p,.42,.93),start=smooth(p,.46,.8);
   s.look(-2+4*u,4.6-2.1*u,9+12.7*u,0,5.11-1.01*u,0,36);
   s.key.intensity=.47+1.9*start;s.fill.intensity=.53+.87*start;
   power.intensity=start*19;
   mech.head.rotation.y=.14-.18*smooth(p,.72,.93);
   mech.head.rotation.x=.135*(1-smooth(p,.67,.89));
  };
  return s;
 }
 box(g,0x414f58,0,-.15,0,42,.3,48);
 box(g,dark,0,5,-7,44,12,.4);
 for(let j=-7;j<=7;j++){
  box(g,steel,j*2,5,-6.7,.41,10,.78);
  box(g,-0xabefff,j*2,6.3,-6.21,1.3,.09,.1);
  box(g,0x78889a,j*2,.015,0,.026,.026,25);
 }
 for(const k of sides){
  for(let i=-3;i<=3;i++){
   box(g,steel,k*5.4,5,i*3,.5,11,.56);
   beam(g,steel,k*5.42,1,i*3,k*5.42,6,i*3+3,.18);
   box(g,-0xffe7ce,k*4.4,8.8,i*3,.3,.1,2.6);
  }
  box(g,ochre,k*2.68,.02,0,.11,.026,30);box(g,steel,k*3.75,3,0,2.6,.29,12);
  for(let j=-3;j<3;j++)tube(g,ochre,k*2.54,3.61,j*2,.056,1.1);
  tube(g,ochre,k*2.54,4.19,0,.05,12,pi/2);
 }
 const worker=pedestrian(s,-3.8,0,1,1);
 body.rotation.y=-.28;body.scale.setScalar(1.51);
 const power=new T.PointLight(0x5bebff,0,10);power.position.set(0,4,3);g.add(power);
 s.animate=p=>{
  const u=smooth(p,.44,1);worker.rotation.x=.42+.19*Math.sin(18*p);
  power.intensity=n===26?23*smooth(p,.58,.91):8;
  if(n===26)s.look(-2+5*u,3.5-1.12*u,10+10.8*u,0,4.11,0,36);
  else s.look(-4+p*2,3.21,11,0,3,0,49);
 };
 return s;
}
