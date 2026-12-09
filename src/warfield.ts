import * as T from 'three';
import {defenseWalls,onConnector,woodlandGround} from './warfield-layout';
import {inCity,citySites} from './city';
import {FIELD_X,FIELD_Z,HQ_X,CHANNELS,LANES} from './map';
type Stamp={x:number;y:number;z:number;w:number;h:number;d:number;angle?:number};
function batch(scene:T.Scene,items:Stamp[],color:number,shadow=false,organic=false){
 if(!items.length)return;const mesh=new T.InstancedMesh(organic?new T.CylinderGeometry(.5,.5,1,9):new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial({color,roughness:.85}),items.length),o=new T.Object3D();
 items.forEach((a,i)=>{o.position.set(a.x,a.y,a.z);o.scale.set(a.w,a.h,a.d);o.rotation.set(0,a.angle??0,0);o.updateMatrix();mesh.setMatrixAt(i,o.matrix);});mesh.receiveShadow=true;mesh.castShadow=shadow;scene.add(mesh);
}
export function dressWarfield(scene:T.Scene){
 const forest:Stamp[]=[],barricades:Stamp[]=[],wallCaps:Stamp[]=[],wallFeet:Stamp[]=[];
 const wear:Stamp[]=[],verges:Stamp[]=[],markings:Stamp[]=[],asphalt:Stamp[]=[],concrete:Stamp[]=[],dark:Stamp[]=[],blue:Stamp[]=[],orange:Stamp[]=[],sand:Stamp[]=[],patches:Stamp[]=[],lights:Stamp[]=[];
 let seed=731;const rand=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;};
 for(let i=0;i<350;i++){const x=(rand()-.5)*(FIELD_X*2-2),z=(rand()-.5)*(FIELD_Z*2-2);if(inCity(x,z)||onConnector(x,z)||CHANNELS.some(c=>Math.abs(x-c)<4)||LANES.some(l=>Math.abs(z-l)<3)||Math.abs(x)<5||Math.abs(x)>HQ_X-11&&Math.abs(z)<10)continue;patches.push({x,y:.008,z,w:1+rand()*2,h:.008,d:.6+rand()*1.8,angle:rand()*Math.PI});}
 for(const z of LANES){
  for(let i=0;i<74;i++){const x=-HQ_X+rand()*HQ_X*2;if(CHANNELS.some(c=>Math.abs(x-c)<4.5)||Math.abs(x)<5.5)continue;const side=rand()<.5?-1:1;verges.push({x,y:.045,z:z+side*(2.0+rand()*.65),w:.6+rand()*2.1,h:.021,d:.35+rand()*.65,angle:rand()*.4-.2});wear.push({x,y:.096,z:z+side*(.65+rand()*.35),w:.3+rand()*2.3,h:.009,d:.10+rand()*.20,angle:(rand()-.5)*.09});}

  for(let x=-HQ_X+9;x<HQ_X-8;x+=4){if(Math.abs(x)<5||CHANNELS.some(c=>Math.abs(x-c)<5))continue;markings.push({x,y:.105,z,w:1.5,h:.022,d:.09});for(const s of [-1,1])markings.push({x,y:.096,z:z+s*1.64,w:3.15,h:.012,d:.065});}
  for(let x=-HQ_X+10;x<HQ_X-9;x+=8){if(Math.abs(x)<6||CHANNELS.some(c=>Math.abs(x-c)<5))continue;dark.push({x,y:.092,z,w:.055,h:.012,d:3.2});}
  for(const x of CHANNELS){for(const s of [-1,1]){
   asphalt.push({x:x+s*4.6,y:.068,z,w:2.3,h:.06,d:4.0});
   for(const side of [-1,1]){concrete.push({x:x+s*4.3,y:.11,z:z+side*2.9,w:1.2,h:.15,d:.8});lights.push({x:x+s*3.8,y:.71,z:z+side*2.25,w:.22,h:.07,d:.27});}
   for(let i=0;i<3;i++)markings.push({x:x+s*(4.0+i*.55),y:.12,z,w:.13,h:.025,d:3.0,angle:.18});
  }}
  for(const s of [-1,1])for(let i=0;i<5;i++){const x=s*(5.9+i*.65);sand.push({x,y:.13,z:z+s*3.6,w:.59,h:.22,d:.48,angle:s*.1});}
 }
 for(const side of [-1,1]){
  const team=side<0?blue:orange;
  for(const z of [-7,7])for(let i=0;i<5;i++){const x=side*(HQ_X-3+i*.8);dark.push({x,y:.39,z,w:.16,h:.07,d:1.5});}
  // Flush apron lane lines, numbered-looking bay dividers and maintenance seams.
  for(const z of [-8.7,-5.8,5.8,8.7]){markings.push({x:side*(HQ_X-5.8),y:.116,z,w:6.8,h:.014,d:.09});}
  for(const x of [HQ_X-9,HQ_X-6,HQ_X-3]){dark.push({x:side*x,y:.113,z:0,w:.055,h:.012,d:17.8});}
  for(const z of [-8,8])for(let i=0;i<5;i++)team.push({x:side*(HQ_X-8.4+i*.48),y:.123,z,w:.22,h:.018,d:.52,angle:side*.47});
  for(const z of [-11,11]){asphalt.push({x:side*(HQ_X-2),y:.065,z,w:8,h:.05,d:4.6});for(let i=0;i<3;i++){const x=side*(HQ_X-4+i*1.7);concrete.push({x,y:.21,z,w:1.4,h:.32,d:2.5});team.push({x,y:.39,z,w:1.15,h:.10,d:2.1});dark.push({x,y:.47,z,w:.16,h:.08,d:1.9});}}
 }
 // Broken olive forest floor, matching the vehicle-only off-road penalty.
 for(let i=0;i<190;i++){const x=(rand()<.5?-1:1)*(18+rand()*26),z=19+rand()*19;if(!woodlandGround(x,z)||inCity(x,z,1))continue;forest.push({x,y:.012,z,w:1.3+rand()*2.8,h:.012,d:1+rand()*1.8,angle:rand()*Math.PI});}
 // Real collision blocks: footprints shared with map.walkable().
 for(const w of defenseWalls){
  barricades.push({x:w.x,y:w.h/2,z:w.z,w:w.w,h:w.h,d:w.d});
  wallCaps.push({x:w.x,y:w.h-.08,z:w.z,w:w.w+.12,h:.16,d:w.d});
  for(const z of [w.z-w.d/2+.35,w.z+w.d/2-.35]){wallFeet.push({x:w.x,y:.18,z,w:w.w,h:.36,d:.68});lights.push({x:w.x,y:w.h+.04,z,w:.26,h:.08,d:.35});}
  for(let z=w.z-w.d/2+.8;z<w.z+w.d/2-.5;z+=1.3)dark.push({x:w.x,y:w.h+.012,z,w:w.w*.85,h:.035,d:.08});
 }
 batch(scene,forest,0x687d53,false,true);batch(scene,barricades,0x748380,true);batch(scene,wallCaps,0xa8b2a6,true);batch(scene,wallFeet,0x465957,true);
 // Peripheral civilian street blocks, pavement and parking markings; no navigation changes.
 for(const s of citySites){
  asphalt.push({x:s.x,y:.024,z:s.z,w:s.w+1.35,h:.042,d:s.d+1.35});
  const edge=Math.sign(s.z);concrete.push({x:s.x,y:.039,z:s.z-edge*(s.d/2+.72),w:s.w+1.3,h:.065,d:.64});
  for(let j=0;j<3;j++)markings.push({x:s.x+(j-1)*.85,y:.079,z:s.z-edge*(s.d/2+1.12),w:.07,h:.014,d:.65});
 }
 batch(scene,verges,0x92927b,false,true);batch(scene,wear,0x626d67,false,true);batch(scene,patches,0x788b6e,false,true);batch(scene,asphalt,0x727d79);batch(scene,concrete,0x969e98);batch(scene,dark,0x445058);batch(scene,sand,0xa5a18b);batch(scene,blue,0x478cac);batch(scene,orange,0xaf754d);batch(scene,markings,0xd7d2b6);batch(scene,lights,0xe8c279);
}
