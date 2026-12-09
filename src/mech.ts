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
// Continuous contoured armor: closed cross-section loft, shared normals across the
// curved skin, separate cap normals, integrated color regions (no overlapping shards).
// Rows: height, half width, half depth, fore/aft center, optional lateral center.
function contour(parent:T.Group,rows:number[][],primary:T.Material,accent:T.Material=primary,paint:(x:number,z:number,y:number)=>boolean=()=>false,x=0,y=0,z=0){
 const n=16,vertices:number[]=[],base:number[]=[],stripe:number[]=[];
 const curve=(v:number)=>Math.sign(v)*Math.pow(Math.abs(v),.78);
 for(const [h,w,d,cz,cx=0] of rows)for(let i=0;i<n;i++){const a=i*2*Math.PI/n;vertices.push(cx+w*curve(Math.sin(a)),h,cz+d*curve(Math.cos(a)));}
 for(let r=0;r<rows.length-1;r++)for(let i=0;i<n;i++){const a=r*n+i,b=r*n+(i+1)%n,c=a+n,d=b+n,angle=(i+.5)*2*Math.PI/n;
  const dst=paint(Math.sin(angle),Math.cos(angle),(rows[r][0]+rows[r+1][0])*.5)?stripe:base;dst.push(a,b,c,b,d,c);}
 for(const end of [0,rows.length-1]){const start=vertices.length/3;for(let i=0;i<n;i++)vertices.push(...vertices.slice((end*n+i)*3,(end*n+i)*3+3));for(let i=1;i<n-1;i++)if(end===0)base.push(start,start+i+1,start+i);else base.push(start,start+i,start+i+1);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setIndex([...base,...stripe]);g.computeVertexNormals();
 g.addGroup(0,base.length,0);if(stripe.length)g.addGroup(base.length,stripe.length,1);
 const o=new T.Mesh(g,[primary,accent]);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;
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
 cylinder(body,.15,.28,steel,0,1.37,.01);
 const head=pivot(body,0,1.57,.015);head.scale.set(.80,.96,.86);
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
  const antenna=shell(head,[[0,.064,.073,0],[.28,.043,.05,-.055],[.71,.010,.017,-.18]],ivory,s*.32,.31,-.19);antenna.rotation.x=-.30;antenna.rotation.z=-s*.40;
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
 // Compact pelvis with actual hip-joint separation, articulated skirt plates.
 contour(pelvis,[[-.22,.30,.30,0],[-.04,.48,.36,0],[.16,.41,.32,0]],dark);
 contour(pelvis,[[-.31,.115,.09,.29],[-.17,.16,.12,.32],[.09,.21,.13,.30],[.18,.18,.10,.27]],ivory);
 for(const s of [-1,1]){
  const skirt=contour(pelvis,[[-.20,.13,.13,.01],[-.04,.19,.16,.01],[.18,.155,.12,-.03]],ivory,team,(x,z)=>s*x>.8,s*.39,-.015,.22);
  skirt.rotation.z=s*.13;
 }
 // Narrow abdominal column, distinct collar, and a single coherent thorax shell.
 contour(body,[[.03,.31,.29,0],[.18,.34,.32,.01],[.36,.32,.31,0],[.43,.35,.33,-.01]],innerFrame);
 contour(body,[[.085,.22,.09,.275],[.20,.28,.11,.285],[.36,.26,.09,.275]],ivory);
 contour(body,[[.36,.32,.30,-.025],[.49,.47,.37,0],[.76,.61,.41,.025],[1.05,.62,.39,.005],[1.22,.46,.31,-.045],[1.30,.29,.25,-.045]],ivory);
 contour(body,[[1.18,.24,.22,-.02],[1.30,.28,.25,-.035],[1.36,.19,.18,-.03]],innerFrame);
 // One unified chest inlay with two intentional intake apertures. Flat planes
 // remain clear at phone zoom; no stacks of intersecting triangular overlays.
 visorPlate(body,[[-.48,1.055],[-.28,1.13],[.28,1.13],[.48,1.055],[.43,.79],[.22,.62],[0,.58],[-.22,.62],[-.43,.79]],.036,dark,.408);
 for(const s of [-1,1]){
  const mirrored=(pts:number[][])=>{const q=pts.map(([x,y])=>[s*x,y]);return s<0?q.reverse():q;};
  visorPlate(body,mirrored([[.055,1.04],[.22,1.075],[.425,1.005],[.385,.815],[.12,.745],[.055,.82]]),.032,team,.442);
  visorPlate(body,mirrored([[.12,.975],[.385,.982],[.35,.87],[.13,.825]]),.018,glass,.473);
  visorPlate(body,mirrored([[.145,.949],[.354,.956],[.325,.91],[.153,.865]]),.015,gold,.489);
 }
 visorPlate(body,[[-.065,1.13],[.065,1.13],[.095,.84],[0,.72],[-.095,.84]],.029,ivory,.465);
 const head=headRig(body,team,eye);
 const legs:T.Group[]=[],knees:T.Group[]=[],feet:T.Group[]=[],arms:T.Group[]=[],elbows:T.Group[]=[],hands:T.Group[]=[],wings:T.Group[]=[],runJets:T.Mesh[]=[],legJets:T.Mesh[]=[];
 const jetGeo=new T.ConeGeometry(.16,1.0,8),jetMat=new T.MeshBasicMaterial({color:enemy?0xffbe80:0xa0eaff,transparent:true,opacity:.73,depthWrite:false});
 for(const s of [-1,1]){
  const hip=pivot(pelvis,s*.40,0,0);legs.push(hip);
  cylinder(hip,.22,.30,steel,0,-.15,0).rotation.z=Math.PI/2;
  // Fuller upper thigh, tapering to an exposed knee bearing. Color belongs
  // to the surface, not a rectangular plate floating over the armor.
  contour(hip,[[-1.29,.18,.205,.005],[-1.12,.22,.24,.015],[-.82,.31,.32,.035],[-.48,.36,.34,.025],[-.22,.31,.29,-.015],[-.12,.24,.23,-.02]],ivory,team,(x,z,y)=>s*x>.72&&z>.0&&y<-.24&&y> -1.13);
  contour(hip,[[-1.16,.12,.10,-.20],[-.72,.19,.14,-.26],[-.30,.14,.10,-.24]],steel);
  const knee=pivot(hip,0,-LEG_UPPER,0);knees.push(knee);
  cylinder(knee,.23,.32,dark,0,.02,0).rotation.z=Math.PI/2;
  // Calf grows outward behind the knee, then resolves into the ankle.
  // One continuous primary shell gives a strong mechanical-muscle silhouette.
  contour(knee,[[-1.39,.205,.245,-.005],[-1.18,.265,.30,-.025],[-.91,.37,.41,-.085,s*.04],[-.62,.41,.43,-.095,s*.055],[-.35,.32,.33,-.035,s*.025],[-.16,.22,.23,.02]],ivory,team,(x,z,y)=>y>-.94&&y<-.32&&s*x>.70&&z>-.55);
  contour(knee,[[-.29,.13,.09,.02],[-.13,.20,.15,.035],[.10,.235,.17,.025],[.26,.13,.085,-.02]],ivory,team,(x,z,y)=>z>.8&&y<-.10,0,-.015,.25);
  // Large aft propulsion pod with a recognizable dark nozzle throat.
  contour(knee,[[-1.28,.20,.19,-.025],[-.96,.28,.24,-.04],[-.58,.31,.28,.005],[-.32,.17,.15,.045]],dark,steel,(x,z)=>z<-.80,0,0,-.31);
  contour(knee,[[-1.20,.15,.13,0],[-.91,.24,.16,-.01],[-.56,.27,.17,-.015],[-.38,.13,.09,.03]],ivory,team,(x,z,y)=>s*x>.72&&y>-.96&&y<-.56,s*.245,0,-.31);
  const calfPort=pivot(knee,0,-1.12,-.64);calfPort.rotation.x=-Math.PI*.18;
  const nozzle=mesh(calfPort,new T.CylinderGeometry(.22,.18,.22,16,1,true),steel);nozzle.rotation.x=-Math.PI/2;
  const throat=mesh(calfPort,new T.CircleGeometry(.183,16),dark,0,0,-.116);throat.rotation.y=Math.PI;
  const inner=mesh(calfPort,new T.RingGeometry(.085,.143,16),eye,0,0,-.121);inner.rotation.y=Math.PI;
  const legJet=mesh(calfPort,jetGeo,jetMat,0,0,-.62);legJet.rotation.x=-Math.PI/2;legJet.castShadow=false;legJet.receiveShadow=false;legJet.visible=false;legJets.push(legJet);
  // Secondary attitude-control port on the outer ankle.
  const sidePort=cylinder(knee,.087,.12,steel,s*.26,-1.28,-.18);sidePort.rotation.z=Math.PI/2;
  const foot=pivot(knee,0,-LEG_LOWER,0);feet.push(foot);
  shell(foot,[[-.21,.29,.52,.15],[-.10,.31,.53,.15],[.02,.29,.49,.15],[.14,.19,.28,.04]],dark);
  contour(foot,[[-.09,.27,.40,.23],[.045,.26,.36,.22],[.17,.17,.22,.13]],ivory);
  b(foot,.17,.045,.06,team,0,-.035,.65);
  const shoulder=pivot(body,s*.76,1.05,-.015);arms.push(shoulder);
  cylinder(shoulder,.23,.31,steel,s*.035,-.03,0).rotation.z=Math.PI/2;
  // Large, swept, coherent shoulder armor with integrated outer color cap.
  // Taller in the outer shoulder and tapered toward the arm, no floating decals.
  const pauldron=contour(shoulder,[[-.30,.20,.26,.02,s*.045],[-.16,.33,.36,.005,s*.095],[.10,.37,.35,-.045,s*.115],[.30,.29,.29,-.085,s*.12],[.42,.15,.17,-.12,s*.15]],ivory,team,(x,z,y)=>s*x>.56&&y>-.17);
  pauldron.rotation.z=-s*.13;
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
  m.legs[i].rotation.set(g.hip-fold*.58,s*.09*pose.idle,s*pose.legSpread);m.knees[i].rotation.x=g.knee+fold*.50;m.feet[i].rotation.set(g.ankle+fold*.08,s*.10*pose.idle,-s*pose.legSpread-pose.hipRoll);
  const a=armPose(phase,stride,run,s,fold);
  m.arms[i].rotation.set(a.pitch,a.yaw,a.roll);m.elbows[i].rotation.set(a.elbow,0,0);// Natural fists: thumb forward, knuckles out, palms toward the thighs.
  m.hands[i].rotation.set(a.wrist,s*1.23*(1-fold),0);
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
   if(i===1)m.hands[i].rotation.y=blendAngle(m.hands[i].rotation.y,0,w);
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

