import * as T from 'three';
import {createAircraft} from './vehicle';
import {connectorRoads,onConnector,defenseBlocked,repairSites,woodlandGround,HQ_ASSAULT_RADIUS} from './warfield-layout';
import {dressWarfield} from './warfield';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {inCity} from './city';
import {createHQ,createOutpost,repairMark} from './facilities';
import {CHANNELS,POST_X,LANES,HQ_X,FIELD_X,FIELD_Z} from './map';
const mat=(color:number,roughness=.78)=>new T.MeshStandardMaterial({color,roughness});
const materials={blue:mat(0x409ec9),white:mat(0xe5e5db),dark:mat(0x293b45),glass:mat(0x124a63,.24),orange:mat(0xd77b45),metal:mat(0x737b76),road:mat(0x606b6b),grass:mat(0x829478),water:mat(0x34687a,.46),leaf:mat(0x456c4f),leaf2:mat(0x729052),trunk:mat(0x765c42)};
function mesh(geo:T.BufferGeometry,material:T.Material,x=0,y=0,z=0,shadow=true){
 const m=new T.Mesh(geo,material);m.position.set(x,y,z);m.castShadow=shadow;m.receiveShadow=true;return m;
}
function box(w:number,h:number,d:number,m:T.Material,x=0,y=0,z=0,shadow=true){return mesh(new T.BoxGeometry(w,h,d),m,x,y,z,shadow);}
function cylinder(r1:number,r2:number,h:number,m:T.Material,x=0,y=0,z=0,n=8){return mesh(new T.CylinderGeometry(r1,r2,h,n),m,x,y,z)}
function slab(w:number,d:number,m:T.Material,x:number,z:number,y=.04){return box(w,.08,d,m,x,y,z,false)}
export const aircraft=createAircraft;
export function tank(enemy=false){
 const g=new T.Group(),team=enemy?materials.orange:materials.blue;
 g.add(box(1.65,.64,2.45,materials.dark,0,.36,0));
 for(const s of [-1,1])g.add(box(.48,.66,2.65,materials.dark,s*.85,.35,0));
 g.add(box(1.45,.45,2.05,team,0,.85,0));
 g.add(box(.95,.52,1.1,materials.white,0,1.28,.02));
 g.add(box(.24,.22,1.7,materials.dark,0,1.3,.95));
 return g;
}
// Low-frequency coherent terrain color plus fine grain; deterministic, one texture per surface.
function groundTexture(road=false){const n=256,bytes=new Uint8Array(n*n*4);let seed=1319;for(let z=0;z<n;z++)for(let x=0;x<n;x++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const a=x/n*Math.PI*2,b=z/n*Math.PI*2;const patch=Math.sin(a*3+Math.sin(b*2)*1.6)*.5+Math.sin(b*5+a*2)*.28+Math.cos(a*7-b*4)*.22;const grain=seed/4294967296-.5;const v=road?228+patch*8+grain*18:225+patch*23+grain*15;const i=(z*n+x)*4;bytes[i]=Math.max(0,Math.min(255,v+(road?0:patch*8)));bytes[i+1]=Math.max(0,Math.min(255,v));bytes[i+2]=Math.max(0,Math.min(255,v-(road?0:9+patch*9)));bytes[i+3]=255;}const tex=new T.DataTexture(bytes,n,n,T.RGBAFormat);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(road?5:2,road?1:2);tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true;return tex;}
// Static ripple map: broad longitudinal streaks, soft variation, no animated shader cost.
function waterTexture(){const n=128,bytes=new Uint8Array(n*n*4);for(let z=0;z<n;z++)for(let x=0;x<n;x++){const a=x/n*Math.PI*2,b=z/n*Math.PI*2,flow=Math.sin(a*7+Math.sin(b*2)*1.4)*.4+Math.cos(a*13-b*3)*.17+Math.sin(b*5+a*3)*.12;const v=219+flow*36,i=(z*n+x)*4;bytes[i]=v-13;bytes[i+1]=v;bytes[i+2]=v+9;bytes[i+3]=255;}const t=new T.DataTexture(bytes,n,n,T.RGBAFormat);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(1,7);t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t;}
// Batch bridge geometry across all six crossings (one mesh per material).
function staticBatch(scene:T.Scene,name:string,items:T.Mesh[]){const groups=new Map<T.Material,T.Mesh[]>();for(const o of items){const m=o.material as T.Material;const list=groups.get(m)??[];list.push(o);groups.set(m,list);}for(const [m,list] of groups){const geos=list.map(o=>{o.updateMatrix();const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();g.applyMatrix4(o.matrix);return g;});const g=mergeGeometries(geos,false);for(const v of geos)v.dispose();for(const o of list)o.geometry.dispose();if(!g)throw Error('Bridge geometry merge failed');const o=new T.Mesh(g,m);o.name=name;o.castShadow=list.some(v=>v.castShadow);o.receiveShadow=true;scene.add(o);}}
type TreeStamp={x:number;z:number;h:number;angle:number};
function woodland(scene:T.Scene){
 let seed=1989;const rand=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};
 const trees:TreeStamp[]=[],bushes:TreeStamp[]=[];
 const allowed=(x:number,z:number)=>!inCity(x,z,2)&&!onConnector(x,z,1.2)&&!defenseBlocked(x,z,1.5)&&!repairSites.some(p=>Math.hypot(x-p.x,z-p.z)<6)&&!CHANNELS.some(c=>Math.abs(x-c)<4.5)&&!LANES.some(l=>Math.abs(z-l)<5.2)&&Math.abs(x)>5.8&&!(Math.abs(x)>HQ_X-20&&Math.abs(z)<15)&&Math.abs(Math.abs(x)-(HQ_X-5))>5.8;
 // Broken wooded belts and groves instead of regularly scattered individual props.
 for(const cx of [-38,-23,23,38])for(const cz of [22,34])for(let i=0;i<23;i++){const a=rand()*Math.PI*2,r=Math.sqrt(rand())*8,x=cx+Math.cos(a)*r,z=cz+Math.sin(a)*r*.85;if(woodlandGround(x,z)&&allowed(x,z)&&!trees.some(t=>Math.hypot(t.x-x,t.z-z)<1.45))trees.push({x,z,h:1.9+rand()*2.3,angle:rand()*Math.PI*2});}
 for(let i=0;i<85;i++){const x=(rand()-.5)*(FIELD_X*2-4),z=(rand()-.5)*(FIELD_Z*2-4);if(allowed(x,z)&&!trees.some(t=>Math.hypot(t.x-x,t.z-z)<1.2))bushes.push({x,z,h:.48+rand()*.65,angle:rand()*Math.PI*2});}
 const foliage=new T.IcosahedronGeometry(1,2),attr=foliage.getAttribute('position');for(let i=0;i<attr.count;i++){const x=attr.getX(i),y=attr.getY(i),z=attr.getZ(i),r=1+.13*Math.sin(x*9+z*5)*Math.cos(y*7-z*3)+.08*Math.sin(z*13+y*6);attr.setXYZ(i,x*r,y*r,z*r);}foliage.computeVertexNormals();
 const obj=new T.Object3D(),trunks=new T.InstancedMesh(new T.CylinderGeometry(.095,.19,1,6),materials.trunk,trees.length),canopies=new T.InstancedMesh(foliage,new T.MeshStandardMaterial({color:0xffffff,roughness:.96}),trees.length*4+bushes.length),palette=[0x486443,0x5a7348,0x718452,0x3e5941,0x7f8c55];let j=0;
 trees.forEach((t,i)=>{obj.position.set(t.x,t.h*.34,t.z);obj.rotation.set(0,t.angle,0);obj.scale.set(t.h*.36,t.h*.68,t.h*.36);obj.updateMatrix();trunks.setMatrixAt(i,obj.matrix);for(let k=0;k<4;k++){const a=t.angle+k*2.094,r=k===0?0:t.h*(.19+(k%2)*.06);obj.position.set(t.x+Math.cos(a)*r,t.h*(k===0?.88:.65+(k%3)*.09),t.z+Math.sin(a)*r);obj.rotation.set(.12,a,.1);const w=t.h*(k===0?.34:.30);obj.scale.set(w*(.85+rand()*.35),w*(.8+rand()*.6),w*(.75+rand()*.35));obj.updateMatrix();canopies.setMatrixAt(j,obj.matrix);canopies.setColorAt(j++,new T.Color(palette[Math.floor(rand()*palette.length)]));}});
 for(const t of bushes){obj.position.set(t.x,t.h*.42,t.z);obj.rotation.set(.1,t.angle,0);obj.scale.set(t.h,t.h*.45,t.h*.66);obj.updateMatrix();canopies.setMatrixAt(j,obj.matrix);canopies.setColorAt(j++,new T.Color(palette[Math.floor(rand()*palette.length)]));}
 trunks.castShadow=canopies.castShadow=true;trunks.receiveShadow=canopies.receiveShadow=true;scene.add(trunks,canopies);
}
export function world(scene:T.Scene){
 materials.grass.map=groundTexture();materials.road.map=groundTexture(true);materials.water.map=waterTexture();materials.grass.needsUpdate=materials.road.needsUpdate=materials.water.needsUpdate=true;
 scene.add(box(260,.8,220,materials.grass,0,-.95,0,false));
 // Split the surface at the original water boundaries. The water is visually recessed;
 // map.walkable(), bridge crossing and simulation heights are unchanged.
 const shore=mat(0x979681),wet=mat(0x54736f),roadEdge=mat(0x8d907f),bridgeDeck=mat(0x59646a),bridgeTrim=mat(0x9aa7a5),bridgePaint=mat(0xc2b48b);
 let edge=-FIELD_X;
 for(const x of CHANNELS){const left=x-2.75;const land=box(left-edge,1,FIELD_Z*2,materials.grass,(left+edge)/2,-.5,0,false);land.name='terrain-bank';scene.add(land);edge=x+2.75;}
 const last=box(FIELD_X-edge,1,FIELD_Z*2,materials.grass,(FIELD_X+edge)/2,-.5,0,false);last.name='terrain-bank';scene.add(last);
 for(const x of CHANNELS){const water=slab(4.5,FIELD_Z*2,materials.water,x,0,-.27);water.name='river-surface';scene.add(water);
  for(const s of [-1,1]){const bank=box(.67,.07,FIELD_Z*2,shore,x+s*2.48,-.115,0,false);bank.rotation.z=s*.40;bank.name='river-slope';scene.add(bank);scene.add(slab(.15,FIELD_Z*2,wet,x+s*2.14,0,-.235));scene.add(slab(.34,FIELD_Z*2,shore,x+s*2.92,0,.025));}
 }
 const bridgeParts:T.Mesh[]=[];
 for(const [index,z] of LANES.entries()){
   scene.add(slab(HQ_X*2,3.7,materials.road,0,z,.045));for(const s of [-1,1])scene.add(slab(HQ_X*2,.45,roadEdge,0,z+s*1.98,.035));
   for(const x of CHANNELS){
    bridgeParts.push(box(7.5,.42,4.6,materials.metal,x,.24,z),box(7.38,.08,3.88,bridgeDeck,x,.42,z));
    for(const s of [-1,1]){
     bridgeParts.push(box(7.5,.22,.31,materials.dark,x,.15,z+s*2.14),box(7.5,.13,.17,bridgeTrim,x,.91,z+s*2.20),box(7.5,.12,.17,materials.dark,x,.61,z+s*2.20),box(7.4,.035,.10,bridgePaint,x,.475,z+s*1.77,false));
     for(const dx of [-3,-1.5,0,1.5,3]){bridgeParts.push(box(.18,.54,.23,materials.metal,x+dx,.73,z+s*2.2),box(.26,.12,.28,bridgeTrim,x+dx,.99,z+s*2.2));}
     for(const dx of [-2.55,2.55])bridgeParts.push(box(.70,.52,.40,materials.metal,x+dx,-.06,z+s*1.8));
    }
    for(const dx of [-2.7,0,2.7])bridgeParts.push(box(.085,.022,3.8,materials.dark,x+dx,.477,z,false));
    for(const dx of [-2,0,2])bridgeParts.push(box(.77,.025,.09,bridgePaint,x+dx,.484,z,false));
   }
   scene.add(createOutpost(index));
 }
 staticBatch(scene,'bridge-assembly',bridgeParts);
 for(const x of [-HQ_X+5,HQ_X-5])scene.add(slab(3.4,58,materials.road,x,0));
 const serviceRoad=mat(0x707a73);for(const p of connectorRoads)scene.add(slab(p.w,p.d,serviceRoad,p.x,p.z,.052));
 scene.add(createHQ(false),createHQ(true),repairMark(false),repairMark(true));
 // Single continuous HQ apron; former dispatch anchors remain traversable.
 for(const side of [-1,1]){scene.add(slab(15.8,19.8,materials.metal,side*(HQ_X-3.8),0,.060));
  const perimeterMat=new T.MeshBasicMaterial({color:side<0?0xa4d8e0:0xe0ba90,transparent:true,opacity:.66,depthWrite:false,side:T.DoubleSide});const arc=new T.Mesh(new T.RingGeometry(HQ_ASSAULT_RADIUS-.10,HQ_ASSAULT_RADIUS+.08,64),perimeterMat);arc.rotation.x=-Math.PI/2;arc.position.set(side*HQ_X,.132,0);scene.add(arc);}
 woodland(scene);
 dressWarfield(scene);
 // Boundary markings.
 for(const s of [-1,1]){scene.add(slab(FIELD_X*2-1,.13,materials.white,0,s*(FIELD_Z-1),.06),slab(.13,FIELD_Z*2-1,materials.white,s*(FIELD_X-1),0,.06));}
}
