import * as T from 'three';
import {clamp,ease,RAID_MISSILES_START} from './sortie-timeline';
import {aircraftMissileOffset} from './vehicle';
export const SALVO_END=29.65252,SALVO_FIRE=27.533,SALVO_COUNT=32,SALVO_TARGETS=4;
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const mix=(a:number,b:number,p:number)=>a+(b-a)*p;
const rand=(i:number,s:number)=>{const n=Math.sin(i*127.1+s*311.7)*43758.5453;return n-Math.floor(n);};
const start=RAID_MISSILES_START,duration=SALVO_END-start;
export function salvoProgress(t:number){return clamp((t-start)/duration);}
export function salvoHero(t:number){const p=salvoProgress(t),surge=ease((p-.78)/.22);return {x:0,y:5,z:15*surge,pitch:-.08*(1-surge),bank:p<=0||p>=1?0:-.24*Math.sin(Math.PI*p)};}
export function salvoTarget(i:number,t:number){
 const p=salvoProgress(t),x=[-16,8,-5,19][i],y=[8,12,19,5][i],z=[39,47,61,55][i],hit=[28.78,28.89,29.00,29.12][i];
 const u=clamp((t-hit)/.25),drift=Math.min(p,salvoProgress(hit));
 return {x:x+(i%2?1:-1)*drift*3,y:y+Math.sin(drift*1.9+i)*.9,z:z+drift*5,hit,visible:t<hit+.13,roll:(i%2?1:-1)*(.16+.26*drift)+u*(i%2?-1:1)*1.9};
}
export function salvoCue(t:number){
 const active=t>=start&&t<SALVO_END,lock=Array.from({length:4},(_,i)=>ease((t-start-.025-i*.052)/.17));
 const left=active?ease((t-start)/.085)*(1-ease((t-27.82)/.20)):0,right=active?ease((t-27.31)/.10)*(1-ease((t-27.80)/.18)):0;
 return {active,lock,left,right,press:ease((t-27.43)/.103)*(1-ease((t-27.68)/.13)),fire:t>=SALVO_FIRE,locked:lock.filter(v=>v>=.999).length};
}
export function salvoHatch(t:number){return ease((t-27.34)/.17)*(1-ease((t-28.10)/.24));}
export function missileSpec(i:number){
 const wave=i<12?0:i<24?1:2,n=i-(wave===0?0:wave===1?12:24),side=i%2===0?-1:1,target=Math.floor(i/2)%4,launch=SALVO_FIRE+[0,.19,.37][wave]+Math.floor(n/2)*.024+rand(i,4)*.012,hit=salvoTarget(target,SALVO_FIRE).hit-.045+rand(i,2)*.075;
 return {wave,side,target,launch,hit};
}
export function missilePosition(i:number,u:number){
 const m=missileSpec(i),h=salvoHero(m.launch),e=salvoTarget(m.target,m.hit),p=clamp(u),s=m.side,phase=rand(i,1)*Math.PI*2;
 // Mount transform matches actual authored enclosed launch port and hero attitude.
 const a=aircraftMissileOffset(s,0).applyEuler(new T.Euler(h.pitch,0,h.bank)).add(V(h.x,h.y,h.z));
 const bulge=Math.sin(Math.PI*p),curl=Math.sin(p*Math.PI*(2.1+rand(i,8)*1.2)+phase)*bulge;
 const x=mix(a.x,e.x,ease(p))+s*bulge*(13+rand(i,3)*17)+curl*(2+rand(i,9)*7);
 const y=mix(a.y,e.y,p)+bulge*(2+rand(i,5)*15)*(i%3===0?-1:1)+Math.sin(p*8+phase)*bulge*3;
 const z=mix(a.z,e.z,p*p*(1.25-.25*p))+bulge*(rand(i,6)-.56)*13;
 return V(x,y,z);
}
export function missileState(i:number,t:number){
 const m=missileSpec(i),u=clamp((t-m.launch)/(m.hit-m.launch)),age=t-m.launch,tail=t-m.hit;
 return {...m,u,body:age>=0&&tail<0,trail:age>=0&&tail<.49,position:missilePosition(i,u)};
}
const SAMPLES=32;
function trailGeometry(){
 const g=new T.BufferGeometry(),uv=new Float32Array(SAMPLES*4),indices:number[]=[];
 for(let i=0;i<SAMPLES;i++){uv.set([0,i/(SAMPLES-1),1,i/(SAMPLES-1)],i*4);if(i<SAMPLES-1){const j=i*2;indices.push(j,j+1,j+2,j+2,j+1,j+3);}}
 g.setAttribute('position',new T.BufferAttribute(new Float32Array(SAMPLES*6),3));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setAttribute('opacity',new T.BufferAttribute(new Float32Array(SAMPLES*2),1));g.setIndex(indices);return g;
}
function trailMaterial(){return new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,vertexShader:'attribute float opacity;varying float vOpacity;varying vec2 vUv;void main(){vOpacity=opacity;vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying float vOpacity;varying vec2 vUv;void main(){float cross=pow(max(0.,1.-abs(vUv.x*2.-1.)),1.7);float ripple=.82+.18*sin(vUv.y*75.);gl_FragColor=vec4(.86,.91,.95,cross*vOpacity*ripple);}'})}
export class SalvoFX{
 readonly root=new T.Group();
 private readonly bodies=new T.InstancedMesh(new T.CylinderGeometry(.065,.105,.67,8),new T.MeshStandardMaterial({color:0xe4e8e4,roughness:.55,metalness:.2}),SALVO_COUNT);
 private readonly flames=new T.InstancedMesh(new T.ConeGeometry(.12,.74,7),new T.MeshBasicMaterial({color:0xffd7a2,toneMapped:false}),SALVO_COUNT);
 private readonly trails=Array.from({length:SALVO_COUNT},()=>new T.Mesh(trailGeometry(),trailMaterial()));
 private readonly blasts:T.Sprite[]=[];
 private readonly smoke:T.Sprite[]=[];
 private readonly flashes:T.Sprite[]=[];
 private readonly shards=new T.InstancedMesh(new T.BoxGeometry(.21,.12,.44),new T.MeshStandardMaterial({color:0x937a67,roughness:.56}),48);
 private readonly dummy=new T.Object3D();
 private readonly axis=V(0,1,0);
 constructor(scene:T.Scene,puff:T.Texture){
  scene.add(this.root);this.root.add(this.bodies,this.flames,this.shards,...this.trails);this.root.visible=false;
  this.bodies.frustumCulled=this.flames.frustumCulled=this.shards.frustumCulled=false;this.trails.forEach(m=>m.frustumCulled=false);
  for(const m of [this.bodies,this.flames,this.shards])m.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const sprite=(color:number,add:boolean)=>{const s=new T.Sprite(new T.SpriteMaterial({map:puff,color,transparent:true,depthWrite:false,blending:add?T.AdditiveBlending:T.NormalBlending,toneMapped:!add}));this.root.add(s);return s;};
  for(let i=0;i<12;i++){this.blasts.push(sprite(i%3===0?0xfff4c7:i%3===1?0xffb048:0xff6331,true));this.smoke.push(sprite(i%3===0?0x7d7373:0x514f55,false));}
  for(let i=0;i<6;i++)this.flashes.push(sprite(0xffe2a4,true));
 }
 update(t:number,camera:T.Camera,active:boolean){
  this.root.visible=active;if(!active)return {missiles:0,trails:0,hits:0};
  const d=this.dummy;let missiles=0,trails=0;
  for(let i=0;i<SALVO_COUNT;i++){
   const m=missileState(i,t),dir=missilePosition(i,Math.min(1,m.u+.006)).sub(missilePosition(i,Math.max(0,m.u-.006))).normalize();
   d.position.copy(m.position);d.quaternion.setFromUnitVectors(this.axis,dir);d.scale.setScalar(m.body?1:0);d.updateMatrix();this.bodies.setMatrixAt(i,d.matrix);
   d.position.addScaledVector(dir,-.53);d.quaternion.setFromUnitVectors(this.axis,dir.clone().negate());d.scale.setScalar(m.body?(.9+.12*Math.sin(t*49+i)):0);d.updateMatrix();this.flames.setMatrixAt(i,d.matrix);if(m.body)missiles++;
   const mesh=this.trails[i];mesh.visible=m.trail;if(!m.trail)continue;trails++;
   const attr=mesh.geometry.getAttribute('position') as T.BufferAttribute,opacity=mesh.geometry.getAttribute('opacity') as T.BufferAttribute;
   for(let j=0;j<SAMPLES;j++){
    const u=m.u*j/(SAMPLES-1),time=m.launch+u*(m.hit-m.launch),age=Math.max(0,t-time),point=missilePosition(i,u),tangent=missilePosition(i,Math.min(1,u+.008)).sub(missilePosition(i,Math.max(0,u-.008))).normalize(),across=tangent.cross(camera.position.clone().sub(point).normalize()).normalize();
    const alpha=.79*(1-ease(age/1.02))*ease((t-m.launch)/.05),width=.065+.40*clamp(age/.8);
    for(let k=0;k<2;k++){const p=point.clone().addScaledVector(across,(k?1:-1)*width);attr.setXYZ(j*2+k,p.x,p.y,p.z);opacity.setX(j*2+k,alpha);}
   }attr.needsUpdate=opacity.needsUpdate=true;
  }
  this.bodies.instanceMatrix.needsUpdate=this.flames.instanceMatrix.needsUpdate=true;
  let hits=0;for(let j=0;j<4;j++){
   const target=salvoTarget(j,t),age=t-target.hit,u=Math.max(0,age);if(age>=0)hits++;
   for(let k=0;k<3;k++){const i=j*3+k,b=this.blasts[i],s=this.smoke[i],a=u-k*.033,alpha=age>=k*.033?1-ease(a/(.18+k*.1)):0;b.visible=alpha>.001;b.position.set(target.x+(k-1)*u*2,target.y+u*2,target.z);b.scale.setScalar(2+k*1.8+u*13);b.material.opacity=alpha*[1,.7,.45][k];const f=ease(a/.14)*(1-ease((a-.32)/.55));s.visible=f>0;s.position.set(target.x+(k-1)*u*5,target.y+u*(3+k),target.z-u*2);s.scale.set(3+u*7,2+u*5,1);s.material.opacity=f*.64;}
   for(let k=0;k<12;k++){const i=j*12+k,a=rand(i,1)*Math.PI*2;d.position.set(target.x+Math.cos(a)*u*15,target.y+Math.sin(a)*u*11-u*u*5,target.z+(rand(i,4)-.5)*u*20);d.rotation.set(u*12+i,u*5,i+u*9);d.scale.setScalar(age>=0&&age<.65?1-ease((u-.34)/.31):0);d.updateMatrix();this.shards.setMatrixAt(i,d.matrix);}
  }
  this.shards.instanceMatrix.needsUpdate=true;
  for(let i=0;i<6;i++){const wave=Math.floor(i/2),side=i%2?-1:1,age=t-(SALVO_FIRE+[0,.19,.37][wave]),s=this.flashes[i],h=salvoHero(t);s.visible=age>=0&&age<.13;s.position.set(side*1.17,h.y+.74,h.z+.09);s.scale.setScalar(1.2+Math.max(0,age)*8);s.material.opacity=1-ease(age/.13);}
  return {missiles,trails,hits};
 }
}
