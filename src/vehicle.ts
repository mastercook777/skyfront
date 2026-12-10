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
export type FlightRig={wings:T.Group[];fins:T.Group[];plumes:T.Mesh[];nose:T.Group;pods:T.Group[];foldedArms:T.Group[];fuselage:T.Group;canopy:T.Group;tailplanes:T.Group[]};
export function createAircraft(enemy=false){
 const g=new T.Group(),team=enemy?orange:blue,signal=enemy?rivalTrim:red,light=enemy?hot:glow,wings:T.Group[]=[],fins:T.Group[]=[],plumes:T.Mesh[]=[],pods:T.Group[]=[],foldedArms:T.Group[]=[],tailplanes:T.Group[]=[];
 g.name='vanguard-airframe';
 const fuselage=pivot(g,'central-fuselage');
 loft(fuselage,[[-2.17,.56,-.24,.21],[-1.76,.79,-.39,.37],[-.67,.98,-.43,.50],[.15,.80,-.35,.54],[.48,.67,-.24,.43]],ivory);
 loft(fuselage,[[-2.14,.45,.23,.29],[-1.55,.51,.35,.46],[-.75,.53,.45,.59],[-.12,.42,.50,.64],[.38,.30,.45,.57]],team);
 const nose=pivot(g,'nose-and-cockpit',0,0,1.05);
 loft(nose,[[-.73,.66,-.25,.43],[-.26,.63,-.28,.45],[.62,.49,-.22,.34],[1.45,.24,-.12,.18],[2.16,.045,-.025,.045]],ivory);
 // Upper nose recognition stripe follows the longitudinal taper.
 loft(nose,[[.66,.23,.345,.365],[1.44,.14,.175,.20],[2.13,.034,.042,.060]],team);
 const canopy=pivot(nose,'canopy');
 loft(canopy,[[-.68,.31,.44,.47],[-.46,.43,.45,.70],[-.05,.43,.45,.80],[.46,.34,.37,.65],[.87,.18,.30,.40]],glass);
 // Restrained canopy frame and dorsal recognition accents.
 loft(canopy,[[-.70,.31,.43,.48],[-.61,.34,.44,.56]],dark);
 loft(canopy,[[.76,.22,.32,.44],[.90,.18,.30,.37]],dark);
 for(const s of [-1,1]){
  const wing=pivot(g,s<0?'port-main-wing':'starboard-main-wing',s*.65,.05,.4);wings.push(wing);
  airfoil(wing,s,[[0,.78,-1.13,.03,.24],[.66,.48,-1.37,.025,.23],[1.75,-.08,-1.54,0,.13],[2.52,-.76,-1.47,-.035,.058]],ivory);
  // Distinct trailing edge/flaperon, colored outer span with a clean panel boundary.
  airfoil(wing,s,[[.69,-1.22,-1.53,.02,.082],[1.76,-1.37,-1.66,0,.067],[2.49,-1.39,-1.59,-.03,.038]],team);
  plate(wing,[[s*1.66,-.08],[s*1.84,-.19],[s*2.31,-.67],[s*2.21,-.82],[s*1.67,-.47]],.014,signal,.106);
  box(wing,.14,.065,.25,light,s*2.44,-.017,-1.10);
  const pod=pivot(g,s<0?'port-engine-nacelle':'starboard-engine-nacelle',s*.99,-.08,-.68);pods.push(pod);
  loft(pod,[[-1.48,.33,-.26,.27],[-1.20,.44,-.35,.36],[-.35,.47,-.39,.43],[.48,.48,-.36,.43],[.80,.44,-.30,.39]],team);
  loft(pod,[[-1.34,.24,.235,.32],[-.82,.32,.35,.45],[.16,.33,.41,.53],[.67,.28,.36,.47]],ivory);
  intake(pod);
  for(let j=0;j<3;j++){const vent=box(pod,.24,.026,.055,dark,s*.17,.464,-.54-j*.14);vent.rotation.y=s*.14;}
  // Recessed nozzle and emission disk. The plume remains a separate moving mesh.
  const nozzle=part(pod,new T.CylinderGeometry(.37,.31,.40,12,1,true),gun,0,0,-1.56);nozzle.rotation.x=Math.PI/2;
  part(pod,new T.TorusGeometry(.35,.045,4,12),gun,0,0,-1.76);
  const core=part(pod,new T.CylinderGeometry(.24,.24,.035,12),light,0,0,-1.64);core.rotation.x=Math.PI/2;
  const flame=part(pod,plumeGeo,enemy?exhaustRed:exhaust,0,0,-2.43);flame.rotation.x=-Math.PI/2;flame.castShadow=false;flame.receiveShadow=false;plumes.push(flame);
  const fin=pivot(g,s<0?'port-tail-fin':'starboard-tail-fin',s*1.05,.32,-1.48);fins.push(fin);
  // Swept vertical airfoil using its own local hinge.
  const finSurface=pivot(fin,'vertical-stabilizer');finSurface.rotation.z=Math.PI/2;
  airfoil(finSurface,1,[[0,.65,-.57,0,.15],[.45,.34,-.68,0,.11],[.80,.05,-.63,0,.075]],team);
  airfoil(finSurface,1,[[.80,.05,-.63,0,.075],[1.02,-.10,-.64,0,.046]],ivory);
  const tail=pivot(g,s<0?'port-tailplane':'starboard-tailplane',s*.98,.02,-1.69);tailplanes.push(tail);
  airfoil(tail,s,[[.15,.32,-.60,0,.12],[.73,-.02,-.70,0,.085],[1.13,-.34,-.68,0,.035]],ivory);
  // Folded humanoid structures on the ventral side, separate transform pivots.
  const arm=pivot(g,s<0?'port-folded-arm':'starboard-folded-arm',s*.54,-.38,.12);foldedArms.push(arm);
  loft(arm,[[-1.42,.20,-.22,.11],[-1.10,.29,-.31,.10],[-.27,.28,-.31,.12],[.10,.21,-.21,.11]],ivory);
  const hinge=part(arm,new T.CylinderGeometry(.20,.20,.38,10),gun,0,-.075,.12);hinge.rotation.z=Math.PI/2;
  loft(arm,[[-1.32,.13,-.25,-.20],[-.96,.20,-.34,-.29],[-.32,.20,-.34,-.28]],team);
  const hardpoint=pivot(g,s<0?'port-hardpoint':'starboard-hardpoint',s*.64,-.22,1.05);
  loft(hardpoint,[[-.16,.15,-.11,.10],[.52,.15,-.12,.12],[.80,.105,-.09,.08]],dark);
  const barrel=part(hardpoint,new T.CylinderGeometry(.065,.085,.75,8),gun,0,-.02,.50);barrel.rotation.x=Math.PI/2;
 }
 g.userData.flightRig={wings,fins,plumes,nose,pods,foldedArms,fuselage,canopy,tailplanes} satisfies FlightRig;
 return g;
}
export function poseAircraft(g:T.Group,form:number,speed:number,now:number,engine=false){
 const r=g.userData.flightRig as FlightRig|undefined;if(!r)return;
 const fold=T.MathUtils.smoothstep(form,0,.65);
 for(let i=0;i<2;i++){const s=i===0?-1:1;r.wings[i].rotation.y=s*fold*1.02;r.wings[i].rotation.z=-s*fold*.38;r.fins[i].rotation.z=-s*(.25+fold*.60);r.pods[i].rotation.x=fold*.72;r.foldedArms[i].rotation.x=-fold*.38;r.tailplanes[i].rotation.y=s*fold*.52;r.plumes[i].visible=form<.45;r.plumes[i].scale.set(1,(.55+Math.min(1.4,speed/18)*1.3+Math.sin(now*.032+i)*.13)*(engine?1.45:1)*(1-fold*.35),1);}
 r.nose.rotation.x=-fold*.66;
}
