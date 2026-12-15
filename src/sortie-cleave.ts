import * as T from 'three';
import {clamp,ease} from './sortie-timeline';
import {RAID_HIT,RAID_TARGETS,raidImpact} from './sortie-raid';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const rand=(i:number,s:number)=>{const n=Math.sin(i*127.1+s*311.7)*43758.5453;return n-Math.floor(n);};
const CENTER=V(38.2,1.65,13);
const N=40;
export const CLEAVE_SHARDS=60,CLEAVE_SPARKS=96;
export function cleaveEnvelope(t:number){
 const age=t-RAID_HIT,travel=ease((age+.085)/.19);
 return {age,travel,slash:ease((age+.085)/.045)*(1-ease((age-.07)/.20)),flash:ease((age+.018)/.018)*(1-ease(age/.095)),shock:ease(age/.045)*(1-ease((age-.12)/.30)),active:age>=-.085&&age<1.18};
}
export function cleaveParticle(t:number,i:number,kind:'shard'|'spark'){
 const count=kind==='shard'?20:32,j=Math.floor(i/count),n=i%count,h=raidImpact(t,j),age=h.age;
 const life=kind==='shard'?.72+rand(i,8)*.46:.20+rand(i,8)*.31;
 const a=rand(i,1)*Math.PI*2,speed=kind==='shard'?3+rand(i,2)*7:12+rand(i,2)*19;
 const vx=Math.cos(a)*speed+2.5,vz=Math.sin(a)*speed,vy=(kind==='shard'?3:1.6)+rand(i,3)*(kind==='shard'?5:4);
 const u=Math.max(0,age),y=Math.max(.09,1.15+vy*u-8*u*u),size=kind==='shard'?.12+rand(i,4)*.30:.033+rand(i,4)*.033;
 return {target:j,visible:age>=0&&age<life,x:RAID_TARGETS[j].x+vx*u,y,z:RAID_TARGETS[j].z+vz*u,vx,vy:vy-16*u,vz,age:u,size,fade:1-ease((u-life*.72)/(life*.28)),spin:rand(n,5)*Math.PI+u*(4+rand(i,6)*11)};
}
function radialTexture(){
 const c=document.createElement('canvas');c.width=c.height=128;const ctx=c.getContext('2d')!,g=ctx.createRadialGradient(64,64,0,64,64,64);
 g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.13,'rgba(255,255,255,.95)');g.addColorStop(.37,'rgba(255,255,255,.45)');g.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=g;ctx.fillRect(0,0,128,128);return new T.CanvasTexture(c);
}
function ribbon(color:number,opacity:number){
 const g=new T.BufferGeometry(),positions=new Float32Array(N*2*3),uv=new Float32Array(N*2*2),idx:number[]=[];
 for(let i=0;i<N;i++){uv.set([i/(N-1),0,i/(N-1),1],i*4);if(i<N-1){const j=i*2;idx.push(j,j+1,j+2,j+2,j+1,j+3);}}
 g.setAttribute('position',new T.BufferAttribute(positions,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setIndex(idx);
 const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,blending:T.AdditiveBlending,uniforms:{tint:{value:new T.Color(color)},alpha:{value:opacity}},vertexShader:'varying vec2 vUv; void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 vUv;uniform vec3 tint;uniform float alpha;void main(){float edge=pow(max(0.,sin(3.14159*vUv.y)),.55);float tip=smoothstep(0.,.18,vUv.x)*(1.-smoothstep(.87,1.,vUv.x));gl_FragColor=vec4(tint,alpha*edge*tip);}'});
 const mesh=new T.Mesh(g,mat);mesh.frustumCulled=false;mesh.renderOrder=3;return mesh;
}
function plateGeometry(){
 // Tapered, angular armor chip, not a sphere particle.
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-.65,-.25,-.09,.5,-.36,-.09,.68,.16,-.09,-.31,.39,-.09,-.65,-.25,.09,.5,-.36,.09,.68,.16,.09,-.31,.39,.09],3));g.setIndex([0,2,1,0,3,2,4,5,6,4,6,7,0,1,5,0,5,4,1,2,6,1,6,5,2,3,7,2,7,6,3,0,4,3,4,7]);g.computeVertexNormals();return g;
}
export class CinematicCleave{
 readonly root=new T.Group();
 private readonly arcs=[ribbon(0x35b6ff,.52),ribbon(0x9ceeff,.92),ribbon(0xffffff,1)];
 private readonly armor=new T.InstancedMesh(plateGeometry(),new T.MeshStandardMaterial({color:0xffffff,metalness:.38,roughness:.47}),CLEAVE_SHARDS);
 private readonly sparks=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial({color:0xffffff,toneMapped:false}),CLEAVE_SPARKS);
 private readonly glow:T.Sprite[]=[];
 private readonly smoke:T.Sprite[]=[];
 private readonly dust:T.Sprite[]=[];
 private readonly wrecks:{node:T.Object3D;source:T.Object3D;offset:T.Vector3;rotation:T.Quaternion}[]=[];
 private readonly light=new T.PointLight(0xb2eaff,0,14,2);
 private readonly dummy=new T.Object3D();
 private readonly axis=V(0,0,1);
 private readonly color=new T.Color();
 constructor(scene:T.Scene,puff:T.Texture,targets:T.Group[]){
  scene.add(this.root);this.root.add(...this.arcs,this.armor,this.sparks,this.light);this.root.visible=false;this.armor.frustumCulled=this.sparks.frustumCulled=false;
  this.armor.instanceMatrix.setUsage(T.DynamicDrawUsage);this.sparks.instanceMatrix.setUsage(T.DynamicDrawUsage);
  const palette=[0xc2b5a2,0x775b4b,0x353a40,0xd48c58,0x777c7b];
  for(let i=0;i<CLEAVE_SHARDS;i++)this.armor.setColorAt(i,this.color.setHex(palette[i%palette.length]));
  const tex=radialTexture();
  const sprite=(map:T.Texture,color:number,add=false)=>{const s=new T.Sprite(new T.SpriteMaterial({map,color,transparent:true,depthWrite:false,toneMapped:!add,blending:add?T.AdditiveBlending:T.NormalBlending}));this.root.add(s);return s;};
  for(let i=0;i<9;i++)this.glow.push(sprite(tex,i%3===0?0xffffff:i%3===1?0xffb04f:0xff6129,true));
  for(let i=0;i<15;i++)this.smoke.push(sprite(puff,i%2?0x574943:0x78665a));
  for(let i=0;i<14;i++)this.dust.push(sprite(puff,i%2?0xc7af8c:0x9f8b72));
  // Actual turret assemblies from the two vehicle targets, detached in OP only.
  for(let i=0;i<2;i++){const target=targets[i],source=target.getObjectByName('aim0');if(!source)continue;target.updateMatrixWorld(true);
   const node=source.clone(true),offset=target.worldToLocal(source.getWorldPosition(V())),rotation=source.quaternion.clone();this.root.add(node);this.wrecks.push({node,source,offset,rotation});}
 }
 update(t:number,rigTrail=false){
  const q=cleaveEnvelope(t);this.root.visible=q.active;
  for(let i=0;i<this.wrecks.length;i++){const w=this.wrecks[i],h=raidImpact(t,i),age=Math.max(0,h.age),r=RAID_TARGETS[i];w.source.visible=!h.destroyed;w.node.visible=h.destroyed&&age<1.18;w.node.position.set(r.x+age*(3+i*2),Math.max(.4,w.offset.y+age*(5+i*2)-7*age*age),r.z+(i===0?-1:1)*age*4);w.node.rotation.set(age*3,-Math.PI/2+age*2.7,age*(i===0?-4:3));}
  if(!q.active)return {active:false,shards:0,sparks:0,flash:0};
  // A single fast swept crescent: narrow white cutting edge, cyan body,
  // broad tapered aura; travels from +Z to -Z in the authored saber direction.
  this.arcs.forEach((m,k)=>{m.visible=!rigTrail&&q.slash>.002;m.material.uniforms.alpha.value=q.slash*[.55,.88,1][k];const pos=m.geometry.getAttribute('position') as T.BufferAttribute;
   const end=-1.28+2.56*q.travel,start=Math.max(-1.28,end-1.85);
   for(let i=0;i<N;i++){const f=i/(N-1),a=start+(end-start)*f,tip=Math.pow(Math.sin(Math.PI*f),.62),r=4.15+.50*Math.sin(Math.PI*f),width=[1.38,.66,.19][k]*tip;
    for(let j=0;j<2;j++){const radius=r+(j===0?-width:width*.33);pos.setXYZ(i*2+j,CENTER.x+Math.cos(a)*radius,CENTER.y-.42*Math.sin(a)+.13*tip,CENTER.z-Math.sin(a)*radius);}}
   pos.needsUpdate=true;
  });
  const d=this.dummy;let shards=0,sparks=0;
  for(const kind of ['shard','spark'] as const){const mesh=kind==='shard'?this.armor:this.sparks,count=kind==='shard'?CLEAVE_SHARDS:CLEAVE_SPARKS;
   for(let i=0;i<count;i++){const p=cleaveParticle(t,i,kind);d.position.set(p.x,p.y,p.z);d.scale.setScalar(0);if(p.visible){
    if(kind==='shard'){shards++;d.rotation.set(p.spin,p.spin*.67,p.spin*1.2);d.scale.set(p.size,p.size*(.65+rand(i,9)),p.size*1.2).multiplyScalar(p.fade);}
    else{sparks++;d.quaternion.setFromUnitVectors(this.axis,V(p.vx,p.vy,p.vz).normalize());d.scale.set(p.size*p.fade,p.size*p.fade,(.38+rand(i,4)*.85)*p.fade);mesh.setColorAt(i,this.color.setHex(i%4===0?0xffffff:i%3===0?0xffa451:0xffdf94).multiplyScalar(.3+.7*p.fade));}}
    d.updateMatrix();mesh.setMatrixAt(i,d.matrix);
   }mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
  }
  this.glow.forEach((s,i)=>{const j=Math.floor(i/3),k=i%3,h=raidImpact(t,j),a=Math.max(0,h.age),r=RAID_TARGETS[j],life=[.11,.28,.46][k],fade=h.age>=0?1-ease(a/life):0;s.visible=fade>.002;s.position.set(r.x+.9*a,1.05+a*(2+k),r.z);s.scale.setScalar([3.8,5.4,4.7][k]+a*7);s.material.opacity=fade*(rigTrail?.65:1)*[.95,.78,.48][k];});
  this.smoke.forEach((s,i)=>{const j=Math.floor(i/5),k=i%5,h=raidImpact(t,j),a=Math.max(0,h.age-.045-k*.027),r=RAID_TARGETS[j],f=ease(a/.13)*(1-ease((a-.5)/.65));s.visible=h.age>.045+k*.027&&f>.002;s.position.set(r.x+a*(1.6+rand(i,2)*2),.8+a*(3.5+rand(i,3)*2),r.z+(rand(i,4)-.5)*(1.2+a*5));s.scale.set(1.7+a*5,1.4+a*4,1);s.material.opacity=f*.63;});
  this.dust.forEach((s,i)=>{const a=Math.max(0,q.age-i*.005),angle=-1.1+2.2*i/13,r=2.3+a*12;s.visible=q.age>i*.005&&a<.65;s.position.set(CENTER.x+Math.cos(angle)*r,.18+a*1.5,CENTER.z+Math.sin(angle)*r);s.scale.set(1.4+a*4.5,.6+a*2.4,1);s.material.opacity=.65*ease(a/.055)*(1-ease(a/.65));});
  this.light.position.set(40,2.8,13);this.light.intensity=q.flash*52+q.shock*13;
  return {active:q.active,shards,sparks,flash:q.flash};
 }
 overlay(ctx:CanvasRenderingContext2D,camera:T.Camera,t:number){
  const q=cleaveEnvelope(t);if(q.flash<=0)return;
  const p=V(40.4,1.6,13).project(camera),x=(p.x*.5+.5)*1280,y=(.5-p.y*.5)*720;
  ctx.save();const g=ctx.createRadialGradient(x,y,0,x,y,350);g.addColorStop(0,'rgba(231,249,255,'+q.flash*.38+')');g.addColorStop(.33,'rgba(190,228,255,'+q.flash*.16+')');g.addColorStop(1,'rgba(190,228,255,0)');ctx.fillStyle=g;ctx.fillRect(0,0,1280,720);ctx.restore();
 }
}
