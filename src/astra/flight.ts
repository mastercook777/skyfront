import * as T from 'three';
import type {FlightRig} from '../vehicle';
import {mainWingSections,wingMarkings} from '../wing-markings';
import {Skin,type Point,white,pearl,blue,navy,azure,red,gold,ink,gunmetal,steel} from './skin';

// Flight variant of the accepted Astra armor language. Refit only the R1
// scaffold: unchanged hardpoints, independently articulated rigid assemblies.
// Axial local Y points aft, local Z points up. No new duplicate loft generator.
function axial(parent:T.Group,name:string,side=1){
 const frame=new T.Group();frame.name=name;frame.rotation.x=-Math.PI/2;parent.add(frame);
 return new Skin(frame,side,true);
}
function clear(parent:T.Group,keep:T.Object3D[]=[]){
 for(const child of [...parent.children])if(!keep.includes(child))parent.remove(child);
}
const up:Point=[0,0,1];
function hull(parent:T.Group){
 const g=axial(parent,'r4-axial-airframe');
 // Load-bearing lower keel and narrow avionics spine, not a flat broad shield.
 g.loft([[-1.40,.42,.22,.02],[-.88,.49,.26,.025],[-.27,.63,.31,.015],[.44,.76,.34,.01],[1.22,.78,.35,0],[1.96,.63,.30,.005],[2.52,.43,.23,.005],[2.94,.27,.15,0]],(b,j)=>j===0||j===8?navy:gunmetal,navy,gunmetal);
 // The upper central armor is a separate continuously tapering section.
 g.loft([[-1.29,.26,.12,.22],[-.76,.31,.13,.255],[-.16,.39,.16,.28],[.48,.47,.17,.30],[1.19,.45,.16,.30],[1.83,.35,.13,.25],[2.42,.19,.08,.19]],(b,j)=>j===0||j===8?blue:j===1||j===7?navy:pearl,navy,white);
 // Matched left/right chamfered armor cheeks: biased sections narrow toward the
 // nose and bridge into the fixed wing-root fairings, leaving the blue crown exposed.
 for(const s of [-1,1]){
  g.loft([[-1.30,.115,.11,.16,s*.32],[-.80,.155,.15,.20,s*.39],[-.15,.245,.19,.22,s*.49],[.48,.285,.22,.23,s*.56],[1.18,.29,.20,.23,s*.53],[1.86,.235,.17,.18,s*.44],[2.49,.115,.10,.12,s*.30]],(b,j)=>j===3||j===4||j===5?pearl:white,pearl,white);
 }
 // Gold is a small structural identification mark on the crown, not a long stripe.
 g.plate([[-.10,1.44],[.10,1.44],[.077,1.53],[-.077,1.53]],.444,.017,pearl,0,-.025,false,navy);
 g.bake(up);
}
function nose(parent:T.Group,canopy:T.Group){
 clear(parent,[canopy]);
 const g=axial(parent,'r4-axial-forebody');
 // Longitudinally biased rounded-polygon sections preserve the R1 nose length.
 // A substantial lower airframe is continuous from the cockpit shoulder to radome.
 g.loft([[-2.48,.028,.031,.005],[-2.25,.107,.081,.012],[-1.90,.19,.142,.025],[-1.45,.275,.209,.04],[-.94,.37,.26,.045],[-.43,.45,.29,.04],[.04,.505,.31,.045],[.57,.51,.30,.055]],(b,j)=>j===4||j===5?navy:j===3||j===6?pearl:white,white,pearl);
 for(const s of [-1,1])g.loft([[-1.66,.048,.045,.075,s*.15],[-1.19,.077,.076,.13,s*.23],[-.72,.093,.10,.17,s*.31],[-.21,.13,.105,.205,s*.36],[.38,.14,.11,.20,s*.36]],(b,j)=>j===0||j===8?white:j===4||j===5?gunmetal:blue,pearl);
 g.bake(up);
 // Keep the existing smoked physical glazing, interior and named canopy anchor.
 // Its slightly elevated seating follows the thicker forebody.
 canopy.position.y=.018;
}
type WingRow=readonly [number,number,number,number,number];
function wingLoops(rows:readonly WingRow[]):Point[][]{
 return rows.map(([x,front,rear,y,h])=>{const c=front-rear;return [[x,y,front],[x,y-h*.40,front-c*.10],[x,y-h*.55,front-c*.40],[x,y-h*.22,rear+c*.12],[x,y,rear],[x,y+h*.22,rear+c*.12],[x,y+h*.55,front-c*.40],[x,y+h*.40,front-c*.10]];});
}
// Sample the actual wing triangles. This follows the same Skin.join diagonal
// convention as the humanoid's sweptWing, with direct X/Z projection.
function wingMarks(g:Skin,loops:Point[][]){
 const tris:Point[][]=[];
 for(let i=1;i<loops.length;i++)for(let j=0;j<8;j++){const k=(j+1)%8;tris.push([loops[i-1][j],loops[i-1][k],loops[i][k]],[loops[i-1][j],loops[i][k],loops[i][j]]);}
 const ray=new T.Ray(),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),hit=new T.Vector3();
 function sample(x:number,z:number):Point|undefined{
  let y=-Infinity;ray.origin.set(x,4,z);ray.direction.set(0,-1,0);
  for(const tri of tris){a.set(...tri[0]);b.set(...tri[1]);c.set(...tri[2]);if(ray.intersectTriangle(a,b,c,false,hit))y=Math.max(y,hit.y);}
  return Number.isFinite(y)?[x,y+.008,z]:undefined;
 }
 for(const {points,width,color} of wingMarkings()){
  if(width<.04)continue;
  for(let i=1;i<points.length;i++){
   const [x,z]=points[i-1],[u,v]=points[i],dx=u-x,dz=v-z,len=Math.hypot(dx,dz);if(len<.0001)continue;
   const n=Math.max(1,Math.ceil(len/.08)),nx=-dz/len*width/2,nz=dx/len*width/2;
   for(let j=0;j<n;j++){const q=j/n,r=(j+1)/n;
    const a=sample(x+dx*q+nx,z+dz*q+nz),b=sample(x+dx*q-nx,z+dz*q-nz),c=sample(x+dx*r+nx,z+dz*r+nz),d=sample(x+dx*r-nx,z+dz*r-nz);
    if(a&&b&&c&&d){g.tri(a,c,b,color);g.tri(c,d,b,color);}
   }
  }
 }
}
function wing(parent:T.Group,s:number){
 // Keep the existing wingtip navigation light, including its original material.
 clear(parent,parent.children.filter(o=>o instanceof T.Mesh&&o.material instanceof T.MeshBasicMaterial));
 const g=new Skin(parent,s,true);
 const rows=mainWingSections.map(([x,f,r,y,h],i)=>[x,f,r,y+(i===0?.04:0),h*(i===0?1.35:i===1?1.20:1)] as WingRow);
 rows.push([2.39,-1.04,-1.82,-.048,.032]);
 const loops=wingLoops(rows);
 g.join(loops,(b,j)=>b===rows.length-2?red:j===0||j===1||j===2?pearl:j===3||j===4?blue:white,red,gunmetal);
 // Retain the original tapered control surface and its narrow blue trailing edge.
 g.join(wingLoops([[.55,-1.37,-1.59,.02,.058],[1.38,-1.63,-1.84,0,.046],[2.22,-1.80,-1.99,-.04,.025]]),blue,blue,navy);
 wingMarks(g,loops);
 g.bake();
}
function shoulder(parent:T.Group,s:number){
 clear(parent);const g=new Skin(parent,s,true);
 g.join(wingLoops([[0,1.42,-1.82,.12,.40],[.36,1.07,-2.0,.09,.34],[.68,.34,-1.98,.045,.24],[.90,-.22,-1.95,0,.13]]),(b,j)=>j<3?navy:j===3?pearl:white,pearl,navy);
 g.bake();
}
function pod(parent:T.Group,s:number,plume:T.Mesh){
 const nozzle=parent.getObjectByName('main-engine-nozzle')!;
 clear(parent,[nozzle,plume]);
 // Same layering as refine.ts landingGear: core, full calf, anterior ridge,
 // aft fairing, outboard side armor and a distinct ankle return.
 const g=axial(parent,'r4-axial-calf',s);
 g.loft([[-.80,.39,.31,.005],[-.36,.43,.34,0],[.28,.46,.36,-.015],[.93,.45,.37,-.025],[1.45,.41,.36,-.025],[1.92,.36,.32,0]],gunmetal,navy,gunmetal);
 g.loft([[-.68,.40,.28,.095],[-.19,.46,.32,.09],[.38,.52,.35,.075],[.91,.54,.38,.08],[1.38,.49,.36,.07],[1.75,.43,.29,.045],[1.93,.39,.22,.025]],(b,j)=>j===0||j===8?blue:j===3||j===4||j===5?navy:b===0?pearl:white,navy,pearl);
 // The white longitudinal shin ridge and offset outer plate leave visible
 // shadowed blue returns; they narrow into the circular engine exit.
 g.loft([[-.35,.16,.095,.31], [.16,.22,.12,.34],[.71,.25,.125,.37],[1.23,.22,.125,.35],[1.64,.15,.10,.29],[1.88,.10,.06,.23]],(b,j)=>j===2||j===6?steel:j===1||j===7?pearl:white,pearl,white);
 g.loft([[.03,.095,.18,-.06,.39],[.48,.14,.24,-.065,.43,.05],[1.02,.15,.28,-.045,.43,.03],[1.52,.13,.23,-.03,.37,-.025],[1.88,.08,.14,-.02,.32]],(b,j)=>j===0||j===8?white:j===1||j===7?pearl:blue,navy,white);
 g.loft([[1.69,.40,.24,0],[1.84,.44,.25,0],[1.97,.41,.20,0]],(b,j)=>j===0||j===8?pearl:navy,gunmetal,navy);
 g.bake(up);
 // Front intake has a real recessed wall. Keep the nozzle / plume axes intact.
 const front=new T.Group();front.name='r4-calf-intake';parent.add(front);
 const h=new Skin(front,1,true);
 h.plate([[-.36,-.21],[.36,-.21],[.39,.03],[.29,.26],[-.29,.26],[-.39,.03]],.98,.18,white,0,-.12,true,pearl,.12);
 h.bake();
}
function magazine(parent:T.Group,mount:T.Group){
 clear(parent,[mount]);
 const g=axial(parent,'r4-axial-magazine');
 // Mechanical saddle sits below the outer armor; the shell shoulders slope
 // down into it, instead of extending an isolated rectangular blue box.
 g.loft([[-1.03,.17,.11,-.07],[-.61,.30,.145,-.06],[.03,.36,.15,-.075],[.65,.31,.135,-.07],[1.13,.17,.08,-.04]],gunmetal,ink,gunmetal);
 g.loft([[-.89,.26,.13,.10],[-.53,.35,.18,.14],[-.10,.39,.22,.15],[.45,.375,.21,.15],[.87,.29,.15,.10],[1.16,.16,.085,.06]],(b,j)=>j===3||j===4||j===5?navy:j===1||j===7?blue:b===0?pearl:blue,navy,gunmetal);
 for(const s of [-1,1])g.loft([[-.62,.055,.084,.06,s*.26],[-.27,.09,.12,.09,s*.32],[.43,.085,.11,.085,s*.32],[.91,.05,.065,.05,s*.22]],(b,j)=>j===0||j===8?white:pearl,pearl);
 // Clipped, slightly recessed hatch, one red armor panel with two short IDs.
 const lid=[[-.15,-.47],[.15,-.47],[.23,-.30],[.23,.35],[.15,.48],[-.15,.48],[-.23,.35],[-.23,-.30]];
 g.plate(lid,.405,.095,ink,0,.018,false,gunmetal);
 g.plate(lid.map(([x,y])=>[x*.83,y*.86]),.433,.047,red,0,.018,false,navy);
 for(const x of [-.085,.065])g.plate([[x-.024,-.12],[x+.024,-.12],[x+.024,.09],[x-.024,.09]],.441,.012,white,0,.018,false,pearl);
 g.plate([[-.105,.27],[.105,.27],[.09,.32],[-.09,.32]],.443,.017,gold,0,.018,false,gunmetal);
 g.bake(up);
 const front=new T.Group();front.name='r4-magazine-front';parent.add(front);
 const h=new Skin(front,1,true);
 h.plate([[-.24,-.085],[.24,-.085],[.27,.065],[.19,.22],[-.19,.22],[-.27,.065]],.96,.19,navy,0,-.23,true,steel,.14);
 for(const y of [.002,.049,.096])h.plate([[-.105,y],[.105,y],[.10,y+.019],[-.10,y+.019]],.925,.025,gold,0,-.23,false,gunmetal);
 h.bake();
}
export function refitFlightR4(plane:T.Group){
 const r=plane.userData.flightRig as FlightRig;
 if(plane.userData.airframeStyle!=='astra')throw Error('R4 requires the R1 flight scaffold');
 const shoulders=r.fuselage.children.filter(o=>o.name.endsWith('-shoulder')) as T.Group[];
 clear(r.fuselage,shoulders);hull(r.fuselage);nose(r.nose,r.canopy);
 for(let i=0;i<2;i++){const s=i===0?-1:1;shoulder(shoulders[i],s);wing(r.wings[i],s);pod(r.pods[i],s,r.plumes[i]);magazine(r.missileRacks[i],r.missileMounts[i]);}
 // R1 fins, tailplanes, underbody and all animated anchors are retained deliberately.
 // Recompute inspection bounds for the changed shells, excluding exhaust FX.
 const bounds=new T.Box3();plane.updateMatrixWorld(true);
 plane.traverse(o=>{if(o instanceof T.Mesh&&!r.plumes.includes(o)){o.geometry.computeBoundingBox();bounds.union(o.geometry.boundingBox!.clone().applyMatrix4(o.matrixWorld));}});
 r.inspectionRadius=Math.max(bounds.min.length(),bounds.max.length());
 plane.userData.airframeStyle='astra-r4';
 return plane;
}
