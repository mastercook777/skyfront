import * as T from 'three';
import {type FlightRig} from './vehicle';
import {entryFlight,RAID_REVEAL_START,raidThrottle,isRaidShot} from './sortie-raid';
import {clamp,ease,RAID_DROP_START,RAID_GROUND_START,type AnimaticShot} from './sortie-timeline';
const N=40;
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
export function plumeProfile(throttle:number,t:number,i:number){
 const q=clamp(throttle),flutter=.92+.08*Math.sin(t*53+i*2.2);
 return {length:(.20+3.05*q)*flutter,width:.52+.48*q,opacity:.24+.70*q};
}
// Only clone the two OP plume materials; never mutate the shared game material.
export class RaidPropulsion{
 private readonly rig:FlightRig;
 constructor(plane:T.Group){
  this.rig=plane.userData.flightRig as FlightRig;
  for(const mesh of this.rig.plumes)mesh.material=(mesh.material as T.MeshBasicMaterial).clone();
 }
 update(throttle:number,t:number,form:number){
  const f=1-ease((form-.12)/.31);
  this.rig.plumes.forEach((mesh,i)=>{const p=plumeProfile(throttle,t,i),length=p.length*f;mesh.visible=length>.025;mesh.scale.set(p.width,length,p.width);mesh.position.z=-2.15-.725*length;(mesh.material as T.MeshBasicMaterial).opacity=p.opacity*f;});
 }
}
// Camera-facing analytic history strips. No route marker or permanent line;
// the faint white wake starts within the cloud and vanishes after slowing down.
export function entryWakeSample(t:number,age:number,side:number){
 const at=t-age,q=entryFlight(at),fade=ease((at-(RAID_REVEAL_START-.46))/.22)*(1-ease(age/1.35))*ease((q.speed-7)/24)*(1-ease((t-RAID_DROP_START)/.42));
 const heading=V(Math.sin(q.yaw),0,Math.cos(q.yaw)),across=V(heading.z,0,-heading.x);
 const p=V(q.x,q.y,q.z).addScaledVector(heading,-3.2).addScaledVector(across,side*1.03);
 p.y+=.18*age+.09*Math.sin(age*6+side)*age;p.addScaledVector(across,.26*Math.sin(age*4+side)*age);
 return {x:p.x,y:p.y,z:p.z,alpha:fade*.37,width:.055+age*.34};
}
export class RaidEntryWake{
 private readonly meshes:T.Mesh<T.BufferGeometry,T.ShaderMaterial>[]=[];
 constructor(scene:T.Scene){
  for(const side of [-1,1]){
   const g=new T.BufferGeometry(),uv=new Float32Array(N*4),idx:number[]=[];
   for(let i=0;i<N;i++){uv.set([0,i/(N-1),1,i/(N-1)],i*4);if(i<N-1){const k=i*2;idx.push(k,k+1,k+2,k+1,k+3,k+2);}}
   g.setAttribute('position',new T.BufferAttribute(new Float32Array(N*6),3));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setAttribute('alpha',new T.BufferAttribute(new Float32Array(N*2),1));g.setIndex(idx);
   const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,vertexShader:'attribute float alpha;varying float vAlpha;varying vec2 vUv;void main(){vAlpha=alpha;vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying float vAlpha;varying vec2 vUv;void main(){float edge=pow(max(0.,1.-abs(vUv.x*2.-1.)),1.8);gl_FragColor=vec4(.89,.94,.97,edge*vAlpha);}'});
   const m=new T.Mesh(g,mat);m.frustumCulled=false;m.visible=false;scene.add(m);this.meshes.push(m);
  }
 }
 update(t:number,camera:T.Camera,visible:boolean){
  for(let j=0;j<2;j++){
   const mesh=this.meshes[j];mesh.visible=visible;if(!visible)continue;
   const pos=mesh.geometry.getAttribute('position') as T.BufferAttribute,alpha=mesh.geometry.getAttribute('alpha') as T.BufferAttribute;
   for(let i=0;i<N;i++){
    const age=i/(N-1)*1.35,q=entryWakeSample(t,age,j===0?-1:1),next=entryWakeSample(t,age+.005,j===0?-1:1),center=V(q.x,q.y,q.z),dir=V(next.x-q.x,next.y-q.y,next.z-q.z).normalize(),view=camera.position.clone().sub(center).normalize(),across=dir.cross(view).normalize();
    for(let k=0;k<2;k++){const point=center.clone().addScaledVector(across,q.width*(k===0?-1:1));pos.setXYZ(i*2+k,point.x,point.y,point.z);alpha.setX(i*2+k,q.alpha);}
   }pos.needsUpdate=alpha.needsUpdate=true;
  }
 }
}
