import * as T from 'three';
import {FIELD_X,FIELD_Z,CHANNELS} from './map';
import {SCENERY_X,SCENERY_Z} from './live-entry-pose';
// Extend existing peripheral relief (130x110 half extents) with matching
// boundary heights and palette. No collision, shadows, gameplay state or LOD cost
// in a normal match. Low-poly forests are one instanced mesh.
const clamp=(x:number)=>Math.max(0,Math.min(1,x));
function height(x:number,z:number){const d=Math.max(Math.abs(x)-FIELD_X,Math.abs(z)-FIELD_Z),f=clamp(d/22),n=.5+.5*Math.sin(x*.083+Math.sin(z*.08))*Math.cos(z*.098);const outer=clamp(Math.max(Math.abs(x)-130,Math.abs(z)-110)/70);return f*(.35+n*5)+outer*(8+12*Math.sin(x*.034+z*.021)**2+7*Math.cos(z*.037)**2);}
function shade(x:number,z:number){const n=.5+.5*Math.sin(x*.083+Math.sin(z*.08))*Math.cos(z*.098);return new T.Color(0x7b8a66).lerp(new T.Color(0x5e7357),n*.65);}
export function createEntryScenery(){
 const group=new T.Group();group.name='entry-scenery';group.visible=false;
 const axis=(n:number,inner:number)=>[...new Set([...Array.from({length:Math.ceil(n*2/5)+1},(_,i)=>Math.min(n,-n+i*5)),-inner,inner])].sort((a,b)=>a-b);
 const xs=axis(SCENERY_X,130),zs=axis(SCENERY_Z,110),pos:number[]=[],colors:number[]=[],index:number[]=[];
 for(const z of zs)for(const x of xs){const c=shade(x,z);pos.push(x,height(x,z),z);colors.push(c.r,c.g,c.b);}
 for(let j=0;j<zs.length-1;j++)for(let i=0;i<xs.length-1;i++){if(xs[i]>=-130&&xs[i+1]<=130&&zs[j]>=-110&&zs[j+1]<=110)continue;const a=j*xs.length+i,b=a+xs.length;index.push(a,b,b+1,a,b+1,a+1);}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(index);geo.computeVertexNormals();group.add(new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:1})));
 const points:{x:number,z:number,h:number}[]=[];let seed=3101;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 for(let i=0;i<1100;i++){const x=(rand()-.5)*360,z=(rand()-.5)*300;if(Math.abs(x)<FIELD_X+7&&Math.abs(z)<FIELD_Z+7||CHANNELS.some(c=>Math.abs(x-c)<7))continue;if(Math.sin(x*.09+Math.sin(z*.06))*Math.cos(z*.1)<-.10)continue;points.push({x,z,h:1.5+rand()*2.8});}
 const trees=new T.InstancedMesh(new T.ConeGeometry(1,1,5),new T.MeshStandardMaterial({color:0x527553,roughness:1}),points.length),m=new T.Object3D();
 points.forEach(({x,z,h},i)=>{m.position.set(x,height(x,z)+h*.39,z);m.rotation.set(0,rand()*Math.PI,0);m.scale.set(h*.42,h,h*.42);m.updateMatrix();trees.setMatrixAt(i,m.matrix);trees.setColorAt(i,new T.Color(0xffffff).lerp(new T.Color(0xb4c5a0),rand()*.6));});group.add(trees);
 return group;
}
