import * as T from 'three';
import {legPose,LEG_UPPER,LEG_LOWER} from './gait';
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
 const neck=cylinder(body,.19,.29,steel,0,1.49,.01),head=pivot(body,0,1.66,.03);
 shell(head,[[-.20,.30,.31,-.03],[.02,.41,.38,-.04],[.36,.38,.35,-.065],[.52,.24,.26,-.08]],ivory);
 // A swept fighter-pilot helmet, not a flat box or a copied Dragonar crown.
 shell(head,[[.23,.43,.36,.025],[.36,.40,.34,-.01],[.53,.24,.24,-.065]],team);
 visorPlate(head,[[-.35,.21],[-.27,.31],[.27,.31],[.35,.21],[.23,.055],[-.23,.055]],.045,glass,.326);
 for(const s of [-1,1]){
  visorPlate(head,[[s*.047,.205],[s*.282,.245],[s*.245,.125],[s*.047,.13]],.018,eye,.375);
  const cheek=shell(head,[[-.23,.075,.12,.03],[-.04,.13,.19,.05],[.14,.14,.18,.01]],ivory,s*.27,0,.205);cheek.rotation.z=-s*.12;
  const sensor=cylinder(head,.135,.10,steel,s*.41,.11,-.065);sensor.rotation.z=Math.PI/2;
  const ear=shell(head,[[.05,.09,.16,0],[.26,.10,.17,-.035],[.40,.07,.10,-.08]],team,s*.40,0,-.06);ear.rotation.z=s*.12;
  // Short rear-swept paired aerials instead of the signature long yellow V-fin.
  const antenna=b(head,.085,.52,.115,steel,s*.34,.52,-.17);antenna.rotation.x=-.37;antenna.rotation.z=-s*.32;
 }
 visorPlate(head,[[-.18,.05],[0,.10],[.18,.05],[.14,-.18],[0,-.26],[-.14,-.18]],.065,ivory,.335);
 b(head,.11,.13,.065,steel,0,-.17,.415);b(head,.095,.10,.035,gold,0,.365,.34);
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
 const root=new T.Group(),pelvis=pivot(root,0,1.98,0),body=pivot(pelvis);
 shell(pelvis,[[-.25,.40,.36,0],[-.04,.62,.43,0],[.15,.51,.38,0]],dark);
 shell(pelvis,[[-.22,.24,.13,.34],[.07,.39,.17,.32],[.20,.29,.15,.29]],ivory);
 shell(body,[[.03,.40,.35,0],[.25,.49,.43,.03],[.42,.42,.38,.02]],dark);
 shell(body,[[.37,.52,.42,0],[.66,.83,.55,.05],[1.20,.75,.54,.015],[1.40,.44,.40,-.03]],ivory);
 shell(body,[[.67,.47,.12,.48],[.90,.76,.15,.49],[1.18,.65,.12,.46]],team);
 // Center avionics keel and paired intake apertures rather than a chest face.
 visorPlate(body,[[-.17,1.12],[.17,1.12],[.12,.78],[0,.66],[-.12,.78]],.09,steel,.57);
 for(const s of [-1,1]){const intake=b(body,.32,.13,.09,glass,s*.43,1.04,.61);intake.rotation.z=s*.20;const trim=b(body,.25,.055,.035,gold,s*.43,1.13,.65);trim.rotation.z=s*.20;}
 const head=headRig(body,team,eye);
 const legs:T.Group[]=[],knees:T.Group[]=[],feet:T.Group[]=[],arms:T.Group[]=[],elbows:T.Group[]=[],hands:T.Group[]=[],wings:T.Group[]=[];
 for(const s of [-1,1]){
  const hip=pivot(pelvis,s*.45,0,0);legs.push(hip);
  cylinder(hip,.22,.30,steel,0,-.15,0).rotation.z=Math.PI/2;
  shell(hip,[[-.83,.25,.25,.01],[-.57,.30,.31,.02],[-.15,.32,.31,0]],ivory);
  shell(hip,[[-.69,.18,.12,.27],[-.23,.22,.14,.25]],team);
  const knee=pivot(hip,0,-LEG_UPPER,0);knees.push(knee);
  cylinder(knee,.22,.31,dark,0,.02,0).rotation.z=Math.PI/2;
  shell(knee,[[-.92,.34,.32,-.01],[-.57,.36,.38,-.03],[-.18,.27,.29,.015]],ivory);
  shell(knee,[[-.70,.25,.11,.32],[-.35,.27,.14,.30],[.04,.16,.16,.23]],team);
  const shinFin=b(knee,.10,.48,.23,steel,s*.33,-.49,-.25);shinFin.rotation.z=-s*.10;
  const nozzle=cylinder(knee,.18,.23,steel,0,-.75,-.32);nozzle.rotation.x=Math.PI/2;
  b(knee,.25,.11,.07,eye,0,-.75,-.45);
  const foot=pivot(knee,0,-LEG_LOWER,0);feet.push(foot);
  shell(foot,[[-.21,.35,.53,.14],[-.04,.34,.53,.14],[.13,.22,.32,.05]],dark);
  shell(foot,[[-.05,.31,.40,.23],[.08,.25,.32,.24]],ivory);
  const shoulder=pivot(body,s*.93,1.17,-.015);arms.push(shoulder);
  cylinder(shoulder,.23,.29,steel,s*.07,-.03,0).rotation.z=Math.PI/2;
  const pauldron=shell(shoulder,[[-.21,.34,.38,0],[.08,.43,.43,-.01],[.28,.31,.32,-.07]],team,s*.12,.07,0);pauldron.rotation.z=-s*.15;
  shell(shoulder,[[-.02,.29,.32,0],[.24,.29,.30,-.04]],ivory,s*.12,.13,0);
  shell(shoulder,[[-.64,.21,.23,0],[-.21,.24,.25,0]],dark,s*.09,0,0);
  const elbow=pivot(shoulder,s*.09,-.69,0);elbows.push(elbow);
  cylinder(elbow,.18,.27,steel,0,0,0).rotation.z=Math.PI/2;
  shell(elbow,[[-.65,.22,.23,.01],[-.31,.30,.31,.025],[-.06,.23,.25,0]],ivory);
  shell(elbow,[[-.54,.09,.26,0],[-.19,.12,.28,0]],team,s*.23,0,0);
  b(elbow,.085,.31,.15,steel,s*.34,-.33,-.04);
  const wrist=pivot(elbow,0,-.70,0);hands.push(handRig(wrist,s));
  const wing=pivot(body,s*.57,1.10,-.50);wings.push(wing);
  shell(wing,[[-.76,.19,.23,-.03],[-.06,.23,.40,-.09],[.47,.13,.24,-.13]],team,s*.19,0,0);
  b(wing,.12,.86,.40,ivory,s*.34,-.13,-.04);
  const engine=shell(body,[[-.05,.27,.29,0],[.34,.30,.32,0],[1.14,.25,.29,0]],dark,s*.46,.16,-.58);
  const exhaust=cylinder(body,.23,.16,steel,s*.46,.13,-.58);b(body,.26,.05,.26,eye,s*.46,.025,-.58);
 }
 // Weapons are held by a real wrist/hand; idle/close-combat rifle stows on backpack.
 const gun=rifle(hands[1],team),stowedGun=rifle(body,team);stowedGun.position.set(.91,.70,-.68);stowedGun.rotation.z=-.22;
 const blade=pivot(hands[1],0,-.10,.13);b(blade,.18,.35,.18,steel);b(blade,.34,.08,.24,dark,0,-.24,0);
 const edge=shell(blade,[[-2.36,.015,.022,0],[-2.12,.10,.055,0],[-.29,.10,.055,0]],enemy?bladeOrange:bladeBlue);b(blade,.055,1.77,.07,ivory,0,-1.19,0);blade.visible=false;
 const hilt=b(body,.19,.58,.21,steel,-.75,.33,-.47);hilt.rotation.z=.35;
 gun.visible=false;
 return {root,pelvis,body,head,legs,knees,feet,arms,elbows,hands,wings,gun,stowedGun,blade,hilt};
}
export function poseMech(m:ReturnType<typeof createMech>,phase:number,speed:number,transform:number,aim:number|null,melee=-1){
 const stride=T.MathUtils.smoothstep(speed,.2,7.5),fold=1-transform;
 const heading=aim===null?0:Math.atan2(Math.sin(aim),Math.cos(aim));
 const attack=melee>=0&&transform>.95,shoot=aim!==null&&!attack&&transform>.90;
 const hipY=1.94+.035*Math.cos(phase*2)*stride-.10*fold;
 m.pelvis.position.set(0,hipY,0);m.pelvis.rotation.y=heading*(.78-.48*stride);m.pelvis.rotation.z=Math.sin(phase)*.035*stride;
 m.body.rotation.set(.065+.15*stride+fold*.35,heading-m.pelvis.rotation.y+Math.sin(phase)*.055*stride,-Math.sin(phase)*.045*stride);
 m.head.rotation.set(-.055-.09*stride,heading*.05,-m.pelvis.rotation.z*.6);
 for(let i=0;i<2;i++){
  const s=i===0?-1:1,g=legPose(phase,stride,hipY,s),swing=Math.sin(phase+i*Math.PI);
  m.legs[i].rotation.set(g.hip-fold*.58,0,s*.065);m.knees[i].rotation.x=g.knee+fold*.50;m.feet[i].rotation.x=g.ankle+fold*.08;
  m.arms[i].rotation.set(-.18+swing*.25*stride,0,-s*(.13+fold*.55));m.elbows[i].rotation.set(-.40-.13*stride,0,0);m.hands[i].rotation.set(0,0,0);
  m.wings[i].rotation.set(fold*.65,0,-s*(.40+fold*.58));
 }
 m.gun.visible=shoot;m.stowedGun.visible=!shoot;m.blade.visible=attack;m.hilt.visible=!attack;
 if(shoot){
  m.arms[1].rotation.set(-.98,0,-.16);m.elbows[1].rotation.x=-.55;m.hands[1].rotation.x=.02;
  m.arms[0].rotation.x=-.35;m.elbows[0].rotation.x=-.70;
 }
 if(attack){
  const t=melee,ease=(x:number)=>x*x*(3-2*x);
  const swing=t<.32?T.MathUtils.lerp(0,-1.0,ease(t/.32)):t<.55?T.MathUtils.lerp(-1.0,1.05,ease((t-.32)/.23)):T.MathUtils.lerp(1.05,0,ease((t-.55)/.45));
  m.arms[1].rotation.set(-.90-Math.sin(t*Math.PI)*.24,swing,-.22);m.elbows[1].rotation.x=-.27+Math.sin(t*Math.PI)*.14;m.hands[1].rotation.x=-.10;
  m.body.rotation.y+=swing*.30;m.body.rotation.x+=Math.sin(t*Math.PI)*.18;m.arms[0].rotation.x=-.35-swing*.18;m.elbows[0].rotation.x=-.75;
 }
}
