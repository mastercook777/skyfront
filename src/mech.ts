import * as T from 'three';
import {legPose,hipHeight,gaitProfile,strideRatio,LEG_UPPER,LEG_LOWER} from './gait';
import {stancePose,armPose,recoilPose,slashPose,riflePose,rifleBlend,blendAngle} from './stance';
const mat=(color:number,metalness=.22,roughness=.55)=>new T.MeshStandardMaterial({color,metalness,roughness});
const blue=mat(0x277eae),orange=mat(0xb9603b),ivory=mat(0xe2e7e5),dark=mat(0x283640,.35),steel=mat(0x65727c,.5,.43),gold=mat(0xd6a658,.3),glass=mat(0x193745,.5,.23),panelShade=mat(0xaebdc5,.26,.52),innerFrame=mat(0x34434c,.44,.48);
const blueEye=new T.MeshBasicMaterial({color:0x9defff}),orangeEye=new T.MeshBasicMaterial({color:0xffd088}),bladeBlue=new T.MeshBasicMaterial({color:0xc7f8ff}),bladeOrange=new T.MeshBasicMaterial({color:0xffc38b});
function mesh(parent:T.Group,g:T.BufferGeometry,m:T.Material,x=0,y=0,z=0){const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;}
function b(parent:T.Group,w:number,h:number,d:number,m:T.Material,x=0,y=0,z=0){return mesh(parent,new T.BoxGeometry(w,h,d),m,x,y,z);}
function pivot(parent:T.Group,x=0,y=0,z=0){const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;}
// Octagonal armor cross sections give readable bevels without toy-like cubes.
// Each row: [height, half width, half depth, fore/aft offset].
function shell(parent:T.Group,rows:number[][],m:T.Material,x=0,y=0,z=0){
 const vertices:number[]=[],indices:number[]=[];for(const [h,w,d,cz] of rows){const k=.68;for(const [px,pz] of [[-k*w,d],[k*w,d],[w,k*d],[w,-k*d],[k*w,-d],[-k*w,-d],[-w,-k*d],[-w,k*d]])vertices.push(px,h,pz+cz);}
 for(let r=0;r<rows.length-1;r++)for(let i=0;i<8;i++){const a=r*8+i,b=r*8+(i+1)%8,c=a+8,d=b+8;indices.push(a,b,c,b,d,c);}
 for(let i=1;i<7;i++){indices.push(0,i+1,i);const a=(rows.length-1)*8;indices.push(a,a+i,a+i+1);}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setIndex(indices);const flat=geo.toNonIndexed();geo.dispose();flat.computeVertexNormals();return mesh(parent,flat,m,x,y,z);
}
function cylinder(parent:T.Group,r:number,h:number,m:T.Material,x:number,y:number,z:number){return mesh(parent,new T.CylinderGeometry(r,r,h,10),m,x,y,z);}
function visorPlate(parent:T.Group,pts:number[][],depth:number,m:T.Material,z:number){
 const s=new T.Shape();pts.forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));s.closePath();return mesh(parent,new T.ExtrudeGeometry(s,{depth,bevelEnabled:false}),m,0,0,z);
}
// Sculpted hard-surface facets: each face is a true 3D polygon, not a flat decal.
// Reverse winding automatically to keep the front face visible on mirrored panels.
function facet(parent:T.Group,points:number[][],m:T.Material){
 const vertices:number[]=[],order=points.slice();let signed=0;
 for(let i=0;i<order.length;i++){const a=order[i],b=order[(i+1)%order.length];signed+=a[0]*b[1]-b[0]*a[1];}
 if(signed<0)order.reverse();
 for(let i=1;i<order.length-1;i++)vertices.push(...order[0],...order[i],...order[i+1]);
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.computeVertexNormals();return mesh(parent,geo,m);
}
function headRig(body:T.Group,team:T.Material,eye:T.Material){
 cylinder(body,.15,.32,steel,0,1.53,.01);
 const head=pivot(body,0,1.75,.015);head.scale.set(.80,.96,.86);
 // Dark neck/inner frame, continuous ivory shell and swept team-color crown.
 shell(head,[[-.22,.17,.20,-.04],[-.08,.26,.27,-.05],[.16,.32,.30,-.065],[.34,.36,.34,-.07],[.49,.30,.28,-.10],[.58,.17,.19,-.12]],ivory);
 shell(head,[[.24,.346,.32,-.025],[.39,.347,.33,-.025],[.54,.24,.25,-.055],[.61,.11,.15,-.09]],team);
 // Brow has a short central point, with separate angled planes above each sensor.
 for(const s of [-1,1]){
  const pt=(x:number,y:number,z:number)=>[s*x,y,z];
  facet(head,[pt(0,.18,.423),pt(.13,.255,.385),pt(.305,.30,.326),pt(.30,.42,.285),pt(.12,.55,.282),pt(0,.595,.25)],team);
  facet(head,[pt(.18,.50,.274),pt(.31,.395,.279),pt(.355,.30,.245),pt(.35,.40,.14),pt(.21,.55,.14)],ivory);
  // Independent recessed eye sockets: no continuous visor bridge.
  facet(head,[pt(.037,.17,.374),pt(.13,.226,.354),pt(.276,.265,.308),pt(.265,.147,.332),pt(.116,.103,.371),pt(.037,.118,.380)],dark);
  facet(head,[pt(.059,.153,.391),pt(.25,.226,.341),pt(.219,.156,.350),pt(.095,.125,.387)],eye);
  // Thin armored upper lip masks the socket top, creating an expressive brow.
  facet(head,[pt(0,.185,.427),pt(.085,.207,.410),pt(.283,.269,.335),pt(.302,.302,.323),pt(.10,.285,.402),pt(0,.32,.411)],team);
  // Faceted face in two broad planes, short center seam with no raised nose.
  facet(head,[pt(0,.102,.395),pt(.105,.113,.383),pt(.192,.071,.344),pt(.115,-.075,.351),pt(0,-.137,.324)],ivory);
  facet(head,[pt(.192,.071,.344),pt(.286,.112,.286),pt(.25,-.075,.276),pt(.115,-.075,.351)],panelShade);
  // Long swept cheek guard and small dark side intake.
  facet(head,[pt(.27,.20,.335),pt(.36,.23,.228),pt(.34,.015,.219),pt(.205,-.182,.276),pt(.214,-.055,.333)],ivory);
  facet(head,[pt(.284,.144,.331),pt(.346,.16,.255),pt(.326,.079,.269),pt(.262,.057,.339)],glass);
  facet(head,[pt(.326,.055,.271),pt(.34,.015,.22),pt(.205,-.182,.276),pt(.244,-.04,.314)],panelShade);
  const sensor=cylinder(head,.105,.07,steel,s*.35,.11,-.09);sensor.rotation.z=Math.PI/2;
  const ear=shell(head,[[.045,.075,.14,0],[.26,.085,.15,-.04],[.40,.06,.085,-.08]],team,s*.345,0,-.105);ear.rotation.z=s*.12;
  const antenna=shell(head,[[0,.06,.075,0],[.23,.041,.05,-.05],[.52,.014,.021,-.15]],ivory,s*.32,.31,-.19);antenna.rotation.x=-.40;antenna.rotation.z=-s*.32;
  const mount=b(head,.10,.135,.105,team,s*.34,.37,-.20);mount.rotation.z=-s*.32;
 }
 // Tiny chin cap and compact brow sensor; no vertical protruding nasal strip.
 facet(head,[[-.085,-.111,.337],[.085,-.111,.337],[.05,-.195,.285],[-.05,-.195,.285]],innerFrame);
 facet(head,[[-.035,.46,.337],[.035,.46,.337],[.025,.402,.361],[-.025,.402,.361]],gold);
 return head;
}
function handRig(wrist:T.Group,side:number){
 const hand=pivot(wrist);shell(hand,[[-.31,.14,.13,0],[-.19,.20,.17,0],[.02,.19,.15,0]],dark);
 b(hand,.31,.12,.30,steel,0,-.04,.035);
 for(let i=0;i<4;i++)b(hand,.072,.14,.12,steel,(i-1.5)*.088,-.24,.11);
 const thumb=b(hand,.10,.20,.15,steel,-side*.19,-.12,.075);thumb.rotation.z=side*.32;
 return hand;
}
function rifle(parent:T.Group,team:T.Material){
 const g=pivot(parent);
 // Slim stepped receiver, short angled grip, recessed barrel and visible heat-shield.
 const grip=b(g,.13,.27,.19,dark,0,-.015,.09);grip.rotation.x=-.24;
 shell(g,[[-.73,.115,.12,0],[-.51,.16,.16,0],[-.18,.185,.165,0],[.20,.15,.14,0]],dark,0,0,.23);
 shell(g,[[-.65,.12,.065,0],[-.43,.165,.085,0],[-.12,.17,.08,0]],team,0,0,.32);
 b(g,.12,.51,.12,steel,0,-.95,.23);
 const barrel=mesh(g,new T.CylinderGeometry(.083,.083,.56,8),steel,0,-.94,.23);
 const brake=mesh(g,new T.CylinderGeometry(.13,.115,.15,8,1,true),dark,0,-1.215,.23);
 b(g,.14,.24,.09,steel,0,.055,.40);b(g,.07,.12,.09,gold,0,-.025,.43);
 for(let i=0;i<3;i++)b(g,.028,.045,.14,steel,.165,-.26-i*.10,.24);
 return g;
}
export function createMech(enemy=false){
 const team=enemy?orange:blue,eye=enemy?orangeEye:blueEye;
 const root=new T.Group(),pelvis=pivot(root,0,LEG_UPPER+LEG_LOWER+ .185,0),body=pivot(pelvis);
 shell(pelvis,[[-.22,.36,.33,0],[-.04,.50,.38,0],[.15,.43,.34,0]],dark);
 shell(pelvis,[[-.21,.17,.105,.32],[.045,.32,.13,.32],[.19,.27,.12,.29]],ivory);
 shell(body,[[.03,.35,.31,0],[.18,.38,.37,.015],[.39,.38,.35,.01]],dark);
 // Tapered thorax with a narrow waist, swept paired chest armor and a separate collar.
 shell(body,[[.38,.38,.34,-.015],[.58,.55,.42,.005],[.88,.72,.455,.01],[1.20,.71,.43,-.02],[1.43,.38,.30,-.065]],ivory);
 shell(body,[[1.22,.27,.26,-.025],[1.39,.35,.31,-.045],[1.48,.22,.22,-.045]],innerFrame);
 for(const s of [-1,1]){
  const pt=(x:number,y:number,z:number)=>[s*x,y,z];
  // Each intake sits beneath a projecting upper armored brow, not two tiny eyes on a barrel.
  facet(body,[pt(.08,.87,.485),pt(.22,1.10,.52),pt(.63,1.15,.385),pt(.65,.96,.42),pt(.38,.78,.51),pt(.18,.76,.52)],dark);
  facet(body,[pt(.09,1.16,.47),pt(.22,1.34,.36),pt(.52,1.30,.32),pt(.70,1.17,.338),pt(.59,1.08,.49),pt(.25,1.12,.57)],ivory);
  facet(body,[pt(.12,1.14,.56),pt(.26,1.11,.58),pt(.61,1.09,.495),pt(.60,1.01,.50),pt(.25,1.03,.59),pt(.12,1.07,.57)],team);
  facet(body,[pt(.22,.98,.54),pt(.55,.98,.49),pt(.51,.94,.50),pt(.23,.936,.55)],gold);
  for(let k=0;k<3;k++)facet(body,[pt(.25,.91-k*.046,.548),pt(.49,.92-k*.046,.51),pt(.47,.897-k*.046,.514),pt(.25,.887-k*.046,.55)],steel);
  facet(body,[pt(.15,.75,.51),pt(.37,.76,.53),pt(.61,.89,.43),pt(.54,.64,.39),pt(.28,.48,.405),pt(.09,.53,.44)],ivory);
  facet(body,[pt(.39,.76,.535),pt(.61,.89,.43),pt(.54,.64,.40),pt(.38,.59,.43)],panelShade);
 }
 // One central avionics plate, deliberately short and flush.
 facet(body,[[-.11,1.10,.535],[.11,1.10,.535],[.13,.90,.555],[0,.83,.57],[-.13,.90,.555]],team);
 facet(body,[[-.09,.79,.49],[.09,.79,.49],[.10,.61,.46],[-.10,.61,.46]],steel);

 const head=headRig(body,team,eye);
 const legs:T.Group[]=[],knees:T.Group[]=[],feet:T.Group[]=[],arms:T.Group[]=[],elbows:T.Group[]=[],hands:T.Group[]=[],wings:T.Group[]=[],runJets:T.Mesh[]=[],legJets:T.Mesh[]=[];
 const jetGeo=new T.ConeGeometry(.16,1.0,8),jetMat=new T.MeshBasicMaterial({color:enemy?0xffbe80:0xa0eaff,transparent:true,opacity:.73,depthWrite:false});
 for(const s of [-1,1]){
  const hip=pivot(pelvis,s*.40,0,0);legs.push(hip);
  cylinder(hip,.22,.30,steel,0,-.15,0).rotation.z=Math.PI/2;
  // Long sculpted thigh: wide proximal armor, tapered knee and rear actuator.
  shell(hip,[[-1.12,.19,.22,.015],[-.93,.25,.26,.02],[-.62,.32,.32,.035],[-.27,.32,.30,.015],[-.12,.26,.25,0]],ivory);
  shell(hip,[[-1.04,.10,.055,.237],[-.72,.16,.075,.31],[-.31,.18,.075,.30],[-.19,.125,.05,.245]],team);
  const tp=(x:number,y:number,z:number)=>[s*x,y,z];
  facet(hip,[tp(.11,-.20,.28),tp(.28,-.30,.27),tp(.29,-.64,.29),tp(.16,-.95,.26),tp(.10,-.80,.34)],panelShade);
  facet(hip,[tp(.11,-.20,.29),tp(.16,-.32,.39),tp(.14,-.68,.38),tp(.08,-.98,.29),tp(.065,-.73,.38)],ivory);
  shell(hip,[[-.95,.13,.11,-.23],[-.63,.19,.14,-.27],[-.26,.18,.11,-.22]],steel);
  const thighLine=b(hip,.036,.47,.055,dark,s*.283,-.48,.125);thighLine.rotation.z=s*.07;
  const knee=pivot(hip,0,-LEG_UPPER,0);knees.push(knee);
  cylinder(knee,.22,.31,dark,0,.02,0).rotation.z=Math.PI/2;
  // Calf silhouette has a tapered shin keel and a pronounced aft propulsion nacelle.
  shell(knee,[[-1.24,.25,.27,-.015],[-1.04,.31,.34,-.025],[-.73,.36,.40,-.055],[-.43,.30,.32,-.015],[-.16,.21,.235,.01]],ivory);
  shell(knee,[[-1.16,.095,.06,.255],[-.90,.155,.085,.325],[-.57,.195,.10,.34],[-.30,.16,.09,.30],[.04,.10,.09,.255]],team);
  for(const t of [-1,1]){const pt=(x:number,y:number,z:number)=>[t*x,y,z];facet(knee,[pt(.09,-1.16,.295),pt(.235,-1.12,.24),pt(.32,-.76,.27),pt(.26,-.37,.28),pt(.135,-.46,.42),pt(.13,-.91,.39)],t===s?panelShade:ivory);}
  const kneecap=shell(knee,[[-.21,.115,.09,.05],[-.03,.23,.16,.05],[.12,.23,.14,.015],[.24,.12,.08,-.025]],ivory,0,-.015,.23);
  b(knee,.11,.085,.05,gold,0,.03,.408);
  shell(knee,[[-1.17,.22,.19,-.02],[-.87,.28,.26,-.015],[-.49,.27,.28,.025],[-.30,.15,.15,.06]],dark,0,0,-.30);
  shell(knee,[[-1.09,.18,.12,0],[-.72,.26,.16,-.01],[-.41,.16,.12,.03]],ivory,s*.22,0,-.29);
  const fin=shell(knee,[[-1.04,.05,.14,0],[-.68,.075,.19,-.04],[-.34,.04,.10,.02]],team,s*.34,0,-.29);
  for(let j=0;j<3;j++)b(knee,.07,.12,.20,steel,s*.315,-.60-j*.13,-.45);
  const calfPort=pivot(knee,0,-1.00,-.61);calfPort.rotation.x=-Math.PI*.18;
  const nozzle=mesh(calfPort,new T.CylinderGeometry(.21,.17,.20,12,1,true),steel);nozzle.rotation.x=-Math.PI/2;
  const throat=mesh(calfPort,new T.CircleGeometry(.174,12),dark,0,0,-.108);throat.rotation.y=Math.PI;
  const inner=mesh(calfPort,new T.RingGeometry(.085,.139,12),eye,0,0,-.113);inner.rotation.y=Math.PI;
  const legJet=mesh(calfPort,jetGeo,jetMat,0,0,-.61);legJet.rotation.x=-Math.PI/2;legJet.castShadow=false;legJet.receiveShadow=false;legJet.visible=false;legJets.push(legJet);
  // Secondary attitude-control port on the outer ankle.
  const sidePort=cylinder(knee,.087,.12,steel,s*.29,-1.13,-.18);sidePort.rotation.z=Math.PI/2;
  const foot=pivot(knee,0,-LEG_LOWER,0);feet.push(foot);
  shell(foot,[[-.21,.28,.49,.14],[-.10,.30,.50,.14],[.02,.29,.46,.15],[.13,.18,.27,.04]],dark);
  shell(foot,[[-.09,.265,.37,.23],[.045,.26,.34,.23],[.13,.16,.19,.15]],ivory);
  b(foot,.21,.055,.075,team,0,-.035,.59);
  const shoulder=pivot(body,s*.85,1.18,-.015);arms.push(shoulder);
  cylinder(shoulder,.23,.29,steel,s*.07,-.03,0).rotation.z=Math.PI/2;
  const pauldron=shell(shoulder,[[-.25,.22,.24,.03],[-.06,.38,.35,-.015],[.18,.37,.33,-.065],[.31,.22,.22,-.10]],ivory,s*.13,.075,0);pauldron.rotation.z=-s*.16;
  const sp=(x:number,y:number,z:number)=>[s*x,y,z];
  facet(shoulder,[sp(.02,.24,.29),sp(.29,.29,.27),sp(.52,.13,.24),sp(.49,-.035,.30),sp(.27,.02,.39),sp(.04,.10,.34)],team);
  facet(shoulder,[sp(.26,.02,.40),sp(.49,-.035,.31),sp(.38,-.21,.25),sp(.12,-.16,.28)],panelShade);
  b(shoulder,.12,.045,.12,gold,s*.35,.16,.30);
  shell(shoulder,[[-.79,.19,.21,0],[-.29,.23,.24,0]],ivory,s*.09,0,0);
  const elbow=pivot(shoulder,s*.09,-.83,0);elbows.push(elbow);
  cylinder(elbow,.18,.27,steel,0,0,0).rotation.z=Math.PI/2;
  shell(elbow,[[-.76,.17,.19,.015],[-.57,.22,.24,.02],[-.34,.25,.25,.02],[-.12,.21,.22,0]],ivory);
  shell(elbow,[[-.54,.09,.26,0],[-.19,.12,.28,0]],team,s*.20,0,0);
  shell(elbow,[[-.64,.035,.13,0],[-.37,.068,.18,-.01],[-.18,.045,.11,0]],steel,s*.235,0,-.025);
  const wrist=pivot(elbow,0,-.81,0);hands.push(handRig(wrist,s));
  const wing=pivot(body,s*.57,1.10,-.50);wings.push(wing);
  shell(wing,[[-.76,.19,.23,-.03],[-.06,.23,.40,-.09],[.47,.13,.24,-.13]],team,s*.19,0,0);
  b(wing,.12,.86,.40,ivory,s*.34,-.13,-.04);
  const engine=shell(body,[[-.05,.27,.29,0],[.34,.30,.32,0],[1.14,.25,.29,0]],dark,s*.46,.16,-.58);
  const exhaust=cylinder(body,.23,.16,steel,s*.46,.13,-.58);b(body,.26,.05,.26,eye,s*.46,.025,-.58);
  const rearPort=pivot(body,s*.46,.36,-.91);rearPort.rotation.x=-Math.PI*.12;
  const port=mesh(rearPort,new T.CylinderGeometry(.19,.16,.24,12,1,true),steel);port.rotation.x=-Math.PI/2;
  const rearThroat=mesh(rearPort,new T.CircleGeometry(.15,12),dark,0,0,-.124);rearThroat.rotation.y=Math.PI;
  const rearRing=mesh(rearPort,new T.RingGeometry(.075,.128,12),eye,0,0,-.129);rearRing.rotation.y=Math.PI;
  const jet=mesh(rearPort,jetGeo,jetMat,0,0,-.64);jet.rotation.x=-Math.PI/2;jet.castShadow=false;jet.receiveShadow=false;jet.visible=false;runJets.push(jet);
 }
 // Weapons are held by a real wrist/hand; idle/close-combat rifle stows on backpack.
 const gun=rifle(hands[1],team),stowedGun=rifle(body,team);
 const muzzle=pivot(gun,0,-1.29,.23),supportGrip=pivot(gun,0,-.62,.07);
 const extraBarrel=b(gun,.16,.92,.18,steel,.25,-.79,.23),extraMuzzle=pivot(gun,.25,-1.29,.23);extraBarrel.visible=false;stowedGun.position.set(.91,.70,-.68);stowedGun.rotation.z=-.22;
 const blade=pivot(hands[1],0,-.10,.13);b(blade,.18,.35,.18,steel);b(blade,.34,.08,.24,dark,0,-.24,0);
 const edge=shell(blade,[[-2.36,.015,.022,0],[-2.12,.10,.055,0],[-.29,.10,.055,0]],enemy?bladeOrange:bladeBlue);b(blade,.055,1.77,.07,ivory,0,-1.19,0);blade.visible=false;
 const hilt=b(body,.19,.58,.21,steel,-.75,.33,-.47);hilt.rotation.z=.35;
 gun.visible=false;
 return {root,pelvis,body,head,legs,knees,feet,arms,elbows,hands,wings,gun,stowedGun,blade,hilt,runJets,legJets,muzzle,extraMuzzle,extraBarrel,supportGrip,aimBlend:0,aimYaw:0};
}
export function poseMech(m:ReturnType<typeof createMech>,phase:number,speed:number,transform:number,aim:number|null,melee=-1,maxSpeed=8,shotCooldown=0,twin=false,dt=1/60){
 const stride=strideRatio(speed,maxSpeed),run=gaitProfile(stride).run,fold=1-transform;
 const heading=aim===null?0:Math.atan2(Math.sin(aim),Math.cos(aim));
 const attack=melee>=0&&transform>.95,wantsAim=aim!==null&&!attack&&transform>.90;
 m.aimBlend=rifleBlend(m.aimBlend,wantsAim,!attack&&transform>.90,shotCooldown>=.235,dt);
 if(wantsAim)m.aimYaw=heading;else if(m.aimBlend===0)m.aimYaw=0;
 const shoot=m.aimBlend>.065;
 const pose=stancePose(phase,stride,run,fold),hipY=hipHeight(stride,phase,fold)+pose.hipYAdjustment;
 const aimWeight=attack?1:m.aimBlend,combatHeading=attack?heading:m.aimYaw;
 m.pelvis.position.set(pose.hipX,hipY,0);m.pelvis.rotation.set(0,pose.hipYaw+combatHeading*(.62-.42*stride)*aimWeight,pose.hipRoll);
 m.body.rotation.set(pose.chestPitch,blendAngle(pose.chestYaw,combatHeading-m.pelvis.rotation.y+pose.chestYaw*.55,aimWeight),pose.chestRoll);
 m.head.rotation.set(pose.headPitch,blendAngle(pose.headYaw,combatHeading*.035,aimWeight),-(pose.hipRoll+pose.chestRoll)*.7);
 for(let i=0;i<2;i++){
  const s=i===0?-1:1,g=legPose(phase,stride,hipY,s),swing=Math.sin(phase+i*Math.PI);
  m.legs[i].rotation.set(g.hip-fold*.58,s*.09*pose.idle,s*pose.legSpread);m.knees[i].rotation.x=g.knee+fold*.50;m.feet[i].rotation.set(g.ankle+fold*.08,0,-s*pose.legSpread-pose.hipRoll);
  const a=armPose(phase,stride,run,s,fold);
  m.arms[i].rotation.set(a.pitch,a.yaw,a.roll);m.elbows[i].rotation.set(a.elbow,0,0);m.hands[i].rotation.set(a.wrist,0,0);
  m.wings[i].rotation.set(fold*.65+run*.14,0,-s*(.40+fold*.58+run*.10));
  // Ordinary ground locomotion is entirely leg-driven. Reserved hardware for a future explicit Booster action; never infer thrust from stick magnitude or run speed.
  m.runJets[i].visible=false;m.legJets[i].visible=false;
 }
 m.gun.visible=shoot;m.stowedGun.visible=!shoot;m.blade.visible=attack;m.hilt.visible=!attack;m.extraBarrel.visible=twin;
 m.gun.position.set(0,0,0);
 if(shoot){
  const kick=recoilPose(shotCooldown);
  const w=m.aimBlend,mix=T.MathUtils.lerp;
  m.body.rotation.x=mix(m.body.rotation.x,.045+.12*stride-kick*.075,w);m.body.rotation.y-=.25*w;m.body.rotation.z-=.035*w;
  m.head.rotation.y=blendAngle(m.head.rotation.y,.25,w);m.head.rotation.x=mix(m.head.rotation.x,-.025,w);
  const arms=riflePose(stride,kick,phase);
  for(const [i,a] of [[1,arms.primary],[0,arms.offhand]] as const){
   const r=m.arms[i].rotation;r.set(blendAngle(r.x,a.pitch,w),blendAngle(r.y,a.yaw,w),blendAngle(r.z,a.roll,w));
   m.elbows[i].rotation.x=mix(m.elbows[i].rotation.x,a.elbow,w);
   m.hands[i].rotation.x=mix(m.hands[i].rotation.x,i===1?-.08:.06,w);
  }
  m.gun.position.y=kick*.075*w;
 }
 if(attack){
  const a=slashPose(melee);
  m.arms[1].rotation.set(a.pitch,a.yaw,a.roll);m.elbows[1].rotation.set(a.elbow,0,0);m.hands[1].rotation.set(-.14,0,0);
  m.body.rotation.y+=a.twist;m.body.rotation.x+=Math.sin(melee*Math.PI)*.15;m.pelvis.rotation.y+=a.twist*.22;
  m.arms[0].rotation.set(-.44-a.twist*.6,-a.twist*.42,-.26);m.elbows[0].rotation.x=-.62;
 }
}
// Target-aligned right wrist with a stable roll; no left-hand support IK.
const wristPos=new T.Vector3(),forward=new T.Vector3(),right=new T.Vector3(),localY=new T.Vector3(),localZ=new T.Vector3(),worldUp=new T.Vector3(0,1,0),basis=new T.Matrix4(),wristWorld=new T.Quaternion(),parentInverse=new T.Quaternion();
export function aimRifle(m:ReturnType<typeof createMech>,target:T.Vector3){
 if(!m.gun.visible)return;
 m.root.updateWorldMatrix(true,true);
 const wrist=m.hands[1],parent=wrist.parent!;
 wrist.getWorldPosition(wristPos);forward.copy(target).sub(wristPos);
 if(forward.lengthSq()<.001)return;forward.normalize();
 right.crossVectors(worldUp,forward);if(right.lengthSq()<.001)right.set(1,0,0);else right.normalize();
 localY.copy(forward).negate();localZ.crossVectors(right,localY).normalize();
 basis.makeBasis(right,localY,localZ);wristWorld.setFromRotationMatrix(basis);
 parent.getWorldQuaternion(parentInverse).invert();wrist.quaternion.slerp(parentInverse.multiply(wristWorld),m.aimBlend>.75?1:m.aimBlend);
 m.root.updateWorldMatrix(true,true);
}
export function rifleMuzzle(m:ReturnType<typeof createMech>,secondary=false){return (secondary?m.extraMuzzle:m.muzzle).getWorldPosition(new T.Vector3());}

