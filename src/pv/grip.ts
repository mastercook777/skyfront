import {createVanguardMech} from '../vanguard-production';
import * as T from 'three';
import {Stage,group,rand,sides} from './stage';
import {smooth} from './edit';

const pi=Math.PI,half=pi/2;
const gasket=0x182333,gunmetal=0x374455,titanium=0x9ba8ab,bronze=0xb16b29;
const knuckles=[.94,.8,.59];
export const gripTiming={debris:101.02,raise:101.39,lock:106.46,fire:109.58};

// The last rescue frame and the first weapon frame share the wrist pose,
// four finger angles, opposing thumb, camera target and focal length.
export function motion(army:boolean,t:number){
 const p=army?(t-106)/5:(t-100)/6;
 const close=smooth(t,army?106.14:100.28,army?gripTiming.lock:101.02);
 const up=army?0:smooth(t,gripTiming.raise,102.9);
 const reach=army?0:smooth(t,103.04,105.8);
 const unload=army?0:smooth(t,102.87,103.38);
 const travel=army?smooth(t,106.56,109.28):0;
 const near=army?1-travel:reach;
 const shove=Math.max(0,t-gripTiming.fire);
 const recoil=army?Math.sin(Math.min(1,shove/.36)*pi)*Math.exp(-6*shove)*1.32:0;
 const grip=close*(1-unload);
 const load=army?0:smooth(t,100.8,101.38)*(1-smooth(t,101.38,101.76));
 const lift=up-reach;
 // Lead the cut with the wrist. The open hand rolls onto its little-finger
 // edge, then seats the vertical grip before the muzzle comes up.
 const turn=smooth(t,105.32,106.24);
 const settle=smooth(t,106.24,106.86);
 const aim=smooth(t,107.19,109.29);
 const roll=(army?.51:.51*reach+.21*(1-reach)+.36*lift)+(half-.51-.23)*turn;
 const barrel=.23*(1-aim)-.042*aim-.126*recoil;
 const squeeze=army?smooth(t,109.36,gripTiming.fire)*(1-smooth(t,109.91,110.28)):0;
 return {p,near,grip,travel,up,reach,recoil,load,turn,barrel,squeeze,
  x:army?2.6*travel+recoil:.52*(1-reach)+3.64*lift,
  y:army?-.62*travel+.14*recoil:-1.55*(1-reach)+6.05*lift-.08*load,
  z:army?-1.9*travel:-2.3*(1-reach),
  roll:army?roll+(half+barrel-roll)*settle:roll,
  yaw:army?-.26*(1-settle):-.26-.49*lift,
  pitch:army?-.19+.19*settle:-.19-.22*(1-reach)+.1*load,
  shake:(load*.012*Math.sin(69*t)+recoil*.051*Math.sin(71*t))};
}

// Layered stamped armour with a dark recess, edge reveal and a narrow face.
function plates(s:Stage,o:T.Object3D,x:number,y:number,z:number,w:number,h:number,d:number,color:number){
 s.plate(o,gasket,x,y,z,w,h,d);
 s.plate(o,color,x,y,z+.045,w*.952,h*.955,d*.97);
}
function pin(s:Stage,o:T.Object3D,x:number,y:number,z:number,r:number){
 s.tube(o,gasket,x,y,z,r,.038,half);
 s.tube(o,titanium,x,y,z+.026,r*.64,.028,half);
 s.box(o,gunmetal,x,y,z+.043,r*.92,r*.19,.006,0,0,.72);
}

function digits(s:Stage,palm:T.Group,color:number,army:boolean){
 const hinges:T.Group[][]=[];
 for(let i=0;i<5;i++){
  const thumb=i===4,scale=thumb?.71:[.94,1,.98,.88][i];
  const row:T.Group[]=[];hinges.push(row);
  let anchor=group(palm,thumb?1.04:(i-1.5)*.57,thumb?-.66:.87,thumb?.24:.145);
  if(thumb)anchor.rotation.set(.07,-.26,-1.09,'ZYX');
  for(let j=0;j<3;j++){
   const joint=group(anchor),len=knuckles[j]*scale;
   row.push(joint);
   const w=(thumb?.57:.49)*(1-j*.053);
   s.tube(joint,gasket,0,0,0,w*.48,w*1.03,0,half);
   for(const k of sides){
    s.tube(joint,titanium,k*w*.49,0,0,w*.35,.049,0,half);
    s.tube(joint,gunmetal,k*w*.54,0,0,w*.247,.026,0,half);
    s.tube(joint,bronze,k*w*.571,0,0,w*.105,.018,0,half);
   }
   s.plate(joint,gunmetal,0,len*.48,0,w*.85,len*.86,.318);
   s.plate(joint,color,0,len*.52,-.115,w,len*.71,.202);
   s.plate(joint,gasket,0,len*.52,.152,w*.94,len*.73,.13);
   for(let r=0;r<4;r++)s.box(joint,0x485362,0,len*(.3+r*.14),.219,w*.76,.028,.023);
   for(const k of sides)s.box(joint,titanium,k*w*.427,len*.5,.115,.032,len*.57,.048);
   s.box(joint,titanium,0,len*.75,-.22,w*.72,.04,.022);
   if(j===2)s.plate(joint,0x80929e,0,len*.9,-.03,w*.84,.21,.31);
   anchor=group(joint,0,len,0);
  }
 }
 return (grip:number,travel:number,squeeze:number)=>{
  hinges.forEach((row,i)=>{
   const phase=i===4?.22:.035*(3-i);
   const f=smooth(grip,phase,1);
   row.forEach((joint,j)=>{
    if(i===4){
     joint.rotation.x=[.2,.25,.18][j]+[1.21,.99,.39][j]*f;
     joint.rotation.z=j?0:.06+.62*f;
    }else{
     if(army&&i===3){
      // Index stays outside the three load-bearing fingers, curling onto
      // the trigger only after the rifle has risen to the sight line.
      const target=[.31+.29*squeeze,1.38+.08*squeeze,1.14][j];
      joint.rotation.x=[.13,.115,.06][j]*(1-f)+target*f;
      joint.rotation.z=j?0:-.2025*(1-f);
      return;
     }
     const curl=army?[1.55,1.04,1.25][j]:[1.51,.69,1.23][j];
     joint.rotation.x=[.13,.115,.06][j]+f*(curl-.07)+.021*Math.sin(i+2*j)*(1-f)+travel*.017;
     joint.rotation.z=j?0:(1.5-i)*(.135-.132*f);
    }
   });
  });
 };
}

function wrist(s:Stage,root:T.Group,color:number,light:number){
 const bearing=group(root,0,-1.04),arm=group(bearing,0,1.04);
 const {box,tube,beam}=s;
 plates(s,root,0,-.04,0,2.31,1.99,.63,color);
 s.plate(root,gunmetal,0,.07,.33,1.67,1.24,.12);
 for(const k of sides){
  const pad=group(root,k*.52,.09,.405);pad.rotation.z=k*.11;
  s.plate(pad,gasket,0,0,0,.93,1.19,.123);
  for(let j=0;j<7;j++)box(pad,0x465164,0,.43-j*.138,.061,.74,.046,.021);
  for(const y of [-.69,.71])pin(s,root,k*.946,y,.355,.088);
  const hose=group(arm,k*.899,-1.11,-.16);
  for(let j=0;j<12;j++){
   const a=j/12,b=(j+1)/12;
   beam(hose,gasket,k*.3*Math.sin(a*pi),-a*1.46,a*.49,k*.3*Math.sin(b*pi),-b*1.46,b*.49,.076);
  }
  tube(arm,gunmetal,k*.69,-1.03,0,.385,.71,0,half);
  for(let i=0;i<4;i++)tube(arm,0x697885,k*(.42+i*.139),-1.03,0,.4,.025,0,half);
  tube(arm,titanium,k*.66,-1.85,.28,.097,1.23);
  tube(arm,gunmetal,k*.66,-2.29,.28,.2,.82);
  tube(arm,bronze,k*.66,-1.93,.28,.194,.12);
  beam(arm,gasket,k*.89,-1.12,-.09,k*1.06,-2.77,-.16,.079);
 }
 tube(arm,gunmetal,0,-1.7,-.09,.44,1.57);
 for(let j=0;j<6;j++)tube(arm,0x657483,0,-1.27-j*.138,-.09,.48,.059);
 for(const [y,r,h,col] of [[-2.29,.86,.33,gunmetal],[-2.52,1.05,.25,titanium],[-2.73,1.18,.32,color],[-2.95,1.19,.17,gasket]])tube(arm,col,0,y,0,r,h);
 tube(arm,gunmetal,0,-7,0,1.09,8.33);
 for(const k of sides){
  const fair=group(arm,k*.731,-5.95,.21);
  fair.rotation.z=k*.038;
  plates(s,fair,0,0,0,1.38,6.1,1.74,color);
  for(let j=0;j<32;j++){
   const x=rand(j+61)-.5;
   box(fair,j%2?gunmetal:0x9b7548,x,1.98+rand(j+71)*.82,.92,.01+rand(j)*.11,.014,.008,0,0,rand(j)*1.2);
  }
  box(fair,light,0,2.25,.903,1.22,.23,.05);
  box(fair,gasket,0,1.78,.903,1.22,.1,.05);
  for(let j=0;j<6;j++)box(fair,gunmetal,0,.15+j*.23,.917,.94,.09,.035,0,0,k*.12);
  for(const x of [-.42,.42])pin(s,fair,x,2.68,.908,.064);
 }
 s.plate(arm,gunmetal,0,-3.17,1.12,1.06,.69,.24);
 box(arm,-light,0,-3.16,1.252,.66,.081,.035);
 return bearing;
}

function girder(s:Stage){
 const o=group(s.world),{box}=s;
 box(o,0x814635,0,0,0,17.3,.59,.14);
 for(const k of sides){
  box(o,0xa85c36,0,k*.303,0,17.3,.087,.68);
  box(o,0xd39967,0,k*.341,.327,17.3,.023,.025);
 }
 for(let i=-4;i<=4;i++){
  box(o,0x633d32,i*1.83,0,.152,.058,.55,.25);
  for(const k of sides)pin(s,o,i*1.83+.14,k*.147,.074,.066);
 }
 for(let j=0;j<75;j++)box(o,j%2?0x672e1c:0xbb7747,rand(j)*17-8.5,rand(j+93)*.45-.22,.075,.03+.48*rand(j+125),.018,.014);
 return o;
}

function cannon(s:Stage,palm:T.Group){
 const g=group(palm,0,.22,.85),{box,tube,plate}=s;
 g.name='rifle';
 const butt=group(g,0,-1.34,0),neck=group(g,0,1.37,0);
 butt.name='grip-base';neck.name='grip-top';
 // Rifle space is level. The grip runs up into the receiver, perpendicular
 // to the bore. A short trigger guard separates the index from the magazine.
 plate(g,gasket,0,0,0,.69,2.89,.69);
 for(let i=-6;i<=5;i++)plate(g,gunmetal,0,.21*i,0,.714,.067,.73);
 plate(g,titanium,0,-1.34,0,.88,.16,.85);
 plate(g,gunmetal,0,1.41,0,1.03,.47,.93);
 plate(g,bronze,0,1.25,.48,.76,.091,.04);
 plate(g,gunmetal,-1.12,.523,0,1.74,.119,.29);
 plate(g,gunmetal,-1.92,1.01,0,.135,1.05,.29);
 const trigger=group(g,-1.24,1.411,0);
 trigger.name='trigger';
 plate(trigger,bronze,0,-.357,0,.14,.697,.23);
 plate(trigger,bronze,-.067,-.67,0,.245,.117,.236);
 plates(s,g,-.89,2.33,0,6.2,1.49,1.32,0x4b6071);
 plates(s,g,1.42,2.26,.09,1.88,1.62,1.41,0x848f94);
 plate(g,gasket,-1.26,2.38,.70,3.38,.77,.075);
 for(let i=0;i<10;i++)box(g,gunmetal,-2.71+i*.228,2.38,.766,.14,.6,.03,0,0,.23);
 plates(s,g,-3.4,2.25,.02,1.32,1.75,1.5,0x788693);
 for(const x of [-3.9,-2.97,1,2]){
  for(const y of [1.8,2.82])pin(s,g,x,y,.823,.084);
 }
 for(let i=0;i<3;i++)box(g,bronze,1.1+i*.234,2.33,.845,.15,.56,.06,0,0,-.24);
 plate(g,gasket,.03,3.15,0,2.01,.42,.59);
 tube(g,gunmetal,-.26,3.51,0,.32,2.66,0,half);
 tube(g,-0xff8031,-1.605,3.51,0,.268,.061,0,half);
 // Rear stock, recoil guide and a ribbed magazine sit outboard of the hand.
 plates(s,g,3.31,2.14,0,2.44,1.05,.96,gunmetal);
 plates(s,g,4.51,1.89,0,.72,1.82,1.27,0x56697d);
 plate(g,gasket,4.86,1.89,0,.21,1.73,1.31);
 tube(g,gasket,3.22,1.57,0,.14,2.43,0,half);
 for(let i=0;i<7;i++)box(g,titanium,2.56+i*.198,2.25,.503,.12,.06,.042);
 // The long stock docks in a sprung socket. Keep the same bearing through
 // the macro shot and let the counterstroke reach the armoured shoulder.
 const cradle=group(g,4.97,1.93,0);cradle.name='shoulder';
 const ivory=0xbecbd0,navy=0x30476c;
 plate(cradle,gasket,.45,0,0,.98,2.34,1.92);
 for(let i=0;i<6;i++)plate(cradle,gunmetal,.1+i*.147,0,0,.08,2.12,2.03);
 const deltoid=group(cradle,2.32,0,-.18);
 tube(deltoid,gasket,0,0,0,2.12,3.25,half);
 for(const k of sides){
  const pauldron=group(deltoid,.21,1.21,k*1.41);
  pauldron.rotation.z=-.17;
  plates(s,pauldron,0,0,0,4.09,2.69,.78,ivory);
  plate(pauldron,navy,0,1.12,0,4.21,.76,.8);
  plate(pauldron,0xbf422a,-.09,-.96,.41,3.87,.22,.083);
  for(let j=0;j<3;j++)plate(pauldron,gunmetal,-1.3+j*.39,.09,.404,.17,.86,.07,0,0,.28);
  for(const x of [-1.71,1.63])pin(s,pauldron,x,.5,.435,.085);
 }
 plate(deltoid,navy,.16,2.31,0,4.39,.96,3.13,0,0,-.17);
 const bicep=group(deltoid,0,-.07,-.33);bicep.rotation.z=.239;
 tube(bicep,gunmetal,0,-2.89,0,1.02,5.38);
 for(let j=0;j<6;j++)tube(bicep,gasket,0,-1.05-j*.237,0,1.11,.135);
 plates(s,bicep,0,-3.65,0,2.36,2.35,2.21,ivory);
 plate(bicep,navy,0,-3.26,1.18,2.1,.23,.081);
 tube(bicep,gasket,0,-5.39,0,1.35,2.23,half);
 tube(bicep,titanium,0,-5.39,1.13,.92,.31,half);
 tube(bicep,gunmetal,0,-5.39,1.33,.76,.16,half);
 // Use the flight rig's own helmet and breastplate in the reverse angle.
 const mech=createVanguardMech();
 const chest=group(cradle,2.63,-7.12,-5.12);
 chest.rotation.set(0,-1.21,.065,'YXZ');
 chest.scale.setScalar(6.4);
 chest.add(mech.body,mech.head,mech.pelvis);
 for(const o of [...mech.body.children])if(!(o instanceof T.Mesh))o.removeFromParent();
 const far=mech.arms.find(a=>a.position.x<0)!;
 mech.body.add(far);far.rotation.set(-.35,0,-.19);
 mech.gun.visible=false;
 mech.body.position.set(0,0,0);mech.pelvis.position.set(0,0,0);
 mech.head.position.set(0,1.52,.1);
 mech.head.name='sighting-head';
  const mag=group(g,-3.01,1.56,0);mag.rotation.z=-.18;
 plates(s,mag,0,-.96,0,1.25,2.12,1.01,0x455263);
 plate(mag,gasket,0,-1.96,0,1.37,.32,1.12);
 for(let i=0;i<4;i++)plate(mag,gasket,-.42+i*.27,-.97,.531,.103,1.37,.06);
 plates(s,g,-4.29,1.5,0,1.39,.46,.9,gunmetal);
 tube(g,gasket,-5.37,1.52,0,.169,1.6,0,half);
 tube(g,titanium,-6.12,1.52,0,.207,.16,0,half);
 for(let i=0;i<18;i++)box(g,gasket,-3.68+i*.326,3.066,0,.18,.13,.62);
 const rail=group(g,0,2.27,0);
 for(const [x,r,w,col] of [[-5.46,.391,3.6,gasket],[-4.12,.67,.49,gunmetal],[-4.55,.57,.32,titanium],[-4.76,.55,.18,bronze],[-5.53,.47,1.32,gunmetal],[-6.86,.57,1.04,gunmetal],[-7.38,.49,.12,titanium],[-7.45,.39,.04,gasket]])tube(rail,col,x,0,0,r,w,0,half);
 for(let i=0;i<5;i++){
  tube(rail,gasket,-5.14-.21*i,0,0,.511,.094,0,half);
  box(rail,gasket,-6.53-i*.167,0,.567,.083,.34,.04);
 }
 const muzzle=group(rail,-7.5);
 muzzle.name='muzzle';
 const lock=group(g,.415,1.87,.79);
 plate(lock,bronze,0,0,0,.46,.33,.095);
 pin(s,lock,0,0,.1,.17);
 const heat=new T.PointLight(0xffb35c,0,12);
 muzzle.add(heat);
 return (m:ReturnType<typeof motion>,t:number)=>{
  const {grip,recoil,roll,barrel,squeeze}=m;
  g.rotation.z=barrel-roll;
  g.position.z=.86+1.29*(1-smooth(t,106,106.28));
  cradle.position.x=4.97+2.18*(1-smooth(t,107.33,108.77))-.22*recoil;
  chest.rotation.z=.065-.53*barrel;
  mech.head.rotation.set(.14-.09*m.travel+.036*recoil,-.19*m.travel,0);
  trigger.rotation.z=.03+.25*squeeze;
  lock.position.x=.24+.43*grip;
  rail.position.x=.81*recoil;
  heat.intensity=t<gripTiming.fire?0:220*Math.exp(-18*(t-gripTiming.fire));
 };
}

export function grasp(army:boolean){
 const s=new Stage(army),palm=group(s.world);
 const color=army?0x8397a3:0xe8b34d;
 const bearing=wrist(s,palm,color,army?0xff5d32:0x96f6fb);
 const flex=digits(s,palm,color,army);
 const weapon=army?cannon(s,palm):null;
 const steel=army?null:girder(s);
 const contact=new T.Vector3();
 const slings=steel?[-5.2,3.38].map(x=>{
  const point=group(steel,x,.38);
  s.plate(point,gunmetal,0,-.377,0,.35,.95,.81);
  s.box(point,bronze,0,-.37,.42,.22,.72,.05);
  pin(s,point,0,-.16,.45,.098);
  const cable=group(s.world);
  for(const k of sides)s.tube(cable,0x463f38,k*.066,7,0,.027,14);
  s.plate(cable,gasket,0,.35,0,.26,.72,.28);
  for(let j=0;j<3;j++)s.box(cable,bronze,0,.14+j*.17,.15,.25,.091,.03);
  return {point,cable};
 }):[];

 const back=new T.DirectionalLight(army?0x77caff:0xffebcc,2.8);
 back.position.set(6,5,-4);s.scene.add(back);
 if(army)s.key.intensity=1.63;
 s.animate=p=>{
  const t=army?106+5*p:100+6*p,m=motion(army,t);
  palm.position.set(m.x,m.y,m.z);
  palm.rotation.set(m.pitch,m.yaw,m.roll,'ZYX');
  bearing.rotation.z=army?.38-.95*m.turn+.14*m.travel:.82-.44*m.near-.35*m.up*(1-m.reach)-.95*m.turn;
  flex(m.grip,m.travel,m.squeeze);
  weapon?.(m,t);
  if(steel){
   // The crane takes the weight as the fingers release. Hoist cables
   // stay vertical while the freed beam swings out of the rescue path.
   const held=motion(false,Math.min(102.92,Math.max(100.8,t)));
   steel.rotation.set(held.pitch,held.yaw,held.roll,'ZYX');
   contact.set(0,.206,.852).applyEuler(steel.rotation);
   const haul=smooth(t,103.18,105.03);
   steel.position.set(held.x+3.8*haul,held.y+7*haul,held.z-3*haul).add(contact);
   for(const {point,cable} of slings)point.getWorldPosition(cable.position);
  }
  const a=m.travel,b=m.near;
  s.look(-.65+.65*b-3.4*a,-.85+.85*b+1.18*a+m.shake,10.4-2.47*b+3.71*a,
    -.28*(1-b)+3.21*a-1.03*m.turn*b,.12+.59*b+1.87*m.up*(1-m.reach)+1.62*a+m.shake,0);
 };
 return s;
}
