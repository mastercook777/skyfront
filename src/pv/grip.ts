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
 const reach=army?0:smooth(t,103.68,105.8);
 const unload=army?0:smooth(t,102.74,103.26);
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
  x:army?-3.65*travel+.72*recoil:.52*(1-reach)+3.64*lift,
  y:army?1.15*travel+.14*recoil:-1.55*(1-reach)+6.05*lift-.08*load,
  z:army?1.2*travel:-2.3*(1-reach),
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
  let anchor=group(palm,thumb?1.04:(i-1.5)*.57,thumb?(army?-.66:-.934):(army?.87:.939),thumb?(army?.24:.176):.145);
  anchor.name='digit-'+i;
  if(thumb)anchor.rotation.set(.07,army?-.26:0,army?-1.09:-1.61,'ZYX');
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
     joint.rotation.z=j?0:army?.06+.62*f:.021+.414*f;
    }else{
     if(army&&i===3){
      // Index stays outside the three load-bearing fingers, curling onto
      // the trigger only after the rifle has risen to the sight line.
      const target=[.31+.29*squeeze,1.38+.08*squeeze,1.14][j];
      joint.rotation.x=[.13,.115,.06][j]*(1-f)+target*f;
      joint.rotation.z=j?0:-.2025*(1-f);
      return;
     }
     const curl=army?[1.55,1.04,1.25][j]:[1.449,.615,1.155][j];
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
 // Back of the metacarpals.
 const dorsal=group(root);dorsal.scale.z=-1;
 s.plate(dorsal,color,0,-.02,.322,2.19,1.89,.129);
 s.plate(dorsal,gunmetal,0,-.082,.391,1.77,1.13,.112);
 for(let j=0;j<4;j++){
  const x=(j-1.5)*.46;
  s.plate(dorsal,color,x,.186,.469,.39,1.07,.16);
  pin(s,dorsal,x,.48,.546,.069);
  s.box(dorsal,bronze,x,-.183,.557,.253,.042,.017);
 }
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
  const fair=group(arm,k*.731,-5.95,-.016);
  fair.rotation.z=k*.038;
  plates(s,fair,0,0,0,1.38,6.1,1.74,color);
  for(let j=0;j<32;j++){
   const x=rand(j+61)-.5;
   box(fair,j%2?gunmetal:0x9b7548,x,1.98+rand(j+71)*.82,.92,.01+rand(j)*.11,.014,.008,0,0,rand(j)*1.2);
  }
  const guard=group(fair);guard.scale.z=-1;
  s.plate(guard,color,0,0,.87,1.34,5.88,.14);
  box(guard,light,0,2.25,.955,1.21,.21,.05);
  box(guard,gasket,0,1.78,.952,1.22,.084,.05);
  for(let j=0;j<6;j++)box(guard,gunmetal,0,.15+j*.23,.96,.94,.09,.035,0,0,k*.12);
  for(const x of [-.42,.42])pin(s,guard,x,2.68,.952,.064);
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

// Civilian recovery chassis. The work lights, crane eyes, rubber bumpers
// and survey optic survive the addition of field armour.
function conversion(s:Stage){
 const hull=group(s.world),head=group(hull,0,4.11,.42);
 hull.name='recovery-chassis';head.name='sighting-head';
 const ochre=0xd59830,old=0xe7bc58,enamel=0xccc5af,fatigues=0x535958;
 const {plate,box,orb,beam,tube}=s;
 const back=group(hull,0,-1,-2.35);
 plates(s,back,0,0,0,5.31,6.49,2.1,fatigues);
 for(const k of sides){
  for(let i=0;i<5;i++)plate(back,gunmetal,k*1.95,1.8-i*.39,1.14,1.14,.28,.25,-.31);
  tube(back,gunmetal,k*2.32,2.32,0,.31,1.97);
  tube(back,titanium,k*2.32,4.03,0,.044,2.1);
  tube(back,gasket,k*2.32,4.93,0,.082,.33);
 }
 plates(s,hull,0,-1.33,0,8.41,6.87,4.29,fatigues);
 const fascia=group(hull,0,.23,1.97);fascia.rotation.x=-.24;
 plates(s,fascia,0,0,0,5.22,4.11,1.56,ochre);
 plates(s,fascia,0,-2.83,-.07,4.35,2.18,1.61,enamel);
 plate(fascia,gunmetal,0,-.82,.859,2.52,.85,.14);
 for(let i=0;i<9;i++)box(fascia,gasket,i*.246-.98,-.82,.95,.112,.65,.065,0,0,-.24);
 for(let j=0;j<4;j++)plate(hull,j%2?gunmetal:gasket,0,-4.71-j*.59,0,5.17,.52,3.52);
 plates(s,hull,0,-8.35,-.18,6.3,3.05,3.94,fatigues);
 for(const k of sides){
  plates(s,hull,k*3.26,.11,1.62,1.66,3.57,1.24,ochre);
  for(const d of [-1,1]){
   tube(hull,gunmetal,k*(2.73+.24*d),2.34,1.38,.091,.86);
   pin(s,fascia,k*2.21,d*1.59,.81,.121);
  }
  beam(hull,old,k*2.45,2.74,1.38,k*2.98,2.74,1.38,.089);
  const socket=group(hull,k*3.22,1.18,2.3);
  plate(socket,gasket,0,0,0,1.12,.67,.29);
  for(const d of sides)tube(socket,d===1?-0xffdb94:0xc7cbbb,d*.257,0,.15,.168,.14,half);
  tube(hull,gunmetal,k*1.53,-5.63,1.64,.24,2.49);
 }
 const far=group(hull,4.72,.34,-.37);far.name='left-shoulder';far.rotation.z=.28;
 tube(far,gunmetal,0,-3.16,0,1.24,7.86);
 plates(s,far,0,0,0,3.79,3.22,3.78,enamel);
 plates(s,far,0,-.95,0,3.98,.42,3.97,ochre);
 plates(s,far,0,-4.17,0,2.69,2.41,2.77,fatigues);
 plates(s,far,0,-9,1.91,3.17,6.44,3.14,fatigues);
 for(let i=0;i<5;i++)tube(hull,i%2?gunmetal:gasket,0,2+i*.23,.34,1.31-i*.063,.25);
 // Low, forward-raked yellow canopy over one central inspection lens.
 plates(s,head,0,0,0,3.81,2.18,3.29,enamel);
 plate(head,fatigues,0,.61,.14,4.11,1.19,3.56);
 const hood=group(head,0,.95,.22);hood.rotation.x=.085;
 plate(hood,ochre,0,0,0,4.16,.57,4.03);
 plate(hood,enamel,0,.265,-.04,3.74,.26,3.32);
 plate(hood,old,0,-.16,1.98,4.03,.17,.15);
 const eye=group(head,0,-.12,1.64);eye.name='survey-lens';
 for(const [z,r,len,col] of [[0,1.21,.38,gasket],[.2,1.047,.23,titanium],[.35,.942,.22,gunmetal],[.47,.808,.127,gasket],[.536,.706,.072,bronze],[.591,.626,.081,0x0f2934]])
  tube(eye,col,0,0,z,r,len,half);
 orb(eye,0x173747,0,0,.647,.613,.613,.17);
 tube(eye,-0x67cfbd,0,0,.801,.342,.031,half);
 tube(eye,0x093748,0,0,.828,.227,.039,half);
 orb(eye,-0xf8fff3,-.222,.174,.862,.099,.097,.043);
 for(let i=0;i<12;i++)pin(s,eye,.99*Math.sin(i*pi/6),.99*Math.cos(i*pi/6),.324,.049);
 const lamps=group(head,0,1.66,.92);lamps.name='twin-worklights';
 plate(lamps,gunmetal,0,0,0,2.24,.94,1.12);
 for(const k of sides){
  plate(lamps,old,k*1.08,-.17,0,.18,.83,1.23);
  tube(lamps,titanium,k*1.19,0,.1,.17,.12,0,half);
  const guard=group(hood,k*1.91,-.47,.94);guard.rotation.z=k*.18;
  plate(guard,ochre,0,0,0,.31,.95,1.94);
  for(let j=0;j<4;j++)plate(guard,gasket,k*.159,-.07,.46-.33*j,.026,.41,.13,-.25);
  for(const d of sides){
   beam(head,k===d?old:gunmetal,k*1.82,-.74,.41+d*.19,k*1.56,-1.32,.2+d*.19,.094);
   beam(head,gasket,k*1.56,-1.32,.2+d*.19,k*1.08,-1.33,-.1+d*.19,.094);
  }
 }
 plate(lamps,gasket,0,0,.552,2.11,.816,.093);
 for(const k of sides){
  for(const [z,r,color] of [[.61,.379,titanium],[.67,.329,0x111922],[.72,.254,0x776853],[.744,.128,-0xffcc88]])tube(lamps,color,k*.49,0,z,r,.071,half);
  plate(head,ochre,k*1.77,.17,1.79,.53,1.19,.59);
  const cheek=group(head,k*1.34,-.63,1.77);cheek.rotation.z=-k*.47;
  plate(cheek,enamel,0,0,0,.746,1.17,.418);
  pin(s,cheek,0,.21,.219,.079);
  for(const [x,r,col] of [[1.95,.69,gasket],[2.09,.561,titanium],[2.2,.396,gunmetal]])tube(head,col,k*x,-.226,-.124,r,.19,0,half);
  for(let i=0;i<4;i++)plate(head,gunmetal,k*1.92,-.49,-1.27+i*.134,.159,.57,.058,-.18);
  for(const z of [-1.27,-.56])pin(s,head,k*1.54,1.35,z,.08);
 }
 for(let i=0;i<70;i++){
  const x=rand(i+64)*3.84-1.92;
  box(hood,i%2?0x82532c:old,x,-.09+.31*rand(i+76),2.023,.023+.148*rand(i+84),.018,.018,0,0,.37*rand(i+324));
 }
 const aim=(m:ReturnType<typeof motion>)=>{
  const afterFire=5*m.p-(gripTiming.fire-106);
  const brace=smooth(m.p,.22,.62),kick=smooth(afterFire,0,.165)*(1-smooth(afterFire,.17,.87));
  hull.rotation.set(.03+.14*brace-.068*kick,-.54-.44*brace+.082*kick,.04+.058*brace-.064*kick,'YXZ');
  head.rotation.set(.12+.17*brace-.10*m.travel+.04*kick,-.28-.36*brace+.17*m.travel,-.024-.06*brace,'YXZ');
  eye.rotation.y=-.11*(1-m.travel);
 };
 return {hull,aim};
}

function cannon(s:Stage,palm:T.Group,bearing:T.Group){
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
 // A compact counterweight clears the wrist throughout extension.
 plates(s,g,2.57,2.28,0,.57,1.31,1.19,gunmetal);
 for(let i=0;i<3;i++)plate(g,titanium,2.44+i*.145,2.28,0,.061,1.35,1.24);
 const {hull,aim}=conversion(s);
 const ivory=0xb8af98,navy=0x484f50;
 const deltoid=group(hull,-4.72,.34,-.37);deltoid.name='right-shoulder';
 tube(deltoid,gasket,0,0,0,2.12,3.25,half);
 for(const k of sides){
  const pauldron=group(deltoid,.21,1.21,k*1.41);
  pauldron.rotation.z=-.17;pauldron.scale.z=k;
  plates(s,pauldron,0,0,0,4.09,2.69,.78,ivory);
  plate(pauldron,navy,0,1.12,0,4.21,.76,.8);
  plate(pauldron,0xd79831,-.09,-.93,.41,3.87,.31,.083);
  for(let j=0;j<5;j++)box(pauldron,gasket,-1.55+.373*j,-.93,.458,.141,.32,.012,0,0,-.48);
  for(let j=0;j<48;j++)box(pauldron,j%2?0x695e4c:0xdad1b3,rand(j+14)*3.68-1.8,rand(j+92)*1.44-.73,.467,.02+.11*rand(j+55),.018,.007,0,0,-.29);
  plate(pauldron,navy,.79,.04,.415,1.53,.74,.12);
  for(let j=0;j<6;j++)box(pauldron,gasket,.25+j*.208,.047,.482,.124,.54,.036,0,0,.25);
  for(let j=0;j<3;j++)plate(pauldron,gunmetal,-1.3+j*.39,.09,.404,.17,.86,.07,0,0,.28);
  for(const x of [-1.71,1.63])pin(s,pauldron,x,.5,.435,.085);
 }
 plate(deltoid,navy,.16,2.31,0,4.39,.96,3.13,0,0,-.17);
 const bicep=group(deltoid);
 bearing.name='right-wrist';
 group(bicep,0,-5.39).name='right-elbow';
 group(bearing,0,-9.8).name='fore-end';
 tube(bicep,gunmetal,0,-2.89,0,1.02,5.38);
 for(let j=0;j<6;j++)tube(bicep,gasket,0,-1.05-j*.237,0,1.11,.135);
 plates(s,bicep,0,-3.65,0,2.36,2.35,2.21,ivory);
 plate(bicep,navy,0,-3.26,1.18,2.1,.23,.081);
 tube(bicep,gasket,0,-5.39,0,1.35,2.23,half);
 tube(bicep,titanium,0,-5.39,1.13,.92,.31,half);
 tube(bicep,gunmetal,0,-5.39,1.33,.76,.16,half);
 const mag=group(g,-3.01,1.56,0);mag.rotation.z=-.18;
 plates(s,mag,0,-.96,0,1.25,2.12,1.01,0x455263);
 plate(mag,gasket,0,-1.96,0,1.37,.32,1.12);
 plate(mag,0x495b69,0,-.96,-.51,1.16,1.94,.087);
 for(let i=0;i<4;i++)plate(mag,gasket,-.42+i*.27,-.97,-.56,.103,1.37,.06);
 for(let i=0;i<4;i++)plate(mag,gasket,-.42+i*.27,-.97,.531,.103,1.37,.06);
 plates(s,g,-4.29,1.5,0,1.39,.46,.9,gunmetal);
 tube(g,gasket,-5.37,1.52,0,.169,1.6,0,half);
 tube(g,titanium,-6.12,1.52,0,.207,.16,0,half);
 for(let i=0;i<18;i++)box(g,gasket,-3.68+i*.326,3.066,0,.18,.13,.62);
 const rail=group(g,0,2.27,0);
 for(const [x,r,w,col] of [[-5.46,.391,3.6,gasket],[-4.12,.67,.49,gunmetal],[-4.55,.57,.32,titanium],[-4.76,.55,.18,bronze],[-5.53,.47,1.32,gunmetal],[-6.86,.57,1.04,gunmetal],[-7.38,.49,.12,titanium],[-7.45,.39,.04,gasket]])tube(rail,col,x,0,0,r,w,0,half);
 for(let i=0;i<5;i++){
  tube(rail,gasket,-5.14-.21*i,0,0,.511,.094,0,half);
  for(const side of sides)box(rail,gasket,-6.53-i*.167,0,side*.567,.083,.34,.04);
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
  aim(m);
  // Solve the hinge in world space. The shoulder belongs to the chassis,
  // the wrist to the hand. Both links meet even when the slide kicks back.
  const shoulder=new T.Vector3(11.55+.22*recoil,1.1+.21*smooth(m.p,.24,.65),-2.4);
  hull.position.copy(shoulder).sub(deltoid.position.clone().applyQuaternion(hull.quaternion));
  const wrist=bearing.position.clone().applyQuaternion(palm.quaternion).add(palm.position);
  const axis=shoulder.clone().sub(wrist),distance=axis.length();
  axis.normalize();
  const down=new T.Vector3(0,-1,0),bend=down.clone().projectOnPlane(axis).normalize();
  const along=(9.8**2+distance**2-5.39**2)/(2*distance);
  const elbow=wrist.clone().addScaledVector(axis,along).addScaledVector(bend,Math.sqrt(Math.max(0,9.8**2-along**2)));
  bearing.quaternion.copy(palm.quaternion).invert().multiply(new T.Quaternion().setFromUnitVectors(down,elbow.clone().sub(wrist).normalize()));
  bicep.quaternion.copy(hull.quaternion).invert().multiply(new T.Quaternion().setFromUnitVectors(down,elbow.sub(shoulder).normalize()));
  trigger.rotation.z=.03+.25*squeeze;
  lock.position.x=.24+.43*grip;
  rail.position.x=.81*recoil;
  heat.intensity=t<gripTiming.fire?0:220*Math.exp(-18*(t-gripTiming.fire));
 };
}

export function grasp(army:boolean){
 const s=new Stage(army),palm=group(s.world);
 const color=army?0xb4ac91:0xe8b34d;
 const bearing=wrist(s,palm,color,army?0xe29e39:0x96f6fb);
 const flex=digits(s,palm,color,army);
 const weapon=army?cannon(s,palm,bearing):null;
 const steel=army?null:girder(s);
 palm.name='working-palm';
 if(steel)steel.name='rescue-steel';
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
 if(army){s.key.intensity=1.63;back.position.set(-4,9,-5);back.intensity=1.86;}
 s.animate=p=>{
  const t=army?106+5*p:100+6*p,m=motion(army,t);
  palm.position.set(m.x,m.y,m.z);
  palm.rotation.set(m.pitch,m.yaw,m.roll,'ZYX');
  if(!army)bearing.rotation.z=.82-.44*m.near-.35*m.up*(1-m.reach)-.95*m.turn;
  flex(m.grip,m.travel,m.squeeze);
  weapon?.(m,t);
  if(steel){
   // Keep the web in palm coordinates through full extension. Release
   // along the palm normal first, then hoist vertically above the fingertips.
   const held=motion(false,Math.min(t,103.26));
   steel.rotation.set(held.pitch,held.yaw,held.roll,'ZYX');
   const clear=smooth(t,103.26,103.68),haul=smooth(t,103.53,104.75);
   contact.set(0,.206,.852+1.78*clear).applyEuler(steel.rotation);
   steel.position.set(held.x,held.y+11.6*haul,held.z).add(contact);
   for(const {point,cable} of slings)point.getWorldPosition(cable.position);
  }
  const a=m.travel,b=m.near;
  if(army){
   // Keep the rescue-side eyeline and track back with the reaching arm.
   const push=smooth(t,109.25,111);
   s.look(-15*a-.9*push,3*a-.48*push+m.shake,7.93+12.07*a-1.12*push,
     -1.03*m.turn*b+1.38*a-.27*push,.71*b+1.72*a+m.shake+.32*push,-.8*a,42-6*a);
   return;
  }
  s.look(-.65+.65*b,-.85+.85*b+m.shake,10.4-2.47*b,
    -.28*(1-b)-1.03*m.turn*b,.12+.59*b+1.87*m.up*(1-m.reach)+m.shake,0);
 };
 return s;
}
