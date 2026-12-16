import * as T from 'three';
import {apronZ} from './hangar-transfer';
import {rise} from './departure-time';

// One batched structure per moving part. All dimensions are in service deck metres.
export const trackStart=apronZ+5.8;
export function launchDeck(scene:T.Scene){
 const stage=new T.Group(),bed=new T.Group(),lane=new T.Group();
 const runway=new T.Group(),ceiling=new T.Group(),port=new T.Group();
 // The launch well has a permanent flush lift. Only the little pad moves.
 bed.name='departure-pad';runway.name='fixed-runway';
 lane.add(runway,port);stage.add(bed,lane,ceiling);scene.add(stage);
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
  cube(0,-.32,.22,8.54,.57,7.54,dark);
  for(let j=-2;j<=2;j++){
   cube(0,-.033,.22+j*1.5,8.36,.1,1.478,j%2?0x4d6076:0x485970);
   for(const s of [-1,1]){
    cube(s*4.22,-.3,.22+j*1.5,.19,.48,1.41,trim);
    cube(s*3.77,.026,.22+j*1.5,.38,.016,1.42,dark);
    cube(s*3.77,.037,.22+j*1.5,.23,.016,.56,warm,true);
    cube(s*3.41,.024,.22+j*1.5,.052,.012,1.48,0xffc24d);
    cube(s*2.26,.024,.22+j*1.5,.31,.014,.12,trim);
   }
  }
  // Short nose block up to the fixed rail joint.
  cube(0,-.32,4.89,8.54,.57,1.8,dark);
  cube(0,-.033,4.89,8.36,.1,1.76,blue);
  for(const s of [-1,1]){
   cube(s*3.78,.026,4.89,.38,.016,1.58,dark);
   cube(s*3.78,.037,4.89,.23,.016,.56,warm,true);
   cube(s*2.97,-3.4,.22,.65,5.7,4.7,trim);
   cube(s*3.3,-3.4,.22,.13,5.7,4.32,dark);
   cube(s*1.65,.027,.22,.24,.016,7.45,blue);
   for(const z of [-3.22,3.66]){
    cube(s*2.54,.026,z,1.73,.016,.13,0xffc24d);
    cube(s*3.08,.034,z,1.02,.018,.06,warm,true);
   }
  }
 });
 lane.position.y=rise;
 // The nose of the fixed deck projects back to the pad. Leave the service
 // camera a cutaway only while looking in from outside the upper gallery.
 batch(runway,cube=>{
  const joint=trackStart,length=77.7-joint,centre=joint+length/2;
  cube(0,-.3,centre,17,.6,length,blue);
  cube(0,-.32,joint+.05,16,.46,.1,dark);
  for(const s of [-1,1]){
   cube(s*1.65,.04,centre,.28,.08,length,dark);
   cube(s*1.65,.085,centre,.08,.016,length,ice,true);
   cube(s*4.88,.008,centre,.15,.018,length,0xffb637);
   cube(s*5.32,.01,15.3,.43,.02,2.84,ice,true);
  }
 });
 for(const s of [-1,1])batch(s<0?port:lane,cube=>{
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
 });
 // Receding canopy with a light well above the elevator.
 batch(ceiling,cube=>{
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
 const runners=new T.Group();runway.add(runners);
 batch(runners,cube=>{
  for(const s of [-1,1])for(let j=0;j<10;j++)cube(s*4.43,.03,trackStart+j*6,.24,.04,1.44,0x82eaff,true);
 });
 const haze=new T.Fog(0xd4eeff,23,62);
 const hot=new T.Color(0xff280e);
 // Observation camera looks through a section of the carrier. Restore only
 // the pieces behind the lens as it enters the well. The pad, far wall and
 // starboard gallery stay in shot throughout, including before SORTIE.
 function cutaway(eye?:T.Vector3,inside=false){
  ceiling.visible=!!eye&&(inside||eye.y<12);
  port.visible=!!eye&&(inside||eye.x>-7);
  runway.visible=!!eye&&(inside||eye.z<trackStart);
 }
 cutaway();
 return {
  update(t:number,height:number,distance:number,red:number,ignition:number,eye:T.Vector3){
   cutaway(eye,t>=3.2);
   bed.position.y=height;
   scene.fog=distance>86?null:distance>0?haze:fog;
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
   bed.position.y=0;cutaway();scene.background=sky;scene.fog=fog;
   lamps.forEach((o,i)=>{const a=saved[i];o.intensity=a.power;o.color.copy(a.color);o.position.copy(a.p);});
  },
  dispose(){
   stage.removeFromParent();stage.traverse(o=>{if(o instanceof T.InstancedMesh)o.dispose();});
   for(const item of [steel,light,box,outside])item.dispose();
  }
 };
}
