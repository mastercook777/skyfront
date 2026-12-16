import * as T from 'three';
import {apronZ} from './hangar-transfer';
import {rise} from './departure-time';

// One batched structure per moving part. All dimensions are in service deck metres.
export const trackStart=apronZ+10;
export function launchDeck(scene:T.Scene){
 const stage=new T.Group(),bed=new T.Group(),lane=new T.Group();
 stage.add(bed,lane);stage.visible=false;scene.add(stage);
 const steel=new T.MeshStandardMaterial({metalness:.38,roughness:.54});
 const light=new T.MeshBasicMaterial({toneMapped:false});
 const box=new T.BoxGeometry(),part=new T.Object3D();
 const dark=0x182335,trim=0x67788f,blue=0x37485e,ice=0xcbf5ff,warm=0xffac52;
 function batch(parent:T.Group,draw:(cube:(x:number,y:number,z:number,w:number,h:number,d:number,color:number,lit?:boolean,roll?:number)=>void)=>void){
  const pieces=[steel,light].map(()=>[] as {matrix:T.Matrix4;color:T.Color}[]);
  draw((x,y,z,w,h,d,color,lit=false,roll=0)=>{
   part.position.set(x,y,z);part.scale.set(w,h,d);part.rotation.z=roll;part.updateMatrix();
   pieces[+lit].push({matrix:part.matrix.clone(),color:new T.Color(color)});
  });
  pieces.forEach((list,i)=>{
   if(!list.length)return;
   const mesh=new T.InstancedMesh(box,i?light:steel,list.length);
   list.forEach(({matrix,color},j)=>{mesh.setMatrixAt(j,matrix);mesh.setColorAt(j,color);});
   mesh.receiveShadow=!i;parent.add(mesh);
  });
 }
 bed.position.z=apronZ;
 batch(bed,cube=>{
  cube(0,-.41,2.5,11.4,.78,15,dark);
  for(let j=-2;j<=4;j++)cube(0,-.06,2*j,11.3,.12,1.97,blue);
  cube(0,-.06,9.5,11.3,.12,.97,blue);
  for(const s of [-1,1]){
   cube(s*4,-3.5,2.5,.8,5.8,11,trim);
   cube(s*4.88,.008,2.5,.15,.018,14.96,0xffb637);
   cube(s*5.5,-.39,2.5,.46,.38,15,trim);
   cube(s*1.65,.04,2.5,.28,.08,15,dark);
   cube(s*1.65,.085,2.5,.08,.016,15,ice,true);
   for(let j=-4;j<=9;j++){
    cube(s*5.33,.01,j,.39,.024,.44,warm,true);
    cube(s*2.05,.01,j,.25,.02,.065,0xe4ebf3);
   }
  }
 });
 lane.position.y=rise;
 batch(lane,cube=>{
  cube(0,-.3,trackStart+29.5,17,.6,59,blue);
  for(const s of [-1,1]){
   cube(s*1.65,.04,trackStart+29.5,.28,.08,59,dark);
   cube(s*1.65,.085,trackStart+29.5,.08,.016,59,ice,true);
   cube(s*4.88,.008,trackStart+29.5,.15,.018,59,0xffb637);
   cube(s*8.8,4,35,.55,10,86,dark);
   for(let j=0;j<16;j++){
    const z=j*4.5+2;
    cube(s*8.35,4,z,.42,8.5,4.42,j%2?blue:0x26364a);
    cube(s*7.96,4,z,.48,8,.58,trim);
    cube(s*7.65,2.5,z,.18,3.5,.25,dark);
    cube(s*7.51,2.5,z,.11,2.9,.13,j%3?ice:warm,true);
    cube(s*6.89,7,z,.66,3.4,.63,trim,false,s*.78);
    cube(s*6.55,6.7,z,.12,2.24,.64,ice,true,s*.78);
    cube(s*7.84,.76,z,.42,.72,4.45,dark);
    cube(s*7.58,.89,z,.12,.09,3.98,warm,true);
    if(z>19){
     cube(s*5.32,.01,z,.43,.02,2.84,ice,true);
     cube(s*3.5,.01,z,2.25,.02,.08,trim);
    }
   }
  }
 });
 // Receding canopy with a light well above the elevator.
 batch(stage,cube=>{
  cube(0,14.4,29,20,.55,92,dark);
  cube(0,9,-9,36,11,.4,blue);
  for(let j=-3;j<=15;j++){
   const z=j*4.5+2;
   cube(0,13.94,z,17,.56,.48,blue);
   for(const s of [-1,1]){
    cube(s*4,13.58,z,2.95,.1,.19,ice,true);
    cube(s*2.1,13.85,z,.17,.45,4.5,trim);
    if(j===-2){
     cube(s*4.7,7,z,.72,14,.7,trim);
     cube(s*4.7,10,z+.38,.21,5,.08,warm,true);
    }
   }
  }
 });
 const lamps=scene.children.filter(o=>o instanceof T.PointLight);
 const saved=lamps.map(o=>({power:o.intensity,color:o.color.clone(),p:o.position.clone()}));
 const sky=scene.background,fog=scene.fog;
 const outside=new T.TextureLoader().load(import.meta.env.BASE_URL+'op/sortie/sky-hd.webp');
 outside.colorSpace=T.SRGBColorSpace;
 const blueLight=new T.Color(0x69d9ff);
 // Guide lights race ahead of the launch. Keep each pair in one instanced draw.
 const runners=new T.Group();lane.add(runners);
 batch(runners,cube=>{
  for(const s of [-1,1])for(let j=0;j<10;j++)cube(s*4.43,.03,trackStart+j*6,.24,.04,1.44,0x82eaff,true);
 });
 const haze=new T.Fog(0xd4eeff,23,62);
 const hot=new T.Color(0xff280e);
 return {
  update(t:number,height:number,distance:number,red:number,ignition:number){
   stage.visible=t>.02;lane.visible=height>.01;
   bed.visible=height>0;bed.position.y=height;
   scene.fog=distance>0?haze:fog;
   scene.background=distance>0&&outside.image?outside:sky;
   runners.visible=ignition>0;
   runners.position.z=(t*31)%6;
   lamps.forEach((o,i)=>{
    const a=saved[i];
    o.color.copy(a.color).lerp(hot,red*.98);
    o.intensity=a.power+red*89+ignition*55;
    const u=T.MathUtils.smootherstep(t,.3,3.4);
    o.position.copy(a.p);o.position.y+=height;o.position.z+=u*(apronZ+2-a.p.z)+distance;
    if(i===0)o.position.x-=red*1.3;
    if(ignition>0)o.color.lerp(blueLight,ignition);
   });
  },
  reset(){
   stage.visible=false;scene.background=sky;scene.fog=fog;
   lamps.forEach((o,i)=>{const a=saved[i];o.intensity=a.power;o.color.copy(a.color);o.position.copy(a.p);});
  },
  dispose(){
   stage.removeFromParent();stage.traverse(o=>{if(o instanceof T.InstancedMesh)o.dispose();});
   for(const item of [steel,light,box,outside])item.dispose();
  }
 };
}
