import * as T from 'three';
import {CHANNELS,POST_X,homePads,frontPads,LANES,HQ_X,FIELD_X,FIELD_Z} from './map';
const mat=(color:number,roughness=.78)=>new T.MeshStandardMaterial({color,roughness});
const materials={blue:mat(0x409ec9),white:mat(0xe5e5db),dark:mat(0x293b45),glass:mat(0x124a63,.24),orange:mat(0xd77b45),metal:mat(0x737b76),road:mat(0xb7ac8b),grass:mat(0x718b69),water:mat(0x427f8a,.46),leaf:mat(0x456c4f),leaf2:mat(0x729052),trunk:mat(0x765c42)};
function mesh(geo:T.BufferGeometry,material:T.Material,x=0,y=0,z=0,shadow=true){
 const m=new T.Mesh(geo,material);m.position.set(x,y,z);m.castShadow=shadow;m.receiveShadow=true;return m;
}
function box(w:number,h:number,d:number,m:T.Material,x=0,y=0,z=0,shadow=true){return mesh(new T.BoxGeometry(w,h,d),m,x,y,z,shadow);}
function cylinder(r1:number,r2:number,h:number,m:T.Material,x=0,y=0,z=0,n=8){return mesh(new T.CylinderGeometry(r1,r2,h,n),m,x,y,z)}
function slab(w:number,d:number,m:T.Material,x:number,z:number,y=.04){return box(w,.08,d,m,x,y,z,false)}
export function aircraft(enemy=false){
 const g=new T.Group(); const m=enemy?{...materials,blue:materials.orange}:materials;
 g.add(box(1.55,.64,3.7,m.white,0,0,0));
 const nose=mesh(new T.ConeGeometry(.77,1.9,4),m.blue,0,0,2.55);nose.rotation.x=Math.PI/2;nose.rotation.y=Math.PI/4;g.add(nose);
 const canopy=mesh(new T.SphereGeometry(.72,8,5),m.glass,0,.45,.78);canopy.scale.set(.78,.52,1.45);g.add(canopy);
 for(const side of [-1,1]){
   const wing=new T.Shape();wing.moveTo(0,1.25);wing.lineTo(2.9*side,-.6);wing.lineTo(2.8*side,-1.4);wing.lineTo(0,-1);wing.closePath();
   const part=mesh(new T.ExtrudeGeometry(wing,{depth:.18,bevelEnabled:false}),m.blue,0,.09,0);part.rotation.x=Math.PI/2;part.scale.y=-1;g.add(part);
   g.add(box(.68,.65,2.2,m.dark,side*.89,-.08,-.6));
   g.add(box(.85,.24,1.2,m.white,side*1.1,.38,-.95));
   const fin=box(.15,.85,1.2,m.blue,side*1.12,.75,-1.2);fin.rotation.z=side*.22;g.add(fin);
   const engine=mesh(new T.CylinderGeometry(.34,.34,.3,8),new T.MeshStandardMaterial({color:0x75dcff,emissive:0x2396cc,emissiveIntensity:1.4}),side*.89,-.08,-1.82);engine.rotation.x=Math.PI/2;g.add(engine);
 }
 return g;
}
export function tank(enemy=false){
 const g=new T.Group(),team=enemy?materials.orange:materials.blue;
 g.add(box(1.65,.64,2.45,materials.dark,0,.36,0));
 for(const s of [-1,1])g.add(box(.48,.66,2.65,materials.dark,s*.85,.35,0));
 g.add(box(1.45,.45,2.05,team,0,.85,0));
 g.add(box(.95,.52,1.1,materials.white,0,1.28,.02));
 g.add(box(.24,.22,1.7,materials.dark,0,1.3,.95));
 return g;
}
function base(x:number,z:number,enemy:boolean){
 const g=new T.Group();g.position.set(x,0,z);const team=enemy?materials.orange:materials.blue;
 g.add(box(11,.32,11,materials.metal,0,.16,0),box(7.6,2.5,6.6,materials.dark,0,1.57,0),box(7.9,.3,6.9,team,0,2.95,0));
 g.add(box(3.1,1.6,3.5,materials.white,0,3.8,0),box(2.3,.18,2.6,team,0,4.7,0));
 for(const x of [-4,4])for(const z of [-4,4])g.add(cylinder(.46,.6,1.65,team,x,1,z),cylinder(.64,.64,.17,materials.white,x,1.9,z));
 return g;
}
function outpost(z:number){
 const g=new T.Group();g.position.set(POST_X,0,z);
 g.add(cylinder(3.65,3.9,.35,materials.metal,0,.18,0,12),cylinder(2.9,2.9,.12,materials.road,0,.42,0,12),box(2.3,1.65,2.3,materials.dark,0,1.24,0),box(2.5,.2,2.5,materials.white,0,2.16,0),cylinder(.08,.11,2.5,materials.dark,0,3.2,0));
 const flag=box(.9,.5,.07,materials.road,.45,4.05,0);g.add(flag);
 const ring=mesh(new T.RingGeometry(4.25,4.4,48),new T.MeshBasicMaterial({color:0xe5d7a8,side:T.DoubleSide}),0,.09,0,false);ring.rotation.x=-Math.PI/2;g.add(ring);return g;
}
export function world(scene:T.Scene){
 scene.add(box(260,.8,220,materials.grass,0,-.95,0,false));scene.add(box(FIELD_X*2,1,FIELD_Z*2,materials.grass,0,-.5,0,false));
 // River is a lowered-color inset with crossing bridges; height is visual only in this milestone.
 for(const x of CHANNELS)scene.add(slab(5.5,FIELD_Z*2,materials.water,x,0,.075));
 for(const z of LANES){
   scene.add(slab(HQ_X*2,3.4,materials.road,0,z,.045));
   for(const x of CHANNELS){scene.add(box(7.5,.42,4.6,materials.metal,x,.24,z));for(const s of [-1,1])scene.add(box(7.5,.48,.2,materials.dark,x,.67,z+s*2.25));}
   scene.add(outpost(z));
 }
 for(const x of [-HQ_X+5,HQ_X-5])scene.add(slab(3.4,58,materials.road,x,0));
 scene.add(base(-HQ_X,0,false),base(HQ_X,0,true));
 // Unified foundation wings connect every platform to the core structure.
 for(const side of [-1,1]){
  for(const h of homePads){const x=side*-h.x;scene.add(box(5.25,.32,5.25,materials.metal,x,.16,h.z));if(side===1)scene.add(slab(4.5,4.5,materials.orange,x,h.z,.34));}
  scene.add(box(8,.32,15.8,materials.metal,side*(HQ_X-3.8),.16,0),box(10.6,.32,14.8,materials.metal,side*HQ_X,.16,0));
 }
 for(const h of frontPads){scene.add(box(4.95,.32,5.1,materials.metal,h.x,.16,h.z));scene.add(box(4.6,.32,Math.abs(h.z-LANES.find(z=>Math.abs(z-h.z)<6)!),materials.metal,h.x,.16,(h.z+LANES.find(z=>Math.abs(z-h.z)<6)!)/2));}
 // Seeded terrain decoration. Avoid roads, river, bases and outpost rings.
 let seed=1989;const rand=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296};
 for(let i=0;i<145;i++){
   const x=(rand()-.5)*(FIELD_X*2-4),z=(rand()-.5)*(FIELD_Z*2-4);
   if(Math.abs(x)<14||Math.abs(Math.abs(x)-(HQ_X-5))<5.5||LANES.some(v=>Math.abs(z-v)<5)||Math.abs(x)>HQ_X-21&&Math.abs(z)<14)continue;
   const h=1.5+rand()*1.9;
   scene.add(cylinder(.12,.2,h*.65,materials.trunk,x,h*.32,z));
   scene.add(mesh(new T.DodecahedronGeometry(h*.53,0),rand()>.4?materials.leaf:materials.leaf2,x,h*.86,z));
 }
 // Boundary markings.
 for(const s of [-1,1]){scene.add(slab(FIELD_X*2-1,.13,materials.white,0,s*(FIELD_Z-1),.06),slab(.13,FIELD_Z*2-1,materials.white,s*(FIELD_X-1),0,.06));}
}
