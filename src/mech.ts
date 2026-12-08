import * as T from 'three';
import {legPose,hipHeight,gaitProfile,strideRatio,LEG_UPPER,LEG_LOWER} from './gait';
import {stancePose,armPose,recoilPose,slashPose} from './stance';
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
function headRig(body:T.Group,team:T.Material,eye:T.Material){
 const neck=cylinder(body,.16,.34,steel,0,1.53,.01),head=pivot(body,0,1.75,.015);head.scale.set(.80,.96,.86);
 shell(head,[[-.25,.125,.21,-.025],[-.10,.225,.26,-.045],[.06,.292,.28,-.05],[.30,.365,.335,-.075],[.46,.315,.30,-.10],[.57,.18,.21,-.13]],ivory);
 // A swept fighter-pilot helmet, not a flat box or a copied Dragonar crown.
 shell(head,[[.23,.395,.355,.01],[.345,.375,.325,-.015],[.54,.205,.235,-.08]],team);
 visorPlate(head,[[-.335,.20],[-.27,.26],[.27,.26],[.335,.20],[.21,.09],[-.21,.09]],.025,glass,.345);
 for(const s of [-1,1]){
  visorPlate(head,[[s*.052,.181],[s*.265,.219],[s*.23,.143],[s*.052,.135]],.013,eye,.376);
  const cheek=shell(head,[[-.17,.035,.065,-.01],[-.03,.063,.095,.005],[.145,.085,.105,-.025]],ivory,s*.245,0,.19);cheek.rotation.z=-s*.12;
  const sensor=cylinder(head,.112,.075,steel,s*.365,.11,-.075);sensor.rotation.z=Math.PI/2;
  const ear=shell(head,[[.05,.09,.16,0],[.26,.10,.17,-.035],[.40,.07,.10,-.08]],team,s*.365,0,-.09);ear.rotation.z=s*.12;
  // Short rear-swept paired aerials instead of the signature long yellow V-fin.
  const antenna=shell(head,[[0,.065,.085,0],[.23,.047,.060,-.045],[.52,.016,.024,-.13]],ivory,s*.34,.31,-.19);antenna.rotation.x=-.40;antenna.rotation.z=-s*.32;const rootFin=b(head,.10,.15,.11,team,s*.36,.37,-.20);rootFin.rotation.z=-s*.32;
 }
 // Tapered faceplate, recessed jaw, no protruding muzzle or rounded cheeks.
 visorPlate(head,[[-.135,.08],[0,.12],[.135,.08],[.085,-.135],[0,-.21],[-.085,-.135]],.025,ivory,.28);
 visorPlate(head,[[-.07,.055],[.07,.055],[.05,-.095],[0,-.15],[-.05,-.095]],.016,steel,.328);
 visorPlate(head,[[-.067,-.105],[.067,-.105],[.046,-.155],[0,-.177],[-.046,-.155]],.014,dark,.329);b(head,.07,.09,.025,gold,0,.365,.32);
 // Small angular cheek intakes and central forehead sensor, no exposed animal-like snout.
 for(const s of [-1,1]){visorPlate(head,[[s*.16,.025],[s*.23,.045],[s*.205,-.035],[s*.157,-.055]],.012,glass,.306);}
 visorPlate(head,[[-.039,.41],[.039,.41],[.025,.32],[-.025,.32]],.014,eye,.35);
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
 const root=new T.Group(),pelvis=pivot(root,0,2.565,0),body=pivot(pelvis);
 shell(pelvis,[[-.22,.36,.33,0],[-.04,.53,.39,0],[.15,.46,.35,0]],dark);
 shell(pelvis,[[-.22,.24,.13,.34],[.07,.39,.17,.32],[.20,.29,.15,.29]],ivory);
 shell(body,[[.03,.40,.35,0],[.25,.49,.43,.03],[.42,.42,.38,.02]],dark);
 shell(body,[[.37,.45,.39,0],[.65,.73,.47,.035],[1.16,.70,.48,.015],[1.43,.40,.36,-.03]],ivory);
 shell(body,[[.69,.40,.10,.43],[.94,.66,.13,.435],[1.18,.59,.10,.42]],team);
 // Center avionics keel and paired intake apertures rather than a chest face.
 visorPlate(body,[[-.17,1.12],[.17,1.12],[.12,.78],[0,.66],[-.12,.78]],.09,steel,.51);
 for(const s of [-1,1]){const intake=b(body,.32,.13,.09,glass,s*.37,1.04,.55);intake.rotation.z=s*.20;const trim=b(body,.25,.055,.035,gold,s*.37,1.13,.59);trim.rotation.z=s*.20;}
 const head=headRig(body,team,eye);
 const legs:T.Group[]=[],knees:T.Group[]=[],feet:T.Group[]=[],arms:T.Group[]=[],elbows:T.Group[]=[],hands:T.Group[]=[],wings:T.Group[]=[],runJets:T.Mesh[]=[];
 const jetGeo=new T.ConeGeometry(.16,1.0,8),jetMat=new T.MeshBasicMaterial({color:enemy?0xffbe80:0xa0eaff,transparent:true,opacity:.73,depthWrite:false});
 for(const s of [-1,1]){
  const hip=pivot(pelvis,s*.40,0,0);legs.push(hip);
  cylinder(hip,.22,.30,steel,0,-.15,0).rotation.z=Math.PI/2;
  shell(hip,[[-.98,.23,.24,.01],[-.70,.27,.27,.02],[-.13,.29,.29,0]],ivory);
  shell(hip,[[-.84,.16,.10,.24],[-.25,.19,.11,.25]],team);
  const knee=pivot(hip,0,-LEG_UPPER,0);knees.push(knee);
  cylinder(knee,.22,.31,dark,0,.02,0).rotation.z=Math.PI/2;
  shell(knee,[[-1.08,.29,.28,-.01],[-.67,.33,.34,-.035],[-.17,.23,.25,.015]],ivory);
  shell(knee,[[-.91,.21,.10,.28],[-.43,.24,.11,.29],[.035,.17,.15,.22]],team);
  const shinFin=b(knee,.10,.48,.23,steel,s*.29,-.61,-.23);shinFin.rotation.z=-s*.10;
  const nozzle=cylinder(knee,.18,.23,steel,0,-.91,-.30);nozzle.rotation.x=Math.PI/2;
  b(knee,.25,.11,.07,eye,0,-.91,-.43);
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
 return {root,pelvis,body,head,legs,knees,feet,arms,elbows,hands,wings,gun,stowedGun,blade,hilt,runJets,muzzle,extraMuzzle,extraBarrel,supportGrip};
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
 }
 m.gun.visible=shoot;m.stowedGun.visible=!shoot;m.blade.visible=attack;m.hilt.visible=!attack;m.extraBarrel.visible=twin;
 m.gun.position.set(0,0,0);
 if(shoot){
  const kick=recoilPose(shotCooldown);
  m.body.rotation.x=.035+.09*stride-kick*.065;m.body.rotation.y+=.08;
  m.head.rotation.y=-.08;m.head.rotation.x=-.025;
  // Right arm holds rifle, left arm reaches actual support grip after aiming.
  m.arms[1].rotation.set(-.91-kick*.07,-.22,.06);m.elbows[1].rotation.set(-.57-kick*.15,0,0);m.hands[1].rotation.set(-.08,0,0);
  m.arms[0].rotation.set(-.76,.55,-.12);m.elbows[0].rotation.set(-.79,0,0);
  m.gun.position.y=kick*.085;
 }
 if(attack){
  const a=slashPose(melee);
  m.arms[1].rotation.set(a.pitch,a.yaw,a.roll);m.elbows[1].rotation.set(a.elbow,0,0);m.hands[1].rotation.set(-.14,0,0);
  m.body.rotation.y+=a.twist;m.body.rotation.x+=Math.sin(melee*Math.PI)*.15;m.pelvis.rotation.y+=a.twist*.22;
  m.arms[0].rotation.set(-.44-a.twist*.6,-a.twist*.42,-.26);m.elbows[0].rotation.x=-.62;
 }
}
// Align rifle with the actual target and solve support arm from its real grip.
// Rigid parts stay code generated. The gun is parented to the right hand.
const v0=new T.Vector3(),v1=new T.Vector3(),v2=new T.Vector3(),v3=new T.Vector3(),v4=new T.Vector3(),v5=new T.Vector3(),q0=new T.Quaternion(),q1=new T.Quaternion(),downAxis=new T.Vector3(0,-1,0);
export function aimRifle(m:ReturnType<typeof createMech>,target:T.Vector3){
 if(!m.gun.visible)return;
 m.root.updateWorldMatrix(true,true);
 const wrist=m.hands[1],parent=wrist.parent!;
 wrist.getWorldPosition(v0);parent.getWorldQuaternion(q0).invert();
 v1.copy(target).sub(v0).normalize().applyQuaternion(q0);
 wrist.quaternion.setFromUnitVectors(downAxis,v1);
 m.root.updateWorldMatrix(true,true);
 // Left elbow bends outward/down; solve a two-link arm in torso-local space.
 m.supportGrip.getWorldPosition(v0);m.body.worldToLocal(v0);
 const shoulder=m.arms[0],elbow=m.elbows[0];v1.copy(v0).sub(shoulder.position);
 const upper=elbow.position.length(),lower=.81;
 const dist=T.MathUtils.clamp(v1.length(),Math.abs(upper-lower)+.02,upper+lower-.025);v1.normalize();
 const along=(upper*upper-lower*lower+dist*dist)/(2*dist);
 v2.set(-.7,-1,.05).addScaledVector(v1,-v1.dot(v2));if(v2.lengthSq()<.001)v2.set(0,0,1);v2.normalize();
 v3.copy(v1).multiplyScalar(along).addScaledVector(v2,Math.sqrt(Math.max(0,upper*upper-along*along)));
 v4.copy(elbow.position).normalize();shoulder.quaternion.setFromUnitVectors(v4,v5.copy(v3).normalize());
 q1.copy(shoulder.quaternion).invert();v4.copy(v1).multiplyScalar(dist).sub(v3).normalize().applyQuaternion(q1);
 elbow.quaternion.setFromUnitVectors(downAxis,v4);
 m.hands[0].rotation.set(-.12,0,0);
 m.root.updateWorldMatrix(true,true);
}
export function rifleMuzzle(m:ReturnType<typeof createMech>,secondary=false){return (secondary?m.extraMuzzle:m.muzzle).getWorldPosition(new T.Vector3());}

