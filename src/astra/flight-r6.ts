import * as T from 'three';
import {Skin,type Point,white,pearl,blue,navy,ink,gunmetal,steel,gold} from './skin';
import type {FlightRig} from '../vehicle';

// Keep the production planform and the complete nose/canopy/wing/tail geometry.
// Vary height, shoulder and keel independently, then inspect each subsystem alone.
export type R6Study='hull'|'engine'|'magazine'|'combined';
type Station=[z:number,w:number,keel:number,chine:number,shoulder:number,crown:number,crownWidth:number];
function ring([z,w,b,c,s,t,k]:Station):Point[]{
 return [[-.62*w,b,z],[.62*w,b,z],[w,c,z],[.77*w,s,z],[k*w,t,z],[-k*w,t,z],[-.77*w,s,z],[-w,c,z]];
}
function chamfer(p:Point[]):Point[]{
 const mix=(a:Point,b:Point):Point=>[a[0]*.91+b[0]*.09,a[1]*.91+b[1]*.09,a[2]*.91+b[2]*.09];
 return p.flatMap((a,i)=>[mix(a,p[(i+p.length-1)%p.length]),mix(a,p[(i+1)%p.length])]);
}
function group(parent:T.Group,name:string){const g=new T.Group();g.name=name;parent.add(g);return g;}
function primary(parent:T.Group){const mesh=parent.children.find(o=>o instanceof T.Mesh);if(!mesh)throw Error('Missing production shell '+parent.name);return mesh;}
function shell(g:Skin,rows:Station[],paint:(i:number,j:number)=>number,cap=white){
 g.join(rows.map(r=>chamfer(ring(r))),(i,j)=>{const face=Math.floor(j/2);return j%2?paint(i,face):paint(i,face)===paint(i,(face+7)%8)?paint(i,face):pearl;},cap,gunmetal);
}
function dorsal(r:FlightRig){
 const old=primary(r.fuselage),g=new Skin(group(r.fuselage,'r6-structural-hull'),1,true);
 // Width and station positions match the original. Broader shoulders and a
 // deeper keel add volume; a modest crown replaces the flat top, not a rail.
 const rows:Station[]=[[-2.94,.45,-.22,.01,.17,.22,.22],[-2.48,.68,-.36,.015,.28,.38,.35],[-1.45,.83,-.45,.035,.39,.55,.60],[-.35,.94,-.45,.035,.39,.56,.58],[.42,.74,-.40,.04,.32,.46,.34],[1.08,.57,-.30,.05,.28,.36,.20],[1.40,.47,-.24,.05,.24,.30,.12]];
 shell(g,rows,(i,j)=>j===0||j===1||j===7?navy:j===4&&i>=1&&i<=3?blue:white);
 // Short number marks follow the actual crown plane, not a raised armor strip.
 const y=(z:number)=>{const a=rows[2],b=rows[3];return T.MathUtils.lerp(a[5],b[5],(z-a[0])/(b[0]-a[0]))+.006;};
 for(const x of [-.13,.07]){const a:Point=[x-.05,y(-1.00),-1.00],b:Point=[x+.04,y(-1.00),-1.00],c:Point=[x+.13,y(-.70),-.70],d:Point=[x+.04,y(-.70),-.70];g.tri(a,c,b,white);g.tri(a,d,c,white);}
 g.bake();r.fuselage.remove(old);
 // Preserve the wing roots and their silhouette; only fill the lower junction.
 for(const s of [-1,1]){
  const fair=new Skin(group(r.fuselage,'r6-wing-root-keel'),s,true);
  shell(fair,[[-1.95,.12,-.28,-.12,.03,.10,.60],[-1.40,.23,-.32,-.10,.06,.13,.65],[-.65,.25,-.30,-.09,.07,.15,.65],[.20,.11,-.20,-.06,.04,.10,.55]].map(([z,w,b,c,h,t,k])=>[z,w,b,c,h,t,k] as Station),(_,j)=>j===0?gunmetal:white);
  // Move the fairing out to the wing/pod seam, not outside the planform.
  fair.bake();r.fuselage.children[r.fuselage.children.length-1].position.x=s*.79;
 }
}
function engine(pod:T.Group){
 const old=primary(pod),g=new Skin(group(pod,'r6-calf-shell'),1,true);
 // Continuous calf-style armor: broader outer facets in the rear half,
 // narrowed ankle around the unchanged nozzle and compact forward intake.
 const rows:Station[]=[[-1.88,.38,-.31,-.035,.24,.29,.53],[-1.65,.48,-.41,-.04,.35,.44,.59],[-1.28,.53,-.47,-.015,.41,.49,.61],[-.72,.52,-.46,.015,.36,.44,.59],[-.23,.51,-.41,.025,.33,.43,.59],[.42,.51,-.38,.035,.32,.43,.60],[.80,.44,-.30,.035,.26,.39,.60]];
 shell(g,rows,(i,j)=>j===0||j===1||j===7?navy:(j===2||j===6)&&i<3?blue:j===4&&i===0?blue:white);
 // Two short, shaped side armor returns, built into the flank rather than
 // stacked along the dorsal surface. They leave the engine collar exposed.
 for(const s of [-1,1]){
  const side=new Skin(group(pod,'r6-calf-side'),s,true);
  const loops:Point[][]=[
   [[.26,-.15,-1.72],[.42,-.15,-1.72],[.43,.03,-1.72],[.28,.08,-1.72]],
   [[.32,-.23,-1.35],[.54,-.17,-1.35],[.54,.09,-1.35],[.38,.20,-1.35]],
   [[.34,-.19,-.83],[.51,-.12,-.83],[.51,.10,-.83],[.38,.17,-.83]],
   [[.31,-.09,-.50],[.46,-.07,-.50],[.47,.07,-.50],[.35,.11,-.50]]
  ];side.join(loops,(_,j)=>j===0?navy:j===1?white:pearl,white,navy);side.bake();
 }
 g.bake();pod.remove(old);
 // Original nozzle, intake lip and plume are untouched; add metal segment
 // faces inside the rim only (no nozzle diameter change).
 const nozzle=pod.getObjectByName('main-engine-nozzle') as T.Group;
 const n=new Skin(group(nozzle,'r6-nozzle-metal'),1,true);
 for(let i=0;i<12;i++){const a=i*Math.PI/6+.04,b=(i+1)*Math.PI/6-.04;const p=(r:number,t:number,z:number):Point=>[r*Math.cos(t),r*Math.sin(t),z];n.tri(p(.398,a,-.16),p(.378,b,.025),p(.398,b,-.16),i%3?gunmetal:steel);n.tri(p(.398,a,-.16),p(.378,a,.025),p(.378,b,.025),i%3?gunmetal:steel);}n.bake();
}
function magazine(rack:T.Group,detail=false){
 const old=primary(rack),g=new Skin(group(rack,'r6-integrated-magazine'),1,true);
 const rows:Station[]=[[-1.08,.22,-.08,.015,.09,.12,.50],[-.79,.39,-.13,.035,.24,.31,.64],[-.24,.40,-.12,.055,.32,.40,.67],[.38,.38,-.12,.055,.32,.40,.65],[.73,.32,-.11,.035,.21,.29,.59],[.96,.23,-.10,.015,.10,.16,.53],[1.06,.19,-.09,.005,.07,.12,.54]];
 const loops=rows.map(r=>chamfer(ring(r)));
 if(detail){
  // Full-width forward/upward-facing cooling mouth. Real lip, return and
  // dark throat; the red hatch and the existing saddle remain in place.
  const centerY=.075,front=1.065,slope=-.73;
  const mouth=chamfer([[-.225,-.085,0],[.225,-.085,0],[.292,-.023,0],[.285,.155,0],[.205,.242,0],[-.205,.242,0],[-.285,.155,0],[-.292,-.023,0]]);
  const rim=(k:number,depth:number):Point[]=>mouth.map(([x,y])=>{
   const yy=centerY+(y-centerY)*k;return [x*k,yy,front+slope*(yy-centerY)-depth];
  });
  const frames=[...loops.slice(0,5),rim(1,0),rim(.83,-.006),rim(.78,.115)];
  g.join(frames,(i,j)=>i===frames.length-3?steel:i===frames.length-2?gunmetal:Math.floor(j/2)===0?ink:Math.floor(j/2)===1||Math.floor(j/2)===7?navy:0x395b87,ink,gunmetal);
  const vent=group(rack,'r7-cooling-grille'),h=new Skin(vent,1,true);
  // Three solid, non-emissive brass alloy slats. Their face follows the
  // mouth angle and sits forward of the throat but behind the rim.
  for(const y of [-.012,.062,.136]){
   h.plate([[-.183,y],[.183,y],[.183,y+.032],[-.183,y+.032]],front-slope*centerY-.044,.033,gold,0,slope,false,gunmetal);
  }
  h.bake();
  vent.userData.mouthWidth=.584;vent.userData.clearWidth=.584*.83;vent.userData.slats=3;
 }else{
 // The final loops turn back into the shell: a real hollow face, not a cap
 // with a black panel pasted over it.
 const mouth=loops[loops.length-1],cx=0,cy=.015;
 const inset=(factor:number,z:number):Point[]=>mouth.map(([x,y])=>[cx+(x-cx)*factor,cy+(y-cy)*factor,z]);
 g.join([...loops,inset(.77,1.075),inset(.68,.94)],(i,j)=>i>=loops.length-1?i===loops.length-1?steel:gunmetal:Math.floor(j/2)===0?ink:Math.floor(j/2)===1||Math.floor(j/2)===7?navy:0x395b87,ink,gunmetal);
 for(const y of [-.025,.022,.069])g.plate([[-.091,y],[.091,y],[.091,y+.015],[-.091,y+.015]],1.055,.025,gold,0,-.10,false,gunmetal);
 }
 g.bake();rack.remove(old);
 // Low tapered fairing bridges the rack to the wing root without moving it.
 const saddle=rack.getObjectByName('pack-mounting-saddle') as T.Group;
 if(saddle){saddle.clear();const h=new Skin(saddle,1,true);shell(h,[[-1.12,.20,-.26,-.15,-.065,-.025,.65],[-.74,.39,-.28,-.15,-.045,.035,.62],[.44,.37,-.27,-.14,-.05,.025,.62],[.94,.23,-.21,-.13,-.07,-.04,.55]],(_,j)=>j===0||j===1||j===7?gunmetal:navy);h.bake();}
}
export function refitFlightR6(plane:T.Group,study:R6Study='combined',detail=false){
 if(plane.userData.airframeStyle!=='legacy')throw Error('R6 requires production proportions');
 const r=plane.userData.flightRig as FlightRig;
 if(study==='hull'||study==='combined')dorsal(r);
 for(let i=0;i<2;i++){if(study==='engine'||study==='combined')engine(r.pods[i]);if(study==='magazine'||study==='combined')magazine(r.missileRacks[i],detail);}
 if(detail)restoreFlightDetails(r);
 const bounds=new T.Box3();plane.updateMatrixWorld(true);plane.traverse(o=>{if(o instanceof T.Mesh&&!r.plumes.includes(o)){o.geometry.computeBoundingBox();bounds.union(o.geometry.boundingBox!.clone().applyMatrix4(o.matrixWorld));}});
 r.inspectionRadius=Math.max(bounds.min.length(),bounds.max.length());plane.userData.airframeStyle=detail?'astra-r7':'astra-r6';plane.userData.r6Study=study;return plane;
}

// R7 restores the service markings removed along with the old hull. Sample
// the actual baked triangles in local space, so every stroke follows the
// new surface instead of hovering above or intersecting it.
type Stroke={path:readonly (readonly [number,number])[],width:number,color:number};
const line=(path:Stroke['path'],width:number,color:number):Stroke=>({path,width,color});
const seam=0x8799a9,blueSeam=0x24436c,serviceGold=0xe5b34d,serviceRed=0xc9323d;
function projectDetail(surface:T.Object3D,strokes:Stroke[],name:string){
 const faces:Point[][]=[];
 surface.traverse(o=>{if(!(o instanceof T.Mesh))return;const pos=o.geometry.attributes.position,idx=o.geometry.index;
  for(let i=0;i<(idx?.count??pos.count);i+=3){const face:Point[]=[];for(let j=0;j<3;j++){const k=idx?idx.getX(i+j):i+j;face.push([pos.getX(k),pos.getY(k),pos.getZ(k)]);}faces.push(face);}
 });
 const ray=new T.Ray(),a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),hit=new T.Vector3();
 const sample=(x:number,z:number):Point|undefined=>{
  let y=-Infinity;ray.origin.set(x,4,z);ray.direction.set(0,-1,0);
  for(const tri of faces){a.set(...tri[0]);b.set(...tri[1]);c.set(...tri[2]);if(ray.intersectTriangle(a,b,c,false,hit))y=Math.max(y,hit.y);}
  return Number.isFinite(y)?[x,y+.009,z]:undefined;
 };
 const target=group(surface as T.Group,name),g=new Skin(target,1,true);
 for(const {path,width,color} of strokes)for(let i=1;i<path.length;i++){
  const [x,z]=path[i-1],[u,v]=path[i],dx=u-x,dz=v-z,l=Math.hypot(dx,dz);if(l<1e-5)continue;
  const nx=-dz/l*width/2,nz=dx/l*width/2,n=Math.ceil(l/.045);
  for(let j=0;j<n;j++){const q=j/n,t=(j+1)/n;
   const a=sample(x+q*dx+nx,z+q*dz+nz),b=sample(x+q*dx-nx,z+q*dz-nz),c=sample(x+t*dx+nx,z+t*dz+nz),d=sample(x+t*dx-nx,z+t*dz-nz);
   if(a&&b&&c&&d){g.tri(a,c,b,color);g.tri(c,d,b,color);}
  }
 }
 g.bake();for(const o of target.children){o.name=name;o.castShadow=false;}
}
function restoreFlightDetails(r:FlightRig){
 const hull=r.fuselage.getObjectByName('r6-structural-hull')!;
 const strokes:Stroke[]=[
  line([[-.26,-1.29],[.26,-1.29]],.025,blueSeam),
  line([[-.34,-.38],[.34,-.38]],.024,blueSeam),
  line([[-.10,-2.30],[.10,-2.30]],.055,serviceRed),
  line([[-.10,.32],[.10,.32]],.045,serviceRed)
 ];
 for(const s of [-1,1]){
  strokes.push(
   line([[s*.32,-2.21],[s*.43,-1.95],[s*.36,-1.70],[s*.26,-1.70]],.027,seam),
   line([[s*.51,-1.66],[s*.64,-1.40],[s*.66,-.81],[s*.54,-.67]],.027,seam),
   line([[s*.47,-.56],[s*.62,-.52],[s*.51,.02],[s*.34,.18]],.025,seam),
   line([[s*.24,.54],[s*.33,.56],[s*.28,.82]],.025,seam),
   line([[s*.39,-1.89],[s*.47,-1.72]],.055,serviceGold),
   line([[s*.43,-.22],[s*.36,-.06]],.052,serviceGold)
  );
 }
 projectDetail(hull,strokes,'r7-dorsal-panel-lines-and-markings');
 for(let i=0;i<2;i++){
  const pod=r.pods[i],skin=pod.getObjectByName('r6-calf-shell')!,s=i===0?-1:1;
  projectDetail(skin,[
   line([[-.24,-1.35],[.24,-1.35]],.027,seam),
   line([[-.23,-1.12],[-.23,-.81],[.23,-.81],[.23,-1.12]],.026,seam),
   line([[-.19,.34],[.19,.34]],.052,serviceGold),
   line([[s*.30,-1.42],[s*.36,-1.22],[s*.34,-.93]],.027,blueSeam),
   line([[s*.30,-.61],[s*.25,-.41],[s*.13,-.41]],.030,seam),
   line([[-.18,-.17],[.18,-.17]],.028,blueSeam),
   line([[s*.29,-1.52],[s*.20,-1.52]],.050,serviceGold),
  ],'r7-engine-access-panels-and-markings');
  const rack=r.missileRacks[i],pack=rack.getObjectByName('r6-integrated-magazine')!;
  projectDetail(pack,[
   line([[-.23,-.70],[-.29,-.49],[-.30,.40],[-.22,.64]],.024,0x20344d),
   line([[.23,-.70],[.29,-.49],[.30,.40],[.22,.64]],.024,0x20344d),
   line([[-.16,-.66],[.16,-.66]],.045,serviceGold),
   line([[-.17,.64],[.17,.64]],.027,steel)
  ],'r7-pack-service-panels-and-markings');
 }
}
export function refitFlightR7(plane:T.Group){return refitFlightR6(plane,'combined',true);}
