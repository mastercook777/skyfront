import {stampInsignia} from './faction-insignia';
import * as T from 'three';
import {apronZ} from './hangar-transfer';
import {cleared,rise} from './departure-time';
import {paint as p,flightPaint,baySign,type Yard} from './departure-yard';

export const trackStart=apronZ+5.8;
const half=Math.PI/2;
export function installElevator(yard:Yard,bed:T.Group,lane:T.Group){
 const {box,armour,light,tube,finish}=yard.batch(bed);
 bed.position.z=apronZ;
 // Underslung truss and four moving rams. Their lower sleeves stay in the well.
 armour(0,-.53,1.12,8.46,1.02,9.34,p.iron);
 box(0,-.09,1.12,8.51,.18,9.34,p.void);
 yard.skin(1024,1024,c=>flightPaint(c,false))(bed,0,.014,1.12,8.48,9.34,0,-half);
 const fixed=yard.batch(lane);
 // The high, oblique FIGHTER approach sees beyond the end of the painted
 // floor. Continue the lower service deck beneath the observation window.
 fixed.box(0,-rise-.22,22,32,.38,12.1,p.iron);
 for(let i=0;i<8;i++){
  const x=i*4-14;
  fixed.box(x,-rise-.074,17.98,3.975,.1,3.92,p.plate);
  fixed.box(x,-rise-.012,16.19,3.82,.015,.12,p.void);
  fixed.light(x,-rise,16.19,1.6,.018,.05,p.amber);
 }
 for(const s of [-1,1]){
  for(const z of [-2.35,4.58]){
   const x=s*3.36;
   tube(x,-3.51,z,.46,5.72,.46,p.ivory);
   tube(x,-1.08,z,.84,.41,.84,p.gold);
   tube(x,-1.31,z,.67,.16,.67,p.void);
   fixed.tube(x,-rise-1.97,z+apronZ,.94,3.87,.94,p.iron);
   fixed.tube(x,-rise-.21,z+apronZ,1.05,.21,1.05,p.gold);
   fixed.tube(x,-rise-.095,z+apronZ,.71,.08,.71,p.void);
  }
  box(s*4.14,-.54,1.1,.29,.89,9.24,p.plate);
  box(s*4.29,-.53,1.1,.06,.49,9.18,p.void);
  box(s*4.33,-.54,1.1,.045,.08,9.14,p.gold);
  for(let j=0;j<6;j++){
   const z=-2.77+1.55*j;
   armour(s*4.24,-.48,z,.34,.91,.47,p.edge);
   box(s*4.38,-.47,z,.1,.39,.23,p.iron);
   tube(s*4.46,-.48,z,.15,.08,.15,p.ivory,half);
   box(s*4.02,.03,z,.36,.072,1.47,p.iron);
   light(s*4.02,.074,z,.17,.022,.75,p.amber);
   box(s*1.65,.031,z,.15,.055,1.53,p.edge);
   box(s*1.65,.061,z,.068,.008,1.53,p.void);
  }
 }
 // Flush slot guides frame the original sled. Four shoes slide into their
 // catches only once the carriage reaches deck height.
 const shoes=[-1,1].map(s=>{
  const group=new T.Group();group.name='elevator-shoe';bed.add(group);
  const a=yard.batch(group);
  for(const z of [-1.37,1.44]){
   a.box(s*2.03,.046,z,.61,.09,.77,p.void);
   a.armour(s*1.94,.164,z,.48,.23,.64,p.gold);
   a.box(s*1.73,.19,z,.18,.18,.54,p.iron);
   a.box(s*1.93,.283,z,.19,.009,.5,p.plate);
   a.light(s*1.93,.29,z,.063,.009,.37,p.ice);
   // Sliding pins retract inside the fixed jaw on each side.
   for(const dz of [-.16,.16]){
    a.tube(s*2.51,.144,z+dz,.101,.76,.101,p.ivory,half);
    tube(s*2.91,.144,z+dz,.159,.58,.159,p.iron,half);
    tube(s*2.7,.144,z+dz,.19,.12,.19,p.gold,half);
   }
   armour(s*3.12,.146,z,.59,.25,.72,p.plate);
   box(s*3.11,.276,z,.33,.012,.5,p.iron);
   for(const dz of [-.17,0,.17])box(s*3.1,.291,z+dz,.26,.022,.064,p.edge);
   box(s*2.57,.034,z,.94,.061,.6,p.void);
  }
  a.finish();
  return {s,group};
 });
 finish();fixed.finish();
 return (lock:number)=>{
  for(const {s,group} of shoes)group.position.x=s*.46*(1-lock);
 };
}

export function gallery(yard:Yard,lane:T.Group,port:T.Group,ceiling:T.Group){
 const sign=yard.skin(512,384,baySign,true);
 // Behind the lift, stepped bridge glazing and a maintenance catwalk.
 const b=yard.batch(ceiling);
 b.box(0,8.82,-6.65,24,10.7,.45,p.iron);
 b.armour(0,9.41,-5.75,15.4,4.3,1.76,p.plate);
 b.box(0,9.62,-4.8,14.8,2.16,.26,p.void);
 b.box(0,8.06,-4.13,16,.48,2.43,p.iron);
 b.box(0,8.15,-2.91,16,.09,.06,p.gold);
 for(let j=-7;j<=7;j++){
  const x=.94*j;
  b.box(x,9.67,-4.6,.88,1.63,.15,0x193347,0,-.14);
  b.light(x,9.92,-4.44,.81,.85,.046,j%4===0?0x438696:0x26657d,0,-.14);
  b.light(x,10.32,-4.39,.76,.04,.07,p.ice);
  b.box(x+.47,9.68,-4.46,.1,1.96,.28,p.edge,0,-.14);
  b.light(x-.18,9.23,-4.42,.31,.09,.052,j%3?p.ice:p.amber);
  b.light(x+.21,9.53,-4.39,.27,.09,.05,0x4a9db9);
  if(j%3!==0){
   b.box(x-.11,9.58,-4.36,.2,.38,.09,p.iron);
   b.box(x-.11,9.86,-4.36,.149,.174,.09,p.void);
  }
  b.box(x,8.71,-3.01,.055,.94,.06,p.gold);
  if(j%3===0)b.light(x,7.96,-2.87,1.42,.08,.045,p.ice);
 }
 for(const y of [8.61,9.16])b.box(0,y,-3.01,14.22,.046,.046,p.gold);
 for(const s of [-1,1]){
  b.box(s*5.95,11.69,-5.1,2.31,1.95,.78,p.iron);

  b.armour(s*4.16,11.57,-4.47,.73,3.83,1.32,p.edge);
  b.box(s*4.16,11.7,-3.8,.48,3.21,.1,p.void);
  b.light(s*4.16,11.6,-3.73,.16,2.3,.04,p.amber);
 }
 // Ceiling spines connect both galleries over the lift and continue into the bore.
 b.box(0,14.31,3,18,.43,23.1,p.iron);
 for(let j=-2;j<4;j++){
  const z=1.75+j*3.5;
  b.box(0,13.71,z,10.52,.58,.63,p.plate);
  b.box(0,13.42,z,9.97,.085,.37,p.void);
  b.light(0,13.36,z,2.28,.05,.26,p.ice);
  for(const s of [-1,1]){
   b.armour(s*4.93,13.57,z,1.01,.86,1.27,p.edge);
   b.box(s*2.9,13.21,z,1.1,.31,.78,p.iron);
   b.light(s*2.9,13.04,z,.73,.044,.5,p.ice);
  }
 }
 for(const s of [-1,1]){
  b.box(s*1.91,13.73,3,.41,.37,22.9,p.edge);
  for(let k=0;k<3;k++)b.tube(s*(3.19+.28*k),13.53,3,.23,22.9,.23,k===1?p.oxide:p.iron,0,half);
  b.box(s*5.14,13.57,3,.55,.81,22.9,p.plate);
  b.box(s*8.05,9.82,-3.47,1.58,8.31,7.12,p.iron);
  for(let k=0;k<3;k++){
   b.tube(s*(7.49+.32*k),9.79,.16,.26,7.8,.26,k===0?p.gold:p.plate);
   b.box(s*7.81,6.8+k*2.7,.16,1.39,.22,.57,p.edge);
  }
  // Diagonal stiffeners carry the projecting observation gallery.
  b.box(s*5.37,6.59,-4.38,.72,.63,3.81,p.plate,0,-.71);
  b.box(s*5.37,6.44,-4.17,.45,.21,3.2,p.gold,0,-.71);
  b.box(s*6.9,9.69,-3.92,.71,3.32,1.08,p.edge);
  b.light(s*6.9,9.69,-3.36,.27,2.15,.058,p.ice);
  for(let j=0;j<5;j++)b.box(s*5.94,11.38+j*.19,-4.66,1.73,.102,.1,p.edge);
 }
 b.armour(0,11.84,-4.92,5.8,1.82,1.18,p.iron);
 const bridgeMark=yard.skin(768,224,c=>{
  const g=c.createLinearGradient(0,0,0,224);
  g.addColorStop(0,'#162c57');g.addColorStop(.47,'#284998');g.addColorStop(1,'#101f40');
  c.fillStyle=g;c.fillRect(0,0,768,224);
  for(const s of [-1,1]){
   c.fillStyle='#a5bbd6';c.fillRect(384+s*171,100,s*200,4);
   c.fillStyle='#ffbd58';c.fillRect(384+s*157,117,s*214,9);
  }
  stampInsignia(c,384,112,245,'#f0f6ff');
 },true);
 bridgeMark(ceiling,0,11.84,-4.313,5.51,1.59);
 // Five inset clearance lamps on the bridge fascia.
 const signals=new T.Group();ceiling.add(signals);
 const signal=yard.batch(signals);
 for(let i=0;i<5;i++){
  const x=(i-2)*.87;
  b.armour(x,10.91,-4.37,.82,.31,.27,p.void);
  signal.light(x,10.91,-4.21,.68,.165,.082,p.amber);
 }
 // Repeat clearance at deck level so it reads alongside the aircraft.
 for(const s of [-1,1]){
  b.armour(s*3.58,7.49,-4.38,.35,2.45,.28,p.void);
  signal.light(s*3.58,7.49,-4.21,.17,2.15,.082,0xff3625);
 }
 signal.finish();
 b.finish();
 for(const s of [-1,1]){
  const parent=s<0?port:lane;
  const a=yard.batch(parent);
  // Side service bays. The recessed pipe runs sit behind the access railing.
  a.box(s*8.64,3,6,.46,11,18,p.void);
  a.box(s*7.84,-1.54,7,.98,3.16,14,p.iron);
  a.box(s*7.66,.04,7,1.62,.24,14,p.plate);
  a.box(s*6.86,.02,7,.08,.12,14,p.gold);
  a.box(s*6.36,-5.94,8.96,4.14,.4,11.12,p.void);
  a.box(s*7.86,-3.55,9.13,.25,5.88,10.71,p.plate);
  for(let i=0;i<4;i++){
   const z=1.75+i*3.5;
   a.box(s*8.15,3.88,z,.28,6.92,3.42,p.plate);
   a.armour(s*7.97,2.87,z,.4,2.88,3.1,p.iron);
   if(i===2){
    sign(parent,s*7.75,2.91,z,2.89,2.27,-s*half);
    a.light(s*7.61,4.23,z,.12,.083,2.5,p.amber);
   }else{
    for(let k=-3;k<=3;k++)a.box(s*7.64,2.9+k*.33,z,.33,.16,2.5,p.edge);
    a.box(s*7.41,2.97,z,.16,2.63,.1,p.gold);
   }
   a.box(s*7.59,4.13,z-1.72,.98,7.82,.53,p.iron);
   a.armour(s*7.24,3.41,z-1.72,.49,4.8,.69,p.edge);
   a.box(s*6.98,3.41,z-1.72,.083,4.42,.42,p.void);
   a.light(s*6.93,3.41,z-1.72,.044,3.1,.131,p.ice);
   a.box(s*6.16,6.87,z-1.72,.65,3.66,.63,p.plate,s*.79);
   a.light(s*5.89,6.61,z-1.72,.11,2.14,.54,p.ice,s*.79);
   for(const d of [-.96,.96]){
    a.box(s*6.95,.63,z+d,.06,1.04,.067,p.gold);
    a.box(s*7.36,4.96,z+d,.81,.77,.16,p.iron);
    a.box(s*7.53,-.69,z+d,.53,1.45,.36,p.edge,s*.26);
   }
   a.light(s*7.06,-.32,z,.1,.1,2.52,p.amber);
   a.armour(s*7.57,.68,z,.69,.85,1.38,p.plate);
   a.light(s*7.19,.81,z,.06,.082,.71,p.ice);
  }
  for(const y of [.58,1.15])a.tube(s*6.95,y,7,.047,14,.047,p.gold,0,half);
  for(let j=0;j<3;j++)a.tube(s*7.68,4.63+.29*j,7,.23,14,.23,j===0?p.gold:p.edge,0,half);
  a.finish();
 }
 const lamps=signals.children[0] as T.InstancedMesh;
 const amber=new T.Color(p.amber),green=new T.Color(0x7affbf),red=new T.Color(0xff3625),idle=new T.Color(0x582922);
 let state=-1;
 return (run:number)=>{
  const n=cleared(run)?6:Math.max(0,Math.min(5,Math.floor((run+1.5)/.245)));
  if(state===n)return;state=n;
  for(let i=0;i<lamps.count;i++)lamps.setColorAt(i,n===6?green:i>=5?red:i<n?amber:idle);
  lamps.instanceColor!.needsUpdate=true;
 };
}
