import * as T from 'three';
import {createAircraft} from './vehicle';
import {dressWarfield} from './warfield';
import {inCity} from './city';
import {createHQ,createOutpost,createSupplyPad,repairMark} from './facilities';
import {CHANNELS,POST_X,homePads,frontPads,LANES,HQ_X,FIELD_X,FIELD_Z} from './map';
const mat=(color:number,roughness=.78)=>new T.MeshStandardMaterial({color,roughness});
const materials={blue:mat(0x409ec9),white:mat(0xe5e5db),dark:mat(0x293b45),glass:mat(0x124a63,.24),orange:mat(0xd77b45),metal:mat(0x737b76),road:mat(0x969b8f),grass:mat(0x718b69),water:mat(0x416f80,.38),leaf:mat(0x456c4f),leaf2:mat(0x729052),trunk:mat(0x765c42)};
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
export function world(scene:T.Scene){
 scene.add(box(260,.8,220,materials.grass,0,-.95,0,false));scene.add(box(FIELD_X*2,1,FIELD_Z*2,materials.grass,0,-.5,0,false));
 // River is a lowered-color inset with crossing bridges; height is visual only in this milestone.
 const shore=mat(0x9a9f8a),wet=mat(0x5b7977),roadEdge=mat(0xb5b5a3);
 for(const x of CHANNELS){scene.add(slab(5.5,FIELD_Z*2,materials.water,x,0,.075));
  for(const s of [-1,1]){scene.add(slab(.65,FIELD_Z*2,shore,x+s*3.05,0,.025));scene.add(slab(.23,FIELD_Z*2,wet,x+s*2.63,0,.13));}
 }
 for(const [index,z] of LANES.entries()){
   scene.add(slab(HQ_X*2,3.4,materials.road,0,z,.045));for(const s of [-1,1])scene.add(slab(HQ_X*2,.45,roadEdge,0,z+s*1.98,.035));
   for(const x of CHANNELS){scene.add(box(7.5,.42,4.6,materials.metal,x,.24,z));for(const s of [-1,1]){scene.add(box(7.5,.23,.20,materials.dark,x,.59,z+s*2.20));for(const dx of [-3,-1.5,0,1.5,3])scene.add(box(.18,.54,.23,materials.metal,x+dx,.73,z+s*2.2));}}
   scene.add(createOutpost(index));
 }
 for(const x of [-HQ_X+5,HQ_X-5])scene.add(slab(3.4,58,materials.road,x,0));
 scene.add(createHQ(false),createHQ(true),repairMark(false),repairMark(true));
 // Unified foundation wings connect every platform to the core structure.
 for(const side of [-1,1]){
  for(const h of homePads){const x=side*-h.x;scene.add(box(5.25,.32,5.25,materials.metal,x,.16,h.z));if(side===1){const pad=createSupplyPad(h.card,true);pad.root.position.set(x,.31,h.z);scene.add(pad.root);}}
  scene.add(box(8,.32,15.8,materials.metal,side*(HQ_X-3.8),.16,0),box(10.6,.32,14.8,materials.metal,side*HQ_X,.16,0));
 }
 for(const h of frontPads){scene.add(box(4.95,.32,5.1,materials.metal,h.x,.16,h.z));scene.add(box(4.6,.32,Math.abs(h.z-LANES.find(z=>Math.abs(z-h.z)<6)!),materials.metal,h.x,.16,(h.z+LANES.find(z=>Math.abs(z-h.z)<6)!)/2));}
 // Seeded terrain decoration. Avoid roads, river, bases and outpost rings.
 let seed=1989;const rand=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296};
 for(let i=0;i<145;i++){
   const x=(rand()-.5)*(FIELD_X*2-4),z=(rand()-.5)*(FIELD_Z*2-4);
   if(inCity(x,z,2)||Math.abs(x)<14||Math.abs(Math.abs(x)-(HQ_X-5))<5.5||LANES.some(v=>Math.abs(z-v)<5)||Math.abs(x)>HQ_X-21&&Math.abs(z)<14)continue;
   const h=1.5+rand()*1.9;
   scene.add(cylinder(.12,.2,h*.65,materials.trunk,x,h*.32,z));
   scene.add(mesh(new T.DodecahedronGeometry(h*.53,0),rand()>.4?materials.leaf:materials.leaf2,x,h*.86,z));
 }
 dressWarfield(scene);
 // Boundary markings.
 for(const s of [-1,1]){scene.add(slab(FIELD_X*2-1,.13,materials.white,0,s*(FIELD_Z-1),.06),slab(.13,FIELD_Z*2-1,materials.white,s*(FIELD_X-1),0,.06));}
}
