import * as T from 'three';
import {legPose,hipHeight,gaitProfile,strideRatio,LEG_UPPER,LEG_LOWER} from './gait';
import {stancePose,armPose,recoilPose,slashPose,riflePose} from './stance';
const mat=(color:number,metalness=.22,roughness=.55)=>new T.MeshStandardMaterial({color,metalness,roughness});
const blue=mat(0x277eae),orange=mat(0xb9603b),ivory=mat(0xe2e7e5),dark=mat(0x283640,.35),steel=mat(0x65727c,.5,.43),gold=mat(0xd6a658,.3),glass=mat(0x193745,.5,.23);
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
 shell(head,[[.24,.378,.35,-.005],[.38,.355,.32,-.035],[.53,.25,.25,-.08],[.59,.12,.15,-.11]],team);
 // Brow has a short central point, with separate angled planes above each sensor.
 for(const s of [-1,1]){
  const pt=(x:number,y:number,z:number)=>[s*x,y,z];
  facet(head,[pt(0,.20,.385),pt(.12,.24,.40),pt(.30,.29,.34),pt(.30,.39,.29),pt(.11,.44,.34),pt(0,.48,.335)],team);
  // Independent recessed eye sockets: no continuous visor bridge.
  facet(head,[pt(.035,.17,.355),pt(.11,.205,.366),pt(.287,.255,.305),pt(.27,.145,.32),pt(.12,.105,.36),pt(.035,.115,.355)],dark);
  facet(head,[pt(.063,.155,.370),pt(.245,.218,.333),pt(.224,.161,.342),pt(.092,.128,.374)],eye);
  // Thin armored upper lip masks the socket top, creating an expressive brow.
  facet(head,[pt(.035,.175,.390),pt(.12,.207,.390),pt(.285,.255,.327),pt(.291,.291,.325),pt(.10,.253,.392),pt(0,.223,.39)],team);
  // Faceted face in two broad planes, short center seam with no raised nose.
  facet(head,[pt(0,.105,.366),pt(.11,.105,.361),pt(.20,.065,.325),pt(.125,-.12,.316),pt(0,-.19,.297)],ivory);
  facet(head,[pt(.20,.065,.325),pt(.29,.10,.25),pt(.25,-.09,.25),pt(.125,-.12,.316)],steel);
  // Long swept cheek guard and small dark side intake.
  facet(head,[pt(.27,.20,.31),pt(.365,.20,.21),pt(.34,-.03,.21),pt(.22,-.22,.245),pt(.20,-.11,.32)],ivory);
  facet(head,[pt(.27,.105,.322),pt(.345,.13,.247),pt(.32,.05,.252),pt(.245,.014,.323)],glass);
  const sensor=cylinder(head,.105,.07,steel,s*.35,.11,-.09);sensor.rotation.z=Math.PI/2;
  const ear=shell(head,[[.045,.075,.14,0],[.26,.085,.15,-.04],[.40,.06,.085,-.08]],team,s*.345,0,-.105);ear.rotation.z=s*.12;
  const antenna=shell(head,[[0,.06,.075,0],[.23,.041,.05,-.05],[.52,.014,.021,-.15]],ivory,s*.32,.31,-.19);antenna.rotation.x=-.40;antenna.rotation.z=-s*.32;
  const mount=b(head,.10,.135,.105,team,s*.34,.37,-.20);mount.rotation.z=-s*.32;
 }
 // Tiny chin cap and compact brow sensor; no vertical protruding nasal strip.
 facet(head,[[-.075,-.16,.302],[.075,-.16,.302],[.047,-.215,.273],[-.047,-.215,.273]],dark);
 facet(head,[[-.035,.425,.349],[.035,.425,.349],[.025,.365,.369],[-.025,.365,.369]],gold);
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
 const g=pivot(parent);b(g,.13,.32,.17,dark,0,-.04,0);
 shell(g,[[-.69,.16,.18,0],[-.39,.23,.20,0],[.25,.21,.18,0]],dark,0,0,.23);
 b(g,.30,.34,.29,team,0,-.34,.23);b(g,.19,.60,.19,steel,0,-.94,.23);b(g,.25,.16,.25,dark,0,-1.20,.23);
 b(g,.12,.27,.34,steel,0,-.05,.47);b(g,.10,.18,.12,gold,0,.13,.33);return g;
}
export function createMech(enemy=false){
 const team=enemy?orange:blue,eye=enemy?orangeEye:blueEye;
 const root=new T.Group(),pelvis=pivot(root,0,LEG_UPPER+LEG_LOWER+ .185,0),body=pivot(pelvis);
 shell(pelvis,[[-.22,.36,.33,0],[-.04,.53,.39,0],[.15,.46,.35,0]],dark);
 shell(pelvis,[[-.22,.24,.13,.34],[.07,.39,.17,.32],[.20,.29,.15,.29]],ivory);
 shell(body,[[.03,.40,.35,0],[.25,.49,.43,.03],[.42,.42,.38,.02]],dark);
 shell(body,[[.37,.45,.39,0],[.65,.73,.47,.035],[1.16,.70,.48,.015],[1.43,.40,.36,-.03]],ivory);
 shell(body,[[.69,.40,.10,.43],[.94,.66,.13,.435],[1.18,.59,.10,.42]],team);
 // Center avionics keel and paired intake apertures rather than a chest face.
 visorPlate(body,[[-.17,1.12],[.17,1.12],[.12,.78],[0,.66],[-.12,.78]],.09,steel,.51);
 for(const s of [-1,1]){const intake=b(body,.32,.13,.09,glass,s*.37,1.04,.55);intake.rotation.z=s*.20;const trim=b(body,.25,.055,.035,gold,s*.37,1.13,.59);trim.rotation.z=s*.20;}
 const head=headRig(body,team,eye);
 const legs:T.Group[]=[],knees:T.Group[]=[],feet:T.Group[]=[],arms:T.Group[]=[],elbows:T.Group[]=[],hands:T.Group[]=[],wings:T.Group[]=[],runJets:T.Mesh[]=[],legJets:T.Mesh[]=[];
 const jetGeo=new T.ConeGeometry(.16,1.0,8),jetMat=new T.MeshBasicMaterial({color:enemy?0xffbe80:0xa0eaff,transparent:true,opacity:.73,depthWrite:false});
 for(const s of [-1,1]){
  const hip=pivot(pelvis,s*.40,0,0);legs.push(hip);
  cylinder(hip,.22,.30,steel,0,-.15,0).rotation.z=Math.PI/2;
  // Long sculpted thigh: wide proximal armor, tapered knee and rear actuator.
  shell(hip,[[-1.12,.19,.22,.015],[-.93,.25,.26,.02],[-.62,.32,.32,.035],[-.27,.32,.30,.015],[-.12,.26,.25,0]],ivory);
  shell(hip,[[-1.04,.13,.075,.245],[-.72,.205,.10,.285],[-.31,.235,.105,.27],[-.19,.16,.06,.235]],team);
  shell(hip,[[-.95,.13,.11,-.23],[-.63,.19,.14,-.27],[-.26,.18,.11,-.22]],steel);
  const thighLine=b(hip,.036,.47,.055,dark,s*.283,-.48,.125);thighLine.rotation.z=s*.07;
  const knee=pivot(hip,0,-LEG_UPPER,0);knees.push(knee);
  cylinder(knee,.22,.31,dark,0,.02,0).rotation.z=Math.PI/2;
  // Calf silhouette has a tapered shin keel and a pronounced aft propulsion nacelle.
  shell(knee,[[-1.24,.25,.27,-.015],[-1.04,.31,.34,-.025],[-.73,.36,.40,-.055],[-.43,.30,.32,-.015],[-.16,.21,.235,.01]],ivory);
  shell(knee,[[-1.12,.15,.09,.255],[-.76,.22,.13,.29],[-.38,.23,.13,.25],[.07,.17,.17,.22],[.17,.105,.08,.19]],team);
  const kneecap=shell(knee,[[-.17,.18,.11,.04],[.055,.245,.17,.03],[.21,.17,.11,-.01]],ivory,0,-.015,.23);
  b(knee,.11,.085,.05,gold,0,.03,.408);
  shell(knee,[[-1.17,.22,.19,-.02],[-.87,.28,.26,-.015],[-.49,.27,.28,.025],[-.30,.15,.15,.06]],dark,0,0,-.30);
  shell(knee,[[-1.09,.18,.12,0],[-.72,.26,.16,-.01],[-.41,.16,.12,.03]],ivory,s*.22,0,-.29);
  const fin=shell(knee,[[-1.04,.05,.14,0],[-.68,.075,.19,-.04],[-.34,.04,.10,.02]],team,s*.34,0,-.29);
  for(let j=0;j<3;j++)b(knee,.07,.12,.20,steel,s*.315,-.60-j*.13,-.45);
  const nozzle=mesh(knee,new T.CylinderGeometry(.21,.17,.20,12,1,true),steel,0,-1.00,-.61);nozzle.rotation.x=-Math.PI/2;
  const throat=mesh(knee,new T.CircleGeometry(.174,12),dark,0,-1.00,-.718);throat.rotation.y=Math.PI;
  const inner=mesh(knee,new T.RingGeometry(.085,.139,12),eye,0,-1.00,-.723);inner.rotation.y=Math.PI;
  const legJet=mesh(knee,jetGeo,jetMat,0,-1.00,-1.10);legJet.rotation.x=-Math.PI/2;legJet.castShadow=false;legJet.receiveShadow=false;legJet.visible=false;legJets.push(legJet);
  // Secondary attitude-control port on the outer ankle.
  const sidePort=cylinder(knee,.087,.12,steel,s*.29,-1.13,-.18);sidePort.rotation.z=Math.PI/2;
  const foot=pivot(knee,0,-LEG_LOWER,0);feet.push(foot);
  shell(foot,[[-.21,.30,.49,.14],[-.04,.30,.49,.14],[.13,.20,.30,.04]],dark);
  shell(foot,[[-.05,.27,.38,.21],[.08,.22,.30,.22]],ivory);
  const shoulder=pivot(body,s*.85,1.18,-.015);arms.push(shoulder);
  cylinder(shoulder,.23,.29,steel,s*.07,-.03,0).rotation.z=Math.PI/2;
  const pauldron=shell(shoulder,[[-.23,.28,.32,0],[.04,.38,.37,-.01],[.27,.28,.28,-.07]],team,s*.12,.07,0);pauldron.rotation.z=-s*.15;
  shell(shoulder,[[-.04,.29,.30,0],[.24,.28,.29,-.04]],ivory,s*.12,.13,0);
  shell(shoulder,[[-.79,.19,.21,0],[-.29,.23,.24,0]],ivory,s*.09,0,0);
  const elbow=pivot(shoulder,s*.09,-.83,0);elbows.push(elbow);
  cylinder(elbow,.18,.27,steel,0,0,0).rotation.z=Math.PI/2;
  shell(elbow,[[-.76,.20,.21,.01],[-.37,.26,.26,.025],[-.06,.20,.22,0]],ivory);
  shell(elbow,[[-.54,.09,.26,0],[-.19,.12,.28,0]],team,s*.20,0,0);
  b(elbow,.085,.31,.15,steel,s*.29,-.38,-.04);
  const wrist=pivot(elbow,0,-.81,0);hands.push(handRig(wrist,s));
  const wing=pivot(body,s*.57,1.10,-.50);wings.push(wing);
  shell(wing,[[-.76,.19,.23,-.03],[-.06,.23,.40,-.09],[.47,.13,.24,-.13]],team,s*.19,0,0);
  b(wing,.12,.86,.40,ivory,s*.34,-.13,-.04);
  const engine=shell(body,[[-.05,.27,.29,0],[.34,.30,.32,0],[1.14,.25,.29,0]],dark,s*.46,.16,-.58);
  const exhaust=cylinder(body,.23,.16,steel,s*.46,.13,-.58);b(body,.26,.05,.26,eye,s*.46,.025,-.58);
  const port=cylinder(body,.19,.24,steel,s*.46,.36,-.91);port.rotation.x=Math.PI/2;
  const jet=mesh(body,jetGeo,jetMat,s*.46,.36,-1.55);jet.rotation.x=-Math.PI/2;jet.castShadow=false;jet.receiveShadow=false;jet.visible=false;runJets.push(jet);
 }
 // Weapons are held by a real wrist/hand; idle/close-combat rifle stows on backpack.
 const gun=rifle(hands[1],team),stowedGun=rifle(body,team);
 const muzzle=pivot(gun,0,-1.29,.23),supportGrip=pivot(gun,0,-.62,.07);
 const extraBarrel=b(gun,.16,.92,.18,steel,.25,-.79,.23),extraMuzzle=pivot(gun,.25,-1.29,.23);extraBarrel.visible=false;stowedGun.position.set(.91,.70,-.68);stowedGun.rotation.z=-.22;
 const blade=pivot(hands[1],0,-.10,.13);b(blade,.18,.35,.18,steel);b(blade,.34,.08,.24,dark,0,-.24,0);
 const edge=shell(blade,[[-2.36,.015,.022,0],[-2.12,.10,.055,0],[-.29,.10,.055,0]],enemy?bladeOrange:bladeBlue);b(blade,.055,1.77,.07,ivory,0,-1.19,0);blade.visible=false;
 const hilt=b(body,.19,.58,.21,steel,-.75,.33,-.47);hilt.rotation.z=.35;
 gun.visible=false;
 return {root,pelvis,body,head,legs,knees,feet,arms,elbows,hands,wings,gun,stowedGun,blade,hilt,runJets,legJets,muzzle,extraMuzzle,extraBarrel,supportGrip};
}
export function poseMech(m:ReturnType<typeof createMech>,phase:number,speed:number,transform:number,aim:number|null,melee=-1,maxSpeed=8,shotCooldown=0,twin=false){
 const stride=strideRatio(speed,maxSpeed),run=gaitProfile(stride).run,fold=1-transform;
 const heading=aim===null?0:Math.atan2(Math.sin(aim),Math.cos(aim));
 const attack=melee>=0&&transform>.95,shoot=aim!==null&&!attack&&transform>.90;
 const pose=stancePose(phase,stride,run,fold),hipY=hipHeight(stride,phase,fold)+pose.hipYAdjustment;
 const aimed=aim!==null&&transform>.90;
 m.pelvis.position.set(pose.hipX,hipY,0);m.pelvis.rotation.set(0,(aimed?heading*(.86-.66*stride):0)+pose.hipYaw,pose.hipRoll);
 m.body.rotation.set(pose.chestPitch,aimed?heading-m.pelvis.rotation.y+pose.chestYaw*.55:pose.chestYaw,pose.chestRoll);
 m.head.rotation.set(pose.headPitch,aimed?heading*.035:pose.headYaw,-(pose.hipRoll+pose.chestRoll)*.7);
 for(let i=0;i<2;i++){
  const s=i===0?-1:1,g=legPose(phase,stride,hipY,s),swing=Math.sin(phase+i*Math.PI);
  m.legs[i].rotation.set(g.hip-fold*.58,s*.09*pose.idle,s*pose.legSpread);m.knees[i].rotation.x=g.knee+fold*.50;m.feet[i].rotation.set(g.ankle+fold*.08,0,-s*pose.legSpread-pose.hipRoll);
  const a=armPose(phase,stride,run,s,fold);
  m.arms[i].rotation.set(a.pitch,a.yaw,a.roll);m.elbows[i].rotation.set(a.elbow,0,0);m.hands[i].rotation.set(a.wrist,0,0);
  m.wings[i].rotation.set(fold*.65+run*.14,0,-s*(.40+fold*.58+run*.10));
  const jet=m.runJets[i];jet.visible=transform>.95&&run>.58;jet.scale.set(1,.45+run*.85+Math.cos(phase+i)*.10,1);
  const legJet=m.legJets[i],thrust=(run>.58&&transform>.95)?(.45+.55*run):0;legJet.visible=thrust>0;legJet.scale.set(.78,thrust*(.88+.12*Math.cos(phase+i)),.78);legJet.position.z=-.725-legJet.scale.y*.5;
 }
 m.gun.visible=shoot;m.stowedGun.visible=!shoot;m.blade.visible=attack;m.hilt.visible=!attack;m.extraBarrel.visible=twin;
 m.gun.position.set(0,0,0);
 if(shoot){
  const kick=recoilPose(shotCooldown);
  m.body.rotation.x=.035+.09*stride-kick*.065;m.body.rotation.y-=.13;
  m.head.rotation.y=.13;m.head.rotation.x=-.025;
  // Ace stance: primary rifle held forward, offhand stays free and outward.
  const arms=riflePose(stride,kick,phase);
  m.arms[1].rotation.set(arms.primary.pitch,arms.primary.yaw,arms.primary.roll);m.elbows[1].rotation.set(arms.primary.elbow,0,0);m.hands[1].rotation.set(-.08,0,0);
  m.arms[0].rotation.set(arms.offhand.pitch,arms.offhand.yaw,arms.offhand.roll);m.elbows[0].rotation.set(arms.offhand.elbow,0,0);m.hands[0].rotation.set(.06,0,0);
  m.gun.position.y=kick*.085;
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
 parent.getWorldQuaternion(parentInverse).invert();wrist.quaternion.copy(parentInverse.multiply(wristWorld));
 m.root.updateWorldMatrix(true,true);
}
export function rifleMuzzle(m:ReturnType<typeof createMech>,secondary=false){return (secondary?m.extraMuzzle:m.muzzle).getWorldPosition(new T.Vector3());}

