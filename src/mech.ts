import * as T from 'three';
import {militaryMaterial} from './render-style';
import {wingMarkings,wingUV,type WingPoint} from './wing-markings';
import {buildFlightMagazine,buildEngineNozzle} from './vehicle';
import {legPose,hipHeight,gaitProfile,strideRatio,LEG_UPPER,LEG_LOWER} from './gait';
import {fireSignatures,recoilAmount,type WeaponId} from './weapons';
import {stancePose,armPose,recoilPose,slashPose,saberGuardPose,riflePose,rifleCarryPose,rifleBlend,blendAngle,createArmedMotion,updateArmedMotion} from './stance';
import {Equipment,weaponMountWeights} from './equipment';
const mat=(color:number,metalness=.22,roughness=.55)=>militaryMaterial(color,metalness,roughness);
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
// Front-surface detail ribbons, batched by rigid armor part.
type ArmorStroke={points:readonly (readonly [number,number])[];width:number;color:number};
const armorDetailMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.73,metalness:.06,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,side:T.DoubleSide});
const armorLine=(points:ArmorStroke['points'],width=.012,color=0x8998a1):ArmorStroke=>({points,width,color});
function armorDetails(surface:T.Mesh,strokes:ArmorStroke[],name:string,side=1){
 const p=surface.geometry.attributes.position,idx=surface.geometry.index,verts:number[]=[],colors:number[]=[];
 const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),hit=new T.Vector3(),ray=new T.Ray();
 function depth(x:number,y:number){ray.origin.set(x,y,side*4);ray.direction.set(0,0,-side);let z:number|undefined;for(let i=0;i<(idx?.count??p.count);i+=3){a.fromBufferAttribute(p,idx?idx.getX(i):i);b.fromBufferAttribute(p,idx?idx.getX(i+1):i+1);c.fromBufferAttribute(p,idx?idx.getX(i+2):i+2);if(ray.intersectTriangle(a,b,c,false,hit)&&(z===undefined||hit.z*side>z*side))z=hit.z;}return z===undefined?undefined:z+side*.005;}
 for(const line of strokes){const color=new T.Color(line.color);for(let i=1;i<line.points.length;i++){const [x0,y0]=line.points[i-1],[x1,y1]=line.points[i],dx=x1-x0,dy=y1-y0,len=Math.hypot(dx,dy);if(len<1e-5)continue;const nx=-dy/len*line.width/2,ny=dx/len*line.width/2,n=Math.max(1,Math.ceil(len/.075));for(let j=0;j<n;j++){const t=j/n,u=(j+1)/n,q=[[x0+dx*t+nx,y0+dy*t+ny],[x0+dx*t-nx,y0+dy*t-ny],[x0+dx*u+nx,y0+dy*u+ny],[x0+dx*u-nx,y0+dy*u-ny]].map(([x,y])=>[x,y,depth(x,y)] as const);if(q.some(v=>v[2]===undefined))continue;for(const k of [0,1,2,2,1,3]){verts.push(q[k][0],q[k][1],q[k][2]!);colors.push(color.r,color.g,color.b);}}}}
 if(!verts.length)return;const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();const o=new T.Mesh(g,armorDetailMat);o.name=name;o.castShadow=false;o.receiveShadow=true;surface.add(o);
}
function serialStrokes(text:string,x:number,y:number,color:number){
 const segments=[[[0,.10],[.075,.10]],[[.075,.10],[.075,.05]],[[.075,.05],[.075,0]],[[0,0],[.075,0]],[[0,.05],[0,0]],[[0,.10],[0,.05]],[[0,.05],[.075,.05]]] as const;
 const digits:Record<string,number[]>={'0':[0,1,2,3,4,5],'7':[0,1,2],'2':[0,1,6,4,3]};
 return [...text].flatMap((ch,i)=>(digits[ch]??[]).map(j=>armorLine(segments[j].map(([a,b])=>[x+i*.104+a,y+b] as const),.019,color)));
}
function headRig(body:T.Group,team:T.Material,eye:T.Material){
 cylinder(body,.15,.28,steel,0,1.37,.01);
 const head=pivot(body,0,1.57,.015);head.scale.set(.75,.93,.82);
 // Dark neck/inner frame, continuous ivory shell and swept team-color crown.
 // One watertight helmet shell; integrated crown color eliminates intersections with the ivory under-shell.
 const helmet=contour(head,[[-.22,.17,.20,-.04],[-.08,.26,.27,-.05],[.16,.32,.30,-.065],[.24,.346,.32,-.025],[.39,.355,.34,-.025],[.54,.25,.26,-.055],[.61,.11,.15,-.09]],ivory,team,(x,z,y)=>y>.20,0,0,0,true);
 armorDetails(helmet,[armorLine([[0,.39],[0,.54]],.095,0xe8eeef)],'helmet-crest-marking');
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
  const sensor=cylinder(head,.105,.07,team===orange?rivalTrim:red,s*.35,.11,-.09);sensor.rotation.z=Math.PI/2;
  const ear=shell(head,[[.045,.075,.14,0],[.26,.085,.15,-.04],[.40,.06,.085,-.08]],team,s*.345,0,-.105);ear.rotation.z=s*.12;
  const antenna=shell(head,[[0,.064,.073,0],[.28,.043,.05,-.055],[.71,.010,.017,-.18]],ivory,s*.32,.31,-.19);antenna.rotation.x=-.30;antenna.rotation.z=-s*.40;antenna.name='vanguard-antenna-'+s;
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
const RIFLE_MUZZLE=-1.84,BORE_Z=.28,SABER_BASE=-.32,SABER_TIP=-2.68;
function rifle(parent:T.Group,team:T.Material,signal:T.Material){
 const g=pivot(parent);
 // Long aviation-derived beam rifle: armored receiver, grip, forward
 // heat shield, exposed inner barrel and a recessed muzzle brake.
 const grip=b(g,.13,.28,.18,dark,0,-.015,.065);grip.rotation.x=-.23;
 shell(g,[[.01,.14,.14,.01],[.27,.17,.16,.04],[.43,.105,.10,.05]],dark,0,0,BORE_Z);
 contour(g,[[-.96,.13,.15,0],[-.82,.19,.21,0],[-.40,.22,.25,-.025],[-.15,.21,.24,-.02],[.14,.17,.17,.01],[.24,.12,.12,.02]],team,ivory,(x,z,y)=>z>.65&&y<-.35,0,0,BORE_Z,true);
 shell(g,[[-1.44,.095,.105,0],[-1.29,.125,.13,.01],[-.89,.145,.16,.01]],ivory,0,0,BORE_Z);
 shell(g,[[-1.65,.074,.08,0],[-1.27,.086,.09,0]],steel,0,0,BORE_Z);
 mesh(g,new T.CylinderGeometry(.115,.13,.20,10,1,true),dark,0,-1.735,BORE_Z);
 const mouth=mesh(g,new T.CircleGeometry(.078,10),glass,0,-1.835,BORE_Z);mouth.rotation.x=Math.PI/2;
 const ring=mesh(g,new T.RingGeometry(.045,.073,10),team===orange?orangeEye:blueEye,0,-1.838,BORE_Z);ring.rotation.x=Math.PI/2;
 for(const s of [-1,1]){
  b(g,.025,.42,.12,dark,s*.205,-.44,BORE_Z+.025);
  for(let k=0;k<3;k++)b(g,.03,.047,.11,steel,s*.221,-.34-k*.115,BORE_Z+.025);
  const strip=b(g,.029,.10,.27,signal,s*.168,-.79,BORE_Z+.015);strip.rotation.x=.32;
 }
 shell(g,[[-.12,.075,.11,0],[.08,.09,.14,0],[.16,.055,.065,0]],dark,0,0,.54);
 b(g,.075,.055,.065,gold,0,-.13,.65);
 return g;
}
function makeSaber(parent:T.Group,team:T.Material,signal:T.Material,enemy:boolean){
 const blade=pivot(parent);
 contour(blade,[[-.25,.091,.095,0],[-.15,.11,.112,0],[.10,.104,.105,0],[.22,.084,.085,0]],steel,dark,(x,z,y)=>y>-.15&&y<.1,0,0,0,true);
 shell(blade,[[.16,.105,.105,0],[.25,.085,.085,0]],team);
 shell(blade,[[-.33,.105,.105,0],[-.25,.15,.15,0],[-.17,.125,.125,0]],team);
 b(blade,.075,.09,.018,signal,0,.055,.113);
 const emitter=mesh(blade,new T.RingGeometry(.047,.099,12),gold,0,-.337,0);emitter.rotation.x=Math.PI/2;
 const beam=pivot(blade);
 const coreMat=new T.MeshBasicMaterial({color:0xffffff}),edgeMat=new T.MeshBasicMaterial({color:enemy?0xffb36c:0x8bf5ff,transparent:true,opacity:.84,depthWrite:false,blending:T.AdditiveBlending});
 const glowMat=new T.MeshBasicMaterial({color:enemy?0xff8d42:0x43d9ff,transparent:true,opacity:.24,blending:T.AdditiveBlending,depthWrite:false});
 for(const [radius,material] of [[.048,coreMat],[.081,edgeMat],[.155,glowMat]] as const){
  const o=mesh(beam,new T.CylinderGeometry(radius*.18,radius,SABER_BASE-SABER_TIP,12,1),material,0,(SABER_BASE+SABER_TIP)/2,0);
  o.rotation.z=Math.PI;o.castShadow=false;o.receiveShadow=false;
 }
 beam.visible=false;return {blade,beam};
}
type BladeSample={base:T.Vector3;tip:T.Vector3;age:number};
function makeBladeTrail(root:T.Group,enemy:boolean){
 const geo=new T.BufferGeometry(),positions=new Float32Array(9*6*3),colors=new Float32Array(9*6*4);geo.setAttribute('position',new T.BufferAttribute(positions,3).setUsage(T.DynamicDrawUsage));geo.setAttribute('color',new T.BufferAttribute(colors,4).setUsage(T.DynamicDrawUsage));geo.setDrawRange(0,0);
 const material=new T.MeshBasicMaterial({color:0xffffff,vertexColors:true,transparent:true,opacity:.82,side:T.DoubleSide,depthWrite:false,toneMapped:false,blending:T.NormalBlending});
 const ribbon=new T.Mesh(geo,material);ribbon.frustumCulled=false;ribbon.visible=false;root.add(ribbon);return {ribbon,positions,colors,tint:new T.Color(enemy?0xffb86e:0x8deeff),samples:[] as BladeSample[]};
}
export function createMech(enemy=false){
 const team=enemy?orange:blue,eye=enemy?orangeEye:blueEye,signal=enemy?rivalTrim:red;
 const root=new T.Group(),pelvis=pivot(root,0,LEG_UPPER+LEG_LOWER+ .185,0),body=pivot(pelvis);
 // Compact pelvis with actual hip-joint separation, articulated skirt plates.
 contour(pelvis,[[-.22,.29,.29,0],[-.04,.45,.35,0],[.16,.39,.30,0]],dark);
 contour(pelvis,[[-.25,.115,.09,.29],[-.13,.16,.12,.32],[.09,.21,.13,.30],[.18,.18,.10,.27]],ivory,signal,(x,z,y)=>z>.7&&y>.05,0,0,0,true);
 for(const s of [-1,1]){
  const skirt=contour(pelvis,[[-.20,.13,.13,.01],[-.04,.19,.16,.01],[.18,.155,.12,-.03]],ivory,team,(x,z)=>s*x>.8,s*.39,-.015,.22);
  skirt.rotation.z=s*.13;
 }
 // Narrow abdominal column, distinct collar, and a single coherent thorax shell.
 contour(body,[[.03,.28,.29,0],[.18,.30,.30,.01],[.36,.29,.30,0],[.43,.34,.33,-.01]],innerFrame);
 contour(body,[[.085,.20,.09,.275],[.20,.25,.11,.285],[.36,.24,.09,.275]],ivory);
 // Broad planar chest with chamfered shoulders and distinct collar, rather than a rounded barrel.
 contour(body,[[.36,.32,.30,-.025],[.50,.49,.365,0],[.76,.63,.405,.018],[1.10,.66,.39,.005],[1.23,.57,.31,-.025],[1.30,.32,.25,-.045]],ivory,team,(x,z,y)=>y>1.10&&z>.4&&Math.abs(x)>.5,0,0,0,true);
 contour(body,[[1.18,.24,.22,-.02],[1.30,.28,.25,-.035],[1.36,.19,.18,-.03]],innerFrame,innerFrame,()=>false,0,0,0,true);
 // One unified chest inlay with two intentional intake apertures. Flat planes
 // remain clear at phone zoom; no stacks of intersecting triangular overlays.
 visorPlate(body,[[-.50,1.055],[-.31,1.13],[.31,1.13],[.50,1.055],[.43,.80],[.20,.65],[0,.625],[-.20,.65],[-.43,.80]],.036,team,.408);
 for(const s of [-1,1]){
  const mirrored=(pts:number[][])=>{const q=pts.map(([x,y])=>[s*x,y]);return s<0?q.reverse():q;};
  visorPlate(body,mirrored([[.065,1.02],[.22,1.065],[.425,1.005],[.385,.815],[.12,.765],[.065,.84]]),.032,dark,.442);
  visorPlate(body,mirrored([[.12,.975],[.385,.982],[.35,.87],[.13,.825]]),.018,glass,.473);
  visorPlate(body,mirrored([[.145,.949],[.354,.956],[.347,.930],[.149,.918]]),.015,gold,.489);
  visorPlate(body,mirrored([[.150,.889],[.337,.910],[.325,.889],[.153,.865]]),.015,gold,.489);
 }
 visorPlate(body,[[-.075,1.14],[.075,1.14],[.09,.90],[0,.855],[-.09,.90]],.028,signal,.465);
 visorPlate(body,[[-.055,.84],[.055,.84],[.075,.745],[0,.69],[-.075,.745]],.022,ivory,.465);
 // Stencilled original ace identifier, generated from tiny line segments on the chest inlay.
 const mark=(x:number,y:number,w:number,h:number)=>{const q=b(body,w,h,.006,ivory,x,y,.451);q.castShadow=false;};
 for(const yy of [.796,.752])mark(-.23,yy,.035,.008);for(const xx of [-.247,-.213])mark(xx,.774,.008,.046);mark(-.177,.774,.008,.05);mark(-.185,.794,.019,.008);
 const head=headRig(body,team,eye);
 const legs:T.Group[]=[],knees:T.Group[]=[],feet:T.Group[]=[],arms:T.Group[]=[],elbows:T.Group[]=[],hands:T.Group[]=[],wings:T.Group[]=[],runJets:T.Mesh[]=[],legJets:T.Mesh[]=[],missileRacks:T.Group[]=[],missileMounts:T.Group[]=[],mainEngines:T.Group[]=[];
 const jetGeo=new T.ConeGeometry(.16,1.0,8),jetMat=new T.MeshBasicMaterial({color:enemy?0xffbe80:0xa0eaff,transparent:true,opacity:.73,depthWrite:false});
 for(const s of [-1,1]){
  const hip=pivot(pelvis,s*.40,0,0);legs.push(hip);
  cylinder(hip,.22,.30,steel,0,-.15,0).rotation.z=Math.PI/2;
  // Fuller upper thigh, tapering to an exposed knee bearing. Color belongs
  // to the surface, not a rectangular plate floating over the armor.
  const thighArmor=contour(hip,[[-.99,.17,.195,.005],[-.84,.215,.23,.015],[-.59,.265,.29,.03],[-.31,.29,.30,.02],[-.17,.265,.26,-.015],[-.095,.225,.22,-.02]],ivory,team,(x,z,y)=>s*x>.55&&z>.1&&y<-.17&&y>-.84,0,0,0,true);
  armorDetails(thighArmor,[armorLine([[-.13,-.28],[-.13,-.44],[-.09,-.50]]),armorLine([[.13,-.67],[.10,-.75],[-.08,-.75]])],'thigh-service-seams');
  contour(hip,[[-.88,.12,.10,-.20],[-.55,.18,.13,-.25],[-.23,.14,.10,-.23]],steel);
  const knee=pivot(hip,0,-LEG_UPPER,0);knees.push(knee);
  cylinder(knee,.21,.37,dark,0,.02,0).rotation.z=Math.PI/2;
 const kneeHub=cylinder(knee,.103,.045,gold,s*.197,.02,0);kneeHub.rotation.z=Math.PI/2;
  // Calf grows outward behind the knee, then resolves into the ankle.
  // One continuous primary shell gives a strong mechanical-muscle silhouette.
  contour(knee,[[-1.71,.285,.32,.055,s*.025],[-1.55,.29,.34,.02,s*.035],[-1.23,.30,.37,-.045,s*.045],[-.84,.34,.40,-.065,s*.05],[-.53,.31,.34,-.025,s*.025],[-.43,.29,.30,-.015,s*.015],[-.18,.205,.22,.02]],ivory,team,(x,z,y)=>s*x>.55&&z>-.7?(y>-.53&&y<-.43?2:y<-.53&&y>-1.71?1:0):0,0,0,0,true,signal);
  contour(knee,[[-.38,.10,.075,.035],[-.20,.17,.13,.045],[.035,.215,.155,.03],[.19,.13,.08,-.025]],ivory,team,(x,z,y)=>z>.7&&y<-.17,0,-.015,.25,true);
 // Separate shaped shin guard, raised just above the main surface, with a taper toward the ankle.
 const shinArmor=contour(knee,[[-1.67,.045,.035,.345],[-1.49,.145,.05,.35],[-1.05,.17,.06,.315],[-.68,.145,.055,.29],[-.51,.085,.025,.275]],ivory,team,(x,z,y)=>Math.abs(x)>.7&&y< -1.48,0,0,0,true);
 armorDetails(shinArmor,[armorLine([[0,-.76],[0,-1.04]],.017),armorLine([[-.105,-1.11],[-.105,-1.20]])],'shin-armor-seams');
 facet(knee,[[-.035,-1.22,.418],[.035,-1.22,.418],[.035,-1.48,.428],[-.035,-1.48,.428]],innerFrame);
 for(const y of [-1.27,-1.34,-1.41])facet(knee,[[-.024,y+.026,.434],[.024,y+.026,.434],[.024,y-.020,.434],[-.024,y-.020,.434]],gold);
  // Large aft propulsion pod with a recognizable dark nozzle throat.
  // The aircraft nacelle folds into the rear calf: white crown, blue side
  // panels, dark mechanical joints and the same circular exhaust hardware.
  const nacelle=contour(knee,[[-1.59,.20,.19,-.025],[-1.26,.28,.24,-.04],[-.74,.31,.28,.005],[-.40,.17,.15,.045]],ivory,team,(x,z,y)=>y< -1.26||Math.abs(x)>.55?1:0,0,0,-.31,true);nacelle.name='folded-engine-nacelle';
  armorDetails(nacelle,[armorLine([[-.14,-1.22],[.14,-1.22]],.017),armorLine([[-.13,-.94],[-.13,-.81],[.13,-.81],[.13,-.94]],.016),armorLine([[-.08,-.61],[.08,-.61]],.036,0xe5ad52)],'nacelle-service-markings',-1);
  contour(knee,[[-1.51,.15,.13,0],[-1.19,.24,.16,-.01],[-.71,.27,.17,-.015],[-.49,.13,.09,.03]],ivory,team,(x,z,y)=>s*x>.55&&y>-1.22&&y<-.71,s*.245,0,-.31,true);
  const calfPort=pivot(knee,0,-1.43,-.64);calfPort.rotation.x=-Math.PI*.18;
  const mainEngine=buildEngineNozzle(calfPort,0,enemy,true);mainEngine.scale.setScalar(.56);mainEngines.push(mainEngine);
  const legJet=mesh(calfPort,jetGeo,jetMat,0,0,-.62);legJet.rotation.x=-Math.PI/2;legJet.castShadow=false;legJet.receiveShadow=false;legJet.visible=false;legJets.push(legJet);
  // Secondary attitude-control port on the outer ankle.
  const sidePort=cylinder(knee,.087,.12,steel,s*.26,-1.59,-.18);sidePort.rotation.z=Math.PI/2;
  const foot=pivot(knee,0,-LEG_LOWER,0);feet.push(foot);
 contour(foot,[[.12,.24,.26,.095],[.25,.285,.255,.105],[.36,.20,.16,.055]],ivory,team,(x,z,y)=>z>.7&&y<.25,0,0,0,true);
  shell(foot,[[-.21,.29,.55,.18],[-.10,.31,.56,.18],[.02,.29,.52,.18],[.14,.19,.28,.04]],team);
 shell(foot,[[-.22,.29,.55,.18],[-.15,.31,.56,.18]],dark);
  contour(foot,[[-.09,.27,.40,.23],[.045,.26,.36,.22],[.17,.17,.22,.13]],ivory);
  b(foot,.17,.045,.06,team,0,-.035,.65);
  const shoulder=pivot(body,s*.82,1.08,-.015);arms.push(shoulder);
  cylinder(shoulder,.23,.31,steel,s*.035,-.03,0).rotation.z=Math.PI/2;
  // Large, swept, coherent shoulder armor with integrated outer color cap.
  // Taller in the outer shoulder and tapered toward the arm, no floating decals.
  const pauldron=contour(shoulder,[[-.29,.20,.25,.02,s*.045],[-.15,.33,.34,.005,s*.085],[-.07,.36,.35,-.01,s*.10],[.22,.37,.33,-.05,s*.12],[.34,.30,.26,-.09,s*.13],[.40,.24,.22,-.10,s*.14]],ivory,team,(x,z,y)=>s*x>.55?(y>-.15&&y<-.07?2:y>-.07?1:0):(!enemy&&s<0&&z>.8&&y>-.15&&y<.22?1:0),0,0,0,true,signal);
  pauldron.rotation.z=-s*.075;
  // Keep the accepted front pauldron/insignia. A compacted copy of the real
  // flight magazine sits above its rear shoulder, with its hatch facing up.
  const rack=pivot(shoulder,s*.14,.43,-.10);rack.name=s<0?'port-missile-magazine':'starboard-missile-magazine';rack.rotation.x=-.15;rack.scale.set(.52,.55,.39);missileRacks.push(rack);
  missileMounts.push(buildFlightMagazine(rack,enemy));
  if(s<0&&!enemy){const ink=0xe7eff2;armorDetails(pauldron,[armorLine([[-.10,.12],[-.10,-.055]],.033,ink),armorLine([[-.27,.12],[-.18,.055],[-.10,.018],[-.02,.055],[.07,.12]],.034,ink),armorLine([[-.27,.045],[-.18,-.015],[-.10,-.04],[-.02,-.015],[.07,.045]],.023,ink)],'shoulder-wing-insignia');}
  else armorDetails(pauldron,[...serialStrokes('072',s*.10-.125,.035,enemy?0x81503b:0x205dab),armorLine([[s*.10-.11,-.10],[s*.10+.09,-.10]])],'shoulder-serial-and-seam');
  shell(shoulder,[[-.79,.19,.21,0],[-.29,.23,.24,0]],ivory,s*.09,0,0);
  const elbow=pivot(shoulder,s*.09,-.83,0);elbows.push(elbow);
  cylinder(elbow,.18,.27,steel,0,0,0).rotation.z=Math.PI/2;
  const forearmArmor=shell(elbow,[[-.76,.17,.19,.015],[-.57,.22,.24,.02],[-.34,.25,.25,.02],[-.12,.21,.22,0]],ivory);
  armorDetails(forearmArmor,[armorLine([[-.12,-.25],[-.12,-.42],[-.08,-.46],[.10,-.46]],.013),armorLine([[-.06,-.62],[.06,-.62]],.028,0xd6a658)],'forearm-access-panel');
  shell(elbow,[[-.54,.09,.26,0],[-.19,.12,.28,0]],team,s*.20,0,0);
 const cuff=contour(elbow,[[-.73,.185,.195,.01],[-.68,.195,.205,.01]],signal,signal,()=>false,0,0,0,true);
  shell(elbow,[[-.64,.035,.13,0],[-.37,.068,.18,-.01],[-.18,.045,.11,0]],steel,s*.235,0,-.025);
  const wrist=pivot(elbow,0,-.81,0);hands.push(handRig(wrist,s));
  const wing=pivot(body,s*.64,1.16,-.76);wings.push(wing);
  // Flight wing stows span-down: broad skins remain white on both sides,
  // blue outboard edge and red tip follow the approved aircraft livery.
  const wingRows=[[-1.50,.12,.042,-.065,s*.28],[-1.30,.23,.057,-.05,s*.24],[-.70,.36,.085,-.025,s*.11],[-.12,.43,.105,0,0],[.30,.25,.085,.015,-s*.035]];
  const foldedWing=contour(wing,wingRows,ivory,team,(x,z,y)=>y<-1.30?2:s*x>.55?1:0,s*.20,0,0,true,signal);foldedWing.name='folded-flight-wing';
  armorDetails(foldedWing,[armorLine([[-s*.05,-1.15],[-s*.17,-.60],[-s*.15,-.28],[s*.05,.02]],.016)],'folded-wing-seam');
  // Flight dorsal face is visible from the mech's rear. Preserve the approved
  // folded silhouette and remap the SAME aircraft markings in span/chord space.
  const stowedPoint=([u,t]:WingPoint):WingPoint=>{
   const y=.26-1.55*u;let i=0;while(i<wingRows.length-2&&y>wingRows[i+1][0])i++;
   const [ya,wa,,,ca]=wingRows[i],[yb,wb,,,cb]=wingRows[i+1],q=(y-ya)/(yb-ya);
   const half=wa+(wb-wa)*q,center=ca+(cb-ca)*q;
   return [center+s*half*1.10*(t-.5),y];
  };
  const rearMarks=wingMarkings(enemy).map(mark=>armorLine(mark.points.map(([span,z])=>stowedPoint(wingUV(span,z))),mark.width*.72,mark.color));
  // Narrow hinge/aileron seam just inside the existing blue trailing edge.
  rearMarks.push(armorLine([.20,.42,.65,.87].map(u=>stowedPoint([u,.98])),.014,0x8c9aa4));
  // Small light insert on the red tip echoes the aircraft's navigation light.
  rearMarks.push(armorLine([[s*.24-.045,-1.38],[s*.24+.045,-1.38]],.032,0xf0f4f5));
  armorDetails(foldedWing,rearMarks,'folded-wing-flight-markings',-1);
  const hinge=cylinder(wing,.105,.18,steel,0,.11,.015);hinge.rotation.z=Math.PI/2;hinge.name='flight-wing-hinge';
  // Auxiliary attitude-control backpack, not a second pair of main engines.
  const engine=shell(body,[[-.05,.27,.29,0],[.34,.30,.32,0],[1.14,.25,.29,0]],dark,s*.46,.16,-.58);engine.name='auxiliary-propulsion-pack';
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
 const rifleRack=pivot(pelvis,-.76,-.10,-.89);rifleRack.rotation.set(0,Math.PI,-Math.PI/2);
 const saberRack=pivot(elbows[0],-.32,-.44,-.04);saberRack.rotation.z=-.05;
 b(pelvis,.58,.18,.25,dark,0,-.025,-.56);b(pelvis,.16,.15,.28,steel,.35,-.06,-.65);
 for(const y of [-.58,-.32])b(elbows[0],.14,.085,.22,steel,-.26,y,-.04);
 const thighMounts=legs.map((leg,i)=>pivot(leg,i===0?-.32:.32,-.32,-.03));
 const gun=rifle(root,team,signal),muzzle=pivot(gun,0,RIFLE_MUZZLE,BORE_Z);
 const extraBarrel=pivot(gun,.25,0,BORE_Z);shell(extraBarrel,[[-1.75,.085,.085,0],[-1.5,.075,.08,0],[-.70,.11,.12,0]],steel);shell(extraBarrel,[[-1.84,.115,.115,0],[-1.67,.115,.115,0]],dark);const extraMuzzle=pivot(extraBarrel,0,RIFLE_MUZZLE,0);extraBarrel.visible=false;
 const {blade,beam}=makeSaber(root,team,signal,enemy),bladeTrail=makeBladeTrail(root,enemy);
 const m={root,pelvis,body,head,legs,knees,feet,arms,elbows,hands,wings,gun,blade,beam,bladeTrail,rifleHand,saberHand,rifleRack,saberRack,thighMounts,runJets,legJets,missileRacks,missileMounts,mainEngines,muzzle,extraMuzzle,extraBarrel,aimBlend:0,aimYaw:0,equipment:new Equipment(),recoil:0,shotAge:Infinity,shotWeapon:'heavyAutocannon' as WeaponId,motion:createArmedMotion()};
 syncWeapons(m);return m;
}
// The same meshes travel between mounts; neither weapon is duplicated or hidden.
const mountA=new T.Vector3(),mountB=new T.Vector3(),rotA=new T.Quaternion(),rotB=new T.Quaternion(),rootInv=new T.Quaternion();
function moveMount(root:T.Group,obj:T.Group,stored:T.Group,held:T.Group,t:number){
 stored.getWorldPosition(mountA);held.getWorldPosition(mountB);root.worldToLocal(mountA);root.worldToLocal(mountB);
 stored.getWorldQuaternion(rotA);held.getWorldQuaternion(rotB);root.getWorldQuaternion(rootInv).invert();
 obj.position.copy(mountA.lerp(mountB,t));obj.quaternion.copy(rootInv.multiply(rotA.slerp(rotB,t)));
}
export function updateBladeTrail(m:ReturnType<typeof createMech>,progress:number,dt:number){
 const t=m.bladeTrail;
 if(!m.beam.visible){t.samples.length=0;t.ribbon.visible=false;return;}
 for(const s of t.samples)s.age+=dt;
 while(t.samples.length&&t.samples[0].age>.16)t.samples.shift();
 if(progress>=.205&&progress<=.48){const base=m.blade.localToWorld(new T.Vector3(0,SABER_BASE,0)),tip=m.blade.localToWorld(new T.Vector3(0,SABER_TIP,0));if(!t.samples.length||tip.distanceTo(t.samples[t.samples.length-1].tip)>.08){t.samples.push({base,tip,age:0});if(t.samples.length>10)t.samples.shift();}}
 let offset=0,co=0;const write=(s:BladeSample,tip:boolean)=>{const v=tip?s.tip:s.base,p=m.root.worldToLocal(v.clone());t.positions[offset++]=p.x;t.positions[offset++]=p.y;t.positions[offset++]=p.z;const fade=Math.max(0,1-s.age/.16);t.colors[co++]=tip?Math.min(1,t.tint.r+.30):t.tint.r;t.colors[co++]=tip?Math.min(1,t.tint.g+.18):t.tint.g;t.colors[co++]=tip?Math.min(1,t.tint.b+.18):t.tint.b;t.colors[co++]=fade*fade*(tip?.86:.18);};
 for(let i=1;i<t.samples.length;i++){const a=t.samples[i-1],b=t.samples[i];write(a,false);write(a,true);write(b,true);write(a,false);write(b,true);write(b,false);}
 t.ribbon.geometry.setDrawRange(0,offset/3);t.ribbon.geometry.attributes.position.needsUpdate=true;t.ribbon.geometry.attributes.color.needsUpdate=true;t.ribbon.visible=offset>0;
 t.ribbon.material.opacity=.82;
}
export function syncWeapons(m:ReturnType<typeof createMech>,w=weaponMountWeights(m.equipment)){
 m.root.updateWorldMatrix(true,true);
 moveMount(m.root,m.gun,m.rifleRack,m.rifleHand,w.rifleHand);
 moveMount(m.root,m.blade,m.saberRack,m.saberHand,w.saberHand);
 m.gun.translateY(m.recoil*w.rifleHand);m.beam.visible=w.lit;
 m.root.updateWorldMatrix(true,true);
}

const motionForward=new T.Vector3();
export function poseMech(m:ReturnType<typeof createMech>,phase:number,speed:number,transform:number,aim:number|null,melee=-1,maxSpeed=8,shotCooldown=0,twin=false,dt=1/60,equipment?:Equipment,fired?:WeaponId|null,locomotion?:(rig:ReturnType<typeof createMech>,phase:number,speed:number,form:number,max:number,dt:number)=>void){
 if(equipment)m.equipment=equipment;else{if(transform<.90)m.equipment.reset();else if(melee>=0){m.equipment.held='saber';m.equipment.next=null;}else if(aim!==null){m.equipment.held='rifle';m.equipment.next=null;}}
 if(transform<.90||!m.equipment.ready('rifle'))m.shotAge=Infinity;else if(fired){m.shotAge=0;m.shotWeapon=fired;}else m.shotAge+=Math.max(0,dt);
 const stride=strideRatio(speed,maxSpeed),run=gaitProfile(stride).run,fold=1-transform;
 m.root.getWorldDirection(motionForward);const inertia=locomotion&&dt===0?m.motion:updateArmedMotion(m.motion,stride,Math.atan2(motionForward.x,motionForward.z),dt,transform>.90);
 const heading=aim===null?0:Math.atan2(Math.sin(aim),Math.cos(aim));
 const attack=melee>=0&&transform>.95,wantsAim=aim!==null&&!attack&&transform>.90&&m.equipment.ready('rifle');
 m.aimBlend=rifleBlend(m.aimBlend,wantsAim,!attack&&transform>.90&&m.equipment.ready('rifle'),fired===undefined?shotCooldown>=.235:!!fired,dt);
 if(wantsAim)m.aimYaw=heading;else if(m.aimBlend===0)m.aimYaw=0;
 const shoot=m.aimBlend>.065;
 const pose=stancePose(phase,stride,run,fold),hipY=hipHeight(stride,phase,fold)+pose.hipYAdjustment;
 // Keep the sagittal IK nearly straight while compensating for the wider stance.
 // Reduce the pelvis height by the lateral projection loss only near grounded idle.
 const spreadDrop=(1-Math.cos(pose.legSpread))*(hipY-.22)*pose.idle*(1-fold);
 const aimWeight=attack?1:m.aimBlend,combatHeading=attack?heading:m.aimYaw;
 m.pelvis.position.set(pose.hipX,hipY-spreadDrop,0);m.pelvis.rotation.set(0,pose.hipYaw+combatHeading*(.62-.42*stride)*aimWeight,pose.hipRoll);
 const free=1-aimWeight;
 m.body.rotation.set(pose.chestPitch+.055*inertia.accel*free,blendAngle(pose.chestYaw,combatHeading-m.pelvis.rotation.y+pose.chestYaw*.55,aimWeight)-.085*inertia.turn*free,pose.chestRoll-.045*inertia.turn*free);
 m.head.rotation.set(pose.headPitch,blendAngle(pose.headYaw,combatHeading*.035,aimWeight),-(pose.hipRoll+pose.chestRoll)*.7);
 for(let i=0;i<2;i++){
  const s=i===0?-1:1,g=legPose(phase,stride,hipY,s),swing=Math.sin(phase+i*Math.PI);
  m.legs[i].rotation.set(g.hip-fold*.58,s*.09*pose.idle,s*pose.legSpread);m.knees[i].rotation.x=g.knee+fold*.50;m.feet[i].rotation.set(g.ankle+fold*.08,s*.10*pose.idle,-s*pose.legSpread-pose.hipRoll);
  const a=armPose(phase,stride,run,s,fold);
  m.arms[i].rotation.set(a.pitch,a.yaw,a.roll);m.elbows[i].rotation.set(a.elbow,0,0);// Natural fists: thumb forward, knuckles out, palms toward the thighs.
  // Knuckles face forward/outward diagonally, not straight away from the body.
  m.hands[i].rotation.set(a.wrist,s*.40*(1-fold),0);
  m.wings[i].rotation.set(.14*(1-fold)+fold*.65+run*.07,0,s*(.26+fold*.92-run*.06));
  // Ordinary ground locomotion is entirely leg-driven. Reserved hardware for a future explicit Booster action; never infer thrust from stick magnitude or run speed.
  m.runJets[i].visible=false;m.legJets[i].visible=false;
 }
 m.extraBarrel.visible=twin;m.recoil=0;
 // Low-ready rifle: stable carrying arm, loose offhand, independent leg gait.
 if(m.equipment.ready('rifle')){const carry=rifleCarryPose(phase,stride);m.arms[1].rotation.set(carry.pitch,carry.yaw,carry.roll);m.elbows[1].rotation.set(carry.elbow,0,0);m.hands[1].rotation.set(carry.wrist,0,0);
  // Heroic relaxed low-ready at rest, blended away before walking/aiming.
  const proud=pose.idle*(1-fold)*(1-m.aimBlend);
  m.arms[1].rotation.x+=.10*proud;m.arms[1].rotation.z+=.095*proud;m.elbows[1].rotation.x+=.12*proud;m.elbows[1].rotation.z-=.035*proud;
  // Both upper arms open with the stance, then the free forearm returns inward.
  m.arms[0].rotation.x+=.035*proud;m.arms[0].rotation.z-=.065*proud;
  m.elbows[0].rotation.x-=.16*proud;m.elbows[0].rotation.z+=.42*proud;}
 // Saber guard remains after the last strike, an open one-handed forward/downward blade.
 const saberPose=m.equipment.ready('saber')?(attack?slashPose(melee,stride,phase):saberGuardPose(stride,phase)):null;
 if(m.equipment.next){const t=m.equipment.progress,stow=t<.5;const back=m.equipment.next==='saber'?stow:!stow;const envelope=Math.sin(Math.PI*(stow?t*2:(t-.5)*2));m.arms[1].rotation.set(back?.34+.22*envelope:-.65-.35*envelope,back?.32:-.68*envelope,.26+.16*envelope);m.elbows[1].rotation.x=-.70-.25*envelope;m.hands[1].rotation.set(0,0,0);m.arms[0].rotation.set(-.30-.35*envelope,.16,-.27);m.elbows[0].rotation.x=-.55;m.body.rotation.y+=(back?-.16:.15)*envelope;}
 if(shoot){
  const signature=fireSignatures[fired===undefined?m.equipment.rangedWeapon:m.shotWeapon],kick=fired===undefined?recoilPose(shotCooldown):recoilAmount(signature,m.shotAge)/Math.max(.001,signature.kick);
  const w=m.aimBlend,mix=T.MathUtils.lerp;
  m.body.rotation.x=mix(m.body.rotation.x,.045+.12*stride-kick*signature.pitch+.035*inertia.accel,w);m.body.rotation.y-=.25*w;m.body.rotation.z-=.035*w;
  m.head.rotation.y=blendAngle(m.head.rotation.y,.25,w);m.head.rotation.x=mix(m.head.rotation.x,-.025,w);
  const arms=riflePose(stride,kick,phase);
  for(const [i,a] of [[1,arms.primary],[0,arms.offhand]] as const){
   const r=m.arms[i].rotation;r.set(blendAngle(r.x,a.pitch,w),blendAngle(r.y,a.yaw,w),blendAngle(r.z,a.roll,w));
   m.elbows[i].rotation.x=mix(m.elbows[i].rotation.x,a.elbow,w);
   m.hands[i].rotation.x=mix(m.hands[i].rotation.x,i===1?-.08:.06,w);
   if(i===1)m.hands[i].rotation.y=blendAngle(m.hands[i].rotation.y,0,w);
  }
  m.recoil=kick*signature.kick*w;
 }
 if(saberPose){
  const a=saberPose;
  m.arms[1].rotation.set(a.pitch,a.yaw,a.roll);m.elbows[1].rotation.set(a.elbow,0,0);
  m.body.rotation.y+=a.twist;m.body.rotation.x+=a.lean;m.pelvis.rotation.y+=a.hipTwist;m.pelvis.position.x+=a.hipShift*(1-.7*stride);
  m.arms[0].rotation.set(a.offPitch,blendAngle(-.12-a.twist*.20,armPose(phase,stride,run,-1).yaw,attack?0:stride),a.offRoll);m.elbows[0].rotation.x=a.offElbow;
  m.root.updateWorldMatrix(true,true);
  const direction=new T.Vector3(Math.sin((attack?heading:0)+a.bladeYaw),a.bladeY,Math.cos((attack?heading:0)+a.bladeYaw)).normalize();
  // Set the wrist itself so the hilt stays in the palm, not a disconnected blade.
  const wrist=m.hands[1],dir=direction.applyQuaternion(m.root.getWorldQuaternion(new T.Quaternion()));
  const local=dir.applyQuaternion(wrist.parent!.getWorldQuaternion(new T.Quaternion()).invert());
  // Preserve the authored neutral grip roll, then swing only the blade axis to its target.
  wrist.rotation.set(-.08,0,0);const neutralAxis=new T.Vector3(0,-1,0).applyQuaternion(wrist.quaternion);
  wrist.quaternion.premultiply(new T.Quaternion().setFromUnitVectors(neutralAxis,local));
 }
 if(!attack)locomotion?.(m,phase,speed,transform,maxSpeed,dt);
 syncWeapons(m);updateBladeTrail(m,attack?melee:-1,dt);
}
// Solve the actual barrel axis, including its offset above the grip. At close
// range also steer the forearm: wrist-only aim leaves a visibly broken wrist.
const aimOrigin=new T.Vector3(),aimDelta=new T.Vector3(),forward=new T.Vector3(),rootPos=new T.Vector3(),right=new T.Vector3(),localY=new T.Vector3(),localZ=new T.Vector3(),worldUp=new T.Vector3(0,1,0),basis=new T.Matrix4(),aimWorld=new T.Quaternion(),parentInverse=new T.Quaternion();
function barrelOrientation(m:ReturnType<typeof createMech>,origin:T.Vector3,target:T.Vector3,boreOffset:number){
 aimDelta.copy(target).sub(origin);
 const horizontal=Math.hypot(aimDelta.x,aimDelta.z),distance=aimDelta.length();
 if(horizontal<.0001){m.root.getWorldDirection(forward);forward.y=0;forward.normalize();}
 else forward.set(aimDelta.x/horizontal,0,aimDelta.z/horizontal);
 // The target lies on the ray offset by BORE_Z along the weapon's local +Z.
 const pitch=T.MathUtils.clamp(Math.atan2(aimDelta.y,horizontal)-Math.asin(T.MathUtils.clamp(boreOffset/Math.max(distance,.001),-.99,.99)),-Math.PI*.44,Math.PI*.44);
 forward.multiplyScalar(Math.cos(pitch));forward.y=Math.sin(pitch);
 right.crossVectors(worldUp,forward).normalize();localY.copy(forward).negate();localZ.crossVectors(right,localY).normalize();
 return aimWorld.setFromRotationMatrix(basis.makeBasis(right,localY,localZ));
}
export function aimRifle(m:ReturnType<typeof createMech>,target:T.Vector3){
 if(!m.equipment.ready('rifle')||m.aimBlend<=.065)return;
 m.root.updateWorldMatrix(true,true);
 const wrist=m.hands[1],parent=wrist.parent!,arm=m.arms[1],elbow=m.elbows[1];
 m.root.getWorldPosition(rootPos);
 const close=1-T.MathUtils.smoothstep(Math.hypot(target.x-rootPos.x,target.z-rootPos.z),5.5,8.5);
 const weight=close*m.aimBlend;
 if(weight>0){
  // Retract the upper arm rather than reaching past a nearby tank. The elbow
  // then points the forearm down the firing line; the hand remains neutral.
  arm.rotation.x=T.MathUtils.lerp(arm.rotation.x,-.30,weight);
  arm.rotation.z=T.MathUtils.lerp(arm.rotation.z,.27,weight);
  m.root.updateWorldMatrix(true,true);
  elbow.getWorldPosition(aimOrigin);
  const desired=barrelOrientation(m,aimOrigin,target,BORE_Z);
  elbow.parent!.getWorldQuaternion(parentInverse).invert();
  elbow.quaternion.slerp(parentInverse.multiply(desired),weight);
  m.root.updateWorldMatrix(true,true);
 }
 wrist.getWorldPosition(aimOrigin);
 if(aimOrigin.distanceToSquared(target)<.001)return;
 const desired=barrelOrientation(m,aimOrigin,target,BORE_Z*close);
 parent.getWorldQuaternion(parentInverse).invert();
 wrist.quaternion.slerp(parentInverse.multiply(desired),m.aimBlend>.75?1:m.aimBlend);
 syncWeapons(m);
}
export function rifleMuzzle(m:ReturnType<typeof createMech>,secondary=false){return (secondary?m.extraMuzzle:m.muzzle).getWorldPosition(new T.Vector3());}
