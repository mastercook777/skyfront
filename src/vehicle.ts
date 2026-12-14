import * as T from 'three';
import {militaryMaterial} from './render-style';
import {mainWingSections,wingMarkings} from './wing-markings';
const mat=(color:number,metalness=.25,roughness=.48)=>militaryMaterial(color,metalness,roughness);
const ivory=mat(0xdde5e8),dark=mat(0x253440,.45),gun=mat(0x53616a,.65),glass=new T.MeshPhysicalMaterial({color:0x17334e,metalness:.08,roughness:.19,clearcoat:.85,clearcoatRoughness:.14,transparent:true,opacity:.80,depthWrite:false}),blue=mat(0x205dab),packBlue=mat(0x395b87,.32,.53),panelGrey=mat(0xaab9c4,.32,.54),red=mat(0xc9323d),rivalTrim=mat(0x81503b),orange=mat(0xc86b3f),trim=mat(0xe5ad52),recess=mat(0x101b23,.28,.81),glow=new T.MeshBasicMaterial({color:0x91e8ff}),hot=new T.MeshBasicMaterial({color:0xffd294}),exhaust=new T.MeshBasicMaterial({color:0x65cfff,transparent:true,opacity:.65,depthWrite:false}),exhaustRed=new T.MeshBasicMaterial({color:0xffab63,transparent:true,opacity:.65,depthWrite:false});
const plumeGeo=new T.ConeGeometry(.25,1.45,8);
function part(g:T.Group,geo:T.BufferGeometry,m:T.Material|T.Material[],x=0,y=0,z=0){const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;g.add(o);return o;}
function box(g:T.Group,w:number,h:number,d:number,m:T.Material,x=0,y=0,z=0){return part(g,new T.BoxGeometry(w,h,d),m,x,y,z);}
function pivot(g:T.Group,name:string,x=0,y=0,z=0){const p=new T.Group();p.name=name;p.position.set(x,y,z);g.add(p);return p;}
// Octagonal cross sections, aft to fore; continuous longitudinal panels with hard edges.
type Section=readonly [z:number,width:number,bottom:number,top:number];
function ring([z,w,b,t]:Section){const m=(b+t)*.5,h=(t-b)*.5;return [[-.68*w,b,z],[.68*w,b,z],[w,m-.45*h,z],[w,m+.45*h,z],[.68*w,t,z],[-.68*w,t,z],[-w,m+.45*h,z],[-w,m-.45*h,z]];}
function solid(rings:number[][][],flip=false,cap=true){
 const pos=rings.flat(2),idx:number[]=[],n=rings[0].length;
 for(let i=0;i<rings.length-1;i++)for(let j=0;j<n;j++){const a=i*n+j,b=i*n+(j+1)%n;idx.push(a,b,b+n,a,b+n,a+n);}
 if(cap){const end=(rings.length-1)*n;for(let j=1;j<n-1;j++)idx.push(0,j+1,j,end,end+j,end+j+1);}
 if(flip)for(let i=0;i<idx.length;i+=3){const a=idx[i+1];idx[i+1]=idx[i+2];idx[i+2]=a;}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setIndex(idx);const flat=geo.toNonIndexed();geo.dispose();flat.computeVertexNormals();return flat;
}
function loft(g:T.Group,sections:Section[],m:T.Material,accent?:T.Material,paint?:(segment:number,face:number)=>boolean,stripe:boolean|((segment:number)=>number)=false){const rings=sections.map((section,i)=>{const r=ring(section);if(stripe){const [z,w,,t]=section,k=typeof stripe==='function'?stripe(i):.16;r.splice(5,0,[k*w,t,z],[-k*w,t,z]);}return r;});const n=rings[0].length,geo=solid(rings);if(accent&&paint){const ids:number[][]=[[],[]];for(let i=0;i<sections.length-1;i++)for(let j=0;j<n;j++){const target=ids[paint(i,j)?1:0],start=(i*n+j)*6;for(let k=0;k<6;k++)target.push(start+k);}for(let k=(sections.length-1)*n*6;k<geo.attributes.position.count;k++)ids[0].push(k);geo.setIndex([...ids[0],...ids[1]]);geo.addGroup(0,ids[0].length,0);geo.addGroup(ids[0].length,ids[1].length,1);return part(g,geo,[m,accent]);}return part(g,geo,m);}
// Spanwise airfoil: leading edge, lower skin, trailing edge, upper skin.
// Same cross section used for swept wing, flap and tailplane.
type WingSection=readonly [span:number,front:number,rear:number,centerY:number,thickness:number];
function airfoil(g:T.Group,s:number,sections:readonly WingSection[],m:T.Material,accent?:T.Material,paint?:(segment:number,face:number)=>boolean){
 const rings=sections.map(([span,front,rear,y,h])=>{const x=s*span,c=front-rear;return [[x,y,front],[x,y-h*.40,front-c*.10],[x,y-h*.55,front-c*.40],[x,y-h*.22,rear+c*.12],[x,y,rear],[x,y+h*.22,rear+c*.12],[x,y+h*.55,front-c*.40],[x,y+h*.40,front-c*.10]];});
 const geo=solid(rings,s<0);
 if(accent&&paint){const ids:number[][]=[[],[]],n=rings[0].length;for(let i=0;i<rings.length-1;i++)for(let j=0;j<n;j++){const start=(i*n+j)*6,target=ids[paint(i,j)?1:0];for(let k=0;k<6;k++)target.push(start+k);}for(let k=(rings.length-1)*n*6;k<geo.attributes.position.count;k++)ids[0].push(k);geo.setIndex([...ids[0],...ids[1]]);geo.addGroup(0,ids[0].length,0);geo.addGroup(ids[0].length,ids[1].length,1);return part(g,geo,[m,accent]);}
 return part(g,geo,m);
}
function plate(g:T.Group,points:number[][],depth:number,m:T.Material,y:number){const s=new T.Shape();points.forEach(([x,z],i)=>i?s.lineTo(x,z):s.moveTo(x,z));s.closePath();const o=part(g,new T.ExtrudeGeometry(s,{depth,bevelEnabled:false,steps:1}),m,0,y,0);o.rotation.x=Math.PI/2;return o;}
// Recessed forward-facing intake with a structural rim and a dark inner throat.
// A separate lip rather than a painted black rectangle.
function intake(g:T.Group){
 const outer:Section=[1.11,.40,-.26,.31],inner:Section=[1.15,.29,-.16,.21],back:Section=[.85,.28,-.15,.20];
 part(g,solid([ring(back),ring(inner),ring(outer)],true,false),gun);
 loft(g,[[.83,.277,-.15,.20],[.85,.277,-.15,.20]],recess);
 // The rim bridges the lip to the nacelle; no front cap fills the aperture.
 part(g,solid([ring([.76,.44,-.30,.39]),ring(outer)],false,false),ivory);
}
// Surface-conforming markings: sample the existing shell triangles in local X/Z.
// Batch all strokes on each rigid panel into one vertex-colored mesh; no textures,
// no per-frame allocations, no floating flat decals across sloped armor.
type Stroke={points:readonly (readonly [number,number])[];width:number;color:number};
const detailMaterial=new T.MeshStandardMaterial({vertexColors:true,roughness:.65,metalness:.08,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,side:T.DoubleSide});
function surfaceDetails(surface:T.Mesh,strokes:Stroke[],side=1,name='surface-markings'){
 const geo=surface.geometry,pos=geo.attributes.position,index=geo.index,verts:number[]=[],colors:number[]=[];
 const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),ray=new T.Ray(),hit=new T.Vector3();
 const height=(x:number,z:number)=>{ray.origin.set(x,side*4,z);ray.direction.set(0,-side,0);let best:number|undefined;for(let i=0;i<(index?.count??pos.count);i+=3){a.fromBufferAttribute(pos,index?index.getX(i):i);b.fromBufferAttribute(pos,index?index.getX(i+1):i+1);c.fromBufferAttribute(pos,index?index.getX(i+2):i+2);if(ray.intersectTriangle(a,b,c,false,hit)&&(best===undefined||hit.y*side>best*side))best=hit.y;}return best===undefined?undefined:best+side*.006;};
 for(const stroke of strokes){const col=new T.Color(stroke.color);for(let i=1;i<stroke.points.length;i++){const [x0,z0]=stroke.points[i-1],[x1,z1]=stroke.points[i],dx=x1-x0,dz=z1-z0,len=Math.hypot(dx,dz);if(len<1e-5)continue;const nx=-dz/len*stroke.width/2,nz=dx/len*stroke.width/2,count=Math.max(1,Math.ceil(len/.10));for(let j=0;j<count;j++){const q0=j/count,q1=(j+1)/count,points=[[x0+dx*q0+nx,z0+dz*q0+nz],[x0+dx*q0-nx,z0+dz*q0-nz],[x0+dx*q1+nx,z0+dz*q1+nz],[x0+dx*q1-nx,z0+dz*q1-nz]].map(([x,z])=>[x,height(x,z),z] as const);if(points.some(p=>p[1]===undefined))continue;for(const k of [0,1,2,2,1,3]){const p=points[k];verts.push(p[0],p[1]!,p[2]);colors.push(col.r,col.g,col.b);}}}}
 if(!verts.length)return;
 const detail=new T.BufferGeometry();detail.setAttribute('position',new T.Float32BufferAttribute(verts,3));detail.setAttribute('color',new T.Float32BufferAttribute(colors,3));detail.computeVertexNormals();const mesh=new T.Mesh(detail,detailMaterial);mesh.name=name;mesh.castShadow=false;mesh.receiveShadow=true;surface.add(mesh);
}
const seam=0x8c9aa4,blueSeam=0x254576,whiteMark=0xf0f4f5,goldMark=0xe5ad52;
const stroke=(points:Stroke['points'],width:number,color=seam):Stroke=>({points,width,color});
// Same armored equipment subassembly in both forms. Parent supplies pose and
// folded packaging scale; keep the accepted flight geometry and livery intact.
export function buildFlightMagazine(rack:T.Group,enemy=false,r2=false){
 const team=enemy?orange:blue,signal=enemy?rivalTrim:red;
  const saddle=pivot(rack,'pack-mounting-saddle');
  loft(saddle,r2?[[-1.20,.18,-.12,-.055],[-.87,.37,-.17,-.015],[.58,.37,-.17,-.015],[1.17,.15,-.08,-.04]]:[[-1.03,.20,-.11,-.045],[-.78,.37,-.16,-.015],[.58,.36,-.15,-.015],[.94,.22,-.10,-.045]],gun);
  const packSkin=loft(rack,r2?[[-1.19,.18,-.06,.10],[-.91,.32,-.07,.23],[-.53,.39,-.06,.34],[-.29,.40,-.05,.40],[.38,.38,-.05,.40],[.71,.31,-.04,.32],[1.02,.22,-.03,.15],[1.19,.12,-.025,.065]]:[[-1.08,.22,-.045,.12],[-.79,.39,-.05,.31],[-.24,.40,-.05,.40],[.38,.38,-.05,.40],[.81,.29,-.04,.26],[1.06,.16,-.025,.10]],enemy?team:packBlue,ivory,(i,j)=>r2?(j===1||j===7||(i>=4&&j===4)):j===1||j===7||(i===0&&j===4));
  surfaceDetails(packSkin,r2?[stroke([[-.18,.80],[-.10,.98],[.10,.98],[.18,.80]],.024,blueSeam),stroke([[-.25,-.65],[-.30,-.44],[-.30,.45],[-.20,.72]],.025,0x182c43),stroke([[.25,-.65],[.30,-.44],[.30,.45],[.20,.72]],.025,0x182c43),stroke([[-.20,-.62],[-.08,-.66],[.08,-.66],[.20,-.62]],.057,0xf4ad40)]:[stroke([[-.20,.70],[-.12,.81],[.12,.81],[.20,.70]],.02,blueSeam),stroke([[-.16,-.69],[.16,-.69]],.045,goldMark)],1,'pack-service-panels');
  // Armored lid is a solid separate part with a visible dark perimeter and
  // clipped corners; not a painted stripe pretending to be a door.
  const hatch=pivot(rack,'armored-magazine-hatch',0,.405,.03);
  loft(hatch,[[-.44,.22,-.024,.014],[-.30,.255,-.022,.025],[.29,.25,-.023,.025],[.52,.176,-.108,-.028]],dark);
  const lid=loft(hatch,[[-.41,.19,.013,.030],[-.28,.22,.024,.047],[.26,.216,.024,.047],[.47,.151,-.071,-.025]],enemy?rivalTrim:signal,ivory,(i,j)=>!r2&&i===0&&j===4);
  surfaceDetails(lid,r2?[-.18,0,.18].map(z=>stroke([[-.09,z],[.09,z]],.060,0xf4ad40)):[stroke([[-.085,.03],[-.085,.20]],.062,whiteMark),stroke([[.045,.03],[.045,.20]],.062,whiteMark)],1,'hatch-identification');
  // Larger but still sparse recognition markings, a latch and hinge blocks.
  box(hatch,.115,.014,.12,trim,0,.054,-.13);
  for(const j of [-1,1])box(rack,.09,.055,.16,gun,j*.26,.37,-.47);
  const mount=pivot(rack,'enclosed-launch-port',0,.46,.34);return mount;

}
export function buildEngineNozzle(parent:T.Group,z:number,enemy=false,dormant=false){
 const group=pivot(parent,'main-engine-nozzle',0,0,z);
 const nozzle=part(group,new T.CylinderGeometry(.41,.35,.40,12,1,true),gun);nozzle.rotation.x=Math.PI/2;
 const rim=part(group,new T.TorusGeometry(.39,.043,4,12),gun,0,0,-.20);rim.name='engine-metal-rim';
 const core=part(group,new T.CylinderGeometry(.28,.28,.035,12),dormant?recess:enemy?hot:glow,0,0,-.07);core.rotation.x=Math.PI/2;core.name='engine-core';
 return group;
}
export type FlightRig={wings:T.Group[];fins:T.Group[];plumes:T.Mesh[];nose:T.Group;pods:T.Group[];foldedArms:T.Group[];fuselage:T.Group;canopy:T.Group;tailplanes:T.Group[];missileRacks:T.Group[];missileMounts:T.Group[];inspectionRadius:number};
export function createAircraft(enemy=false,style:'legacy'|'astra'|'astra-r2'='legacy'){
 // Candidate airframe changes only the authored skin; all approved folding and hardpoint frames remain shared.
 const astra=!enemy&&style==='astra',r2=!enemy&&style==='astra-r2';
 const amberGlass=new T.MeshPhysicalMaterial({color:0x283d50,metalness:.10,roughness:.17,clearcoat:.95,clearcoatRoughness:.11,transparent:true,opacity:.83,depthWrite:false});
 const goldFlight=0xe9a13b;
 const wingR2:readonly WingSection[]=[[0,.78,-1.43,.07,.24],[.58,.47,-1.64,.035,.19],[1.43,-.42,-1.91,-.005,.10],[2.30,-1.15,-2.10,-.055,.045]];
 const g=new T.Group(),team=enemy?orange:blue,signal=enemy?rivalTrim:red,light=enemy?hot:glow,wings:T.Group[]=[],fins:T.Group[]=[],plumes:T.Mesh[]=[],pods:T.Group[]=[],foldedArms:T.Group[]=[],tailplanes:T.Group[]=[],missileRacks:T.Group[]=[],missileMounts:T.Group[]=[];
 g.name='vanguard-airframe';g.userData.airframeStyle=r2?'astra-r2':astra?'astra':'legacy';
 // Reference-informed original airframe: balanced length/span, narrow forward
 // fuselage, blended shoulders, two substantial propulsion bodies and swept wings.
 const fuselage=pivot(g,'central-fuselage');
 const dorsal=loft(fuselage,r2?[[-2.94,.34,-.24,.29],[-2.55,.52,-.34,.37],[-1.88,.72,-.39,.49],[-1.08,.83,-.40,.58],[-.28,.79,-.36,.53],[.46,.61,-.29,.43],[1.10,.48,-.24,.37],[1.40,.45,-.20,.33]]:astra?[[-2.94,.36,-.18,.20],[-2.48,.58,-.27,.31],[-1.45,.87,-.34,.48],[-.35,.90,-.35,.47],[.42,.67,-.29,.38],[1.08,.50,-.23,.32],[1.40,.45,-.20,.28]]:[[-2.94,.45,-.18,.20],[-2.48,.68,-.30,.33],[-1.45,.83,-.35,.48],[-.35,.94,-.36,.47],[.42,.74,-.32,.39],[1.08,.57,-.25,.33],[1.40,.47,-.20,.28]],ivory,team,(i,j)=>r2?(j===0||j===1||j===8||j===9||(j===5&&i>=1&&i<=5)):astra?(j===5&&i<=5)||((i===1||i===2)&&j===4|| (i===1||i===2)&&j===6):enemy?i>=1&&i<=4&&j>=4&&j<=6:i>=1&&i<=3&&j===5,i=>(r2?[.09,.12,.18,.23,.20,.15,.11,.09]:astra?[.16,.32,.55,.52,.38,.19,.10]:[.12,.20,.43,.43,.20,.12,.10])[i]);
 surfaceDetails(dorsal,r2?[stroke([[-.23,1.13],[-.28,.46],[-.37,-.26],[-.43,-1.08],[-.35,-1.79]],.055,goldFlight),stroke([[.23,1.13],[.28,.46],[.37,-.26],[.43,-1.08],[.35,-1.79]],.055,goldFlight),stroke([[-.48,-1.68],[-.52,-1.34],[-.45,-1.14]],.025),stroke([[.48,-1.68],[.52,-1.34],[.45,-1.14]],.025),stroke([[-.13,-2.30],[.13,-2.30]],.045,blueSeam)]:[stroke([[-.49,-2.28],[-.50,-1.91],[-.36,-1.75]],.019),stroke([[.49,-2.28],[.50,-1.91],[.36,-1.75]],.019),stroke([[-.23,-1.25],[.23,-1.25]],.015,blueSeam),stroke([[-.17,-.97],[-.05,-.65]],.105,whiteMark),stroke([[.02,-.97],[.14,-.65]],.105,whiteMark),stroke([[-.13,-2.30],[.13,-2.30]],.055,enemy?0x81503b:0xc9323d),stroke([[-.11,.32],[.11,.32]],.045,enemy?0x81503b:0xc9323d)],1,'dorsal-panel-lines-and-insignia');
 const nose=pivot(g,'nose-and-cockpit',0,0,1.16);
 const forebody=loft(nose,r2?[[-.58,.52,-.25,.36],[-.20,.49,-.25,.38],[.25,.455,-.24,.40],[.72,.38,-.20,.36],[1.17,.295,-.155,.29],[1.60,.23,-.12,.22],[2.00,.156,-.08,.15],[2.34,.086,-.045,.075],[2.60,.028,-.016,.023]]:astra?[[-.58,.52,-.24,.34],[-.15,.49,-.25,.36],[.65,.415,-.21,.34],[1.32,.32,-.16,.25],[1.91,.205,-.105,.15],[2.30,.107,-.05,.065],[2.46,.035,-.025,.025]]:[[-.58,.52,-.24,.34],[-.15,.52,-.25,.36],[.65,.46,-.23,.34],[1.32,.37,-.19,.26],[1.91,.25,-.13,.17],[2.30,.145,-.075,.085],[2.46,.068,-.035,.040]],ivory,team,(i,j)=>r2?(j===0||j===1||j===7||((j===2||j===6)&&i<=4)):astra?(i<=2&&(j===3||j===5))||(i===5&&j>=2&&j<=6):i<=1&&(j===3||j===5));
 surfaceDetails(forebody,r2?[stroke([[-.31,-.23],[-.28,.25],[-.24,.72],[-.20,1.12],[-.15,1.60]],.054,goldFlight),stroke([[.31,-.23],[.28,.25],[.24,.72],[.20,1.12],[.15,1.60]],.054,goldFlight),stroke([[-.115,1.99],[.115,1.99]],.018),stroke([[-.07,2.24],[.07,2.24]],.028,goldFlight)]:[stroke([[-.19,1.68],[-.12,1.79],[-.12,2.06],[0,2.15],[.12,2.06],[.12,1.79],[.19,1.68]],.014),stroke([[-.21,1.85],[.21,1.85]],.017),stroke([[-.13,2.12],[.13,2.12]],.035,goldMark)],1,'nose-access-panels');
 // Compact canopy reaching forward: enough visible nose without a spear-like radome.
 const canopy=pivot(nose,'canopy');
 // A dark interior below a translucent smoked shell; no empty transparent hull.
 const cockpit=pivot(canopy,'cockpit-interior');
 loft(cockpit,r2?[[-.45,.18,.35,.39],[-.15,.26,.36,.43],[.34,.25,.35,.44],[.85,.20,.30,.37],[1.32,.12,.25,.29],[1.58,.055,.225,.25]]:[[-.40,.21,.34,.39],[-.13,.27,.36,.43],[.46,.27,.34,.42],[1.06,.20,.28,.36],[1.44,.14,.23,.31]],recess);
 box(cockpit,.19,astra||r2?.11:.15,.23,gun,0,astra||r2?.445:.47,.10);box(cockpit,r2?.18:.26,.075,.15,dark,0,r2?.34:.38,.94);
 const glazing=loft(canopy,r2?[[-.52,.21,.35,.39],[-.23,.31,.36,.53],[.15,.32,.35,.64],[.54,.285,.32,.60],[.94,.225,.29,.48],[1.28,.155,.245,.36],[1.60,.062,.22,.25]]:astra?[[-.44,.23,.34,.39],[-.16,.29,.35,.53],[.45,.305,.34,.64],[1.02,.245,.28,.52],[1.47,.15,.23,.36]]:[[-.44,.23,.34,.39],[-.16,.33,.35,.57],[.45,.345,.34,.69],[1.02,.28,.28,.56],[1.47,.17,.23,.36]],r2?amberGlass:glass);glazing.name='smoked-canopy-glass';glazing.castShadow=false;glazing.receiveShadow=false;
 // Keep only structural frame markings; glass highlights must follow lighting, not a fixed painted dash.
 surfaceDetails(glazing,r2?[stroke([[-.18,.02],[.18,.02]],.024,0x243744),stroke([[-.13,.84],[.13,.84]],.022,0x243744)]:[stroke([[-.18,.04],[.18,.04]],.026,0x243744),stroke([[-.15,.79],[.15,.79]],.022,0x243744)],1,'canopy-frame');
 loft(canopy,r2?[[-.57,.23,.35,.40],[-.44,.25,.35,.45]]:[[-.49,.25,.34,.40],[-.37,.27,.34,.46]],dark);
 loft(canopy,r2?[[1.53,.084,.22,.28],[1.65,.052,.21,.24]]:[[1.41,.19,.23,.38],[1.52,.15,.22,.32]],dark);
 for(const s of [-1,1]){
  // Fixed blended shoulder / strake between the central forebody and the engine.
  const shoulder=pivot(fuselage,s<0?'port-shoulder':'starboard-shoulder',s*.51,-.015,.10);
  airfoil(shoulder,s,r2?[[0,1.62,-2.02,.09,.39],[.38,1.13,-2.15,.065,.32],[.86,.18,-2.12,.025,.20],[1.02,-.34,-2.10,.015,.14]]:astra?[[0,1.42,-1.82,.06,.30],[.40,.94,-2.0,.035,.23],[.90,-.22,-1.95,0,.13]]:[[0,1.42,-1.82,.06,.32],[.40,.76,-2.0,.035,.25],[.90,-.22,-1.95,0,.13]],ivory,astra||r2?team:undefined,(i,j)=>r2?j<=3:i===0&&j>=6);
  const wing=pivot(g,s<0?'port-main-wing':'starboard-main-wing',s*.91,.015,-.08);wings.push(wing);
  // Distinctive cranked leading edge; moderate sweep, tapered outer panel, real airfoil.
  const wingSkin=airfoil(wing,s,r2?wingR2:mainWingSections,ivory,astra||r2?team:undefined,(i,j)=>r2?j<=3||(i===2&&j===5):i===2&&(j===6||j===7));
  const w=(pts:readonly (readonly [number,number])[])=>pts.map(([x,z])=>[s*x,z] as const);
  surfaceDetails(wingSkin,r2?[stroke(w([[.45,.28],[.80,.00],[1.43,-.56],[2.19,-1.24]]),.085,goldFlight),stroke(w([[.67,-.62],[1.03,-.87],[1.28,-.87],[1.49,-1.10],[1.54,-1.65]]),.019),stroke(w([[1.57,-1.12],[1.94,-1.43]]),.085,0xc9323d),stroke(w([[1.62,-1.32],[2.00,-1.63]]),.072,0xc9323d)]:wingMarkings(enemy).map(mark=>stroke(w(mark.points),mark.width,mark.color)),1,'wing-panel-lines-and-stripes');
  airfoil(wing,s,r2?[[.58,-1.62,-1.86,.035,.07],[1.43,-1.89,-2.12,-.005,.05],[2.30,-2.08,-2.27,-.055,.028]]:[[.55,-1.37,-1.59,.02,.058],[1.38,-1.63,-1.84,0,.046],[2.22,-1.80,-1.99,-.04,.025]],team);
  // Restrained cool-grey hinge/actuator fairing breaks up the white wing root.
  airfoil(wing,s,r2?[[.25,.54,-.42,.18,.09],[.58,.33,-.53,.15,.07],[.95,-.16,-.77,.09,.03]]:[[.30,.36,-.33,.11,.055],[.58,.20,-.47,.105,.050],[.92,-.07,-.59,.073,.026]],enemy||astra?team:panelGrey);
  // Red identification block on the outboard leading panel, small gold hardware marks.
  airfoil(wing,s,r2?[[2.30,-1.15,-2.10,-.055,.045],[2.50,-1.34,-2.10,-.065,.027]]:[[2.22,-.91,-1.83,-.04,.043],[2.39,-1.04,-1.82,-.048,.032]],signal);
  box(wing,.10,.05,.19,light,s*(r2?2.42:2.32),r2?-.053:-.036,r2?-1.69:-1.49);
  const pod=pivot(g,s<0?'port-engine-nacelle':'starboard-engine-nacelle',s*1.03,-.09,-.94);pods.push(pod);
  const nacelleSkin=loft(pod,r2?[[-1.95,.45,-.38,.39],[-1.69,.55,-.47,.49],[-1.30,.59,-.49,.56],[-.75,.55,-.45,.51],[-.10,.50,-.39,.43],[.42,.47,-.35,.40],[.80,.44,-.30,.39]]:astra?[[-1.80,.36,-.26,.28],[-1.42,.45,-.34,.36],[-.52,.53,-.40,.46],[.42,.49,-.36,.43],[.80,.44,-.30,.39]]:[[-1.80,.36,-.26,.28],[-1.42,.48,-.36,.38],[-.52,.52,-.40,.43],[.42,.51,-.38,.43],[.80,.44,-.30,.39]],ivory,team,(i,j)=>r2?(j===0||j===1||j===2||j===6||j===7||(i===0&&j===4)):astra?(j===2||j===6)||(i<=1&&j>=3&&j<=5)||(i===2&&j===4):enemy?j===2||j===6||j===3||j===5:(j===2||j===6)||(i<=1&&(j===3||j===5))||(i===0&&j===4));
  surfaceDetails(nacelleSkin,[stroke([[-.24,-1.35],[.24,-1.35]],.018),stroke([[-.22,-.99],[-.22,-.79],[.22,-.79],[.22,-.99]],.018),stroke([[-.17,.43],[.17,.43]],.038,goldMark)],1,'engine-access-panels');
  intake(pod);
  if(r2){
   // Thick split calf-like armor around the engine casing, with open nozzle exit.
   // Each side plate has a long angled ridge and narrow return to the dark frame.
   for(const sign of [-1,1]){const cheek=pivot(pod,'r2-calf-armor',sign*.37,-.08,-.05);
    loft(cheek,[[-1.91,.18,-.27,.15],[-1.67,.26,-.31,.29],[-1.18,.245,-.32,.28],[-.71,.19,-.24,.18],[-.38,.105,-.12,.09]],ivory,team,(i,j)=>j===0||j===1||j===7||i===0&&j===4);
   }
   // Dorsal armored eyebrow follows the nacelle's taper and stops before the exhaust opening.
   const crown=pivot(pod,'r2-calf-dorsal-shell',0,.27,0);
   const armor=loft(crown,[[-1.93,.43,.015,.11],[-1.72,.49,.035,.22],[-1.34,.45,.05,.30],[-.88,.36,.03,.23],[-.45,.22,-.025,.12]],ivory,team,(i,j)=>j===0||j===1||j===7);
   surfaceDetails(armor,[stroke([[-.28,-1.59],[-.22,-1.34],[-.22,-1.02]],.052,goldFlight),stroke([[.28,-1.59],[.22,-1.34],[.22,-1.02]],.052,goldFlight)],1,'r2-calf-armor-markings');
  }
  for(let j=0;j<3;j++){const vent=box(pod,astra?.26:.22,.022,astra?.075:.065,astra?gun:dark,s*.12,r2?.535:astra?.463:.442,r2?-.18-j*.10:-.69-j*.16);vent.rotation.y=s*.12;}
  const nozzle=buildEngineNozzle(pod,-1.95,enemy);
  if(r2){nozzle.scale.set(1.12,1.12,1);}
  const flame=part(pod,plumeGeo,enemy?exhaustRed:exhaust,0,0,-2.875);flame.rotation.x=-Math.PI/2;flame.castShadow=false;flame.receiveShadow=false;plumes.push(flame);
  const fin=pivot(g,s<0?'port-tail-fin':'starboard-tail-fin',s*1.18,.30,-1.98);fins.push(fin);
  const finSurface=pivot(fin,'vertical-stabilizer');finSurface.rotation.z=Math.PI/2;
  airfoil(finSurface,1,r2?[[0,.79,-.73,0,.15],[.49,.34,-.83,0,.105],[.83,-.02,-.92,0,.073]]:[[0,.64,-.67,0,.13],[.42,.22,-.68,0,.085],[.60,.0318,-.6964,0,.06905]],enemy?team:ivory,r2?team:undefined,(i,j)=>j===0||j===1||j===7);
  const finPaint=airfoil(finSurface,1,r2?[[.83,-.02,-.92,0,.073],[1.09,-.30,-1.00,0,.049]]:[[.60,.0318,-.6964,0,.06905],[.86,-.24,-.72,0,.046]],r2?ivory:team,r2?team:undefined,(i,j)=>j===0||j===1||j===7);
  for(const side of [-1,1])surfaceDetails(finPaint,r2?[stroke([[.87,-.66],[1.02,-.82]],.05,0x205dab)]:[stroke([[.64,-.49],[.80,-.38]],.055,whiteMark),stroke([[.64,-.60],[.80,-.49]],.055,whiteMark)],side,'fin-insignia');
  airfoil(finSurface,1,r2?[[1.09,-.30,-1.00,0,.049],[1.24,-.48,-1.05,0,.029]]:[[.86,-.24,-.72,0,.046],[.98,-.35,-.73,0,.030]],signal);
  const tail=pivot(g,s<0?'port-tailplane':'starboard-tailplane',s*1.10,-.03,-2.18);tailplanes.push(tail);
  airfoil(tail,s,r2?[[.10,.48,-.64,0,.11],[.63,-.10,-.86,0,.073],[1.18,-.58,-.96,0,.035]]:[[.10,.42,-.56,0,.10],[.66,-.04,-.76,0,.073],[1.23,-.51,-.85,0,.035]],ivory,astra||r2?team:undefined,(i,j)=>r2?j<=3:i===1&&j>=5);
  // Original armored shoulder pack: separate dark mounting saddle, beveled
  // blue-grey enclosure and broad contrasting hatch, readable at combat zoom.
  const rack=pivot(g,s<0?'port-missile-magazine':'starboard-missile-magazine',s*1.17,.28,-.25);missileRacks.push(rack);
  missileMounts.push(buildFlightMagazine(rack,enemy,r2));
  // Folded arm volumes live beneath the blended hull, leaving the central cargo clearance.
  const arm=pivot(g,s<0?'port-folded-arm':'starboard-folded-arm',s*.51,-.35,.03);foldedArms.push(arm);
  loft(arm,[[-1.40,.19,-.20,.11],[-1.10,.25,-.28,.10],[-.26,.25,-.28,.12],[.10,.20,-.19,.11]],ivory,team,(i,j)=>i===1&&j===0);
  const hinge=part(arm,new T.CylinderGeometry(.18,.18,.34,10),gun,0,-.055,.12);hinge.rotation.z=Math.PI/2;
  const hardpoint=pivot(g,s<0?'port-hardpoint':'starboard-hardpoint',s*.50,-.23,.96);
  loft(hardpoint,[[-.16,.13,-.10,.10],[.52,.13,-.11,.11],[.70,.09,-.08,.08]],dark);
  const barrel=part(hardpoint,new T.CylinderGeometry(.055,.075,.62,8),gun,0,-.02,.43);barrel.rotation.x=Math.PI/2;
 }
 // Cache a hull-based inspection extent once; exhaust and carried units are not geometry limits.
 const bounds=new T.Box3();g.updateMatrixWorld(true);g.traverse(o=>{if(o instanceof T.Mesh&&!plumes.includes(o)){o.geometry.computeBoundingBox();bounds.union(o.geometry.boundingBox!.clone().applyMatrix4(o.matrixWorld));}});
 const inspectionRadius=Math.max(bounds.min.length(),bounds.max.length());
 g.userData.flightRig={wings,fins,plumes,nose,pods,foldedArms,fuselage,canopy,tailplanes,missileRacks,missileMounts,inspectionRadius} satisfies FlightRig;
 return g;
}
export function poseAircraft(g:T.Group,form:number,speed:number,now:number,engine=false){
 const r=g.userData.flightRig as FlightRig|undefined;if(!r)return;
 const fold=T.MathUtils.smoothstep(form,0,.65);
 for(let i=0;i<2;i++){const s=i===0?-1:1;r.wings[i].rotation.y=s*fold*1.02;r.wings[i].rotation.z=-s*fold*.38;r.fins[i].rotation.z=-s*(.25+fold*.60);r.pods[i].rotation.x=fold*.72;r.foldedArms[i].rotation.x=-fold*.38;r.tailplanes[i].rotation.y=s*fold*.52;r.missileRacks[i].rotation.z=-s*fold*.34;r.plumes[i].visible=form<.45;const plumeLength=(.55+Math.min(1.4,speed/18)*1.3+Math.sin(now*.032+i)*.13)*(engine?1.45:1)*(1-fold*.35);r.plumes[i].scale.set(1,plumeLength,1);r.plumes[i].position.z=-2.15-.725*plumeLength;}
 r.nose.rotation.x=-fold*.66;
}

// Authoritative visual launch positions; gameplay lock range/payload remain independent.
export function aircraftMissileOffset(side:number,heading:number){return new T.Vector3(side*1.17,.74,.09).applyAxisAngle(new T.Vector3(0,1,0),heading);}
export function aircraftInspectionHalf(g:T.Group,aspect:number){const r=g.userData.flightRig as FlightRig|undefined;return (r?.inspectionRadius??5)*1.14/Math.min(1,Math.max(.4,aspect));}
