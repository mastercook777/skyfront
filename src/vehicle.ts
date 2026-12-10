import * as T from 'three';
import {militaryMaterial} from './render-style';
const mat=(color:number,metalness=.25,roughness=.48)=>militaryMaterial(color,metalness,roughness);
const ivory=mat(0xdde5e8),dark=mat(0x253440,.45),gun=mat(0x53616a,.65),glass=mat(0x30566f,.28,.25),blue=mat(0x205dab),packBlue=mat(0x395b87,.32,.53),panelGrey=mat(0xaab9c4,.32,.54),red=mat(0xc9323d),rivalTrim=mat(0x81503b),orange=mat(0xc86b3f),trim=mat(0xe5ad52),recess=mat(0x101b23,.28,.81),glow=new T.MeshBasicMaterial({color:0x91e8ff}),hot=new T.MeshBasicMaterial({color:0xffd294}),exhaust=new T.MeshBasicMaterial({color:0x65cfff,transparent:true,opacity:.65,depthWrite:false}),exhaustRed=new T.MeshBasicMaterial({color:0xffab63,transparent:true,opacity:.65,depthWrite:false});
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
 // Reference-informed original airframe: balanced length/span, narrow forward
 // fuselage, blended shoulders, two substantial propulsion bodies and swept wings.
 const fuselage=pivot(g,'central-fuselage');
 loft(fuselage,[[-2.94,.45,-.18,.20],[-2.48,.68,-.30,.33],[-1.45,.83,-.35,.48],[-.35,.94,-.36,.47],[.42,.74,-.32,.39],[1.08,.57,-.25,.33],[1.40,.47,-.20,.28]],ivory,team,(i,j)=>enemy?i>=1&&i<=4&&j>=4&&j<=6:i>=1&&i<=3&&j===5,i=>[.12,.20,.43,.43,.20,.12,.10][i]);
 const nose=pivot(g,'nose-and-cockpit',0,0,1.16);
 loft(nose,[[-.58,.52,-.24,.34],[-.15,.52,-.25,.36],[.65,.46,-.23,.34],[1.32,.37,-.19,.26],[1.91,.25,-.13,.17],[2.30,.145,-.075,.085],[2.46,.068,-.035,.040]],ivory,team,(i,j)=>i<=1&&(j===3||j===5));
 // Compact canopy reaching forward: enough visible nose without a spear-like radome.
 const canopy=pivot(nose,'canopy');
 loft(canopy,[[-.44,.23,.34,.39],[-.16,.33,.35,.57],[.45,.345,.34,.69],[1.02,.28,.28,.56],[1.47,.17,.23,.36]],glass);
 loft(canopy,[[-.49,.25,.34,.40],[-.37,.27,.34,.46]],dark);
 loft(canopy,[[1.41,.19,.23,.38],[1.52,.15,.22,.32]],dark);
 for(const s of [-1,1]){
  // Fixed blended shoulder / strake between the central forebody and the engine.
  const shoulder=pivot(fuselage,s<0?'port-shoulder':'starboard-shoulder',s*.51,-.015,.10);
  airfoil(shoulder,s,[[0,1.42,-1.82,.06,.32],[.40,.76,-2.0,.035,.25],[.90,-.22,-1.95,0,.13]],ivory);
  const wing=pivot(g,s<0?'port-main-wing':'starboard-main-wing',s*.91,.015,-.08);wings.push(wing);
  // Distinctive cranked leading edge; moderate sweep, tapered outer panel, real airfoil.
  airfoil(wing,s,[[0,.64,-1.13,.03,.19],[.54,.39,-1.42,.025,.17],[1.38,-.25,-1.66,0,.095],[2.22,-.91,-1.83,-.04,.043]],ivory);
  airfoil(wing,s,[[.55,-1.37,-1.59,.02,.058],[1.38,-1.63,-1.84,0,.046],[2.22,-1.80,-1.99,-.04,.025]],team);
  // Restrained cool-grey hinge/actuator fairing breaks up the white wing root.
  airfoil(wing,s,[[.30,.36,-.33,.11,.055],[.58,.20,-.47,.105,.050],[.92,-.07,-.59,.073,.026]],enemy?team:panelGrey);
  // Red identification block on the outboard leading panel, small gold hardware marks.
  airfoil(wing,s,[[2.22,-.91,-1.83,-.04,.043],[2.39,-1.04,-1.82,-.048,.032]],signal);
  box(wing,.10,.05,.19,light,s*2.32,-.036,-1.49);
  const pod=pivot(g,s<0?'port-engine-nacelle':'starboard-engine-nacelle',s*1.03,-.09,-.94);pods.push(pod);
  loft(pod,[[-1.80,.36,-.26,.28],[-1.42,.48,-.36,.38],[-.52,.52,-.40,.43],[.42,.51,-.38,.43],[.80,.44,-.30,.39]],ivory,team,(i,j)=>enemy?j===2||j===6||j===3||j===5:(j===2||j===6)||(i<=1&&(j===3||j===5))||(i===0&&j===4));
  intake(pod);
  for(let j=0;j<3;j++){const vent=box(pod,.22,.022,.065,dark,s*.12,.442,-.69-j*.16);vent.rotation.y=s*.12;}
  const nozzle=part(pod,new T.CylinderGeometry(.41,.35,.40,12,1,true),gun,0,0,-1.95);nozzle.rotation.x=Math.PI/2;
  part(pod,new T.TorusGeometry(.39,.043,4,12),gun,0,0,-2.15);
  const core=part(pod,new T.CylinderGeometry(.28,.28,.035,12),light,0,0,-2.02);core.rotation.x=Math.PI/2;
  const flame=part(pod,plumeGeo,enemy?exhaustRed:exhaust,0,0,-2.875);flame.rotation.x=-Math.PI/2;flame.castShadow=false;flame.receiveShadow=false;plumes.push(flame);
  const fin=pivot(g,s<0?'port-tail-fin':'starboard-tail-fin',s*1.18,.30,-1.98);fins.push(fin);
  const finSurface=pivot(fin,'vertical-stabilizer');finSurface.rotation.z=Math.PI/2;
  airfoil(finSurface,1,[[0,.64,-.67,0,.13],[.42,.22,-.68,0,.085],[.60,.0318,-.6964,0,.06905]],enemy?team:ivory);
  airfoil(finSurface,1,[[.60,.0318,-.6964,0,.06905],[.86,-.24,-.72,0,.046]],team);
  airfoil(finSurface,1,[[.86,-.24,-.72,0,.046],[.98,-.35,-.73,0,.030]],signal);
  const tail=pivot(g,s<0?'port-tailplane':'starboard-tailplane',s*1.10,-.03,-2.18);tailplanes.push(tail);
  airfoil(tail,s,[[.10,.42,-.56,0,.10],[.66,-.04,-.76,0,.073],[1.23,-.51,-.85,0,.035]],ivory);
  // Original armored shoulder pack: separate dark mounting saddle, beveled
  // blue-grey enclosure and broad contrasting hatch, readable at combat zoom.
  const rack=pivot(g,s<0?'port-missile-magazine':'starboard-missile-magazine',s*1.17,.28,-.25);missileRacks.push(rack);
  const saddle=pivot(rack,'pack-mounting-saddle');
  loft(saddle,[[-1.03,.20,-.11,-.045],[-.78,.37,-.16,-.015],[.58,.36,-.15,-.015],[.94,.22,-.10,-.045]],gun);
  loft(rack,[[-1.08,.22,-.045,.12],[-.79,.39,-.05,.31],[-.24,.40,-.05,.40],[.38,.38,-.05,.40],[.81,.29,-.04,.26],[1.06,.16,-.025,.10]],enemy?team:packBlue,ivory,(i,j)=>j===1||j===7||(i===0&&j===4));
  // Armored lid is a solid separate part with a visible dark perimeter and
  // clipped corners; not a painted stripe pretending to be a door.
  const hatch=pivot(rack,'armored-magazine-hatch',0,.405,.03);
  loft(hatch,[[-.44,.22,-.024,.014],[-.30,.255,-.022,.025],[.29,.25,-.023,.025],[.52,.176,-.108,-.028]],dark);
  loft(hatch,[[-.41,.19,.013,.030],[-.28,.22,.024,.047],[.26,.216,.024,.047],[.47,.151,-.071,-.025]],enemy?rivalTrim:signal,ivory,(i,j)=>i===0&&j===4);
  // Larger but still sparse recognition markings, a latch and hinge blocks.
  box(hatch,.115,.014,.12,trim,0,.054,-.13);
  for(const j of [-1,1])box(rack,.09,.055,.16,gun,j*.26,.37,-.47);
  const mount=pivot(rack,'enclosed-launch-port',0,.46,.34);missileMounts.push(mount);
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
