import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {HQ_X,POST_X,LANES} from './map';
import type {UnitKind} from './unit-art';
const mat=(color:number,roughness=.78)=>new T.MeshStandardMaterial({color,roughness});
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
export function createHQ(enemy=false){
 const g=new T.Group(),team=enemy?orange:blue;g.name=enemy?'hq-orange':'hq-blue';g.position.set(enemy?HQ_X:-HQ_X,0,0);g.rotation.y=enemy?-Math.PI/2:Math.PI/2;
 // Citadel: sloping armored foundations, four heavy bastions and a central octagonal command core.
 chamfer(g,10.6,.12,10.6,concrete,0,.08);
 tapered(g,7.45,8.85,.72,.86,dark,0,.48);
 tapered(g,7.15,8.30,1.54,.79,team,0,1.59);
 tapered(g,5.0,5.5,.60,.83,steel,0,2.65,-.48);
 for(const x of [-2.65,2.65])for(const z of [-2.75,2.75]){
  tapered(g,2.05,2.15,1.68,.68,roof,x,1.06,z);
  tapered(g,1.62,1.67,.54,.72,team,x,2.17,z);
  tapered(g,.85,.85,.22,.82,white,x,2.55,z);
  box(g,.54,.09,.54,signal,x,2.70,z);
 }
 // Central angular command tower dominates the outline; no airport-style flat roof.
 tapered(g,4.45,4.45,1.1,.74,dark,0,3.03,-.62);
 tapered(g,3.95,3.95,1.24,.86,team,0,3.91,-.62);
 tapered(g,3.40,3.40,.34,.88,white,0,4.68,-.62);
 cyl(g,1.02,1.29,.28,dark,0,4.94,-.62,8);
 cyl(g,.64,.86,.20,coreLight,0,5.18,-.62,8);
 // Visible segmented command windows and recessed armor strips.
 for(let i=0;i<8;i++){const ang=i*Math.PI/4,part=box(g,.88,.33,.10,glass,Math.sin(ang)*1.57,4.06,-.62+Math.cos(ang)*1.57);part.rotation.y=ang;}
 for(const s of [-1,1]){
  const armor=box(g,1.18,.80,3.85,team,s*2.73,2.20,-.30);armor.rotation.z=s*.28;
  box(g,.13,.31,2.65,white,s*3.31,2.26,-.28);
  roofVent(g,s*2.27,2.63,-.30,.58,1.45);
  box(g,.22,.22,.18,signal,s*1.66,1.80,3.80);
 }
 // Deeply armored front gate; gun is a visual housing for the existing HQ fire, not a new weapon.
 chamfer(g,3.25,1.76,.65,dark,0,1.16,3.24);
 box(g,2.30,1.18,.13,roof,0,1.04,3.59);
 for(let i=0;i<5;i++)box(g,2.26,.075,.08,steel,0,.60+i*.20,3.68);
 for(const s of [-1,1]){box(g,.44,1.52,.48,team,s*1.44,1.19,3.46);hazard(g,s*1.92,.157,4.57,4);}
 cyl(g,.74,.88,.18,dark,0,3.04,2.02);tapered(g,1.48,1.58,.53,.78,team,0,3.36,2.02);
 const gun=cyl(g,.14,.20,1.58,steel,0,3.44,3.06,8);gun.rotation.x=Math.PI/2;
 box(g,.28,.26,.30,dark,0,3.44,3.84);
 outline(g,9.7,9.7,.155,roof);for(const s of [-1,1])stripe(g,s*4.48,.157,0,.12,7.9,team);
 batch(g);return g;
}
// Ownership beacon is mounted at the role-specific roof height, not a common tower.
export const OUTPOST_BEACON_Y=[2.58,3.49,3.79] as const;
export function createOutpost(index:number){
 const g=new T.Group();g.name='outpost-'+['A','B','C'][index];g.position.set(POST_X,0,LANES[index]);
 if(index===0){
  // Two low arched personnel shelters with a central communications spine.
  chamfer(g,4.9,.08,5.8,concrete,0,.07);chamfer(g,3.20,.16,3.18,dark,0,.21);
  for(const s of [-1,1]){
   hangar(g,1.40,2.90,1.54,olive,s*.82,.30,0);
   hangar(g,1.45,.14,1.60,white,s*.82,.30,1.43);
   hangar(g,1.02,.09,1.15,dark,s*.82,.30,1.53);
   box(g,.62,.76,.07,roof,s*.82,.73,1.59);
   box(g,.72,.18,.09,glass,s*.82,1.24,1.59);
   for(const z of [-.96,0,.96]){const rib=hangar(g,1.44,.075,1.57,roof,s*.82,.30,z);rib.castShadow=false;}
   stripe(g,s*.82,.133,2.38,.55,.83,white);
  }
  box(g,.43,.85,1.70,dark,0,.70,-.15);
  cyl(g,.15,.23,.77,steel,0,1.82,0,8);cyl(g,.58,.64,.19,roof,0,2.36,0,8);
  // Formation paint on the traversable apron.
  for(const x of [-1.5,0,1.5]){stripe(g,x,.134,2.78,.55,.10,white);}
 }else if(index===1){
  // Open portal crane: the negative space and yellow gantry are visible from above.
  chamfer(g,5.6,.08,4.8,concrete,0,.07);chamfer(g,3.18,.16,3.18,dark,0,.21);
  for(const s of [-1,1]){
   box(g,.60,1.10,2.92,roof,s*1.15,.84,0);
   box(g,.39,2.35,.46,brass,s*1.30,1.63,-1.13);
   box(g,.39,2.35,.46,brass,s*1.30,1.63,1.13);
   box(g,.45,.36,2.74,gold,s*1.30,2.86,0);
   box(g,.10,.45,1.26,steel,s*1.47,.95,0);
   stripe(g,s*.74,.309,0,.11,2.58,gold);
   stripe(g,s*.74,.134,2.07,.11,1.12,gold);
  }
  // Back wall and open front; crossbeam and suspended trolley leave the bay roof open.
  box(g,1.86,1.45,.35,steel,0,1.03,-1.40);
  box(g,2.76,.39,.49,gold,0,3.05,.13);
  box(g,1.39,.18,.72,dark,0,3.25,.13);
  box(g,.42,.47,.52,roof,0,2.62,.13);cyl(g,.07,.07,.76,steel,0,2.10,.13,6);
  box(g,.44,.22,.42,dark,0,1.67,.13);
  hazard(g,0,.136,2.30,8);
 }else{
  // Four tall armored silo cells, with open gaps between them; clearly not a rectangular building.
  cyl(g,2.75,2.75,.08,concrete,0,.07,0,6);
  cyl(g,1.55,1.66,.26,roof,0,.25,0,8);
  for(const x of [-.77,.77])for(const z of [-.77,.77]){
   cyl(g,.64,.70,.43,dark,x,.62,z,8);
   cyl(g,.55,.62,1.83,arsenal,x,1.72,z,10);
   cyl(g,.59,.59,.14,gold,x,1.27,z,10);
   cyl(g,.58,.58,.15,white,x,2.48,z,10);
   cyl(g,.45,.57,.32,roof,x,2.78,z,10);
   cyl(g,.32,.41,.12,dark,x,3.00,z,10);
   box(g,.18,.075,.43,gold,x,3.10,z);
  }
  cyl(g,.22,.30,.82,dark,0,2.84,0,8);cyl(g,.59,.65,.22,roof,0,3.56,0,8);
  for(const s of [-1,1])hazard(g,s*1.04,.135,2.01,4);
 }
 batch(g);return g;
}
const icons:Record<UnitKind,number[][]>={infantry:[[0,0,.15,1.15],[-.34,.32,.20,.58],[.34,.32,.20,.58]],tank:[[0,0,1.2,.22],[0,.20,.36,.76]],artillery:[[0,0,.82,.26],[0,.40,.17,1.0]],aa:[[-.27,0,.19,1],[.27,0,.19,1]],repair:[[0,0,.23,1.0],[0,0,1.0,.23]]};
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
 const g=new T.Group(),side=enemy?-1:1,x=(HQ_X-5)*-side;g.position.set(x,.075,0);
 const m=new T.MeshBasicMaterial({color:0x9bd9b0,side:T.DoubleSide,depthWrite:false,transparent:true,opacity:.62});
 // Unobtrusive dashed boundary of the actual rectangular service area.
 for(const z of [-12,12])for(let i=-10;i<=10;i+=2){const mark=new T.Mesh(new T.PlaneGeometry(1.05,.12),m);mark.rotation.x=-Math.PI/2;mark.position.set(i,0,z);g.add(mark);}
 for(const a of [-11,11])for(let z=-10;z<=10;z+=2){const mark=new T.Mesh(new T.PlaneGeometry(.12,1.05),m);mark.rotation.x=-Math.PI/2;mark.position.set(a,0,z);g.add(mark);}
 for(const z of [-9.8,9.8]){const mark=new T.Mesh(new T.PlaneGeometry(1.4,.22),m);mark.rotation.x=-Math.PI/2;mark.position.set(side*7,0,z);const vert=mark.clone();vert.rotation.z=Math.PI/2;g.add(mark,vert);}return g;
}

// Low open maintenance apron and offset workshop. The workshop footprint is
// shared with map collision; all markings and apron fixtures are traversable.
export function createRepairStation(outward:1|-1){
 const g=new T.Group(),z=outward*3.1;
 chamfer(g,6.4,.09,5.6,concrete,0,.055,0);
 chamfer(g,4.1,.055,3.7,roof,0,.12,0);
 for(const x of [-1.65,1.65])stripe(g,x,.16,0,.12,3.3,white);
 for(const z1 of [-1.55,1.55])for(const x of [-1.5,1.5])stripe(g,x,.16,z1,.75,.14,gold);
 // Pale medical cross inlaid in the service deck, not a unit loading tile.
 stripe(g,0,.16,0,1.85,.57,white);stripe(g,0,.16,0,.57,1.85,white);
 chamfer(g,3.2,1.65,2.2,steel,0,.92,z);
 chamfer(g,3.2,.32,2.2,dark,0,1.91,z);
 chamfer(g,2.9,.16,1.98,green,0,2.14,z);
 const face=z-outward*1.105;
 box(g,1.65,1.06,.06,dark,0,.78,face);
 for(let i=0;i<5;i++)box(g,1.5,.075,.025,roof,0,.37+i*.20,face-outward*.05);
 for(const x of [-1.25,1.25]){box(g,.27,1.15,.13,white,x,.84,face);box(g,.19,.22,.15,signal,x,1.42,face);}
 for(const x of [-.95,.95]){box(g,.62,.10,1.24,roof,x,2.25,z);for(const zz of [-.35,0,.35])stripe(g,x,2.31,z+zz,.46,.08,white);}
 stripe(g,0,2.23,z,.76,.23,white);stripe(g,0,2.23,z,.23,.76,white);
 // Workshop shutter frame and maintenance equipment stay within its solid footprint.
 for(const s of [-1,1]){box(g,.075,.44,1.30,glass,s*1.61,1.46,z);box(g,.08,.09,1.35,white,s*1.64,1.72,z);box(g,.21,.27,.09,gold,s*1.08,1.71,face-outward*.08);}
 box(g,2.20,.13,.12,white,0,1.67,face-outward*.07);
 outline(g,3.65,3.25,.159,white);for(const s of [-1,1]){hazard(g,s*1.15,.164,-outward*2.19,4);stripe(g,s*2.55,.112,0,.12,3.5,roof);}

 batch(g);return g;
}
