import * as T from 'three';
import type {FlightRig} from '../vehicle';
import {Skin,type Point,white,pearl,blue,navy,red,gold,ink,gunmetal,steel} from './skin';

// R5 is a quality pass of the actual production airframe. The legacy mesh
// remains the proportional master: no new radome, canopy, wings or fin shapes.
type Row=readonly [number,number,number,number];
function ring([z,w,b,t]:Row):Point[]{
 const m=(b+t)/2,h=(t-b)/2;
 return [[-.68*w,b,z],[.68*w,b,z],[w,m-.45*h,z],[w,m+.45*h,z],[.68*w,t,z],[-.68*w,t,z],[-w,m+.45*h,z],[-w,m-.45*h,z]];
}
function mix(a:Point,b:Point,t:number):Point{return [T.MathUtils.lerp(a[0],b[0],t),T.MathUtils.lerp(a[1],b[1],t),T.MathUtils.lerp(a[2],b[2],t)]}
// Keep all section widths and original taper; replace the hard cross-section
// corners with small armor returns, not a different loft silhouette.
function edged(loop:Point[]):Point[]{
 return loop.flatMap((p,i)=>[mix(p,loop[(i+loop.length-1)%loop.length],.075),mix(p,loop[(i+1)%loop.length],.075)]);
}
function shell(g:Skin,rows:Row[],paint:(i:number,j:number)=>number,cap:number){
 const loops=rows.map(r=>edged(ring(r)));
 g.join(loops,(i,j)=>{const face=Math.floor(j/2);return j%2?paint(i,face):paint(i,(face+7)%8)===paint(i,face)?paint(i,face):pearl;},cap,gunmetal);
}
function group(parent:T.Group,name:string){
 const g=new T.Group();g.name=name;parent.add(g);return g;
}
function primary(parent:T.Group){
 const mesh=parent.children.find(o=>o instanceof T.Mesh);
 if(!(mesh instanceof T.Mesh))throw Error('Missing legacy skin: '+parent.name);
 return mesh;
}
// Project a convex clipped panel onto the actual legacy surface. The skin
// is a shallow physical extrusion, with a dark bevel and painted top; it
// follows the parent rather than introducing a separate raised spine.
function panel(g:Skin,surface:T.Mesh,path:readonly (readonly [number,number])[],color:number,lift=.035){
 const ray=new T.Ray(),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),hit=new T.Vector3(),geo=surface.geometry,pos=geo.attributes.position,idx=geo.index;
 function height(x:number,z:number){
  let y=-Infinity;ray.origin.set(x,4,z);ray.direction.set(0,-1,0);
  for(let i=0;i<(idx?.count??pos.count);i+=3){
   a.fromBufferAttribute(pos,idx?idx.getX(i):i);b.fromBufferAttribute(pos,idx?idx.getX(i+1):i+1);c.fromBufferAttribute(pos,idx?idx.getX(i+2):i+2);
   if(ray.intersectTriangle(a,b,c,false,hit))y=Math.max(y,hit.y);
  }
  return y;
 }
 const cx=path.reduce((v,p)=>v+p[0],0)/path.length,cz=path.reduce((v,p)=>v+p[1],0)/path.length;
 const area=path.reduce((v,p,i)=>v+p[0]*path[(i+1)%path.length][1]-p[1]*path[(i+1)%path.length][0],0);
 const points=area<0?[...path]:[...path].reverse();
 const loop=(scale:number,offset:number):Point[]=>points.map(([x,z])=>{x=cx+(x-cx)*scale;z=cz+(z-cz)*scale;return [x,height(x,z)+offset,z];});
 const loops=[loop(1,.002),loop(.94,lift*.70),loop(.88,lift)];
 if(loops.some(l=>l.some(p=>!p.every(Number.isFinite))))throw Error('R5 panel outside legacy shell');
 g.join(loops,(i)=>i===0?navy:color,color);
}
function dorsal(r:FlightRig){
 const surface=primary(r.fuselage),g=new Skin(group(r.fuselage,'r5-dorsal-panels'),1,true);
 // Preserve the original large blue field and its white unit marks; use two
 // discrete armor breaks fore and aft of the existing number, not long rails.
 panel(g,surface,[[-.16,-2.06],[.16,-2.06],[.26,-1.77],[.27,-1.44],[-.27,-1.44],[-.26,-1.77]],blue,.027);
 panel(g,surface,[[-.24,-.40],[.24,-.40],[.17,.04],[.10,.23],[-.10,.23],[-.17,.04]],blue,.029);
 for(const s of [-1,1]){
  panel(g,surface,[[s*.40,-1.85],[s*.59,-1.74],[s*.63,-1.49],[s*.42,-1.42]],white,.024);
  panel(g,surface,[[s*.38,-.39],[s*.49,-.33],[s*.35,.06],[s*.26,.03]],white,.024);
 }
 g.bake();
}
function engine(pod:T.Group,s:number){
 const old=primary(pod);
 // Original nacelle stations are the shape authority, including the intake
 // junction, the aft width and the nozzle. Calf panels stay within that body.
 const rows:Row[]=[[-1.80,.36,-.26,.28],[-1.42,.48,-.36,.38],[-.52,.52,-.40,.43],[.42,.51,-.38,.43],[.80,.44,-.30,.39]];
 const body=group(pod,'r5-calf-structure'),g=new Skin(body,1,true);
 shell(g,rows,(i,j)=>j===2||j===6||(i<=1&&(j===3||j===5))||i===0&&j===4?blue:white,white);
 // Short stepped dorsal shin plates, following the original body surface.
 // No long parallel cylinders, and no extra width at the exhaust.
 panel(g,old,[[-.18,-1.61],[.18,-1.61],[.26,-1.31],[.24,-1.05],[-.24,-1.05],[-.26,-1.31]],white,.035);
 panel(g,old,[[-.22,-.94],[.22,-.94],[.26,-.66],[.18,-.34],[-.18,-.34],[-.26,-.66]],white,.040);
 panel(g,old,[[s*.29,-1.33],[s*.37,-1.19],[s*.40,-.89],[s*.33,-.76],[s*.25,-.96]],blue,.028);
 panel(g,old,[[-.095,-.26],[.095,-.26],[.095,-.17],[-.095,-.17]],gold,.023);
 // The original intake, vents, nozzle, engine FX and hardpoints stay intact.
 g.bake();pod.remove(old);
 // Add a segmented metal return ahead of the original rim (same exit size).
 const nozzle=pod.getObjectByName('main-engine-nozzle') as T.Group;
 const n=new Skin(group(nozzle,'r5-nozzle-petals'),1,true);
 for(let i=0;i<12;i++){
  const a=i*Math.PI/6+.035,b=(i+1)*Math.PI/6-.035;
  const p=(r:number,t:number,z:number):Point=>[r*Math.cos(t),r*Math.sin(t),z];
  const c=i%3===0?steel:gunmetal;
  n.tri(p(.396,a,-.158),p(.396,b,-.158),p(.378,b,.035),c);
  n.tri(p(.396,a,-.158),p(.378,b,.035),p(.378,a,.035),c);
 }
 n.bake();
}
function magazine(rack:T.Group){
 const old=primary(rack),body=group(rack,'r5-magazine-structure'),g=new Skin(body,1,true);
 // Keep the original pack width, height and long hard-edged proportions.
 // The forward armor is shortened slightly to seat an actual recessed face,
 // not a smaller rounded pod or an attached glowing box.
 shell(g,[[-1.08,.22,-.045,.12],[-.79,.39,-.05,.31],[-.24,.40,-.05,.40],[.38,.38,-.05,.40],[.81,.29,-.04,.26],[.94,.20,-.03,.13]],(i,j)=>j===1||j===7||i===0&&j===4?white:navy,ink);
 const shape=[[-.22,-.02],[.22,-.02],[.235,.08],[.165,.19],[-.165,.19],[-.235,.08]];
 // A slanted recess and its metal louvers face both forward and upward.
 g.plate(shape,1.025,.145,navy,0,-.62,true,steel,.105);
 for(const y of [.025,.066,.107])g.plate([[-.107,y],[.107,y],[.102,y+.017],[-.102,y+.017]],.994,.025,gold,0,-.62,false,gunmetal);
 // Local service panels along the top shoulder, not new overall stripes.
 for(const s of [-1,1])panel(g,old,[[s*.16,-.71],[s*.23,-.69],[s*.27,-.51],[s*.19,-.46]],blue,.026);
 g.bake();rack.remove(old);
 // Original red hatch, mounting saddle, latches and launch frame are retained.
}
export function refitFlightR5(plane:T.Group){
 if(plane.userData.airframeStyle!=='legacy')throw Error('R5 requires the production airframe');
 const r=plane.userData.flightRig as FlightRig;
 dorsal(r);for(let i=0;i<2;i++){engine(r.pods[i],i===0?-1:1);magazine(r.missileRacks[i]);}
 // Nose, wing, canopy and tail meshes are intentionally untouched.
 const bounds=new T.Box3();plane.updateMatrixWorld(true);
 plane.traverse(o=>{if(o instanceof T.Mesh&&!r.plumes.includes(o)){o.geometry.computeBoundingBox();bounds.union(o.geometry.boundingBox!.clone().applyMatrix4(o.matrixWorld));}});
 r.inspectionRadius=Math.max(bounds.min.length(),bounds.max.length());
 plane.userData.airframeStyle='astra-r5';return plane;
}
