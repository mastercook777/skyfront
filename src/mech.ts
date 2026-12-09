import * as T from 'three';
import {legPose,hipHeight,gaitProfile,strideRatio,LEG_UPPER,LEG_LOWER} from './gait';
import {stancePose,armPose,recoilPose,slashPose,riflePose,rifleBlend,blendAngle} from './stance';
import {Equipment,weaponMountWeights} from './equipment';
const mat=(color:number,metalness=.22,roughness=.55)=>new T.MeshStandardMaterial({color,metalness,roughness});
const blue=mat(0x205dab),orange=mat(0xb9603b),ivory=mat(0xe2e7e5),dark=mat(0x283640,.35),steel=mat(0x65727c,.5,.43),gold=mat(0xd6a658,.3),glass=mat(0x193745,.5,.23),red=mat(0xc9323d,.24,.48),rivalTrim=mat(0x81503b,.3,.53),panelShade=mat(0xaebdc5,.26,.52),innerFrame=mat(0x34434c,.44,.48);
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
function contour(parent:T.Group,rows:number[][],primary:T.Material,accent:T.Material=primary,paint:(x:number,z:number,y:number)=>boolean|number=()=>false,x=0,y=0,z=0,hard=false,detail:T.Material=accent){
 const curve=(v:number)=>Math.sign(v)*Math.pow(Math.abs(v),.78);
 const ring=hard?[[-.70,1],[.70,1],[1,.70],[1,-.70],[.70,-1],[-.70,-1],[-1,-.70],[-1,.70]]:Array.from({length:16},(_,i)=>[curve(Math.sin(i*Math.PI/8)),curve(Math.cos(i*Math.PI/8))]);
 const n=ring.length,vertices:number[]=[],groups:number[][]=[[],[],[]];
 for(const [h,w,d,cz,cx=0] of rows)for(const [rx,rz] of ring)vertices.push(cx+w*rx,h,cz+d*rz);
 for(let r=0;r<rows.length-1;r++)for(let i=0;i<n;i++){
  const a=r*n+i,b=r*n+(i+1)%n,c=a+n,d=b+n,[rx,rz]=ring[i],[nx,nz]=ring[(i+1)%n];
  const region=paint((rx+nx)*.5,(rz+nz)*.5,(rows[r][0]+rows[r+1][0])*.5);
  groups[region===2?2:region?1:0].push(a,b,c,b,d,c);
 }
 for(const end of [0,rows.length-1]){const start=vertices.length/3;for(let i=0;i<n;i++)vertices.push(...vertices.slice((end*n+i)*3,(end*n+i)*3+3));for(let i=1;i<n-1;i++)if(end===0)groups[0].push(start,start+i+1,start+i);else groups[0].push(start,start+i,start+i+1);}
 let g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setIndex(groups.flat());
 let offset=0;for(let i=0;i<groups.length;i++){if(groups[i].length)g.addGroup(offset,groups[i].length,i);offset+=groups[i].length;}
 if(hard){const flat=g.toNonIndexed();g.dispose();g=flat;}g.computeVertexNormals();
 const o=new T.Mesh(g,[primary,accent,detail]);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;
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
 // One watertight helmet shell; integrated crown color eliminates intersections with the ivory under-shell.
 contour(head,[[-.22,.17,.20,-.04],[-.08,.26,.27,-.05],[.16,.32,.30,-.065],[.24,.346,.32,-.025],[.39,.355,.34,-.025],[.54,.25,.26,-.055],[.61,.11,.15,-.09]],ivory,team,(x,z,y)=>y>.20,0,0,0,true);
 // Brow has a short central point, with separate angled planes above each sensor.
 for(const s of [-1,1]){
  const pt=(x:number,y:number,z:number)=>[s*x,y,z];
  // Only the swept brow projects from the continuous crown; no overlapping crown plates.
  // Independent recessed eye sockets: no continuous visor bridge.
  facet(head,[pt(.037,.17,.374),pt(.13,.226,.354),pt(.276,.265,.308),pt(.265,.147,.332),pt(.116,.103,.371),pt(.037,.118,.380)],dark);
  facet(head,[pt(.059,.153,.391),pt(.25,.226,.341),pt(.219,.156,.350),pt(.095,.125,.387)],eye);
  // Thin armored upper lip masks the socket top, creating an expressive brow.
  facet(head,[pt(0,.185,.427),pt(.085,.207,.410),pt(.283,.269,.335),pt(.302,.302,.35),pt(.10,.285,.402),pt(0,.32,.411)],team);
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
 facet(head,[[-.035,.46,.345],[.035,.46,.345],[.025,.402,.365],[-.025,.402,.365]],gold);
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
 const team=enemy?orange:blue,eye=enemy?orangeEye:blueEye,signal=enemy?rivalTrim:red;
 const root=new T.Group(),pelvis=pivot(root,0,LEG_UPPER+LEG_LOWER+ .185,0),body=pivot(pelvis);
 // Compact pelvis with actual hip-joint separation, articulated skirt plates.
 contour(pelvis,[[-.22,.30,.30,0],[-.04,.48,.36,0],[.16,.41,.32,0]],dark);
 contour(pelvis,[[-.25,.115,.09,.29],[-.13,.16,.12,.32],[.09,.21,.13,.30],[.18,.18,.10,.27]],ivory,signal,(x,z,y)=>z>.7&&y>.05,0,0,0,true);
 for(const s of [-1,1]){
  const skirt=contour(pelvis,[[-.20,.13,.13,.01],[-.04,.19,.16,.01],[.18,.155,.12,-.03]],ivory,team,(x,z)=>s*x>.8,s*.39,-.015,.22);
  skirt.rotation.z=s*.13;
 }
 // Narrow abdominal column, distinct collar, and a single coherent thorax shell.
 contour(body,[[.03,.31,.29,0],[.18,.34,.32,.01],[.36,.32,.31,0],[.43,.35,.33,-.01]],innerFrame);
 contour(body,[[.085,.22,.09,.275],[.20,.28,.11,.285],[.36,.26,.09,.275]],ivory);
 // Broad planar chest with chamfered shoulders and distinct collar, rather than a rounded barrel.
 contour(body,[[.36,.32,.30,-.025],[.50,.48,.365,0],[.76,.60,.405,.018],[1.10,.62,.39,.005],[1.23,.52,.31,-.025],[1.30,.30,.25,-.045]],ivory,team,(x,z,y)=>y>1.10&&z>.4&&Math.abs(x)>.5,0,0,0,true);
 contour(body,[[1.18,.24,.22,-.02],[1.30,.28,.25,-.035],[1.36,.19,.18,-.03]],innerFrame,innerFrame,()=>false,0,0,0,true);
 // One unified chest inlay with two intentional intake apertures. Flat planes
 // remain clear at phone zoom; no stacks of intersecting triangular overlays.
 visorPlate(body,[[-.50,1.055],[-.31,1.13],[.31,1.13],[.50,1.055],[.43,.80],[.20,.65],[0,.625],[-.20,.65],[-.43,.80]],.036,team,.408);
 for(const s of [-1,1]){
  const mirrored=(pts:number[][])=>{const q=pts.map(([x,y])=>[s*x,y]);return s<0?q.reverse():q;};
  visorPlate(body,mirrored([[.065,1.02],[.22,1.065],[.425,1.005],[.385,.815],[.12,.765],[.065,.84]]),.032,dark,.442);
  visorPlate(body,mirrored([[.12,.975],[.385,.982],[.35,.87],[.13,.825]]),.018,glass,.473);
  visorPlate(body,mirrored([[.145,.949],[.354,.956],[.325,.91],[.153,.865]]),.015,gold,.489);
 }
 visorPlate(body,[[-.075,1.14],[.075,1.14],[.09,.90],[0,.855],[-.09,.90]],.028,signal,.465);
 visorPlate(body,[[-.055,.84],[.055,.84],[.075,.745],[0,.69],[-.075,.745]],.022,ivory,.465);
 // Stencilled original ace identifier, generated from tiny line segments on the chest inlay.
 const mark=(x:number,y:number,w:number,h:number)=>{const q=b(body,w,h,.006,ivory,x,y,.451);q.castShadow=false;};
 for(const yy of [.796,.752])mark(-.23,yy,.035,.008);for(const xx of [-.247,-.213])mark(xx,.774,.008,.046);mark(-.177,.774,.008,.05);mark(-.185,.794,.019,.008);
 const head=headRig(body,team,eye);
 const legs:T.Group[]=[],knees:T.Group[]=[],feet:T.Group[]=[],arms:T.Group[]=[],elbows:T.Group[]=[],hands:T.Group[]=[],wings:T.Group[]=[],runJets:T.Mesh[]=[],legJets:T.Mesh[]=[];
 const jetGeo=new T.ConeGeometry(.16,1.0,8),jetMat=new T.MeshBasicMaterial({color:enemy?0xffbe80:0xa0eaff,transparent:true,opacity:.73,depthWrite:false});
 for(const s of [-1,1]){
  const hip=pivot(pelvis,s*.40,0,0);legs.push(hip);
  cylinder(hip,.22,.30,steel,0,-.15,0).rotation.z=Math.PI/2;
  // Fuller upper thigh, tapering to an exposed knee bearing. Color belongs
  // to the surface, not a rectangular plate floating over the armor.
  contour(hip,[[-.99,.17,.195,.005],[-.84,.215,.23,.015],[-.59,.265,.29,.03],[-.31,.29,.30,.02],[-.17,.265,.26,-.015],[-.095,.225,.22,-.02]],ivory,team,(x,z,y)=>s*x>.55&&z>.1&&y<-.17&&y>-.84,0,0,0,true);
  contour(hip,[[-.88,.12,.10,-.20],[-.55,.18,.13,-.25],[-.23,.14,.10,-.23]],steel);
  const knee=pivot(hip,0,-LEG_UPPER,0);knees.push(knee);
  cylinder(knee,.21,.37,dark,0,.02,0).rotation.z=Math.PI/2;
 const kneeHub=cylinder(knee,.103,.045,gold,s*.197,.02,0);kneeHub.rotation.z=Math.PI/2;
  // Calf grows outward behind the knee, then resolves into the ankle.
  // One continuous primary shell gives a strong mechanical-muscle silhouette.
  contour(knee,[[-1.71,.285,.32,.055,s*.025],[-1.55,.29,.34,.02,s*.035],[-1.23,.30,.37,-.045,s*.045],[-.84,.34,.40,-.065,s*.05],[-.53,.31,.34,-.025,s*.025],[-.43,.29,.30,-.015,s*.015],[-.18,.205,.22,.02]],ivory,team,(x,z,y)=>s*x>.55&&z>-.7?(y>-.53&&y<-.43?2:y<-.53&&y>-1.71?1:0):0,0,0,0,true,signal);
  contour(knee,[[-.38,.10,.075,.035],[-.20,.17,.13,.045],[.035,.215,.155,.03],[.19,.13,.08,-.025]],ivory,team,(x,z,y)=>z>.7&&y<-.17,0,-.015,.25,true);
 // Separate shaped shin guard, raised just above the main surface, with a taper toward the ankle.
 contour(knee,[[-1.67,.045,.035,.345],[-1.49,.145,.05,.35],[-1.05,.17,.06,.315],[-.68,.145,.055,.29],[-.51,.085,.025,.275]],ivory,team,(x,z,y)=>Math.abs(x)>.7&&y< -1.48,0,0,0,true);
 facet(knee,[[-.035,-1.22,.418],[.035,-1.22,.418],[.035,-1.48,.428],[-.035,-1.48,.428]],innerFrame);
 facet(knee,[[-.022,-1.25,.423],[.022,-1.25,.423],[.022,-1.34,.428],[-.022,-1.34,.428]],gold);
  // Large aft propulsion pod with a recognizable dark nozzle throat.
  contour(knee,[[-1.59,.20,.19,-.025],[-1.26,.28,.24,-.04],[-.74,.31,.28,.005],[-.40,.17,.15,.045]],dark,steel,(x,z)=>z<-.80,0,0,-.31);
  contour(knee,[[-1.51,.15,.13,0],[-1.19,.24,.16,-.01],[-.71,.27,.17,-.015],[-.49,.13,.09,.03]],ivory,team,(x,z,y)=>s*x>.55&&y>-1.22&&y<-.71,s*.245,0,-.31,true);
  const calfPort=pivot(knee,0,-1.43,-.64);calfPort.rotation.x=-Math.PI*.18;
  const nozzle=mesh(calfPort,new T.CylinderGeometry(.22,.18,.22,16,1,true),steel);nozzle.rotation.x=-Math.PI/2;
  const throat=mesh(calfPort,new T.CircleGeometry(.183,16),dark,0,0,-.116);throat.rotation.y=Math.PI;
  const inner=mesh(calfPort,new T.RingGeometry(.085,.143,16),eye,0,0,-.121);inner.rotation.y=Math.PI;
  const legJet=mesh(calfPort,jetGeo,jetMat,0,0,-.62);legJet.rotation.x=-Math.PI/2;legJet.castShadow=false;legJet.receiveShadow=false;legJet.visible=false;legJets.push(legJet);
  // Secondary attitude-control port on the outer ankle.
  const sidePort=cylinder(knee,.087,.12,steel,s*.26,-1.59,-.18);sidePort.rotation.z=Math.PI/2;
  const foot=pivot(knee,0,-LEG_LOWER,0);feet.push(foot);
 contour(foot,[[.12,.24,.26,.095],[.25,.285,.255,.105],[.36,.20,.16,.055]],ivory,team,(x,z,y)=>z>.7&&y<.25,0,0,0,true);
  shell(foot,[[-.21,.29,.55,.18],[-.10,.31,.56,.18],[.02,.29,.52,.18],[.14,.19,.28,.04]],team);
 shell(foot,[[-.22,.29,.55,.18],[-.15,.31,.56,.18]],dark);
  contour(foot,[[-.09,.27,.40,.23],[.045,.26,.36,.22],[.17,.17,.22,.13]],ivory);
  b(foot,.17,.045,.06,team,0,-.035,.65);
  const shoulder=pivot(body,s*.76,1.05,-.015);arms.push(shoulder);
  cylinder(shoulder,.23,.31,steel,s*.035,-.03,0).rotation.z=Math.PI/2;
  // Large, swept, coherent shoulder armor with integrated outer color cap.
  // Taller in the outer shoulder and tapered toward the arm, no floating decals.
  const pauldron=contour(shoulder,[[-.29,.20,.25,.02,s*.045],[-.15,.33,.34,.005,s*.085],[-.07,.36,.35,-.01,s*.10],[.22,.37,.33,-.05,s*.12],[.34,.30,.26,-.09,s*.13],[.40,.24,.22,-.10,s*.14]],ivory,team,(x,z,y)=>s*x>.55?(y>-.15&&y<-.07?2:y>-.07?1:0):0,0,0,0,true,signal);
  pauldron.rotation.z=-s*.13;
  shell(shoulder,[[-.79,.19,.21,0],[-.29,.23,.24,0]],ivory,s*.09,0,0);
  const elbow=pivot(shoulder,s*.09,-.83,0);elbows.push(elbow);
  cylinder(elbow,.18,.27,steel,0,0,0).rotation.z=Math.PI/2;
  shell(elbow,[[-.76,.17,.19,.015],[-.57,.22,.24,.02],[-.34,.25,.25,.02],[-.12,.21,.22,0]],ivory);
  shell(elbow,[[-.54,.09,.26,0],[-.19,.12,.28,0]],team,s*.20,0,0);
 const cuff=contour(elbow,[[-.73,.185,.195,.01],[-.68,.195,.205,.01]],signal,signal,()=>false,0,0,0,true);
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
 // Named hardpoints: long rifle transverse below backpack, saber hilt on
 // left outer forearm (right hand draws); thigh mounts reserved for future pistols.
 const rifleHand=pivot(hands[1]),saberHand=pivot(hands[1],0,-.10,.13);
 const rifleRack=pivot(pelvis,-.52,-.06,-.79);rifleRack.rotation.set(0,Math.PI,-Math.PI/2);
 const saberRack=pivot(elbows[0],-.32,-.44,-.04);saberRack.rotation.z=-.05;
 b(pelvis,.58,.18,.25,dark,0,-.025,-.56);b(pelvis,.16,.15,.28,steel,.35,-.06,-.65);
 for(const y of [-.58,-.32])b(elbows[0],.14,.085,.22,steel,-.26,y,-.04);
 const thighMounts=legs.map((leg,i)=>pivot(leg,i===0?-.32:.32,-.32,-.03));
 const gun=rifle(root,team),muzzle=pivot(gun,0,-1.29,.23);
 const extraBarrel=b(gun,.16,.92,.18,steel,.25,-.79,.23),extraMuzzle=pivot(gun,.25,-1.29,.23);extraBarrel.visible=false;
 const blade=pivot(root);b(blade,.16,.39,.16,steel,0,-.025,0);b(blade,.19,.10,.19,dark,0,-.24,0);b(blade,.09,.06,.09,gold,0,.15,0);
 const beam=pivot(blade);shell(beam,[[-2.36,.015,.022,0],[-2.12,.10,.055,0],[-.29,.10,.055,0]],enemy?bladeOrange:bladeBlue);b(beam,.055,1.77,.07,ivory,0,-1.19,0);beam.visible=false;
 const m={root,pelvis,body,head,legs,knees,feet,arms,elbows,hands,wings,gun,blade,beam,rifleHand,saberHand,rifleRack,saberRack,thighMounts,runJets,legJets,muzzle,extraMuzzle,extraBarrel,aimBlend:0,aimYaw:0,equipment:new Equipment(),recoil:0};
 syncWeapons(m);return m;
}
// The same meshes travel between mounts; neither weapon is duplicated or hidden.
const mountA=new T.Vector3(),mountB=new T.Vector3(),rotA=new T.Quaternion(),rotB=new T.Quaternion(),rootInv=new T.Quaternion();
function moveMount(root:T.Group,obj:T.Group,stored:T.Group,held:T.Group,t:number){
 stored.getWorldPosition(mountA);held.getWorldPosition(mountB);root.worldToLocal(mountA);root.worldToLocal(mountB);
 stored.getWorldQuaternion(rotA);held.getWorldQuaternion(rotB);root.getWorldQuaternion(rootInv).invert();
 obj.position.copy(mountA.lerp(mountB,t));obj.quaternion.copy(rootInv.multiply(rotA.slerp(rotB,t)));
}
function syncWeapons(m:ReturnType<typeof createMech>){
 const w=weaponMountWeights(m.equipment);m.root.updateWorldMatrix(true,true);
 moveMount(m.root,m.gun,m.rifleRack,m.rifleHand,w.rifleHand);
 moveMount(m.root,m.blade,m.saberRack,m.saberHand,w.saberHand);
 m.gun.translateY(m.recoil*w.rifleHand);m.beam.visible=w.lit;
 m.root.updateWorldMatrix(true,true);
}

export function poseMech(m:ReturnType<typeof createMech>,phase:number,speed:number,transform:number,aim:number|null,melee=-1,maxSpeed=8,shotCooldown=0,twin=false,dt=1/60,equipment?:Equipment){
 if(equipment)m.equipment=equipment;else{if(transform<.90)m.equipment.reset();else if(melee>=0){m.equipment.held='saber';m.equipment.next=null;}else if(aim!==null){m.equipment.held='rifle';m.equipment.next=null;}}
 const stride=strideRatio(speed,maxSpeed),run=gaitProfile(stride).run,fold=1-transform;
 const heading=aim===null?0:Math.atan2(Math.sin(aim),Math.cos(aim));
 const attack=melee>=0&&transform>.95,wantsAim=aim!==null&&!attack&&transform>.90&&m.equipment.ready('rifle');
 m.aimBlend=rifleBlend(m.aimBlend,wantsAim,!attack&&transform>.90&&m.equipment.ready('rifle'),shotCooldown>=.235,dt);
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
  // Knuckles face forward/outward diagonally, not straight away from the body.
  m.hands[i].rotation.set(a.wrist,s*.40*(1-fold),0);
  m.wings[i].rotation.set(fold*.65+run*.14,0,-s*(.40+fold*.58+run*.10));
  // Ordinary ground locomotion is entirely leg-driven. Reserved hardware for a future explicit Booster action; never infer thrust from stick magnitude or run speed.
  m.runJets[i].visible=false;m.legJets[i].visible=false;
 }
 m.extraBarrel.visible=twin;m.recoil=0;
 // Low-ready rifle: stable carrying arm, loose offhand, independent leg gait.
 if(m.equipment.ready('rifle')){m.arms[1].rotation.set(-.36-.13*stride,.035,.19);m.elbows[1].rotation.set(-.53-.15*stride,0,0);m.hands[1].rotation.set(-.10,0,0);}
 // Saber guard remains after the last strike, an open one-handed forward/downward blade.
 if(m.equipment.ready('saber')&&!attack){m.arms[1].rotation.set(-.66-.18*stride,.18,.27);m.elbows[1].rotation.set(-.42,0,0);m.hands[1].rotation.set(-.10,0,0);m.arms[0].rotation.set(-.12-.15*stride,-.12,-.30);m.elbows[0].rotation.x=-.43;m.body.rotation.y-=.12;m.body.rotation.x+=.04;}
 if(m.equipment.next){const t=m.equipment.progress,stow=t<.5;const back=m.equipment.next==='saber'?stow:!stow;const envelope=Math.sin(Math.PI*(stow?t*2:(t-.5)*2));m.arms[1].rotation.set(back?.34+.22*envelope:-.65-.35*envelope,back?.32:-.68*envelope,.26+.16*envelope);m.elbows[1].rotation.x=-.70-.25*envelope;m.hands[1].rotation.set(0,0,0);m.arms[0].rotation.set(-.30-.35*envelope,.16,-.27);m.elbows[0].rotation.x=-.55;m.body.rotation.y+=(back?-.16:.15)*envelope;}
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
  m.recoil=kick*.075*w;
 }
 if(attack){
  const a=slashPose(melee);
  m.arms[1].rotation.set(a.pitch,a.yaw,a.roll);m.elbows[1].rotation.set(a.elbow,0,0);m.hands[1].rotation.set(-.14,0,0);
  m.body.rotation.y+=a.twist;m.body.rotation.x+=Math.sin(melee*Math.PI)*.15;m.pelvis.rotation.y+=a.twist*.22;
  m.arms[0].rotation.set(-.44-a.twist*.6,-a.twist*.42,-.26);m.elbows[0].rotation.x=-.62;
 }
 syncWeapons(m);
}
// Target-aligned right wrist with a stable roll; no left-hand support IK.
const wristPos=new T.Vector3(),forward=new T.Vector3(),right=new T.Vector3(),localY=new T.Vector3(),localZ=new T.Vector3(),worldUp=new T.Vector3(0,1,0),basis=new T.Matrix4(),wristWorld=new T.Quaternion(),parentInverse=new T.Quaternion();
export function aimRifle(m:ReturnType<typeof createMech>,target:T.Vector3){
 if(!m.equipment.ready('rifle')||m.aimBlend<=.065)return;
 m.root.updateWorldMatrix(true,true);
 const wrist=m.hands[1],parent=wrist.parent!;
 wrist.getWorldPosition(wristPos);forward.copy(target).sub(wristPos);
 if(forward.lengthSq()<.001)return;forward.normalize();
 right.crossVectors(worldUp,forward);if(right.lengthSq()<.001)right.set(1,0,0);else right.normalize();
 localY.copy(forward).negate();localZ.crossVectors(right,localY).normalize();
 basis.makeBasis(right,localY,localZ);wristWorld.setFromRotationMatrix(basis);
 parent.getWorldQuaternion(parentInverse).invert();wrist.quaternion.slerp(parentInverse.multiply(wristWorld),m.aimBlend>.75?1:m.aimBlend);
 syncWeapons(m);
}
export function rifleMuzzle(m:ReturnType<typeof createMech>,secondary=false){return (secondary?m.extraMuzzle:m.muzzle).getWorldPosition(new T.Vector3());}

