import * as T from 'three';
import {defenseWalls} from './warfield-layout';
import {HQ_X,CHANNELS,LANES} from './map';
type Stamp={x:number;y:number;z:number;w:number;h:number;d:number;angle?:number};
function batch(scene:T.Scene,items:Stamp[],color:number,shadow=false,organic=false){
 if(!items.length)return;const mesh=new T.InstancedMesh(organic?new T.CylinderGeometry(.5,.5,1,9):new T.BoxGeometry(1,1,1),new T.MeshStandardMaterial({color,roughness:.85}),items.length),o=new T.Object3D();
 items.forEach((a,i)=>{o.position.set(a.x,a.y,a.z);o.scale.set(a.w,a.h,a.d);o.rotation.set(0,a.angle??0,0);o.updateMatrix();mesh.setMatrixAt(i,o.matrix);});mesh.receiveShadow=true;mesh.castShadow=shadow;scene.add(mesh);
}
// One exterior surface per defense wall. The old overlapping body/cap/feet
// boxes shared end and side planes; marks are now color regions in the top face.
type Wall=typeof defenseWalls[number];
export function defenseBarrierGeometry(walls:readonly Wall[]=defenseWalls){
 const pos:number[]=[],colors:number[]=[];
 type P=readonly [number,number,number];
 function quad(a:P,b:P,c:P,d:P,color:number){
  const tint=new T.Color(color);for(const p of [a,b,c,a,c,d]){pos.push(...p);colors.push(tint.r,tint.g,tint.b);}
 }
 for(const w of walls){
  const x0=w.x-w.w/2,x1=w.x+w.w/2,z0=w.z-w.d/2,z1=w.z+w.d/2,y0=.012;
  const ring=(y:number):P[]=>[[x0,y,z0],[x0,y,z1],[x1,y,z1],[x1,y,z0]];
  const bands=[{y:y0,color:0},{y:.26,color:0x465957},{y:w.h-.15,color:0x748380},{y:w.h,color:0xa8b2a6}];
  for(let i=1;i<bands.length;i++){const a=ring(bands[i-1].y),b=ring(bands[i].y);for(let j=0;j<4;j++){const k=(j+1)%4;quad(a[j],a[k],b[k],b[j],bands[i].color);}}
  // Top cap is tessellated into non-overlapping rectangular paint regions.
  const stripeCenters:number[]=[];for(let z=z0+.8;z<z1-.5;z+=1.3)stripeCenters.push(z);
  const lights=[z0+.35,z1-.35],xs=[x0,w.x-w.w*.425,w.x-.13,w.x+.13,w.x+w.w*.425,x1],zs=[z0,z1,...stripeCenters.flatMap(z=>[z-.045,z+.045]),...lights.flatMap(z=>[z-.175,z+.175])].sort((a,b)=>a-b);
  for(let i=0;i<xs.length-1;i++)for(let j=0;j<zs.length-1;j++){
   const x=(xs[i]+xs[i+1])/2,z=(zs[j]+zs[j+1])/2;
   const stripe=Math.abs(x-w.x)<w.w*.425&&stripeCenters.some(s=>Math.abs(z-s)<.045),light=Math.abs(x-w.x)<.13&&lights.some(s=>Math.abs(z-s)<.175);
   const color=light?0xe8c279:stripe?0x445058:0xa8b2a6;
   quad([xs[i],w.h,zs[j]],[xs[i],w.h,zs[j+1]],[xs[i+1],w.h,zs[j+1]],[xs[i+1],w.h,zs[j]],color);
  }
  // No ground-facing duplicate at terrain y=0. The underside is a single face.
  const a=ring(y0);quad(a[3],a[2],a[1],a[0],0x465957);
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();g.computeBoundingSphere();return g;
}
export function dressWarfield(scene:T.Scene,battle=false){
 const wear:Stamp[]=[],markings:Stamp[]=[],asphalt:Stamp[]=[],concrete:Stamp[]=[],dark:Stamp[]=[],blue:Stamp[]=[],orange:Stamp[]=[],sand:Stamp[]=[],lights:Stamp[]=[];
 let seed=731;const rand=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;};
 for(const z of LANES){
  for(const x of CHANNELS){for(const s of [-1,1]){
   for(const side of [-1,1]){concrete.push({x:x+s*4.3,y:.11,z:z+side*2.9,w:1.2,h:.15,d:.8});lights.push({x:x+s*3.8,y:.71,z:z+side*2.25,w:.22,h:.07,d:.27});}
   for(let i=0;i<2;i++)markings.push({x:x+s*(3.9+i*.42),y:.045,z,w:.12,h:.018,d:2.65,angle:.12});
  }}
  for(const s of [-1,1])for(let i=0;i<5;i++){
   const x=s*(5.9+i*.65),row=battle?Math.sin(i*.63)*.69+(z<0?-.6:z>0?.52:0):0;
   sand.push({x,y:.13,z:z+s*3.6+row,w:.59,h:.22,d:.48,angle:s*.1-(battle?s*.48*Math.cos(i*.63):0)});
  }
 }
 for(const side of [-1,1]){
  const team=side<0?blue:orange;
  if(battle){
   // Paired taxi shoulders lead out of the dock. Reuse the existing
   // instanced batches, with all painted details clear of the road plane.
   for(const s of [-1,1]){
    dark.push({x:side*(HQ_X-5.38),y:.102,z:s*2.41,w:2.89,h:.018,d:.42});
    for(let i=0;i<6;i++)team.push({x:side*(HQ_X-4.23-i*.461),y:.124,z:s*2.41,w:.22,h:.019,d:.382,angle:s*side*.55});
    markings.push({x:side*(HQ_X-5.47),y:.10,z:s*1.84,w:2.54,h:.017,d:.079});
    for(const z of [-11,11]){
     markings.push({x:side*(HQ_X-2),y:.078,z:z+s*1.71,w:7.42,h:.016,d:.082});
     dark.push({x:side*(HQ_X-2),y:.076,z:z+s*1.96,w:7.42,h:.016,d:.134});
    }
   }
  }
  for(const z of [-7,7])for(let i=0;i<5;i++){const x=side*(HQ_X-3+i*.8);dark.push({x,y:.39,z,w:.16,h:.07,d:1.5});}
  // Flush apron lane lines, numbered-looking bay dividers and maintenance seams.
  for(const z of [-7.9,-5.9,5.9,7.9]){markings.push({x:side*(HQ_X-3.5),y:.118,z,w:3.0,h:.014,d:.12});}
  for(const z of [-8,8])for(let i=0;i<5;i++)team.push({x:side*(HQ_X-5.4+i*.48),y:.123,z,w:.22,h:.018,d:.52,angle:side*.47});
  for(const z of [-11,11]){asphalt.push({x:side*(HQ_X-2),y:.040,z,w:8,h:.05,d:4.6});for(let i=0;i<3;i++){const x=side*(HQ_X-4+i*1.7);concrete.push({x,y:.23,z,w:1.4,h:.32,d:2.5});team.push({x,y:.45,z,w:1.15,h:.10,d:2.1});dark.push({x,y:.525,z,w:.16,h:.035,d:1.9});}}
 }
 // All six obstacle shells share one draw batch, with no cap/foot overlap.
 const barrier=new T.Mesh(defenseBarrierGeometry(),new T.MeshStandardMaterial({vertexColors:true,roughness:.86}));barrier.name='defense-barriers';barrier.castShadow=barrier.receiveShadow=true;scene.add(barrier);
 // Civilian pavement and curbs are baked into the ground atlas.
 batch(scene,wear,0x626d67,false,true);batch(scene,asphalt,0x727d79);batch(scene,concrete,0x969e98);batch(scene,dark,0x445058);batch(scene,sand,0xa5a18b);batch(scene,blue,0x478cac);batch(scene,orange,0xaf754d);batch(scene,markings,0xd7d2b6);batch(scene,lights,0xe8c279);
}
