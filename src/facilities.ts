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
export function createHQ(enemy=false){
 const g=new T.Group(),team=enemy?orange:blue;g.name=enemy?'hq-orange':'hq-blue';g.position.set(enemy?HQ_X:-HQ_X,0,0);g.rotation.y=enemy?-Math.PI/2:Math.PI/2;
 // Local +Z faces the battlefield. Solid upper structures stay inside the existing blocked HQ core.
 chamfer(g,10.8,.30,10.8,concrete,0,.15);chamfer(g,7.5,.50,8.9,dark,0,.57);
 chamfer(g,7.2,1.95,8.4,steel,0,1.72);chamfer(g,7.25,.34,8.45,team,0,2.87);
 chamfer(g,5.7,.72,5.65,roof,0,3.36,-.48);chamfer(g,4.12,.60,3.85,white,0,4.02,-.48);
 chamfer(g,2.95,.23,3.05,team,0,4.43,-.48);
 // Twin armored side modules and command-window band form a distinct HQ silhouette.
 for(const x of [-2.95,2.95]){chamfer(g,1.10,.78,4.8,team,x,2.99,-.38);chamfer(g,.85,.17,4.45,white,x,3.46,-.38);for(const z of [-1.8,-.9,0,.9,1.8])box(g,.68,.09,.11,dark,x,3.57,z-.38);}
 for(const x of [-2.1,2.1]){box(g,.13,.43,2.9,glass,x,3.96,-.48);box(g,.19,.075,2.9,steel,x,4.21,-.48);}
 box(g,2.15,.30,.12,glass,0,3.99,1.48);
 // Armored hangar entrance and clearly framed command gallery.
 box(g,3.55,1.9,.10,dark,0,1.34,4.23);box(g,3.25,1.50,.13,roof,0,1.26,4.29);
 for(let k=0;k<6;k++)box(g,3.22,.065,.06,steel,0,.65+k*.23,4.38);
 for(const x of [-1.95,1.95]){box(g,.27,1.92,.28,white,x,1.35,4.19);box(g,.16,.48,.08,gold,x,1.53,4.36);}
 box(g,4.05,.27,.27,white,0,2.39,4.18);box(g,3.5,.12,.08,team,0,2.43,4.36);
 box(g,3.7,.35,.08,glass,0,3.52,2.40);
 for(const x of [-1.3,-.43,.43,1.3])box(g,.055,.40,.10,steel,x,3.52,2.45);
 for(const x of [-2.85,2.85]){vents(g,x,1.67,4.12);box(g,.48,.48,.08,team,x,2.15,4.13);}
 // Faceted armor cheeks and rear utility block; silhouette remains inside the original blocked core.
 for(const s of [-1,1]){
  chamfer(g,1.04,1.38,2.0,roof,s*2.94,1.55,2.70);
  chamfer(g,.94,.24,1.92,white,s*2.94,2.35,2.70);
  for(const z of [-2.75,-1.45,-.15,1.15]){box(g,.075,1.15,.91,dark,s*3.61,1.66,z);box(g,.10,.12,.82,steel,s*3.66,2.12,z);}
  box(g,.075,.38,3.12,team,s*3.67,2.66,-.70);
  roofVent(g,s*2.52,3.86,-1.32,.78,1.34);
  stripe(g,s*1.47,4.57,-.90,.16,1.65,white);
  stripe(g,s*1.47,4.57,-.12,.52,.16,white);
 }
 box(g,3.12,.68,.16,dark,0,1.82,-4.19);
 for(const x of [-1.25,-.75,-.25,.25,.75,1.25])box(g,.23,.43,.09,steel,x,1.82,-4.30);
 box(g,2.84,.13,.12,team,0,2.31,-4.30);
 for(const s of [-1,1]){box(g,.17,.29,.15,signal,s*1.72,2.58,4.33);hazard(g,s*2.18,.33,4.82,4);}
 // Armored service apron: flush painted bay lanes and inset expansion seams.
 outline(g,9.65,9.65,.321,roof);
 for(const s of [-1,1]){stripe(g,s*4.28,.327,0,.08,7.3,white);stripe(g,s*3.7,.326,4.76,.86,.10,gold);}
 // Rooftop defensive emplacement and antenna; existing combat origin at y4.7 remains above the roof.
 cyl(g,.64,.76,.18,dark,0,4.62,.40);chamfer(g,1.14,.42,1.08,team,0,4.87,.40);const gun=cyl(g,.11,.11,1.28,steel,0,4.92,1.12);gun.rotation.x=Math.PI/2;
 for(const x of [-2.1,2.1]){box(g,.65,.26,.70,roof,x,3.94,-1.6);for(let j=0;j<4;j++)box(g,.44,.08,.07,dark,x,4.11,-1.85+j*.15);}
 cyl(g,.07,.12,1.04,steel,-1.65,4.52,-2.1,6);box(g,.16,.14,.16,signal,-1.65,5.08,-2.1);
 for(const x of [-3.85,3.85])for(const z of [-3.8,3.8]){chamfer(g,.68,.58,.68,dark,x,.55,z);cyl(g,.23,.29,.45,team,x,1.05,z);cyl(g,.28,.28,.09,white,x,1.32,z);}
 for(const x of [-1.4,1.4])stripe(g,x,.326,4.95,.12,.72,gold);
 batch(g);return g;
}
export function createOutpost(index:number){
 const g=new T.Group();g.name='outpost-'+['A','B','C'][index];g.position.set(POST_X,0,LANES[index]);
 cyl(g,4.75,4.75,.045,concrete,0,.09,0,24);cyl(g,3.65,3.9,.26,concrete,0,.20,0,12);cyl(g,2.95,2.95,.10,roof,0,.36,0,12);
 // Distinct infrastructure, all tall geometry within existing 3.3m blocked core.
 if(index===0){
  chamfer(g,2.94,.35,2.94,dark,0,.60);chamfer(g,2.78,1.56,2.72,steel,0,1.52);chamfer(g,2.96,.32,2.94,white,0,2.46);
  box(g,1.63,1.14,.09,dark,0,1.25,1.39);box(g,1.34,.89,.10,roof,0,1.20,1.45);
  for(let i=0;i<4;i++)box(g,1.32,.05,.04,steel,0,.89+i*.21,1.51);
  for(const x of [-1.05,1.05])box(g,.22,.52,.08,gold,x,1.45,1.48);
  box(g,1.86,.24,.09,glass,0,2.08,-1.40);
  for(const x of [-.83,0,.83]){box(g,.56,.28,1.48,roof,x,2.73,-.36);stripe(g,x,2.885,-.36,.26,1.16,white);}
  // Personnel stripes recognizable from the overhead camera.
  for(const x of [-.77,0,.77])stripe(g,x,.426,2.25,.32,.65,white);
  box(g,1.85,.17,.36,roof,0,1.98,1.43);
  // Barracks: repeating windows, segmented roof and personnel entrance.
  for(const s of [-1,1]){for(const z of [-.86,-.29,.29,.86]){box(g,.06,.43,.39,glass,s*1.41,1.85,z);box(g,.075,.065,.43,white,s*1.45,2.10,z);}box(g,.16,.80,.22,roof,s*1.23,1.02,1.31);}
  for(const x of [-.85,.85])roofVent(g,x,2.91,-.70,.43,.64);
  stripe(g,0,.424,3.16,1.8,.12,white);
 }else if(index===1){
  chamfer(g,2.92,.33,2.88,dark,0,.59);
  for(const x of [-1.04,1.04]){box(g,.60,1.75,2.53,steel,x,1.56,0);box(g,.64,.22,2.64,white,x,2.47,0);box(g,.08,.88,.76,green,x*1.28,1.39,.25);}
  chamfer(g,2.95,.36,2.93,white,0,2.69);box(g,1.72,.25,1.48,roof,0,2.99,0);
  for(const x of [-1.0,1.0]){box(g,.34,.22,1.9,dark,x,2.98,0);stripe(g,x,3.105,0,.13,1.68,gold);}
  for(const x of [-.75,.75])stripe(g,x,.426,2.30,.13,1.20,gold);
  box(g,.18,.16,1.66,gold,0,2.45,0);box(g,.35,.45,.34,steel,0,2.15,.48);
  box(g,1.12,.12,.11,glass,0,2.67,1.49);
  box(g,1.40,1.15,.09,dark,0,1.22,1.40);for(let i=0;i<5;i++)box(g,1.36,.065,.05,steel,0,.79+i*.20,1.46);
  for(const x of [-.91,.91])stripe(g,x,2.89,.30,.15,1.75,gold);
  // Motor pool: overhead crane rail, armored roller-door frame and service lanes.
  for(const s of [-1,1]){box(g,.17,1.46,.19,white,s*.81,1.26,1.43);box(g,.10,.35,.15,gold,s*.81,1.38,1.53);box(g,.08,.44,1.54,dark,s*1.37,1.82,-.22);for(const z of [-.7,-.2,.3])box(g,.09,.065,.24,steel,s*1.42,1.89,z);}
  box(g,1.8,.16,.20,gold,0,2.06,1.43);hazard(g,0,.425,2.96,6);
  for(const s of [-1,1])stripe(g,s*1.18,.425,2.94,.09,1.36,white);
 }else{
  chamfer(g,2.95,.45,2.95,dark,0,.66);chamfer(g,2.86,1.25,2.84,steel,0,1.48);
  for(const x of [-.73,.73])for(const z of [-.73,.73]){cyl(g,.61,.66,.66,white,x,2.36,z,8);cyl(g,.39,.45,.14,dark,x,2.76,z,8);box(g,.18,.055,.60,gold,x,2.865,z);}
  for(const x of [-.75,0,.75])stripe(g,x,.426,2.25,.30,.65,gold);
  box(g,1.63,.86,.1,roof,0,1.25,1.46);box(g,2.2,.21,.12,gold,0,1.95,1.46);for(let i=0;i<5;i++)box(g,.09,.75,.04,dark,(i-2)*.23,1.25,1.52);
  // Arsenal: four armored vertical magazines with banding and transfer pipes.
  for(const x of [-.73,.73])for(const z of [-.73,.73]){cyl(g,.624,.624,.11,roof,x,2.27,z,8);cyl(g,.62,.62,.09,gold,x,2.53,z,8);box(g,.12,.10,.39,dark,x,2.91,z);}
  for(const s of [-1,1]){box(g,.10,.38,2.1,roof,s*1.45,1.68,0);for(const z of [-.74,0,.74])box(g,.11,.20,.24,white,s*1.48,1.68,z);}
  hazard(g,0,.425,3.02,7);
 }
 // Low, flat service apron detailing; role-neutral colors leave the live ring authoritative.
 outline(g,3.9,3.9,.421,dark);
 for(const s of [-1,1])for(const z of [-2.75,2.75]){stripe(g,s*2.7,.095,z,.56,.10,white);stripe(g,s*2.95,.095,z,.10,.56,white);}
 // Signal mast common to all roles; ownership color plate supplied by Territory.
 cyl(g,.13,.19,.86,dark,0,3.36,0,6);chamfer(g,1.40,.20,1.40,roof,0,3.83);
 for(const s of [-1,1]){box(g,.20,.20,.20,signal,s*.49,3.94,0);stripe(g,s*2.32,.422,0,.12,2.05,gold);}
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
