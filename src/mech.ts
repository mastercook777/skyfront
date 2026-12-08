import * as T from 'three';
import {legPose,hipHeight,gaitProfile,strideRatio,LEG_UPPER,LEG_LOWER} from './gait';
import {stancePose,armPose} from './stance';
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
  const cheek=shell(head,[[-.18,.043,.072,0],[-.035,.079,.11,.015],[.145,.096,.12,-.025]],ivory,s*.245,0,.19);cheek.rotation.z=-s*.12;
  const sensor=cylinder(head,.135,.10,steel,s*.375,.11,-.075);sensor.rotation.z=Math.PI/2;
  const ear=shell(head,[[.05,.09,.16,0],[.26,.10,.17,-.035],[.40,.07,.10,-.08]],team,s*.365,0,-.09);ear.rotation.z=s*.12;
  // Short rear-swept paired aerials instead of the signature long yellow V-fin.
  const antenna=shell(head,[[0,.065,.085,0],[.23,.047,.060,-.045],[.52,.016,.024,-.13]],ivory,s*.34,.31,-.19);antenna.rotation.x=-.40;antenna.rotation.z=-s*.32;const rootFin=b(head,.10,.15,.11,team,s*.36,.37,-.20);rootFin.rotation.z=-s*.32;
 }
 // Tapered faceplate, recessed jaw, no protruding muzzle or rounded cheeks.
 visorPlate(head,[[-.135,.08],[0,.12],[.135,.08],[.085,-.135],[0,-.21],[-.085,-.135]],.025,ivory,.28);
 visorPlate(head,[[-.07,.055],[.07,.055],[.05,-.095],[0,-.15],[-.05,-.095]],.016,steel,.328);
 b(head,.065,.045,.022,dark,0,-.145,.335);b(head,.07,.09,.025,gold,0,.365,.32);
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
 const gun=rifle(hands[1],team),stowedGun=rifle(body,team);stowedGun.position.set(.91,.70,-.68);stowedGun.rotation.z=-.22;
 const blade=pivot(hands[1],0,-.10,.13);b(blade,.18,.35,.18,steel);b(blade,.34,.08,.24,dark,0,-.24,0);
 const edge=shell(blade,[[-2.36,.015,.022,0],[-2.12,.10,.055,0],[-.29,.10,.055,0]],enemy?bladeOrange:bladeBlue);b(blade,.055,1.77,.07,ivory,0,-1.19,0);blade.visible=false;
 const hilt=b(body,.19,.58,.21,steel,-.75,.33,-.47);hilt.rotation.z=.35;
 gun.visible=false;
 return {root,pelvis,body,head,legs,knees,feet,arms,elbows,hands,wings,gun,stowedGun,blade,hilt,runJets};
}
export function poseMech(m:ReturnType<typeof createMech>,phase:number,speed:number,transform:number,aim:number|null,melee=-1,maxSpeed=8){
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
 m.gun.visible=shoot;m.stowedGun.visible=!shoot;m.blade.visible=attack;m.hilt.visible=!attack;
 if(shoot){
  m.arms[1].rotation.set(-.98,0,.14);m.elbows[1].rotation.x=-.55;m.hands[1].rotation.x=.02;
  m.arms[0].rotation.x=-.35;m.elbows[0].rotation.x=-.70;
 }
 if(attack){
  const t=melee,ease=(x:number)=>x*x*(3-2*x);
  const swing=t<.32?T.MathUtils.lerp(0,-1.0,ease(t/.32)):t<.55?T.MathUtils.lerp(-1.0,1.05,ease((t-.32)/.23)):T.MathUtils.lerp(1.05,0,ease((t-.55)/.45));
  m.arms[1].rotation.set(-.90-Math.sin(t*Math.PI)*.24,swing,.18);m.elbows[1].rotation.x=-.27+Math.sin(t*Math.PI)*.14;m.hands[1].rotation.x=-.10;
  m.body.rotation.y+=swing*.30;m.body.rotation.x+=Math.sin(t*Math.PI)*.18;m.arms[0].rotation.x=-.35-swing*.18;m.elbows[0].rotation.x=-.75;
 }
}
