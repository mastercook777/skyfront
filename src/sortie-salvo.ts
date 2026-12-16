import * as T from 'three';
import {clamp,ease,RAID_MISSILES_START,RAID_CLOUD_ACCENT,CALLBACK_START} from './sortie-timeline';
import {aircraftMissileOffset} from './vehicle';
export const SALVO_END=CALLBACK_START,SALVO_FIRE=28.805,SALVO_COUNT=32,SALVO_TARGETS=4;
export const SALVO_WAVES=[0,.36,.75] as const;
export const SALVO_WIDE=30.078,SALVO_CHASE=31.10,SALVO_IMPACT=32.19619,SALVO_RETURN=33.04402;
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const mix=(a:number,b:number,p:number)=>a+(b-a)*p;
const rand=(i:number,s:number)=>{const n=Math.sin(i*127.1+s*311.7)*43758.5453;return n-Math.floor(n);};
const start=RAID_MISSILES_START,duration=SALVO_END-start;
export function salvoProgress(t:number){return clamp((t-start)/duration);}
export function salvoHero(t:number){const p=salvoProgress(t),surge=ease((t-32.70)/(SALVO_END-32.70));return {x:0,y:5,z:15*surge,pitch:-.08*(1-surge),bank:p<=0||p>=1?0:-.24*Math.sin(Math.PI*p)};}
export function salvoTarget(i:number,t:number){
 const x=[-14,8,-5,18][i],y=[8,12,18,5][i],z=[37,45,57,51][i],hit=[32.14,32.39,32.65,32.92][i];
 const u=clamp((t-hit)/.25),drift=clamp((Math.min(t,hit)-RAID_CLOUD_ACCENT)/(SALVO_END-RAID_CLOUD_ACCENT)),evade=ease((Math.min(t,hit)-29.45)/1.9),side=i%2?1:-1;
 return {x:x+side*(drift*2+evade*5)+Math.sin(drift*4+i)*1.4,y:y+Math.sin(drift*3+i)*1.4+(i===0||i===3?-1:1)*evade*3,z:z+drift*7,hit,visible:t<hit+.19,roll:side*(.12+.63*evade)+u*side*1.9};
}
export const salvoLockEnd=(i:number)=>27.53+.055+i*.16+.30;
export function salvoCue(t:number){
 const active=t>=start&&t<SALVO_END,lock=Array.from({length:4},(_,i)=>ease(1+(t-salvoLockEnd(i))/.30));
 const left=active?ease((t-27.53)/.19)*(1-ease((t-28.92)/.28)):0,right=active?ease((t-28.05)/.18)*(1-ease((t-29.26)/.25)):0;
 return {active,lock,left,right,press:ease((t-28.61)/.195)*(1-ease((t-29.10)/.23)),fire:t>=SALVO_FIRE,locked:lock.filter(v=>v>=.999).length};
}
export function salvoHatch(t:number){return ease((t-28.38)/.30)*(1-ease((t-29.85)/.28));}
export function missileSpec(i:number){
 const wave=i<12?0:i<24?1:2,n=i-(wave===0?0:wave===1?12:24),side=i%2===0?-1:1,target=Math.floor(i/2)%4,launch=SALVO_FIRE+SALVO_WAVES[wave]+Math.floor(n/2)*.052+rand(i,4)*.012,hit=salvoTarget(target,SALVO_FIRE).hit-.045+rand(i,2)*.075;
 return {wave,side,target,launch,hit};
}
// The first incoming missile triggers contact; the authored target hit is the
// main rupture. Keep missile endpoints and the music/camera timeline unchanged.
const FIRST_CONTACTS=Array.from({length:SALVO_TARGETS},(_,j)=>Math.min(...Array.from({length:SALVO_COUNT},(_,i)=>missileSpec(i)).filter(m=>m.target===j).map(m=>m.hit)));
function impactEnvelope(age:number){
 return {fire:age>=0?1-ease((age-.12)/.29):0,smoke:age>=0?ease((age-.13)/.20)*(1-ease((age-.52)/.48)):0,sparks:age>=0?1-ease((age-.10)/.40):0};
}
export function salvoDestruction(j:number,t:number){
 const target=salvoTarget(j,t),age=t-target.hit,u=Math.max(0,age),contactAge=t-FIRST_CONTACTS[j];
 const contact=contactAge>=0?1-ease(contactAge/.095):0;
 const hull=age>=0?clamp(age/.19):0;
 return {age,u,contact,...impactEnvelope(age),hull,visible:target.visible};
}
export function salvoHullPose(j:number,t:number){
 const e=salvoTarget(j,t),q=salvoDestruction(j,t),u=q.u,side=j%2?1:-1;
 return {...e,x:e.x+side*u*3,y:e.y-u*2-u*u*10,z:e.z+u*7,pitch:.85*q.hull,roll:e.roll+side*.6*q.hull,engine:q.age<0};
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
// Shot-local camera choreography. All shots share the same deterministic world,
// so cuts do not reset any missile or enemy; last frame matches callback camera.
export function salvoCamera(t:number){
 const h=salvoHero(t);
 const pose=(x:number,y:number,z:number,tx:number,ty:number,tz:number,fov:number,phase:string)=>({x,y,z,tx,ty,tz,fov,phase});
 const blend=(a:ReturnType<typeof pose>,b:ReturnType<typeof pose>,u:number,phase:string)=>{const p=ease(u);return pose(mix(a.x,b.x,p),mix(a.y,b.y,p),mix(a.z,b.z,p),mix(a.tx,b.tx,p),mix(a.ty,b.ty,p),mix(a.tz,b.tz,p),mix(a.fov,b.fov,p),phase);};
 const startPose=pose(-13,10,-20,0,5,16,50,'encounter');
 const lock=pose(-9,8,-15,0,6,13,47,'lock');
 const near=pose(-7,8,-5,0,5.6,4,53,'release');
 const wide=pose(-22,24,-29,0,8,23,62,'fan');
 const chaseSpec=missileSpec(23),u=clamp((t-chaseSpec.launch)/(chaseSpec.hit-chaseSpec.launch)),m=missilePosition(23,u),ahead=missilePosition(23,clamp(u+.06)),dir=ahead.clone().sub(m).normalize();
 const chase=pose(m.x-dir.x*7-3,m.y+2-dir.y*4,m.z-dir.z*8,m.x+dir.x*16,m.y+dir.y*13,m.z+dir.z*19,65,'chase');
 const e=salvoTarget(1,t),enemy=pose(30,21,24,e.x,e.y,e.z,53,'impact');
 const ret=pose(-14,h.y+12,h.z-44,0,h.y,h.z+4,46,'surge');
 if(t<27.53)return blend(startPose,lock,(t-start)/.42,'encounter');
 if(t<28.38)return blend(lock,near,(t-27.53)/.85,'lock');
 if(t<SALVO_WIDE)return blend(near,pose(-8,11,-10,0,6,10,57,'release'),(t-28.38)/(SALVO_WIDE-28.38),'release');
 if(t<SALVO_CHASE)return blend(pose(-13,17,-18,0,8,17,58,'fan'),wide,(t-SALVO_WIDE)/(SALVO_CHASE-SALVO_WIDE),'fan');
 if(t<SALVO_IMPACT)return chase;
 if(t<SALVO_RETURN)return blend(enemy,pose(23,17,31,0,10,50,59,'impact'),(t-SALVO_IMPACT)/(SALVO_RETURN-SALVO_IMPACT),'impact');
 return blend(pose(-9,10,h.z-15,0,6,h.z+12,56,'surge'),ret,(t-SALVO_RETURN)/(SALVO_END-SALVO_RETURN),'surge');
}
// Colored, opaque-centered flame artwork rather than tinting a translucent
// white cloud. Normal alpha remains bright when composited over the painted sky.
function impactTexture(core:boolean){
 const c=document.createElement('canvas');c.width=c.height=192;const ctx=c.getContext('2d')!;
 const lobe=(x:number,y:number,r:number,hot:boolean)=>{
  const g=ctx.createRadialGradient(x,y,0,x,y,r);
  if(hot){g.addColorStop(0,'#fffef0');g.addColorStop(.22,'#fff2a3');g.addColorStop(.49,'#ffc34a');g.addColorStop(.73,'rgba(255,105,28,.9)');g.addColorStop(1,'rgba(207,51,12,0)');}
  else{g.addColorStop(0,'#ffdd70');g.addColorStop(.38,'#ffad36');g.addColorStop(.70,'rgba(239,74,15,.92)');g.addColorStop(1,'rgba(140,39,10,0)');}
  ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);
 };
 if(core){
  lobe(96,96,87,true);
  ctx.fillStyle='#fff9d5';
  for(let i=0;i<9;i++){const a=i*Math.PI*2/9+.13,r=52+rand(i,11)*34;ctx.beginPath();ctx.moveTo(96+Math.cos(a-.105)*13,96+Math.sin(a-.105)*13);ctx.lineTo(96+Math.cos(a)*r,96+Math.sin(a)*r);ctx.lineTo(96+Math.cos(a+.105)*13,96+Math.sin(a+.105)*13);ctx.fill();}
  lobe(96,96,39,true);
 }else{
  for(let i=0;i<9;i++){const a=i*2.39996,r=21+rand(i,12)*36;lobe(96+Math.cos(a)*r,96+Math.sin(a)*r,28+rand(i,13)*24,false);}
  lobe(92,91,53,true);lobe(112,74,31,true);
 }
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;return tex;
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
 private readonly contacts:T.Sprite[]=[];
 private readonly cores:T.Sprite[]=[];
 private readonly sparks=new T.InstancedMesh(new T.CylinderGeometry(0,.065,1,4),new T.MeshBasicMaterial({color:0xffcb66,toneMapped:false}),96);
 private readonly shards=new T.InstancedMesh(new T.BoxGeometry(.21,.12,.44),new T.MeshStandardMaterial({color:0x937a67,roughness:.56}),48);
 private readonly dummy=new T.Object3D();
 private readonly axis=V(0,1,0);
 constructor(scene:T.Scene,puff:T.Texture){
  scene.add(this.root);this.root.add(this.bodies,this.flames,this.shards,this.sparks,...this.trails);this.root.visible=false;
  this.bodies.frustumCulled=this.flames.frustumCulled=this.shards.frustumCulled=this.sparks.frustumCulled=false;this.trails.forEach(m=>m.frustumCulled=false);
  for(const m of [this.bodies,this.flames,this.shards,this.sparks])m.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const sprite=(color:number,add:boolean)=>{const s=new T.Sprite(new T.SpriteMaterial({map:puff,color,transparent:true,depthWrite:false,blending:add?T.AdditiveBlending:T.NormalBlending,toneMapped:!add}));this.root.add(s);return s;};
  const flameTex=impactTexture(false),coreTex=impactTexture(true);
  const fireSprite=(tex:T.Texture,order:number)=>{const s=new T.Sprite(new T.SpriteMaterial({map:tex,transparent:true,depthWrite:false,toneMapped:false}));s.renderOrder=order;this.root.add(s);return s;};
  for(let i=0;i<16;i++){this.blasts.push(fireSprite(flameTex,2));const smoke=sprite(i%4===0?0x9d7760:i%4===1?0x80736a:0x625b58,false);smoke.renderOrder=1;this.smoke.push(smoke);}
  for(let j=0;j<4;j++){this.contacts.push(fireSprite(coreTex,4));this.cores.push(fireSprite(coreTex,3));}
  for(let i=0;i<48;i++)this.shards.setColorAt(i,new T.Color(i%4===0?0xb6b9b7:i%4===1?0x8d4e36:0x555e66));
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
    const alpha=.79*(1-ease(age/1.85))*ease((t-m.launch)/.05),width=.065+.40*clamp(age/1.45);
    for(let k=0;k<2;k++){const p=point.clone().addScaledVector(across,(k?1:-1)*width);attr.setXYZ(j*2+k,p.x,p.y,p.z);opacity.setX(j*2+k,alpha);}
   }attr.needsUpdate=opacity.needsUpdate=true;
  }
  this.bodies.instanceMatrix.needsUpdate=this.flames.instanceMatrix.needsUpdate=true;
  let hits=0;
  for(let j=0;j<4;j++){
   const target=salvoTarget(j,t),q=salvoDestruction(j,t),u=q.u,side=j%2?1:-1;if(q.age>=0)hits++;
   const core=this.cores[j],contact=this.contacts[j];
   contact.visible=q.contact>.001;contact.material.opacity=q.contact;contact.position.set(target.x,target.y,target.z);contact.scale.setScalar(2.7+2.6*(1-q.contact));
   const flash=q.age>=0?1-ease((u-.035)/.14):0;
   core.visible=flash>.001;core.material.opacity=flash;core.position.set(target.x+side*u*1.5,target.y,target.z+u*4);core.scale.setScalar(4.5+u*20);
   // Four irregular expanding fire pockets, then a cooler swept wake.
   for(let k=0;k<4;k++){
    const i=j*4+k,b=this.blasts[i],s=this.smoke[i],a=u-k*.037,age=q.age-k*.037;
    const envelope=impactEnvelope(age),alpha=(.96-.12*k)*envelope.fire;
    const v=Math.max(0,a),angle=rand(i,6)*Math.PI*2;
    b.visible=alpha>.001;b.material.opacity=alpha;b.material.rotation=angle;
    b.position.set(target.x+Math.cos(angle)*(k*.55+v*7)+side*v*2,target.y+Math.sin(angle)*(k*.42+v*5),target.z+v*6+(k-1.5)*.48);
    b.scale.setScalar(3.9+rand(i,8)*1.8+v*11);
    const f=envelope.smoke;
    s.visible=f>.001;s.position.set(target.x+side*v*3+Math.cos(angle)*v*6,target.y+v*(2+k*.5)+Math.sin(angle)*v*3,target.z+v*9-k*.75);
    s.scale.set(3.0+v*8,2.7+v*5,1);s.material.opacity=f*.67;s.material.rotation=angle+v*.4;
   }
   // Large panel/wing-like pieces tumble on ballistic paths, retaining forward momentum.
   for(let k=0;k<12;k++){
    const i=j*12+k,a=rand(i,1)*Math.PI*2,speed=8+rand(i,2)*12,fade=q.age>=0&&u<.86?1-ease((u-.48)/.38):0;
    d.position.set(target.x+Math.cos(a)*(.4+u*speed)+side*u*2,target.y+Math.sin(a)*(.3+u*speed*.7)-u*u*8,target.z+u*(5+(rand(i,4)-.5)*19));
    d.rotation.set(u*(6+rand(i,5)*12)+i,u*7,i+u*9);
    const large=k<4?3.8+rand(i,7)*1.5:1+rand(i,7)*1.4;
    d.scale.set(large*fade,large*fade*.65,large*fade*(k<4?1.4:1));d.updateMatrix();this.shards.setMatrixAt(i,d.matrix);
   }
   // Radiating hot metal streaks are real depth-tested geometry, not white smoke.
   for(let k=0;k<24;k++){
    const i=j*24+k,a=rand(i,3)*Math.PI*2,v=V(Math.cos(a),Math.sin(a)*.78,(rand(i,5)-.45)*1.2).normalize(),speed=12+rand(i,9)*22,age=q.age-(k%3)*.018,h=Math.max(0,age),fade=impactEnvelope(age).sparks;
    d.position.set(target.x+v.x*(.7+h*speed),target.y+v.y*(.7+h*speed)-h*h*6,target.z+v.z*(.7+h*speed)+h*5);
    d.quaternion.setFromUnitVectors(this.axis,v);d.scale.set(fade*(.6+rand(i,7)),fade*(.45+rand(i,8)*1.1),fade);d.updateMatrix();this.sparks.setMatrixAt(i,d.matrix);
   }
  }
  this.shards.instanceMatrix.needsUpdate=this.sparks.instanceMatrix.needsUpdate=true;
  for(let i=0;i<6;i++){const wave=Math.floor(i/2),side=i%2?-1:1,age=t-(SALVO_FIRE+SALVO_WAVES[wave]),s=this.flashes[i],h=salvoHero(t);s.visible=age>=0&&age<.13;s.position.set(side*1.17,h.y+.74,h.z+.09);s.scale.setScalar(1.2+Math.max(0,age)*8);s.material.opacity=1-ease(age/.13);}
  return {missiles,trails,hits};
 }
}
