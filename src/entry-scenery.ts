import * as T from 'three';
import {FIELD_X,FIELD_Z,CHANNELS} from './map';
import {peripheralHeight} from './render-style';
import {peripheralColor} from './terrain-art';
import {SCENERY_X,SCENERY_Z} from './live-entry-pose';
// Extend existing peripheral relief (130x110 half extents) with matching
// boundary heights and palette. No collision, shadows, gameplay state or LOD cost
// in a normal match. Low-poly forests are one instanced mesh.
const clamp=(x:number)=>Math.max(0,Math.min(1,x));
function height(x:number,z:number){const d=Math.max(Math.abs(x)-FIELD_X,Math.abs(z)-FIELD_Z),f=clamp(d/22),n=.5+.5*Math.sin(x*.083+Math.sin(z*.08))*Math.cos(z*.098);const outer=clamp(Math.max(Math.abs(x)-130,Math.abs(z)-110)/70);return peripheralHeight(x,z,FIELD_X,FIELD_Z)+outer*(8+12*Math.sin(x*.034+z*.021)**2+7*Math.cos(z*.037)**2);}
function shade(x:number,z:number){const [r,g,b]=peripheralColor(x,z);return new T.Color().setRGB(r/255,g/255,b/255,T.SRGBColorSpace);}
export function createEntryScenery(){
 const group=new T.Group();group.name='entry-scenery';group.visible=false;
 const axis=(n:number,inner:number)=>[...new Set([...Array.from({length:Math.ceil(n*2/5)+1},(_,i)=>Math.min(n,-n+i*5)),-inner,inner])].sort((a,b)=>a-b);
 const xs=axis(SCENERY_X,130),zs=axis(SCENERY_Z,110),pos:number[]=[],colors:number[]=[],index:number[]=[];
 for(const z of zs)for(const x of xs){const c=shade(x,z);pos.push(x,height(x,z),z);colors.push(c.r,c.g,c.b);}
 for(let j=0;j<zs.length-1;j++)for(let i=0;i<xs.length-1;i++){if(xs[i]>=-130&&xs[i+1]<=130&&zs[j]>=-110&&zs[j+1]<=110)continue;const a=j*xs.length+i,b=a+xs.length;index.push(a,b,b+1,a,b+1,a+1);}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(index);geo.computeVertexNormals();group.add(new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:1})));
 const points:{x:number,z:number,h:number}[]=[];let seed=3101;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 for(let i=0;i<1100;i++){const x=(rand()-.5)*360,z=(rand()-.5)*300;if(Math.abs(x)<132&&Math.abs(z)<112||CHANNELS.some(c=>Math.abs(x-c)<7))continue;if(Math.sin(x*.09+Math.sin(z*.06))*Math.cos(z*.1)<-.10)continue;points.push({x,z,h:1.5+rand()*2.8});}
 const trees=new T.InstancedMesh(new T.ConeGeometry(1,1,5),new T.MeshStandardMaterial({color:0x527553,roughness:1}),points.length),m=new T.Object3D();
 points.forEach(({x,z,h},i)=>{m.position.set(x,height(x,z)+h*.39,z);m.rotation.set(0,rand()*Math.PI,0);m.scale.set(h*.42,h,h*.42);m.updateMatrix();trees.setMatrixAt(i,m.matrix);trees.setColorAt(i,new T.Color(0xffffff).lerp(new T.Color(0xb4c5a0),rand()*.6));});group.add(trees);
 return group;
}

// Faint camera-facing vapor ribbons from the actual flight path, cosmetic only.
export class LiveEntryWake{
 private readonly strips:T.Mesh<T.BufferGeometry,T.ShaderMaterial>[]=[];
 constructor(scene:T.Scene){for(let j=0;j<2;j++){const g=new T.BufferGeometry(),n=24,uv=new Float32Array(n*4),indices:number[]=[];for(let i=0;i<n;i++){uv.set([0,i/(n-1),1,i/(n-1)],i*4);if(i<n-1){const k=i*2;indices.push(k,k+1,k+2,k+1,k+3,k+2);}}g.setAttribute('position',new T.BufferAttribute(new Float32Array(n*6),3));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setAttribute('alpha',new T.BufferAttribute(new Float32Array(n*2),1));g.setIndex(indices);
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,vertexShader:'attribute float alpha;varying float a;varying vec2 v;void main(){a=alpha;v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying float a;varying vec2 v;void main(){gl_FragColor=vec4(.84,.91,.96,a*pow(max(0.,1.-abs(v.x*2.-1.)),1.6));}'});const mesh=new T.Mesh(g,mat);mesh.frustumCulled=false;mesh.visible=false;scene.add(mesh);this.strips.push(mesh);}}
 hide(){for(const m of this.strips)m.visible=false;}
 update(t:number,camera:T.Camera,sample:(at:number)=>{x:number;y:number;z:number;heading:number;speed:number;pitch:number;bank:number},start:number,end:number,bastion=false){
 if(t>=end||t<start){this.hide();return;}const current=sample(t),samples=Array.from({length:24},(_,i)=>{const age=i/23*1.1,at=t-age;return {age,at,q:sample(at),r:sample(at+.015)};});
  const attitude=new T.Euler();
 const f=new T.Vector3(),side=new T.Vector3(),center=new T.Vector3(),dir=new T.Vector3(),across=new T.Vector3(),view=new T.Vector3(),v=new T.Vector3();
 for(let j=0;j<2;j++){const m=this.strips[j];m.visible=current.speed>4;const pos=m.geometry.getAttribute('position') as T.BufferAttribute,a=m.geometry.getAttribute('alpha') as T.BufferAttribute;
 for(let i=0;i<24;i++){const {age,at,q,r}=samples[i];f.set(Math.sin(q.heading),0,Math.cos(q.heading));side.set(f.z,0,-f.x);
  if(bastion){
   // Each nozzle lip is 1.474 m behind its nacelle in the folded rig.
   center.set(j===0?-1.103:1.103,.742,-1.57-1.474)
    .applyEuler(attitude.set(q.pitch,q.heading,q.bank,'YXZ')).add(v.set(q.x,q.y,q.z));
  }else center.set(q.x,q.y,q.z).addScaledVector(f,-3.0).addScaledVector(side,j===0?-1.05:1.05);
  dir.set(r.x-q.x,r.y-q.y,r.z-q.z);if(dir.lengthSq()<.00001)dir.copy(f);across.copy(dir.normalize()).cross(view.copy(camera.position).sub(center).normalize()).normalize();const width=.052+age*.34,alpha=.40*clamp((at-start)/.18)*clamp((current.speed-4)/15)*(1-age/1.1);
 for(let k=0;k<2;k++){v.copy(center).addScaledVector(across,width*(k?1:-1));pos.setXYZ(i*2+k,v.x,v.y,v.z);a.setX(i*2+k,alpha);}}
 pos.needsUpdate=a.needsUpdate=true;}
 }
}
