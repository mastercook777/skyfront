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
// Live match buildings use the same foundation and anchor points as the opening.
// Blue's long observation deck hangs over the shoulders. Orange steps inward
// from four heavy buttresses to a recessed octagonal crown.
function fieldHQ(g:T.Group,enemy:boolean,team:T.Material){
 const V=T.Vector3;
 footprint(g,HQ_HULL,.09,.42,dark);
 footprint(g,inset(HQ_HULL,.975),.51,.57,steel);
 armorPanel(g,HQ_HULL,1.08,.98,team);
 const towerZ=-1.26;
 if(enemy){
  chamfer(g,4.23,1.25,4.52,roof,0,2.39,towerZ);
  tapered(g,4.78,4.94,.96,.81,orange,0,3.26,towerZ);
  tapered(g,3.87,4,.56,1,glass,0,3.95,towerZ);
  tapered(g,4.20,4.34,.54,.81,orange,0,4.45,towerZ);
  cyl(g,1.4,1.48,.18,dark,0,4.8,towerZ);
  cyl(g,1.11,1.26,.23,steel,0,4.98,towerZ);
  cyl(g,.83,.89,.09,gold,0,5.135,towerZ);
  cyl(g,.58,.62,.10,white,0,5.19,towerZ);
  for(let k=0;k<8;k++){
   const a=k*Math.PI/4,x=Math.sin(a),z=Math.cos(a);
   box(g,.92,.12,.09,gold,x*1.79,3.95,towerZ+z*1.85).rotation.y=a;
   box(g,.36,.23,.19,white,x*1.39,4.82,towerZ+z*1.39).rotation.y=a;
  }
  for(const s of [-1,1])for(const z of [-2.79,.31]){
   chamfer(g,.67,1.95,.91,dark,s*1.87,2.86,z);
   chamfer(g,.72,1.41,.82,orange,s*1.95,3.13,z);
   box(g,.45,.115,.58,white,s*1.96,3.89,z);
  }
 }else{
  const wing:Outline=[[-3.56,-1.11],[-1.44,-2.06],[1.44,-2.06],[3.56,-1.11],[3.56,-.51],[1.25,.48],[-1.25,.48],[-3.56,-.51]];
  chamfer(g,3.22,1.53,4.34,roof,0,2.65,-1.44);
  footprint(g,inset(wing,.94,.93),3.19,.37,blue);
  footprint(g,inset(wing,.95,.93),3.56,.62,glass);
  footprint(g,wing,4.18,.19,white);
  armorPanel(g,inset(wing,.96,.94),4.37,.27,blue);
  for(const s of [-1,1]){
   for(let j=0;j<3;j++){
    const x=s*(1.42+.74*j),z=.35-j*.32;
    box(g,.63,.105,.088,coreLight,x,3.97,z).rotation.y=s*.405;
    box(g,.085,.62,.13,steel,x+s*.35,3.87,z-.15).rotation.y=s*.405;
   }
   box(g,.91,.12,.085,coreLight,s*.54,3.97,.458);
   box(g,.22,.13,1.24,white,s*.45,4.65,-.59).rotation.y=-s*.61;
   beam(g,new V(s*1.62,2.07,-.86),new V(s*2.85,3.29,-.80),.19,white);
   chamfer(g,.57,1.69,1.21,blue,s*1.06,3.58,-2.90).rotation.x=-.26;
   box(g,.26,.11,.56,signal,s*1.06,4.465,-2.94).rotation.x=-.26;
  }
  cyl(g,.58,.83,.39,steel,0,4.79,-1.34,10);
  cyl(g,.42,.48,.17,coreLight,0,5.06,-1.34,10);
 }
 for(const s of [-1,1]){
  const x=s*3.04;
  chamfer(g,1.82,1.07,2.66,dark,x,1.99,.43);
  chamfer(g,1.73,.38,2.57,team,x,2.64,.43);
  if(enemy){
   for(const z of [-.16,.98]){
    cyl(g,.514,.554,.11,dark,x,2.87,z,12);
    for(let k=0;k<3;k++)box(g,.86,.06,.126,steel,x,2.95,z).rotation.y=k*Math.PI/3;
    cyl(g,.16,.18,.09,orange,x,3.01,z);
   }
  }else roofVent(g,x,2.88,.57,1.02,1.74);
  for(const side of [-1,1])box(g,.135,.1,2.05,white,x+side*.68,2.84,.43);
  box(g,.69,.19,.12,signal,x,2.23,1.77);
  box(g,.31,.36,1.72,steel,s*1.62,2.22,1.61).rotation.y=-s*.17;
  stripe(g,s*.93,.113,5.12,.12,.87,gold);
 }
 // Forward loading ramp and existing defense mount.
 chamfer(g,2.63,1.82,2.49,roof,0,1.11,3.26);
 chamfer(g,2.56,.41,2.65,team,0,2.14,3.10);
 box(g,1.88,1.27,.12,dark,0,1.05,4.56);
 for(let j=0;j<5;j++)box(g,1.69,.113,.08,steel,0,.58+j*.23,4.64);
 for(const s of [-1,1]){
  box(g,.135,.64,.12,signal,s*1.04,1.18,4.609);
  box(g,.18,.085,1.35,white,s*.99,2.37,3.38);
  for(let i=0;i<(enemy?2:1);i++)box(g,.54,.068,enemy?.15:.34,enemy?gold:white,s*.57,2.367,3.50+i*.37).rotation.y=s*.42;
 }
 cyl(g,.68,.85,.34,dark,0,2.38,2.06);
 tapered(g,1.42,1.52,.55,.8,team,0,2.78,2.06);
 cyl(g,.13,.18,1.32,steel,0,2.85,2.86).rotation.x=Math.PI/2;
 batch(g);return g;
}
function fieldPost(g:T.Group,index:number){
 const V=T.Vector3;
 if(index===0){
  // Two fabric-roofed personnel halls flank the muster court.
  footprint(g,BARRACKS_HULL,.09,.31,dark);
  footprint(g,inset(BARRACKS_HULL,.96),.4,.26,steel);
  chamfer(g,1.95,1.01,2.84,olive,0,1.14,-1.12);
  chamfer(g,1.83,.22,2.57,roof,0,1.75,-1.12);
  cyl(g,.56,.79,.46,steel,0,2.04,-1.68);
  cyl(g,.67,.58,.20,dark,0,2.36,-1.68);
  roofVent(g,0,1.91,-.35,1.21,.69);
  for(const s of [-1,1]){
   const x=s*1.57;
   chamfer(g,1.64,.69,3.34,roof,x,.99,.28);
   hangar(g,1.71,3.36,.86,olive,x,1.28,.28);
   for(const z of [-1.2,-.21,.78,1.76])hangar(g,1.78,.115,.92,white,x,1.26,z);
   for(const z of [-.7,.29,1.28]){
    box(g,.095,.3,.69,glass,s*2.39,1.14,z);
    box(g,.085,.08,.56,signal,s*2.445,1.23,z);
   }
   chamfer(g,1.08,1.14,.57,olive,x,.98,2.05);
   box(g,.79,.78,.12,dark,x,1.06,2.34);
   box(g,.1,.74,.064,steel,x,1.06,2.425);
   box(g,1.14,.15,.62,white,x,1.59,2.11);
   box(g,.72,.10,.08,signal,x,1.46,2.359);
   for(let j=0;j<3;j++)stripe(g,x,.122,2.69+j*.31,.77,.129,white);
  }
  for(const x of [-.44,0,.44])stripe(g,x,.115,2.98,.113,1.38,white);
 }else if(index===1){
  // Heavy vehicle service pit and an open-web overhead travelling crane.
  footprint(g,FACTORY_HULL,.09,.34,dark);
  footprint(g,inset(FACTORY_HULL,.96),.43,.24,steel);
  chamfer(g,4.52,1.56,2.41,roof,0,1.41,-1.18);
  chamfer(g,4.44,.28,2.31,steel,0,2.3,-1.18);
  box(g,2.28,1.65,.16,dark,0,1.07,.108);
  for(let j=0;j<5;j++)box(g,2.09,.12,.064,steel,0,.61+j*.25,.21);
  box(g,1.87,.11,.089,signal,0,1.99,.15);
  for(const s of [-1,1]){
   const x=s*1.81;
   chamfer(g,1.34,1.02,3.91,roof,x,1.16,.20);
   chamfer(g,1.32,.26,3.80,brass,x,1.79,.22);
   roofVent(g,x,1.98,.72,.87,1.41);
   for(const z of [-1.61,1.77]){
    chamfer(g,.62,1.25,.58,dark,x,2.45,z);
    box(g,.36,1.14,.64,gold,x,2.48,z);
   }
   box(g,.34,.21,3.97,gold,x,3.07,.12);
   box(g,.69,.16,.10,signal,x,1.37,2.17);
   for(let j=0;j<3;j++)box(g,.13,.38,.07,brass,x+(j-1)*.25,.9,2.18);
   for(let j=0;j<9;j++)stripe(g,s*.74,.125,.61+j*.395,.47,.25,steel);
   stripe(g,s*1.13,.117,3.42,.095,1.68,gold);
   chamfer(g,.58,.19,.71,steel,x,3.23,.18);
  }
  for(const y of [2.55,3.12])box(g,3.72,.16,.38,gold,0,y,.18);
  for(let i=0;i<6;i++)beam(g,new V(-1.77+i*.59,i%2?3.12:2.55,.18),new V(-1.18+i*.59,i%2?2.55:3.12,.18),.076,brass);
  chamfer(g,.79,.27,.52,dark,-.44,3.2,.18);
  box(g,.46,.40,.28,steel,-.44,2.36,.28);
  box(g,.80,.64,.82,dark,0,2.76,-1.72);
  cyl(g,.64,.61,.29,roof,0,3.225,-1.72);
  hazard(g,0,.126,4.18,8);
 }else{
  // Northern exits face the artillery and AA pads. Both short bays fit the
  // existing round foundations, leaving the gaps on either side of the mast.
  footprint(g,ARSENAL_HUB,.09,1.04,roof);
  footprint(g,inset(ARSENAL_HUB,.94),1.13,.19,steel);
  roofVent(g,0,1.36,.02,1.32,.75);
  const mast=SILO_CELLS[0];
  for(const s of SILO_CELLS)footprint(g,circleOutline(s.x,s.z,s.r),.09,.32,dark);
  const z=mast.z;
  cyl(g,.74,.99,.61,steel,0,.71,z);
  cyl(g,.58,.76,1.53,arsenal,0,1.76,z);
  for(const x of [-.56,.56])box(g,.19,1.27,.34,white,x*1.18,1.77,z);
  cyl(g,1.01,.69,.29,dark,0,2.51,z,12);
  cyl(g,1,.99,.15,gold,0,2.73,z,12);
  cyl(g,.85,.92,.42,glass,0,2.99,z,12);
  cyl(g,.62,1.01,.32,white,0,3.34,z,12);
  cyl(g,.67,.56,.18,dark,0,3.58,z);
  for(const {x,z} of SILO_CELLS.slice(1)){
   const dir=Math.sign(x);
   chamfer(g,1.51,1.19,1.51,arsenal,x,.97,z);
   chamfer(g,1.58,.18,1.56,white,x,1.61,z);
   for(const side of [-1,1]){
    box(g,1.07,.89,.12,dark,x,.90,z+side*.766);
    for(let j=0;j<3;j++)box(g,.89,.09,.075,steel,x,.68+.22*j,z+side*.842);
    box(g,.91,.105,.084,signal,x,1.404,z+side*.79);
   }
   chamfer(g,1.41,.18,1.41,roof,x,1.78,z);
   for(const side of [-1,1])box(g,.085,.66,.84,steel,x+side*.762,1.17,z);
   // Repeat the supply-pad pictograms at roof scale.
   for(const [dx,dz,w,d] of icons[x<0?'artillery':'aa'])stripe(g,x+dx,1.891,z+.16-dz,w,d,gold);
   beam(g,new V(0,1.33,-.81),new V(x*.71,1.11,.36),.15,steel);
   for(let j=0;j<5;j++)stripe(g,x+dir*j*.183,.12,-.51-j*.56,.78,.14,white);
   hazard(g,dir*2.55,.125,-3.45,5);
  }
 }
 batch(g);return g;
}
export function createHQ(enemy=false,battle=false){
 const g=new T.Group(),team=enemy?orange:blue;g.name=enemy?'hq-orange':'hq-blue';g.position.set(enemy?HQ_X:-HQ_X,0,0);g.rotation.y=enemy?-Math.PI/2:Math.PI/2;
 if(battle)return fieldHQ(g,enemy,team);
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
  for(const z of [-.63,.05,.73])box(g,.72,.13,.39,steel,s*2.89,2.91,z);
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
 batch(g);return g;
}
export const OUTPOST_BEACON_Y=[2.58,3.49,3.79] as const;
export const OUTPOST_BEACON_POS=[[0,-1.68],[0,-1.72],[0,-1.65]] as const;
export function createOutpost(index:number,battle=false){
 const g=new T.Group();g.name='outpost-'+['A','B','C'][index];g.position.set(POST_X,0,LANES[index]);
 if(battle)return fieldPost(g,index);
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
 // Two cantilevered service arms over a recessed workbench.
 footprint(g,inset(p,.96,.96,0,z),.72,.18,steel);
 for(const s of [-1,1]){
  const x=s*1.18;
  chamfer(g,.72,.99,1.82,green,x,1.34,z);
  chamfer(g,.73,.20,1.93,white,x,1.88,z);
  box(g,.52,.16,1.37,dark,x,2.02,z);
  for(let j=0;j<4;j++)box(g,.43,.08,.13,steel,x,2.13,z+(j-1.5)*.31);
  box(g,.48,.47,.13,glass,x,1.38,z-outward*.89);
  box(g,.37,.12,.12,signal,x,1.53,z-outward*.97);
  beam(g,new T.Vector3(x,.98,z-outward*.57),new T.Vector3(s*.45,1.88,z-outward*.57),.095,gold);
  hazard(g,s*1.76,.173,-outward*1.75,3);
  for(const d of [-1.18,-.83,.83,1.18])stripe(g,s*1.76,.18,d,.64,.15,green);
  for(const d of [-1,1])stripe(g,s*1.11,.13,d*1.53,.63,.13,green);
 }
 chamfer(g,2.01,.31,1.64,green,0,1.96,z);
 chamfer(g,1.01,.15,.96,dark,0,2.18,z);
 box(g,.46,.47,.54,steel,0,1.56,z);
 box(g,.16,.45,.17,dark,0,1.12,z);
 stripe(g,0,.148,0,1.36,.28,green);stripe(g,0,.154,0,.28,1.36,green);
 batch(g);return g;
}
