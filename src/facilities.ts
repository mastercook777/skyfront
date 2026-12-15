import * as T from 'three';
import {militaryMaterial} from './render-style';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {HQ_X,POST_X,LANES} from './map';
import type {UnitKind} from './unit-art';
import {HQ_HULL,BARRACKS_HULL,FACTORY_HULL,ARSENAL_HUB,SILO_CELLS,circleOutline,type Outline} from './facility-layout';
const mat=(color:number,roughness=.78)=>militaryMaterial(color,.10,roughness);
const steel=mat(0x73848a),white=mat(0xc0c9c5),dark=mat(0x26343d),roof=mat(0x465760),concrete=mat(0x858f8a),blue=mat(0x2b649c),orange=mat(0xb45e32),gold=mat(0xd6ac62),green=mat(0x458a77),glass=mat(0x153a48,.28),signal=new T.MeshBasicMaterial({color:0xc3f4ec});
const cube=new T.BoxGeometry(1,1,1);
function box(g:T.Group,w:number,h:number,d:number,m:T.Material,x=0,y=0,z=0){const o=new T.Mesh(cube,m);o.scale.set(w,h,d);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;g.add(o);return o;}
function cyl(g:T.Group,r1:number,r2:number,h:number,m:T.Material,x=0,y=0,z=0,n=8){const o=new T.Mesh(new T.CylinderGeometry(r1,r2,h,n),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;g.add(o);return o;}
function chamfer(g:T.Group,w:number,h:number,d:number,m:T.Material,x=0,y=0,z=0){
 const s=new T.Shape(),r=Math.min(w,d)*.13;s.moveTo(-w/2+r,-d/2);s.lineTo(w/2-r,-d/2);s.lineTo(w/2,-d/2+r);s.lineTo(w/2,d/2-r);s.lineTo(w/2-r,d/2);s.lineTo(-w/2+r,d/2);s.lineTo(-w/2,d/2-r);s.lineTo(-w/2,-d/2+r);s.closePath();
 const geo=new T.ExtrudeGeometry(s,{depth:h,bevelEnabled:false});geo.rotateX(-Math.PI/2);geo.translate(0,-h/2,0);
 const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;g.add(o);return o;
}
// Merge static facility meshes, leaving stateful pad plate, ring and ownership signal separate.
function batch(g:T.Group){
 const by=new Map<T.Material,T.Mesh[]>();for(const c of [...g.children])if(c instanceof T.Mesh&&!Array.isArray(c.material)){const a=by.get(c.material)??[];a.push(c);by.set(c.material,a);}
 for(const [m,list] of by){const geos=list.map(o=>{o.updateMatrix();const geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();geo.applyMatrix4(o.matrix);geo.deleteAttribute('uv');return geo;});const merged=mergeGeometries(geos,false);for(const geo of geos)geo.dispose();if(!merged)throw Error('Facility geometry merge failed');const o=new T.Mesh(merged,m);o.castShadow=true;o.receiveShadow=true;g.add(o);for(const old of list){g.remove(old);if(old.geometry!==cube)old.geometry.dispose();}}
}
function stripe(g:T.Group,x:number,y:number,z:number,w:number,d:number,m:T.Material){box(g,w,.025,d,m,x,y,z);}
function vents(g:T.Group,x:number,y:number,z:number){for(let i=0;i<5;i++)box(g,.12,.32,.045,dark,x+(i-2)*.20,y,z);}
function roofVent(g:T.Group,x:number,y:number,z:number,w:number,d:number){box(g,w,.12,d,dark,x,y,z);for(let i=0;i<5;i++)box(g,w*.80,.065,d*.09,steel,x,y+.09,z+(i-2)*d*.16);}
function hazard(g:T.Group,x:number,y:number,z:number,count:number){for(let i=0;i<count;i++){const o=box(g,.11,.026,.34,gold,x+(i-(count-1)/2)*.24,y,z);o.rotation.y=.54;}}
// Flat paint only: never add collision to working aprons.
function outline(g:T.Group,w:number,d:number,y:number,m:T.Material,x=0,z=0){for(const s of [-1,1]){stripe(g,x+s*w/2,y,z,.065,d,m);stripe(g,x,y,z+s*d/2,w,.065,m);}}
// Primary silhouettes use tapered armor volumes and exposed functional structures.
// All substantial geometry is confined to the same blocked cores; the aprons are flat paint.
function tapered(g:T.Group,w:number,d:number,h:number,top:number,m:T.Material,x=0,y=0,z=0,n=8){
 const geo=new T.CylinderGeometry(top,1,h,n,1,false,Math.PI/8);geo.scale(w/2,1,d/2);
 const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;g.add(o);return o;
}
function hangar(g:T.Group,w:number,d:number,h:number,m:T.Material,x:number,y:number,z:number){
 const s=new T.Shape();s.moveTo(-w/2,0);s.lineTo(-w/2,h*.40);s.lineTo(-w*.34,h*.83);s.lineTo(-w*.13,h);s.lineTo(w*.13,h);s.lineTo(w*.34,h*.83);s.lineTo(w/2,h*.40);s.lineTo(w/2,0);s.closePath();
 const geo=new T.ExtrudeGeometry(s,{depth:d,bevelEnabled:false});geo.translate(0,0,-d/2);const o=new T.Mesh(geo,m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;g.add(o);return o;
}
const coreLight=new T.MeshStandardMaterial({color:0x9ed9e7,emissive:0x4a9bac,emissiveIntensity:.65,roughness:.35});
const brass=mat(0xa98b48),olive=mat(0x66765b),arsenal=mat(0x596675);
// Concave, functional hulls with genuinely cut-out corners and sloped wall armor.
// Shape coordinates are x/-z because extrusion rotates local Y into world -Z.
function footprint(g:T.Group,p:Outline,y:number,h:number,m:T.Material){
 const shape=new T.Shape();p.forEach(([x,z],i)=>i?shape.lineTo(x,-z):shape.moveTo(x,-z));shape.closePath();
 const geo=new T.ExtrudeGeometry(shape,{depth:h,bevelEnabled:false});geo.rotateX(-Math.PI/2);
 const o=new T.Mesh(geo,m);o.position.y=y;o.castShadow=h>.15;o.receiveShadow=true;g.add(o);return o;
}
function inset(p:Outline,sx:number,sz=sx,cx=0,cz=0):Outline{return p.map(([x,z])=>[cx+(x-cx)*sx,cz+(z-cz)*sz] as const);}
function armorPanel(g:T.Group,p:Outline,y:number,h:number,m:T.Material){
 // Loft matching ordered rings. Top is recessed around the origin, preserving the silhouette.
 const shape=new T.Shape();const top=inset(p,.82);top.forEach(([x,z],i)=>i?shape.lineTo(x,-z):shape.moveTo(x,-z));shape.closePath();
 const cap=new T.ShapeGeometry(shape);cap.rotateX(-Math.PI/2);cap.translate(0,y+h,0);
 const positions:number[]=[];for(let i=0;i<p.length;i++){const j=(i+1)%p.length,a=p[i],b=p[j],c=top[j],d=top[i];positions.push(a[0],y,a[1],b[0],y,b[1],c[0],y+h,c[1],a[0],y,a[1],c[0],y+h,c[1],d[0],y+h,d[1]);}
 const wall=new T.BufferGeometry();wall.setAttribute('position',new T.Float32BufferAttribute(positions,3));wall.computeVertexNormals();wall.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(positions.length/3*2),2));
 // Outline winding is consistent for the authored hulls. Reverse walls if needed.
 let signed=0;for(let i=0;i<p.length;i++){const j=(i+1)%p.length;signed+=p[i][0]*p[j][1]-p[j][0]*p[i][1];}
 if(signed>0){for(let i=0;i<positions.length;i+=9){for(let k=0;k<3;k++){const v=positions[i+3+k];positions[i+3+k]=positions[i+6+k];positions[i+6+k]=v;}}wall.setAttribute('position',new T.Float32BufferAttribute(positions,3));wall.computeVertexNormals();}
 const geom=mergeGeometries([cap.index?cap.toNonIndexed():cap,wall],false);if(!geom)throw Error('Armor panel loft failed');cap.dispose();wall.dispose();
 const o=new T.Mesh(geom,m);o.castShadow=o.receiveShadow=true;g.add(o);return o;
}
function beam(g:T.Group,a:T.Vector3,b:T.Vector3,r:number,m:T.Material){const v=b.clone().sub(a),o=cyl(g,r,r,v.length(),m);o.position.copy(a).add(b).multiplyScalar(.5);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return o;}
export function createHQ(enemy=false,battle=false){
 const g=new T.Group(),team=enemy?orange:blue;g.name=enemy?'hq-orange':'hq-blue';g.position.set(enemy?HQ_X:-HQ_X,0,0);g.rotation.y=enemy?-Math.PI/2:Math.PI/2;
 // Multi-lobed command ship: no surrounding square slab, each lobe ends at the hull edge.
 footprint(g,HQ_HULL,.09,.34,dark);footprint(g,inset(HQ_HULL,.97),.43,.62,steel);armorPanel(g,HQ_HULL,1.05,1.15,team);
 const spine:Outline=[[-1.54,-3.6],[1.54,-3.6],[2.10,-2.18],[1.88,.6],[1.28,2.38],[-1.28,2.38],[-1.88,.6],[-2.10,-2.18]];
 footprint(g,spine,1.8,.68,roof);armorPanel(g,spine,2.48,.82,white);
 // Tall offset command capsule and large dark sensor ring.
 tapered(g,3.55,3.85,1.17,.77,dark,0,3.44,-1.10);
 tapered(g,3.30,3.56,.78,.86,team,0,4.23,-1.10);
 tapered(g,2.52,2.77,.32,.82,white,0,4.78,-1.10);
 cyl(g,.82,1.05,.24,dark,0,5.03,-1.10,10);
 cyl(g,.60,.72,.10,coreLight,0,5.20,-1.10,10);
 for(let i=0;i<8;i++){const ang=i*Math.PI/4,window=box(g,.70,.31,.10,glass,Math.sin(ang)*1.33,4.26,-1.10+Math.cos(ang)*1.42);window.rotation.y=ang;}
 // Wide side-mounted armored power shoulders, split by exposed dark machinery.
 for(const s of [-1,1]){
  const lobe:Outline=[[s*1.75,-1.48],[s*3.38,-1.35],[s*3.96,-.55],[s*3.96,1.05],[s*3.22,1.88],[s*1.75,1.58]];
  const ordered=s===1?lobe:[...lobe].reverse();footprint(g,ordered,1.62,.62,dark);armorPanel(g,ordered,2.24,.66,team);
  if(battle){
   roofVent(g,s*2.89,2.94,.08,.89,1.64);
   for(const x of [-.51,.51])box(g,.087,.08,1.64,white,s*2.89+x,2.94,.08);
   for(const z of [-.4,.40])box(g,.134,.075,.48,signal,s*3.64,2.912,z);
  }else for(const z of [-.63,.05,.73])box(g,.72,.13,.39,steel,s*2.89,2.91,z);
  const pipe=box(g,.40,.40,1.72,roof,s*1.72,2.42,-1.35);pipe.rotation.y=s*.16;
  box(g,.13,.23,.69,signal,s*3.78,1.59,.46);
  // Separate visible anchoring shoes follow the lobe, not a square plinth.
  tapered(g,1.22,1.10,.32,.75,dark,s*3.14,.32,1.48,6);
 }
 // Projecting forward armored docking throat and thick doors, facing the field.
 const nose:Outline=[[-1.37,.80],[1.37,.80],[1.33,3.77],[.92,4.58],[-.92,4.58],[-1.33,3.77]];
 footprint(g,nose,.40,1.36,roof);armorPanel(g,nose,1.76,.55,team);
 box(g,1.65,1.02,.13,dark,0,.98,4.51);for(let i=0;i<4;i++)box(g,1.50,.07,.065,steel,0,.63+i*.21,4.59);
 for(const s of [-1,1]){box(g,.19,.37,.13,signal,s*1.00,1.28,4.38);stripe(g,s*.82,.113,5.15,.12,.87,gold);}
 cyl(g,.54,.69,.24,dark,0,2.72,2.06,8);tapered(g,1.22,1.34,.46,.8,team,0,3.04,2.06);
 const gun=cyl(g,.13,.18,1.32,steel,0,3.09,2.86,8);gun.rotation.x=Math.PI/2;
 if(battle){
  for(const s of [-1,1]){
   box(g,.18,.08,1.42,white,s*.90,2.337,3.055);
   for(let i=0;i<(enemy?2:1);i++)box(g,.52,.065,enemy?.145:.31,enemy?gold:white,s*.51,2.344,3.46+i*.32).rotation.y=s*.37;
   box(g,.15,.22,.63,glass,s*1.32,4.25,-1.08);
   box(g,.085,.091,.46,signal,s*1.419,4.25,-1.08);
  }
  for(let i=0;i<8;i++){
   const a=i*Math.PI/4;
   box(g,.27,.06,.125,white,Math.sin(a)*.905,5.107,-1.10+Math.cos(a)*.905).rotation.y=a;
  }
 }
 batch(g);return g;
}
export const OUTPOST_BEACON_Y=[2.58,3.49,3.79] as const;
export const OUTPOST_BEACON_POS=[[0,-1.68],[0,-1.72],[0,-1.65]] as const;
export function createOutpost(index:number,battle=false){
 const g=new T.Group();g.name='outpost-'+['A','B','C'][index];g.position.set(POST_X,0,LANES[index]);
 if(index===0){
  // Forked deployable barracks: two armored personnel pods around an open assembly notch.
  footprint(g,BARRACKS_HULL,.09,.27,dark);footprint(g,inset(BARRACKS_HULL,.97),.36,.27,steel);
  for(const s of [-1,1]){
   const pod:Outline=[[s*.84,-1.40],[s*1.93,-1.40],[s*2.43,-.88],[s*2.43,1.50],[s*1.89,2.39],[s*1.02,2.39],[s*.84,1.34]];
   const ordered=s===1?pod:[...pod].reverse();footprint(g,ordered,.63,.68,olive);armorPanel(g,ordered,1.31,.54,white);
   for(const z of [-.8,0,.8])box(g,.10,.24,.45,glass,s*2.37,1.18,z);
   box(g,.63,.68,.11,dark,s*1.45,.94,2.35);box(g,.55,.15,.12,signal,s*1.45,1.44,2.35);
   for(const z of [-.65,.20,.95]){const rib=box(g,.81,.085,.14,roof,s*1.56,1.87,z);rib.rotation.y=s*.13;}
   stripe(g,s*1.45,.111,3.0,.55,.65,white);
   if(battle){
    roofVent(g,s*1.55,1.89,1.29,.59,.66);
    for(const z of [-.42,.25])box(g,.55,.055,.165,olive,s*1.55,1.879,z);
   }
  }
  const spine:Outline=[[-.92,-2.55],[.92,-2.55],[1.15,-1.46],[.73,.70],[-.73,.70],[-1.15,-1.46]];
  footprint(g,spine,.62,.68,roof);armorPanel(g,spine,1.30,.58,olive);
  cyl(g,.49,.58,.18,dark,0,2.37,-1.68,8);cyl(g,.16,.25,.52,steel,0,2.04,-1.68,8);
  for(const x of [-.56,0,.56])stripe(g,x,.112,2.55,.16,.88,white);
 }else if(index===1){
  // U-shaped armored motor works. Its open mouth and deep negative space are the defining shape.
  footprint(g,FACTORY_HULL,.09,.32,dark);footprint(g,inset(FACTORY_HULL,.97),.41,.37,steel);
  for(const s of [-1,1]){
   const wing:Outline=[[s*1.14,-1.78],[s*2.30,-1.78],[s*2.45,-.9],[s*2.45,1.77],[s*1.87,2.30],[s*1.14,2.30]];
   const ordered=s===1?wing:[...wing].reverse();footprint(g,ordered,.78,1.02,roof);armorPanel(g,ordered,1.8,.47,steel);
   for(const z of [-1.20,1.58]){box(g,.42,.94,.47,brass,s*1.75,2.56,z);box(g,.62,.25,.60,gold,s*1.75,3.05,z);}
   box(g,.45,.37,3.03,gold,s*1.75,3.11,.14);
   box(g,.11,.56,1.20,dark,s*2.40,1.30,-.05);
   stripe(g,s*.85,.112,2.95,.12,1.28,gold);
   if(battle){
    roofVent(g,s*1.75,2.303,.18,.82,1.57);
    for(const z of [-.21,.11,.43])box(g,.475,.058,.131,dark,s*1.75,3.312,z).rotation.y=s*.42;
    box(g,.44,.1,.074,signal,s*1.73,1.48,2.316);
   }
  }
  const back:Outline=[[-1.88,-2.53],[1.88,-2.53],[2.18,-1.89],[1.12,-.18],[-1.12,-.18],[-2.18,-1.89]];
  footprint(g,back,.75,1.42,roof);armorPanel(g,back,2.17,.62,steel);
  box(g,2.03,1.15,.09,dark,0,1.30,-.19);for(let i=0;i<5;i++)box(g,1.90,.06,.08,steel,0,.86+i*.19,-.13);
  box(g,3.80,.43,.54,gold,0,3.16,-.85);box(g,.78,.25,.72,dark,0,3.34,-.85);
  box(g,.44,.44,.40,steel,0,2.75,-.85);beam(g,new T.Vector3(0,2.55,-.85),new T.Vector3(0,1.86,-.85),.075,steel);
  cyl(g,.49,.63,.22,roof,0,3.29,-1.72,8);box(g,.76,.36,.62,dark,0,2.99,-1.72);
  hazard(g,0,.115,3.35,8);
 }else{
  // Three individually anchored launch/munition cells arranged as a triangular cluster.
  footprint(g,ARSENAL_HUB,.09,.43,dark);footprint(g,inset(ARSENAL_HUB,.92),.52,.52,roof);
  for(const s of SILO_CELLS){
   footprint(g,circleOutline(s.x,s.z,s.r),.09,.34,dark);
   cyl(g,s.r*.82,s.r,.48,steel,s.x,.66,s.z,12);
   cyl(g,s.r*.70,s.r*.82,s.h-1.25,arsenal,s.x,(s.h-1.25)/2+.90,s.z,12);
   cyl(g,s.r*.74,s.r*.74,.21,gold,s.x,1.12,s.z,12);
   cyl(g,s.r*.72,s.r*.72,.17,white,s.x,s.h-.36,s.z,12);
   cyl(g,s.r*.48,s.r*.70,.27,roof,s.x,s.h-.14,s.z,12);
   cyl(g,s.r*.34,s.r*.42,.10,dark,s.x,s.h+.05,s.z,12);
   if(battle)for(let i=0;i<4;i++){
    const a=i*Math.PI/2+Math.PI/4;
    box(g,.24,.068,.129,gold,s.x+Math.sin(a)*s.r*.429,s.h+.028,s.z+Math.cos(a)*s.r*.429).rotation.y=a;
   }
   for(let i=0;i<4;i++){const ang=i*Math.PI/2,o=box(g,.13,.85,.13,steel,s.x+Math.sin(ang)*s.r*.77,1.63,s.z+Math.cos(ang)*s.r*.77);o.rotation.y=ang;}
  }
  for(const s of [-1,1]){beam(g,new T.Vector3(0,.75,-.78),new T.Vector3(s*1.28,.75,.50),.16,steel);hazard(g,s*1.22,.114,2.18,3);}
  cyl(g,.50,.62,.25,dark,0,3.55,-1.65,8);
 }
 batch(g);return g;
}
const icons:Record<UnitKind,number[][]>={infantry:[[0,0,.15,1.15],[-.34,.32,.20,.58],[.34,.32,.20,.58]],tank:[[0,0,1.2,.22],[0,.20,.36,.76]],artillery:[[0,0,.82,.26],[0,.40,.17,1.0]],aa:[[-.27,0,.19,1],[.27,0,.19,1]],repair:[[0,0,.23,1.0],[0,0,1.0,.23]],helicopter:[[0,0,.20,1.10],[0,0,1.25,.12]],rocket:[[0,0,.30,1.1],[.36,.22,.24,.75]],heavyTank:[[0,0,1.3,.3],[-.25,.22,.22,.85],[.25,.22,.22,.85]]};
export function createSupplyPad(kind:UnitKind,enemy=false){
 const root=new T.Group(),staticPart=new T.Group();root.add(staticPart);
 chamfer(staticPart,4.85,.15,4.85,dark,0,.045);chamfer(staticPart,4.62,.08,4.62,steel,0,.115);
 const plate=new T.Mesh(new T.BoxGeometry(4.45,.10,4.45),mat(enemy?0x935b41:0x526a70));plate.position.y=.15;plate.receiveShadow=true;root.add(plate);
 const ring=new T.Mesh(new T.RingGeometry(1.85,1.94,40,1,0,Math.PI*2),new T.MeshBasicMaterial({color:enemy?0xffb78a:0x829b97,side:T.DoubleSide,transparent:true,opacity:.88,depthWrite:false}));ring.rotation.x=-Math.PI/2;ring.position.y=.215;root.add(ring);
 for(const x of [-1.94,1.94])for(const z of [-1.94,1.94]){box(staticPart,.43,.12,.43,dark,x,.23,z);box(staticPart,.27,.055,.27,signal,x,.313,z);}
 for(const s of [-1,1]){stripe(staticPart,s*2.10,.216,0,.10,3.12,enemy?orange:blue);for(let i=0;i<3;i++)stripe(staticPart,s*(1.43+i*.16),.216,-2.03,.075,.29,gold);}
 for(const [x,z,w,d] of icons[kind])stripe(staticPart,x,.217,z+1.15,w,d,white);
 batch(staticPart);return {root,plate,ring};
}
export function repairMark(enemy=false){
 const g=new T.Group(),side=enemy?-1:1,x=(HQ_X-5)*-side;g.position.set(x,.108,0);
 const m=new T.MeshBasicMaterial({color:0x9bd9b0,side:T.DoubleSide,depthWrite:false,transparent:true,opacity:.62});
 // Unobtrusive dashed boundary of the actual rectangular service area.
 for(const z of [-12,12])for(let i=-10;i<=10;i+=2){const mark=new T.Mesh(new T.PlaneGeometry(1.05,.12),m);mark.rotation.x=-Math.PI/2;mark.position.set(i,0,z);g.add(mark);}
 for(const a of [-11,11])for(let z=-10;z<=10;z+=2){const mark=new T.Mesh(new T.PlaneGeometry(.12,1.05),m);mark.rotation.x=-Math.PI/2;mark.position.set(a,0,z);g.add(mark);}
 for(const z of [-9.8,9.8]){const mark=new T.Mesh(new T.PlaneGeometry(1.4,.22),m);mark.rotation.x=-Math.PI/2;mark.position.set(side*7,0,z);const vert=mark.clone();vert.rotation.z=Math.PI/2;g.add(mark,vert);}
 // The service perimeter has a single opacity and transform. Merge without
 // the facility batcher's shadow flags or changing its physical rectangle.
 const parts=(g.children as T.Mesh[]).map(mark=>{mark.updateMatrix();return mark.geometry.clone().applyMatrix4(mark.matrix);});
 const geo=mergeGeometries(parts);
 for(const part of parts)part.dispose();
 if(geo){
  for(const original of new Set((g.children as T.Mesh[]).map(o=>o.geometry)))original.dispose();
  g.clear();g.add(new T.Mesh(geo,m));
 }
 return g;
}

// Low open maintenance apron and offset workshop. The workshop footprint is
// shared with map collision; all markings and apron fixtures are traversable.
export function createRepairStation(outward:1|-1){
 const g=new T.Group(),z=outward*3.1;
 // Forked service tracks and open maintenance zone, no large square deck.
 for(const x of [-1.76,1.76]){chamfer(g,.74,.07,4.75,concrete,x,.12,0);stripe(g,x,.171,0,.09,4.45,white);}
 stripe(g,0,.123,0,1.72,.47,white);stripe(g,0,.132,0,.47,1.72,white);
 const p:Outline=[[-1.58,-.98],[-.95,-1.08],[.95,-1.08],[1.58,-.98],[1.58,.76],[.90,1.08],[-.90,1.08],[-1.58,.76]].map(([x,d])=>[x,z+d] as const);
 footprint(g,p,.10,.62,dark);
 // Equipment side pods and elevated service beam. Old workshop collision bounds retained.
 for(const s of [-1,1]){
  chamfer(g,.78,1.15,1.95,steel,s*1.12,1.07,z);
  box(g,.47,.52,.40,green,s*1.10,1.83,z-outward*.50);
  box(g,.16,.24,.61,signal,s*1.12,1.53,z-outward*.94);
  hazard(g,s*1.76,.173,-outward*1.75,3);
 }
 box(g,2.84,.36,.50,green,0,1.91,z);box(g,1.16,.22,.88,roof,0,2.15,z);
 box(g,.38,.42,.34,steel,0,1.58,z);box(g,.18,.50,.18,dark,0,1.15,z);
 stripe(g,0,2.275,z,.80,.20,white);stripe(g,0,2.29,z,.20,.80,white);
 for(const s of [-1,1]){
  for(const station of [-.83,.83]){
   stripe(g,s*1.76,.175,station,.63,.12,green);
   stripe(g,s*1.76,.175,station+.22,.63,.093,green);
  }
  box(g,.39,.085,.27,signal,s*.978,2.111,z);
 }
 batch(g);return g;
}
