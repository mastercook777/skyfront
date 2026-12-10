import * as T from 'three';
import {militaryMaterial} from './render-style';
const mat=(color:number,metalness=.25,roughness=.48)=>militaryMaterial(color,metalness,roughness);
const ivory=mat(0xdde5e8),dark=mat(0x253440,.45),gun=mat(0x53616a,.65),glass=mat(0x173b55,.55,.18),blue=mat(0x205dab),red=mat(0xc9323d),rivalTrim=mat(0x81503b),orange=mat(0xc86b3f),trim=mat(0xe5ad52),recess=mat(0x101b23,.28,.81),glow=new T.MeshBasicMaterial({color:0x91e8ff}),hot=new T.MeshBasicMaterial({color:0xffd294}),exhaust=new T.MeshBasicMaterial({color:0x65cfff,transparent:true,opacity:.65,depthWrite:false}),exhaustRed=new T.MeshBasicMaterial({color:0xffab63,transparent:true,opacity:.65,depthWrite:false});
const plumeGeo=new T.ConeGeometry(.25,1.45,8);
function part(g:T.Group,geo:T.BufferGeometry,m:T.Material,x=0,y=0,z=0){const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;g.add(o);return o;}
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
function loft(g:T.Group,sections:Section[],m:T.Material){return part(g,solid(sections.map(ring)),m);}
// Spanwise airfoil: leading edge, lower skin, trailing edge, upper skin.
// Same cross section used for swept wing, flap and tailplane.
type WingSection=readonly [span:number,front:number,rear:number,centerY:number,thickness:number];
function airfoil(g:T.Group,s:number,sections:WingSection[],m:T.Material){
 const rings=sections.map(([span,front,rear,y,h])=>{const x=s*span,c=front-rear;return [[x,y,front],[x,y-h*.40,front-c*.10],[x,y-h*.55,front-c*.40],[x,y-h*.22,rear+c*.12],[x,y,rear],[x,y+h*.22,rear+c*.12],[x,y+h*.55,front-c*.40],[x,y+h*.40,front-c*.10]];});
 return part(g,solid(rings,s<0),m);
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
export type FlightRig={wings:T.Group[];fins:T.Group[];plumes:T.Mesh[];nose:T.Group;pods:T.Group[];foldedArms:T.Group[];fuselage:T.Group;canopy:T.Group;tailplanes:T.Group[];missileRacks:T.Group[];missileMounts:T.Group[];inspectionRadius:number};
export function createAircraft(enemy=false){
 const g=new T.Group(),team=enemy?orange:blue,signal=enemy?rivalTrim:red,light=enemy?hot:glow,wings:T.Group[]=[],fins:T.Group[]=[],plumes:T.Mesh[]=[],pods:T.Group[]=[],foldedArms:T.Group[]=[],tailplanes:T.Group[]=[],missileRacks:T.Group[]=[],missileMounts:T.Group[]=[];
 g.name='vanguard-airframe';
 const fuselage=pivot(g,'central-fuselage');
 loft(fuselage,[[-2.95,.48,-.20,.19],[-2.38,.65,-.32,.32],[-1.25,.77,-.36,.44],[-.15,.73,-.32,.46],[.84,.59,-.25,.37],[1.25,.53,-.22,.34]],ivory);
 loft(fuselage,[[-2.72,.27,.23,.29],[-2.15,.37,.32,.39],[-1.25,.42,.44,.49],[-.15,.36,.46,.51],[.76,.24,.39,.43],[1.18,.16,.35,.37]],team);
 const nose=pivot(g,'nose-and-cockpit',0,0,1.68);
 loft(nose,[[-.62,.54,-.23,.36],[-.08,.53,-.25,.37],[.72,.46,-.23,.34],[1.65,.34,-.17,.24],[2.48,.19,-.09,.13],[2.95,.095,-.055,.065],[3.12,.055,-.025,.035]],ivory);
 // Radome has a compact blunt tip, not an oversized contrasting triangular stripe.
 loft(nose,[[2.47,.19,-.09,.133],[2.95,.096,-.056,.067],[3.12,.056,-.026,.036]],gun);
 const canopy=pivot(nose,'canopy');
 loft(canopy,[[-.68,.26,.37,.40],[-.42,.34,.37,.59],[.08,.36,.37,.67],[.65,.30,.35,.58],[1.19,.16,.29,.35]],glass);
 // Restrained canopy frame and dorsal recognition accents.
 loft(canopy,[[-.70,.26,.37,.41],[-.56,.30,.37,.51]],dark);
 loft(canopy,[[1.05,.20,.30,.42],[1.23,.15,.29,.36]],dark);
 for(const s of [-1,1]){
  const wing=pivot(g,s<0?'port-main-wing':'starboard-main-wing',s*.63,.015,.35);wings.push(wing);
  airfoil(wing,s,[[0,.88,-1.12,.02,.18],[.54,.37,-1.24,.015,.15],[1.40,-.47,-1.62,-.015,.095],[2.28,-1.49,-1.91,-.055,.042]],ivory);
  // Distinct trailing edge/flaperon, colored outer span with a clean panel boundary.
  airfoil(wing,s,[[.57,-1.21,-1.48,.015,.062],[1.40,-1.59,-1.80,-.015,.048],[2.25,-1.88,-2.02,-.05,.025]],team);
  plate(wing,[[s*1.72,-.91],[s*1.92,-1.15],[s*2.10,-1.38],[s*2.00,-1.50],[s*1.76,-1.21]],.012,signal,.046);
  box(wing,.14,.065,.25,light,s*2.20,-.025,-1.73);
  const pod=pivot(g,s<0?'port-engine-nacelle':'starboard-engine-nacelle',s*.91,-.085,-1.05);pods.push(pod);
  loft(pod,[[-1.92,.30,-.22,.24],[-1.60,.40,-.29,.30],[-.45,.43,-.33,.37],[.48,.43,-.32,.37],[.80,.44,-.30,.39]],team);
  loft(pod,[[-1.76,.19,.25,.30],[-1.23,.26,.32,.38],[-.12,.27,.38,.45],[.67,.23,.38,.44]],ivory);
  intake(pod);
  for(let j=0;j<3;j++){const vent=box(pod,.24,.026,.055,dark,s*.12,.421,-.68-j*.19);vent.rotation.y=s*.14;}
  // Recessed nozzle and emission disk. The plume remains a separate moving mesh.
  const nozzle=part(pod,new T.CylinderGeometry(.37,.31,.40,12,1,true),gun,0,0,-2.00);nozzle.rotation.x=Math.PI/2;
  part(pod,new T.TorusGeometry(.35,.045,4,12),gun,0,0,-2.20);
  const core=part(pod,new T.CylinderGeometry(.24,.24,.035,12),light,0,0,-2.08);core.rotation.x=Math.PI/2;
  const flame=part(pod,plumeGeo,enemy?exhaustRed:exhaust,0,0,-2.87);flame.rotation.x=-Math.PI/2;flame.castShadow=false;flame.receiveShadow=false;plumes.push(flame);
  const fin=pivot(g,s<0?'port-tail-fin':'starboard-tail-fin',s*.96,.27,-2.09);fins.push(fin);
  // Swept vertical airfoil using its own local hinge.
  const finSurface=pivot(fin,'vertical-stabilizer');finSurface.rotation.z=Math.PI/2;
  airfoil(finSurface,1,[[0,.70,-.61,0,.12],[.32,.29,-.68,0,.083],[.62,-.04,-.70,0,.055]],team);
  airfoil(finSurface,1,[[.62,-.04,-.70,0,.055],[.78,-.22,-.71,0,.034]],ivory);
  const tail=pivot(g,s<0?'port-tailplane':'starboard-tailplane',s*.92,-.01,-2.26);tailplanes.push(tail);
  airfoil(tail,s,[[.12,.35,-.53,0,.095],[.66,-.14,-.71,0,.067],[1.18,-.65,-.83,0,.032]],ivory);
  // Three semi-exposed stores per side: conformal wing-root magazine, not a fat wing.
  // The mount is independent of the wing and remains a future transform correspondence node.
  const rack=pivot(g,s<0?'port-missile-magazine':'starboard-missile-magazine',s*1.77,.10,-.21);missileRacks.push(rack);
  loft(rack,[[-1.18,.37,-.16,.01],[-.92,.46,-.17,.04],[.67,.46,-.14,.06],[.96,.35,-.10,.035]],dark);
  for(const j of [-1,0,1]){
   const mount=pivot(rack,'missile-store-'+(j+1),j*.285,.15,.02);missileMounts.push(mount);
   loft(mount,[[-.84,.105,-.09,.09],[-.65,.126,-.11,.11],[.45,.126,-.11,.11],[.72,.092,-.08,.08],[.91,.045,-.035,.035]],ivory);
   loft(mount,[[.69,.092,-.081,.081],[.91,.045,-.036,.036]],gun);
   box(mount,.22,.028,.10,signal,0,.108,.24);
   box(mount,.25,.048,.22,team,0,.015,-.64);
  }
  // Side rails define the bay silhouette while leaving the stores legible above the wing.
  for(const j of [-1,1])loft(rack,[[-1.06,.055,-.035,.16],[.72,.055,-.035,.16],[.92,.045,-.04,.09]],team).position.x=j*.43;
  // Folded humanoid structures on the ventral side, separate transform pivots.
  const arm=pivot(g,s<0?'port-folded-arm':'starboard-folded-arm',s*.46,-.36,.06);foldedArms.push(arm);
  loft(arm,[[-1.42,.20,-.22,.11],[-1.10,.29,-.31,.10],[-.27,.28,-.31,.12],[.10,.21,-.21,.11]],ivory);
  const hinge=part(arm,new T.CylinderGeometry(.20,.20,.38,10),gun,0,-.075,.12);hinge.rotation.z=Math.PI/2;
  loft(arm,[[-1.32,.13,-.25,-.20],[-.96,.20,-.34,-.29],[-.32,.20,-.34,-.28]],team);
  const hardpoint=pivot(g,s<0?'port-hardpoint':'starboard-hardpoint',s*.52,-.24,1.20);
  loft(hardpoint,[[-.16,.15,-.11,.10],[.52,.15,-.12,.12],[.80,.105,-.09,.08]],dark);
  const barrel=part(hardpoint,new T.CylinderGeometry(.065,.085,.75,8),gun,0,-.02,.50);barrel.rotation.x=Math.PI/2;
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
 for(let i=0;i<2;i++){const s=i===0?-1:1;r.wings[i].rotation.y=s*fold*1.02;r.wings[i].rotation.z=-s*fold*.38;r.fins[i].rotation.z=-s*(.25+fold*.60);r.pods[i].rotation.x=fold*.72;r.foldedArms[i].rotation.x=-fold*.38;r.tailplanes[i].rotation.y=s*fold*.52;r.missileRacks[i].rotation.z=-s*fold*.34;r.plumes[i].visible=form<.45;r.plumes[i].scale.set(1,(.55+Math.min(1.4,speed/18)*1.3+Math.sin(now*.032+i)*.13)*(engine?1.45:1)*(1-fold*.35),1);}
 r.nose.rotation.x=-fold*.66;
}

// Authoritative visual launch positions; gameplay lock range/payload remain independent.
export function aircraftMissileOffset(side:number,heading:number){return new T.Vector3(Math.cos(heading)*side*1.77,.24,-Math.sin(heading)*side*1.77);}
export function aircraftInspectionHalf(g:T.Group,aspect:number){const r=g.userData.flightRig as FlightRig|undefined;return (r?.inspectionRadius??5)*1.14/Math.min(1,Math.max(.4,aspect));}
