import * as T from 'three';
import {onConnector,defenseBlocked} from './warfield-layout';
import {CHANNELS,LANES,HQ_X,FIELD_X,FIELD_Z,isWater} from './map';
import {citySites} from './city-layout';
import {terrainNoise,vegetationClear,forestWeight} from './terrain-art';

export function groundSurface(x:number,z:number){
 if(isWater(x,z))return 'water';
 if(onConnector(x,z)||defenseBlocked(x,z,0)||LANES.some(l=>Math.abs(z-l)<2.05)||Math.abs(Math.abs(x)-(HQ_X-5))<1.8&&Math.abs(z)<29||
 Math.abs(Math.abs(x)-(HQ_X-3.8))<7.9&&Math.abs(z)<9.9||LANES.some(l=>Math.hypot(x,z-l)<4.8)||
 citySites.some(p=>Math.abs(x-p.x)<p.w/2+.8&&Math.abs(z-p.z)<p.d/2+.8))return 'road';
 return 'grass';
}
export function surfaceY(x:number,z:number){return CHANNELS.some(c=>Math.abs(x-c)<3.75)&&LANES.some(l=>Math.abs(z-l)<2.25)?.46:0;}
export function grassAllowed(x:number,z:number){
 return Math.abs(x)<FIELD_X-1&&Math.abs(z)<FIELD_Z-1&&groundSurface(x,z)==='grass'&&!CHANNELS.some(c=>Math.abs(x-c)<3.8)&&Math.abs(x)>5.5&&
 vegetationClear(x,z,.36)&&
 !(Math.abs(x)>HQ_X-12&&Math.abs(z)<14);
}
type Tuft={x:number;z:number;h:number;w:number;yaw:number;bx:number;bz:number;energy:number};
const CELL=5;
const key=(x:number,z:number)=>Math.floor(x/CELL)+','+Math.floor(z/CELL);
// Baked geometry: six tapered blades, not upright flat billboards or round green blobs.
function tuftGeometry(){const v:number[]=[];for(let k=0;k<6;k++){const a=k*2.39996,dx=Math.cos(a),dz=Math.sin(a),sx=-dz,sz=dx,r=.08+.025*k,h=.64+.07*(k%3);const x=dx*r,z=dz*r,w=.09;const p=[x+sx*w,0,z+sz*w],q=[x-sx*w,0,z-sz*w],m=[x+dx*.15+sx*w*.45,h*.55,z+dz*.15+sz*w*.45],n=[x+dx*.15-sx*w*.45,h*.55,z+dz*.15-sz*w*.45],tip=[x+dx*.38,h,z+dz*.38];v.push(...p,...q,...m,...q,...n,...m,...m,...n,...tip);}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.computeVertexNormals();return g;}
export class BattlefieldVegetation{
 readonly mesh:T.InstancedMesh;private tufts:Tuft[]=[];private cells=new Map<string,number[]>();private active=new Set<number>();private obj=new T.Object3D();
 constructor(scene:T.Scene){
  let seed=62419;const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const add=(x:number,z:number)=>{if(!grassAllowed(x,z))return;this.tufts.push({x,z,h:.22+rand()*.42,w:.65+rand()*.7,yaw:rand()*Math.PI*2,bx:0,bz:0,energy:0});};
  // Irregular meadow patches plus thinner road verges. Empty space is intentional.
  for(let i=0;i<170;i++){const cx=(rand()-.5)*124,cz=(rand()-.5)*84;if(terrainNoise(cx*.18,cz*.18)<.37&&forestWeight(cx,cz)<.4)continue;for(let j=0;j<10;j++){const a=rand()*Math.PI*2,d=Math.sqrt(rand())*3.4;add(cx+Math.cos(a)*d,cz+Math.sin(a)*d);}}
  for(const lane of LANES)for(let i=0;i<65;i++){const x=(rand()-.5)*104,z=lane+(rand()<.5?-1:1)*(2.45+rand()*1.8);add(x,z);}
  const palette=[0x677b48,0x87935a,0x9c9d63,0x596e45,0x75884e];
  this.mesh=new T.InstancedMesh(tuftGeometry(),new T.MeshStandardMaterial({color:0xffffff,roughness:1,side:T.DoubleSide}),this.tufts.length);this.mesh.name='battlefield-grass';this.mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);this.mesh.receiveShadow=true;
  this.tufts.forEach((t,i)=>{this.write(i);this.mesh.setColorAt(i,new T.Color(palette[Math.floor(rand()*palette.length)]));const k=key(t.x,t.z),cell=this.cells.get(k)??[];cell.push(i);this.cells.set(k,cell);});this.mesh.computeBoundingSphere();scene.add(this.mesh);
 }
 private write(i:number){const t=this.tufts[i],o=this.obj;o.position.set(t.x,.035,t.z);o.rotation.set(t.bz,t.yaw,-t.bx,'YXZ');o.scale.set(t.w,t.h*(1-.28*t.energy),t.w);o.updateMatrix();this.mesh.setMatrixAt(i,o.matrix);}
 get disturbed(){return this.active.size;}
 disturb(x:number,z:number,radius:number,force:number){
  if(radius<=0||force<=0)return;
  for(let cz=Math.floor((z-radius)/CELL);cz<=Math.floor((z+radius)/CELL);cz++)for(let cx=Math.floor((x-radius)/CELL);cx<=Math.floor((x+radius)/CELL);cx++)for(const i of this.cells.get(cx+','+cz)??[]){
   const t=this.tufts[i],dx=t.x-x,dz=t.z-z,d=Math.hypot(dx,dz);if(d>=radius||(!this.active.has(i)&&this.active.size>=160))continue;
   const f=Math.min(1,force*(1-d/radius));if(f<t.energy*.6)continue;t.energy=Math.max(t.energy,f);t.bx=dx/Math.max(.1,d)*f*1.15;t.bz=dz/Math.max(.1,d)*f*1.15;this.active.add(i);
  }
 }
 update(dt:number){if(!this.active.size)return;const decay=Math.exp(-dt*3.1);for(const i of this.active){const t=this.tufts[i];t.energy*=decay;t.bx*=decay;t.bz*=decay;if(t.energy<.025){t.energy=t.bx=t.bz=0;this.active.delete(i);}this.write(i);}this.mesh.instanceMatrix.needsUpdate=true;}
 reset(){for(const i of this.active){const t=this.tufts[i];t.energy=t.bx=t.bz=0;this.write(i);}this.active.clear();this.mesh.instanceMatrix.needsUpdate=true;}
}
