import * as T from 'three';
import {battleAudio,footstepCue,type Sound} from './audio';
import {missilePlan,type SalvoProfile} from './war';
import {MissileTrail,TRAIL_LIMIT,circusPosition,microSalvoPosition} from './missile-trail';
import {isWater} from './map';
import {groundSurface,surfaceY} from './vegetation';
import {weapons,legacyWeapon,flightTime,pathLift,guidedMissile,fireSignatures,type Weapon,type WeaponId,type Trajectory} from './weapons';
export type {Weapon} from './weapons';
export type LockTarget={position:()=>T.Vector3;alive:()=>boolean;hit:(damage:number)=>void};
type Particle={mesh:T.Mesh;age:number;life:number;start:number;end:number;velocity:T.Vector3;fresh?:boolean;flashStretch?:number};
type Projectile={gatling?:boolean;salvo?:boolean;mesh:T.Mesh;trace:T.Mesh;start:T.Vector3;end:T.Vector3;age:number;life:number;trajectory:Trajectory;distance:number;weapon:Weapon;enemy:boolean;cosmetic:boolean;halo?:T.Mesh};
type Missile={body:T.Group;flame:T.Mesh;smokeCarry:number;trail?:MissileTrail;lane:number;age:number;delay:number;life:number;start:T.Vector3;heading:number;arc:number;target:LockTarget;damage:number;launched:boolean;last:T.Vector3;side:number;launchOrigin:()=>T.Vector3;initialOrigin:T.Vector3;cosmetic:boolean;airOnly?:boolean;micro?:boolean;localSalvo?:boolean};
const sparkGeo=new T.CapsuleGeometry(.055,.36,2,5);
const ball=new T.IcosahedronGeometry(1,0),ring=new T.RingGeometry(.8,1,32),bullet=new T.CapsuleGeometry(.085,.68,2,5),slug=new T.CapsuleGeometry(.095,.30,3,6),shell=new T.CapsuleGeometry(.14,.48,2,6),rocket=new T.CapsuleGeometry(.15,.85,3,6),cone=new T.ConeGeometry(.18,.65,6),up=new T.Vector3(0,1,0);
const tracerGeo=new T.CylinderGeometry(.5,.5,1,6),taperedTracerGeo=new T.CylinderGeometry(.5,.045,1,6),scarGeo=new T.PlaneGeometry(1,1);
// A faceted expanding star envelope and narrow hot core, both anchored at y=0.
function flashGeometry(core:boolean){
 const p:number[]=[],idx:number[]=[],n=12,rings=core?[[0,.16],[.16,.29],[.73,.04],[1,0]]:[[0,.22],[.20,.50],[.50,.19],[1,0]];
 for(const [y,r] of rings)for(let i=0;i<n;i++){const angle=i*Math.PI*2/n,rr=r*(core||i%2===0?1:.46);p.push(Math.cos(angle)*rr,y,Math.sin(angle)*rr);}
 for(let j=0;j<rings.length-1;j++)for(let i=0;i<n;i++){const a=j*n+i,b=j*n+(i+1)%n,c=b+n,d=a+n;idx.push(a,b,c,a,c,d);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(idx);g.computeVertexNormals();return g;
}
const flashEnvelope=flashGeometry(false),flashCore=flashGeometry(true);
// Six tapered side jets in the same draw as the axial flash. The white
// core remains separate so that it dies away before the amber silhouette.
function bastionFlash(){
 const vertices=Array.from(flashEnvelope.getAttribute('position').array)
 const indices=Array.from(flashEnvelope.index!.array)
 for(let i=0;i<6;i++){
  const a=i*Math.PI/3,x=Math.sin(a),z=Math.cos(a),k=vertices.length/3
  const r=i%2?.52:.68
  vertices.push(.12*x,.03,.12*z,.24*x+.08*z,.21,.24*z-.08*x,
   r*x,.38,r*z,.24*x-.08*z,.21,.24*z+.08*x,.18*x,.43,.18*z)
  indices.push(k,k+1,k+2,k,k+2,k+3,k+1,k+4,k+2,k+2,k+4,k+3)
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 g.setIndex(indices)
 const colors=[]
 for(let i=0;i<vertices.length;i+=3){
  const y=vertices[i+1],r=Math.hypot(vertices[i],vertices[i+2])
  // Feather the tips, keep a hotter throat and break up the outer contour.
  const fade=Math.max(0,1-Math.max(y,r*1.36))
  colors.push(1,.13+.61*fade,.022+.18*fade*fade,fade*.84)
 }
 g.setAttribute('color',new T.Float32BufferAttribute(colors,4))
 return g
}
const bastionJet=bastionFlash()
const microCollarGeo=new T.CylinderGeometry(.155,.155,.18,8);
const missileFin=new T.BoxGeometry(.035,.27,.26),missileNose=new T.ConeGeometry(.15,.34,8),missileExhaust=new T.ConeGeometry(.15,.88,8);
// Procedural soft alpha textures, no external artwork or DOM required.
function softTexture(scorch=false){const n=64,rgba=new Uint8Array(n*n*4);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const dx=(x+.5-n/2)/(n/2),dy=(y+.5-n/2)/(n/2),r=Math.hypot(dx,dy),noise=.83+.12*Math.sin(x*.53+y*.71)+.05*Math.cos(x*1.33-y*.49);const a=Math.max(0,1-r);const i=(y*n+x)*4;rgba[i]=rgba[i+1]=rgba[i+2]=255;rgba[i+3]=Math.round(255*Math.min(1,(scorch?Math.pow(a,.85):Math.pow(a,1.8))*noise));}const t=new T.DataTexture(rgba,n,n,T.RGBAFormat);t.needsUpdate=true;t.magFilter=T.LinearFilter;t.minFilter=T.LinearFilter;return t;}
const smokeTexture=softTexture(),scorchTexture=softTexture(true);
// A soft, hot center for the brief contact frame. The outer edge breaks
// up before the sparks finish travelling. No looping flame animation.
let contactMap:T.DataTexture|undefined;
function contactTexture(){
 if(contactMap)return contactMap;
 const n=64,data=new Uint8Array(n*n*4);
 for(let i=0;i<n*n;i++){
  const x=(i%n+.5)/n*2-1,y=(Math.floor(i/n)+.5)/n*2-1;
  const a=Math.atan2(y,x),r=Math.hypot(x,y)*(1+.078*Math.sin(a*5)+.103*Math.cos(a*7+.3)+.05*Math.sin(a*13));
  const core=1-T.MathUtils.smoothstep(r,.04,.43);
  data[i*4]=255;
  data[i*4+1]=Math.round(31+core*220);
  data[i*4+2]=Math.round(2+core*169);
  data[i*4+3]=Math.round(255*(1-T.MathUtils.smoothstep(r,.13,.75))**1.5);
 }
 contactMap=new T.DataTexture(data,n,n);
 contactMap.magFilter=contactMap.minFilter=T.LinearFilter;contactMap.needsUpdate=true;
 return contactMap;
}
// Small gouges for the Gatlings; broken, softly blended shallow craters
// for micro-rockets. Match terrain pigment rather than stamping a solid ring.
function impactTexture(rocket:boolean,road:boolean,variant:number){
 const n=64,rgba=new Uint8Array(n*n*4),seed=variant*2.39996;
 const sat=(x:number)=>Math.max(0,Math.min(1,x)),gauss=(x:number,w:number)=>Math.exp(-((x/w)**2));
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const dx=(x+.5-n/2)/(n/2),dy=(y+.5-n/2)/(n/2),angle=Math.atan2(dy,dx);
  const warp=1+.13*Math.sin(angle*3+seed)+.09*Math.cos(angle*5-seed)+.055*Math.sin(angle*9+seed);
  const r=Math.hypot(dx*(rocket?1:1.18),dy*(rocket?1:.84))/warp;
  const grain=.82+.10*Math.sin(x*1.13+y*1.71+seed)+.08*Math.cos(x*2.11-y*.93);
  const core=gauss(r,rocket?.38:.30),dust=gauss(r,rocket?.72:.65);
  const broken=sat(.44+.32*Math.sin(angle*3+seed)+.26*Math.cos(angle*7-seed));
  const rim=rocket?gauss(r-.48,.13)*broken:gauss(r-.33,.11)*broken*.34;
  const light=sat(.5+.5*Math.cos(angle+.75)),edge=sat((1-r)*4.5);
  const alpha=sat((core*(rocket?.98:.63)+dust*.14+rim*.34)*edge*grain);
  const shade=rocket?rim*(.45+light*.55):rim*.55;
  const i=(y*n+x)*4,base=rocket?(road?[28,29,27]:[36,29,21]):(road?[43,44,42]:[57,49,35]),highlight=road?[49,48,43]:[66,55,33];
  for(let c=0;c<3;c++)rgba[i+c]=Math.round(base[c]+highlight[c]*shade);
  rgba[i+3]=Math.round(alpha*255);
 }
 const t=new T.DataTexture(rgba,n,n,T.RGBAFormat);t.needsUpdate=true;t.magFilter=T.LinearFilter;t.minFilter=T.LinearFilter;return t;
}
const impactDecals=Array.from({length:12},(_,i)=>impactTexture(i>=6,i%6>=3,i%3));
type Cloud={sprite:T.Sprite;age:number;life:number;size:number;end:number;velocity:T.Vector3;opacity:number;flatten:number};
type Scar={mesh:T.Mesh;age:number;crater?:boolean;rocket?:boolean};
const wreckHull=new T.BoxGeometry(1.5,.49,2.1),wreckTrack=new T.BoxGeometry(.34,.48,2.28),wreckTurret=new T.BoxGeometry(.83,.37,.91),wreckGun=new T.BoxGeometry(.18,.17,1.16),wreckMat=new T.MeshStandardMaterial({color:0x514e47,roughness:1}),wreckDark=new T.MeshStandardMaterial({color:0x393b36,roughness:1});
const color={blue:0x9eefff,orange:0xffa858,hot:0xffe3a0,fire:0xff963e,smoke:0x65777b,dust:0xb6b9a1,green:0x8decc3,white:0xffffff,red:0xff795b};
export class BattleFX{
 private trails:MissileTrail[]=[];private trailPool:MissileTrail[]=[];private trailTime=0;
 private acquireTrail(m:Missile){
  let trail:MissileTrail|undefined;
  if(this.trails.length>=TRAIL_LIMIT){
   // Give a harbor barrage a fading ribbon first. Only local launches may
   // reclaim an active background trail. Its rocket keeps flying and hitting.
   if(!m.micro||!m.cosmetic)return;
   trail=this.trails.find(t=>!t.live);
   if(!trail&&m.localSalvo){
    const other=this.missiles.find(q=>q.trail?.live&&!q.localSalvo);
    if(other){trail=other.trail;other.trail=undefined;}
   }
   if(!trail)return;
  }else{
   trail=this.trailPool.pop()??new MissileTrail();
   this.trails.push(trail);
   this.scene.add(trail.mesh);
  }
  trail.reset(m.micro?.57:1);
  return trail;
 }
 private reserveFlash(count:number){
  while(this.particles.length>180-count){
   const i=this.particles.findIndex(p=>!p.flashStretch);
   this.release(this.particles.splice(Math.max(0,i),1)[0].mesh);
  }
 }
 private marchClock=new WeakMap<T.Object3D,number>();
 private wrecks:{root:T.Group;age:number}[]=[];
 onGroundDisturbance?:(x:number,z:number,radius:number,force:number)=>void;
 private particles:Particle[]=[];private projectiles:Projectile[]=[];private missiles:Missile[]=[];private pool:T.Mesh[]=[];private clouds:Cloud[]=[];private cloudPool:T.Sprite[]=[];private scars:Scar[]=[];private scarPool:T.Mesh[]=[];
 constructor(private scene:T.Scene,private terrain:{isWater:(x:number,z:number)=>boolean;groundSurface:(x:number,z:number)=>string;surfaceY:(x:number,z:number)=>number}={isWater,groundSurface,surfaceY}){}
 get counts(){return {particles:this.particles.length,projectiles:this.projectiles.length,clouds:this.clouds.length,scars:this.scars.length};}
 private cloud(pos:T.Vector3,c:number,size:number,end:number,life:number,velocity:T.Vector3,opacity=.8,flatten=.87,angle?:number){if(this.clouds.length>=72)return;const sprite=this.cloudPool.pop()??new T.Sprite(new T.SpriteMaterial({map:smokeTexture,transparent:true,depthWrite:false}));sprite.name='battle-cloud';sprite.material.map=smokeTexture;sprite.renderOrder=0;sprite.material.toneMapped=true;sprite.material.color.setHex(c);sprite.material.opacity=0;sprite.material.rotation=angle??Math.random()*Math.PI*2;sprite.position.copy(pos);sprite.scale.set(size,size,1);this.scene.add(sprite);this.clouds.push({sprite,age:0,life,size,end,velocity,opacity,flatten});return sprite;}
 private releaseCloud(s:T.Sprite){this.scene.remove(s);this.cloudPool.push(s);}
 private mark(pos:T.Vector3,size:number,crater=false,rocket=false){
  if(pos.y>3.4||this.terrain.isWater(pos.x,pos.z))return;
  // Repeated nearby hits refresh a decal rather than stacking or flickering.
  const near=crater?this.scars.find(s=>s.crater===crater&&!!s.rocket===rocket&&Math.hypot(s.mesh.position.x-pos.x,s.mesh.position.z-pos.z)<(rocket?.85:.46)):undefined;
  if(near){near.age=0;return;}
  if(this.scars.length>=48){
   let index=this.scars.findIndex(s=>!s.crater);
   if(index<0){if(!crater)return;index=0;}
   const first=this.scars.splice(index,1)[0];this.scene.remove(first.mesh);this.scarPool.push(first.mesh);
  }
  const m=this.scarPool.pop()??new T.Mesh(scarGeo,new T.MeshBasicMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
  const mat=m.material as T.MeshBasicMaterial;const hash=Math.abs(Math.sin(pos.x*12.9898+pos.z*78.233)*43758.5453)%1,variant=Math.floor(hash*3);mat.map=crater?impactDecals[(rocket?6:0)+(this.terrain.groundSurface(pos.x,pos.z)==='road'?3:0)+variant]:scorchTexture;mat.color.setHex(crater?0xffffff:0x33312d);mat.needsUpdate=true;
  m.name=crater?'bastion-impact-crater':'battle-scorch';m.position.set(pos.x,Math.max(.115,this.terrain.surfaceY(pos.x,pos.z)+.016)+(crater?.013:0),pos.z);m.rotation.set(-Math.PI/2,0,Math.random()*Math.PI*2);const scale=crater?size*(.86+.28*hash):size;m.scale.set(scale,scale*(crater?rocket?.86:.65:.82),1);mat.opacity=crater?.91:.73;this.scene.add(m);this.scars.push({mesh:m,age:0,crater,rocket});
 }
 private sparks(pos:T.Vector3,count:number,force:number,normal?:T.Vector3){for(let i=0;i<count&&this.particles.length<180;i++){const a=i*2.39996+Math.random()*.35,v=new T.Vector3(Math.sin(a)*force*(.55+Math.random()*.45),1+Math.random()*force*.8,Math.cos(a)*force*(.55+Math.random()*.45));if(normal)v.addScaledVector(normal,force*.64);this.particle(pos,i%3?color.hot:color.fire,.7,.14,.17+Math.random()*.3,v);const p=this.particles[this.particles.length-1];p.mesh.geometry=sparkGeo;p.mesh.quaternion.setFromUnitVectors(up,v.clone().normalize());}}
 onStructureImpact?: (point:T.Vector3,damage:number,radius:number)=>void;
 private particle(pos:T.Vector3,c:number,start:number,end:number,life:number,velocity=new T.Vector3(),isRing=false){
  if(this.particles.length>=180)return;
  const mesh=this.pool.pop()??new T.Mesh(ball,new T.MeshBasicMaterial({transparent:true,depthWrite:false,side:T.DoubleSide}));
  mesh.renderOrder=0;mesh.geometry=isRing?ring:ball;mesh.name='battle-particle';const mat=mesh.material as T.MeshBasicMaterial;if(mat.vertexColors){mat.vertexColors=false;mat.blending=T.NormalBlending;mat.needsUpdate=true;}
  mat.toneMapped=true;mat.color.setHex(c);mat.opacity=.9;mesh.position.copy(pos);mesh.rotation.set(isRing?-Math.PI/2:0,0,0);mesh.scale.setScalar(start);this.scene.add(mesh);this.particles.push({mesh,age:0,life,start,end,velocity});
 }
 private release(mesh:T.Mesh){this.scene.remove(mesh);if(this.pool.length<180)this.pool.push(mesh);else (mesh.material as T.Material).dispose();}
 burst(pos:T.Vector3,large=false,c=color.fire){
  battleAudio.play(large?'explosion':'impact',pos,large?1:.65);
  const p=pos.clone();p.y+=.30;
  // Short white-hot core, fire envelope, expanding dust and lingering smoke.
  this.particle(p,color.white,large?.75:.24,large?1.55:.52,large?.10:.075);
  this.particle(p,color.hot,large?.65:.22,large?2.45:.83,large?.19:.12);
  this.cloud(p,c,large?1.3:.46,large?4.0:1.35,large?.46:.24,new T.Vector3(0,.65,0),.95);
  this.sparks(p,large?10:3,large?7:3.2);
  if(large){
   const ground=pos.y<3.4&&!this.terrain.isWater(pos.x,pos.z);
   if(ground)this.onGroundDisturbance?.(pos.x,pos.z,5.2,1.6);
   if(ground){this.mark(pos,4.3);this.particle(new T.Vector3(p.x,Math.max(.18,this.terrain.surfaceY(p.x,p.z)+.035),p.z),0xe1ceb0,.6,4.7,.34,new T.Vector3(),true);}
   for(let i=0;i<5;i++){const a=i*2.39996;const q=p.clone().add(new T.Vector3(Math.sin(a)*.8,.15,Math.cos(a)*.8));
    this.cloud(q,i%2?0x625e57:0x3b4142,1.15+i*.16,3.7+i*.35,2.9+i*.48,new T.Vector3(.4+Math.sin(a)*.4,1.05+i*.17,.22+Math.cos(a)*.3),.75);
   }
   if(ground)for(let i=0;i<3;i++){const a=i*2.094;this.cloud(new T.Vector3(p.x,Math.max(.28,this.terrain.surfaceY(p.x,p.z)+.15),p.z),0xc0ad8e,.7,3.6,.72,new T.Vector3(Math.sin(a)*2.3,.35,Math.cos(a)*2.3),.65);}
  }
 }
 private impact(p:T.Vector3,w:Weapon,normal?:T.Vector3){if(w==='laser'){this.particle(p,0xd7ffff,.20,.65,.14);this.particle(p,0x82e8ff,.38,1.3,.24);return;}if(w==='repair'){this.cloud(p,color.green,.25,.8,.26,new T.Vector3(0,.4,0),.85);return;}this.burst(p,w==='artillery',w==='pierce'?color.hot:color.fire);if(w==='bullet'||w==='pierce'||w==='aa')this.sparks(p,w==='pierce'?5:3,w==='pierce'?5.4:3.6,normal);if(w==='shell'){if(p.y<3.4&&!this.terrain.isWater(p.x,p.z))this.onGroundDisturbance?.(p.x,p.z,3.2,.9);this.mark(p,2.45);this.cloud(p.clone().add(new T.Vector3(0,.3,0)),0x525556,.65,2.3,1.65,new T.Vector3(.30,1.05,.16),.72);this.sparks(p,4,4.4);if(p.y<3.4&&!this.terrain.isWater(p.x,p.z))this.particle(new T.Vector3(p.x,Math.max(.19,this.terrain.surfaceY(p.x,p.z)+.035),p.z),0xd7c9ad,.4,2.5,.27,new T.Vector3(),true);}}
 // The actual blade ribbon owns the swing silhouette. Do not draw a second
 // circular attack arc detached from the hand; contact FX exist only on hits.
 slash(x:number,z:number,_angle:number,_enemy=false,_hit=false){battleAudio.play('slash',{x,z});}
 saberHit(x:number,z:number,enemy=false,secondary=false){
  battleAudio.play('saber',{x,z},secondary?.55:1);
  const p=new T.Vector3(x,1.15,z),c=enemy?0xffab62:0x78e9ff;
  const flash=(tint:number,start:number,end:number,life:number,stretch=1)=>{if(this.particles.length>=180)return;this.particle(p,tint,start,end,life);const q=this.particles[this.particles.length-1];q.fresh=true;q.mesh.name='saber-contact';(q.mesh.material as T.MeshBasicMaterial).toneMapped=false;if(stretch!==1){q.flashStretch=stretch;q.mesh.scale.set(start,start*stretch,start);}};
  flash(0xffffff,secondary?.22:.40,secondary?.48:.80,.075,1.7);
  flash(c,secondary?.30:.48,secondary?.75:1.28,.15,1.3);
  for(let i=0;i<(secondary?4:10)&&this.particles.length<180;i++){const angle=i*2.39996,v=new T.Vector3(Math.sin(angle)*(3.8+i*.2),1.2+i*.31,Math.cos(angle)*(3.8+i*.2));this.particle(p,i%3===0?color.hot:c,.8,.09,.12+i*.012,v);const q=this.particles[this.particles.length-1];q.mesh.geometry=sparkGeo;q.mesh.quaternion.setFromUnitVectors(up,v.clone().normalize());(q.mesh.material as T.MeshBasicMaterial).toneMapped=false;}
  this.cloud(p,0x8a9d9e,secondary?.28:.43,secondary?.8:1.25,.40,new T.Vector3(.12,.78,.08),.42);
 }
 // Heavy contact uses metal impact, not a beam blade or ground explosion.
 bastionMeleeHit(x:number,z:number){
  const p=new T.Vector3(x,1.12,z);battleAudio.play('impact',p,.8);
  this.particle(p,0xffdc9d,.32,.92,.10);
  this.sparks(p,6,4.5);
  this.cloud(p,0x99918a,.27,.88,.28,new T.Vector3(0,.5,0),.35);
 }
 // Low, lateral fans keep the knees and sector visible. The brace has
 // no step sound and is emitted once per release, never on a held preview.
 bastionBrace(pos:T.Vector3,heading:number){
  if(this.terrain.isWater(pos.x,pos.z))return;
  this.onGroundDisturbance?.(pos.x,pos.z,2.7,1.18);
  this.treadDust(pos,heading,1.25);
 }
 private treadDust(pos:T.Vector3,heading:number,stride:number){
  const road=this.terrain.groundSurface(pos.x,pos.z)==='road';
  const y=this.terrain.surfaceY(pos.x,pos.z)+.16;
  for(const side of [-1,1]){
   const a=heading+side*1.84,x=Math.sin(a),z=Math.cos(a);
   const q=new T.Vector3(pos.x+x*.39,y,pos.z+z*.39);
   this.cloud(q,road?0xc5c1b6:0xcba679,.48,1.3+stride,.28+.19*stride,
    new T.Vector3(x*(1+stride*2),.27,z*(1+stride*2)),road?.46:.67,.31,side*.11);
  }
 }
 footfall(pos:T.Vector3,heading:number,stride:number,bastion=false){
  const surface=this.terrain.groundSurface(pos.x,pos.z);if(surface==='water')return;
  const cue=footstepCue(surface,stride);if(cue)battleAudio.play(cue.kind,pos,cue.strength*(bastion?1.16:1));
  this.onGroundDisturbance?.(pos.x,pos.z,2.4,.75+stride*.45);
  if(this.clouds.length>58)return;
  if(bastion){
   this.treadDust(pos,heading,stride);
   this.cloud(pos,surface==='road'?0x948f81:0x997d59,.38,1.22+stride,.52,
    new T.Vector3(-Math.sin(heading)*.7,.42,-Math.cos(heading)*.7),.47,.52);
   return;
  }
  const road=surface==='road',c=road?0xb6b3a6:0xc1b08a;
  for(let i=0;i<3;i++){const a=heading+Math.PI+(i-1)*1.25;const p=new T.Vector3(pos.x+Math.sin(a)*.27,this.terrain.surfaceY(pos.x,pos.z)+.22,pos.z+Math.cos(a)*.27);this.cloud(p,c,.48+stride*.22,1.55+stride*1.05,.46+stride*.13,new T.Vector3(Math.sin(a)*(1.25+stride),.12,Math.cos(a)*(1.25+stride)),road?.48:.67,.40);}
 }
 // Loss cues share the ordinary hit palette, particle pool and lifetime limits.
 // Only the two loss beats get this accent. Use ordinary pooled meshes,
 // smoke and hit colors. One sound and one terrain mark come from burst().
 lossPulse(point:T.Vector3,breakup:boolean,outward:T.Vector3){
  const center=point.clone().addScaledVector(up,breakup?.51:.19);
  const scale=breakup?1.46:1;
  const yaw=Math.atan2(outward.x,outward.z);
  const count=breakup?12:8;
  for(let i=0;i<count&&this.particles.length<180;i++){
   const angle=yaw+(breakup?i*2.4:(i%2?-1:1)*(.24+i*.235));
   const dir=new T.Vector3(Math.sin(angle),.15+(i*7%5)*.31,Math.cos(angle)).normalize();
   const origin=center.clone().addScaledVector(dir,scale*(.17+.075*(i%4)));
   const streak=i%3!==0;
   const width=(streak?.20:.42)*scale;
   const length=scale*(.94+.31*(i%4));
   const velocity=dir.clone().multiplyScalar(scale*(streak?7.4:3.15));
   this.particle(origin,streak?color.hot:color.fire,width,width*.065,(streak?.25:.17)+.035*(i%4),velocity);
   const pulse=this.particles[this.particles.length-1],mesh=pulse.mesh;
   mesh.name=breakup?'loss-split':'loss-hit';
   mesh.geometry=streak?flashCore:flashEnvelope;
   mesh.quaternion.setFromUnitVectors(up,dir);
   pulse.flashStretch=length/width;
   mesh.scale.set(width,length,width);
   (mesh.material as T.MeshBasicMaterial).toneMapped=false;
  }
  // The brief warm center gives way to grey drifting smoke. Nothing tracks a fragment.
  const lobes=breakup?5:3;
  for(let i=0;i<lobes;i++){
   const angle=yaw+2.4*i;
   const d=new T.Vector3(Math.sin(angle),.33+.17*(i%3),Math.cos(angle));
   const p=center.clone().addScaledVector(d,.31*scale);
   this.cloud(p,i%2?0xffb94c:0xfc7524,2.5*scale,3.7*scale,(breakup?.43:.25)+.024*i,d.clone().multiplyScalar(2.8),.95);
   this.cloud(p,0x494846,1.28,scale*3.33,breakup?1.28:.68,d.multiplyScalar(1.65),.59);
  }
  const size=breakup?5.9:3.18;
  const flash=this.cloud(center,color.white,size,size*1.46,breakup?.39:.27,new T.Vector3(0,.72,0),1,.92);
  if(flash){
   flash.material.map=contactTexture();flash.material.opacity=1;
   flash.renderOrder=2;
  }
  if(breakup&&!this.terrain.isWater(point.x,point.z)){
   const y=this.terrain.surfaceY(point.x,point.z)+.27;
   for(let i=0;i<6;i++){
    const x=Math.cos(i*Math.PI/3),z=Math.sin(i*Math.PI/3);
    this.cloud(new T.Vector3(point.x+x,y,point.z+z),0xbba88e,1.25,3.76,.68,new T.Vector3(x*4.4,.26,z*4.4),.63,.48,0);
   }
  }
 }
 jointSparks(p:T.Vector3){this.sparks(p,3,2.8);}
 heroSmoke(p:T.Vector3,t:number){
  this.cloud(p,t<.4?0x525556:0x3b4142,1.13,3.32+t,1.12,new T.Vector3(.34,1.25,.08),.76);
 }
 landingDust(x:number,z:number){
  if(this.terrain.isWater(x,z))return;this.onGroundDisturbance?.(x,z,6.2,1.8);
  const c=this.terrain.groundSurface(x,z)==='road'?0xb6b3a6:0xc1b08a;
  for(let i=0;i<8&&this.clouds.length<65;i++){const a=i*Math.PI/4,p=new T.Vector3(x+Math.sin(a)*.8,this.terrain.surfaceY(x,z)+.24,z+Math.cos(a)*.8);this.cloud(p,c,.9,3.8,.85,new T.Vector3(Math.sin(a)*3.3,.16,Math.cos(a)*3.3),.73,.43);}
 }
 wreck(pos:T.Vector3,heading:number,kind:string){
  if(kind==='infantry'||kind==='rocket'||pos.y>1||this.terrain.isWater(pos.x,pos.z))return;
  if(this.wrecks.length>=32){const old=this.wrecks.shift()!;this.scene.remove(old.root);}
  const root=new T.Group();root.name='battle-wreck';root.position.set(pos.x,this.terrain.surfaceY(pos.x,pos.z),pos.z);root.rotation.y=heading;
  const part=(g:T.BufferGeometry,m:T.Material,x:number,y:number,z:number)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.receiveShadow=true;root.add(o);return o;};
  const body=part(wreckHull,wreckMat,0,.32,0);body.rotation.z=.14;
  for(const side of [-1,1]){const track=part(wreckTrack,wreckDark,side*.84,.23,0);track.rotation.y=side*.09;}
  const top=part(wreckTurret,wreckDark,.12,.65,-.24);top.rotation.y=.6;top.rotation.z=-.22;
  if(kind!=='repair'){const gun=part(wreckGun,wreckMat,.45,.55,.65);gun.rotation.set(.24,.55,.32);}
  root.scale.setScalar(kind==='heavyTank'?1.22:kind==='tank'?1:kind==='artillery'?1.07:.83);this.scene.add(root);this.wrecks.push({root,age:0});
  this.mark(pos,3.5);
 }
 march(root:T.Object3D,dt:number,heavy:boolean){const time=(this.marchClock.get(root)??0)+dt;if(time<(heavy?.24:.4)){this.marchClock.set(root,time);return;}this.marchClock.set(root,0);const p=root.position.clone();this.onGroundDisturbance?.(p.x,p.z,heavy?2.1:1.2,heavy?.62:.28);if(this.clouds.length>43||this.terrain.isWater(p.x,p.z))return;p.y=this.terrain.surfaceY(p.x,p.z)+.18;this.cloud(p,this.terrain.groundSurface(p.x,p.z)==='road'?0xb6b3a6:0xb6a387,heavy?.38:.18,heavy?1.5:.68,heavy?.7:.38,new T.Vector3(.15,.12,.09),heavy?.46:.30,.48);}
 pulse(pos:T.Vector3,c=color.blue,size=5){this.particle(new T.Vector3(pos.x,.3,pos.z),c,.8,size,.65,new T.Vector3(),true);for(let i=0;i<5;i++){const a=i*1.257;this.particle(pos.clone(),c,.17,.08,.5,new T.Vector3(Math.cos(a)*3,3,Math.sin(a)*3));}}
 shot(a:T.Vector3,b:T.Vector3,enemy=false,weapon:Weapon='bullet',sound?:Sound,id:WeaponId=legacyWeapon[weapon],cosmetic=false,audible=true,localFire=false){
  const trajectory=weapons[id].trajectory;
  // A local pair needs two flashes per barrel even in a saturated effects pool.
  // Recycle expendable particles and cosmetic rounds only, never gameplay hits.
  if(localFire){
   this.reserveFlash(2);
   if(this.projectiles.length>=96){
    const i=this.projectiles.findIndex(p=>p.cosmetic);
    if(i>=0)this.removeProjectile(this.projectiles.splice(i,1)[0]);
   }
  }
  if(audible)battleAudio.play(sound??weapons[id].sound,a);
  const c=trajectory.glow,heavy=weapon==='shell'||weapon==='artillery',dir=b.clone().sub(a).normalize();
  const signature=fireSignatures[id];
  const gatling=id==='bastionGatling',bastion=gatling||id==='bastionSalvo';
  if(signature.flash>0){
   // Follow the initial visual path (including the lobbed artillery departure).
   const launch=b.clone().sub(a);launch.y+=4*Math.min(trajectory.maxLift,a.distanceTo(b)*trajectory.lift);if(launch.lengthSq()>1e-8)launch.normalize();else launch.set(0,0,1);
   for(const core of [false,true]){
    if(this.particles.length>=180)break;
    const size=signature.flash*(core?.72:1);
    this.particle(a,core?0xfff5c9:c,size,size*.18,signature.life*(core?.72:1));
    const p=this.particles[this.particles.length-1],m=p.mesh.material as T.MeshBasicMaterial;
    p.mesh.name=core?'muzzle-hot-core':'muzzle-flash';p.mesh.geometry=core?flashCore:bastion?bastionJet:flashEnvelope;p.mesh.quaternion.setFromUnitVectors(up,launch);
    if(bastion){
     p.mesh.rotateY(a.x*1.3+a.z*2.7+b.x);
     p.mesh.renderOrder=core?3:2;
     if(!core){
      m.color.setHex(0xffffff);m.vertexColors=true;m.blending=T.AdditiveBlending;m.needsUpdate=true;
     }
    }
    p.fresh=!bastion;p.flashStretch=signature.length*(bastion&&core?1.48:1);
    p.mesh.scale.set(size,size*p.flashStretch,size);m.toneMapped=false;
   }
   if(signature.smoke>0&&this.clouds.length<60){const q=a.clone().addScaledVector(launch,.25);this.cloud(q,0x99958a,signature.smoke*.7,signature.smoke*2.4,.32+signature.smoke*.48,new T.Vector3(launch.x*.7,.55+signature.smoke*.35,launch.z*.7),.42+signature.smoke*.18);}
  }else this.particle(a,c,.17,.50,.11);
  if(this.projectiles.length>=96){if(heavy&&!cosmetic)this.onStructureImpact?.(b,weapon==='artillery'?76:38,weapon==='artillery'?5.5:3.2);return;}
  const solid=trajectory.body==='slug';const mesh=new T.Mesh(trajectory.body==='shell'?shell:solid?slug:trajectory.body==='orb'?ball:bullet,solid?new T.MeshStandardMaterial({color:0x9c8e76,metalness:.25,roughness:.65}):new T.MeshBasicMaterial({color:trajectory.body==='shell'?0xffbf75:trajectory.glow,toneMapped:false}));mesh.name='battle-projectile';mesh.position.copy(a);mesh.scale.setScalar(trajectory.body==='orb'?.16:trajectory.size);mesh.visible=trajectory.body!=='none'&&trajectory.body!=='traceOnly';
  const traceOnly=trajectory.body==='traceOnly';const trace=new T.Mesh(traceOnly?taperedTracerGeo:tracerGeo,new T.MeshBasicMaterial({color:c,transparent:true,opacity:traceOnly?.88:solid?.65:.87,depthWrite:false,toneMapped:solid,blending:trajectory.motion==='beam'?T.AdditiveBlending:T.NormalBlending}));trace.name='battle-tracer';trace.visible=false;this.scene.add(mesh,trace);
  const distance=a.distanceTo(b),life=flightTime(trajectory,distance);let halo:T.Mesh|undefined;
  if(trajectory.motion==='beam'){halo=new T.Mesh(tracerGeo,new T.MeshBasicMaterial({color:c,transparent:true,opacity:.34,depthWrite:false,blending:T.AdditiveBlending}));halo.name='battle-beam-halo';this.scene.add(halo);const delta=b.clone().sub(a);for(const m of [trace,halo]){m.position.copy(a).lerp(b,.5);m.quaternion.setFromUnitVectors(up,dir);m.scale.set(m===trace?.10:trajectory.trailWidth,delta.length(),m===trace?.10:trajectory.trailWidth);m.visible=true;}trace.name='battle-beam';(trace.material as T.MeshBasicMaterial).color.setHex(0xe9ffff);this.impact(b,weapon);}
  // A near trace-only round may expire before the next display refresh.
  // Prime its visible segment without advancing impact time.
  if(localFire&&traceOnly&&distance>.001){
   const length=distance*Math.min(.5,1/(120*life));
   trace.position.copy(a).addScaledVector(dir,length*.5);
   trace.quaternion.setFromUnitVectors(up,dir);
   trace.scale.set(trajectory.trailWidth,length,trajectory.trailWidth);
   trace.visible=true;
  }
  this.projectiles.push({gatling,salvo:id==='bastionSalvo',mesh,trace,start:a.clone(),end:b.clone(),age:0,life,trajectory,distance,weapon,enemy,cosmetic,halo});
 }
 private gatlingImpact(end:T.Vector3,normal:T.Vector3){
  // Small directional chips read as repeated hits, leaving explosions for kills.
  battleAudio.play('impact',end,.46);
  this.particle(end,0xffefb9,.38,.12,.094);
  this.sparks(end,3,4.15,normal);
  if(this.clouds.length<50)this.cloud(end,0x998c79,.29,1.05,.27,
   new T.Vector3(normal.x,.78,normal.z),.38);
 }
 private salvoGroundImpact(end:T.Vector3,normal:T.Vector3){
  const p=end.clone().setY(Math.max(.22,this.terrain.surfaceY(end.x,end.z)+.12));
  if(this.particles.length<170){this.particle(p.clone().add(new T.Vector3(0,.16,0)),0xffefb7,.4,1.15,.10);this.particle(p,0xffac51,.42,1.45,.18);this.sparks(p,4,4.8,normal);}
  if(this.clouds.length<60)this.cloud(p,0xb4a38b,.58,2.4,.65,new T.Vector3(normal.x*.8,.85,normal.z*.8),.78);
  if(!this.terrain.isWater(p.x,p.z)){this.onGroundDisturbance?.(p.x,p.z,1.8,.48);this.mark(p,1.03,true);}
 }
 private removeProjectile(p:Projectile){this.scene.remove(p.mesh,p.trace);(p.mesh.material as T.Material).dispose();(p.trace.material as T.Material).dispose();if(p.halo){this.scene.remove(p.halo);(p.halo.material as T.Material).dispose();}}
 salvo(origin:T.Vector3,heading:number,targets:LockTarget[],enemy=false,launchOrigin=()=>origin.clone(),cosmetic=false,profile?:SalvoProfile,launchOffset?:(side:number,heading:number)=>T.Vector3,airOnly=false,timing?:{duration:number;index:number}){
  const chosen=targets.slice(0,profile?.targets??3),plan=missilePlan(chosen.length,profile);
  for(const [index,entry] of plan.entries()){
   const lane=timing?.index??index,spec=timing?{...entry,side:lane%2?1:-1}:entry;
   const target=chosen[spec.target],start=origin.clone().add(launchOffset?launchOffset(spec.side,heading):new T.Vector3(Math.cos(heading)*spec.side*1.15,.2,-Math.sin(heading)*spec.side*1.15));
   // Compact finned projectile with a hot core and colored exhaust, not a line.
   const body=new T.Group();body.name='guided-missile';if(airOnly)body.scale.setScalar(.66);
   const hull=new T.Mesh(rocket,new T.MeshStandardMaterial({color:0xc9d0cd,roughness:.62,metalness:.15})),nose=new T.Mesh(missileNose,new T.MeshStandardMaterial({color:0x62747b,roughness:.66}));nose.position.y=.68;
   const finMat=new T.MeshStandardMaterial({color:enemy?0xb46d48:0x487b9d,roughness:.74});body.add(hull,nose);
   for(let i=0;i<4;i++){const f=new T.Mesh(missileFin,finMat),q=i*Math.PI/2;f.position.set(Math.sin(q)*.16,-.43,Math.cos(q)*.16);f.rotation.y=q;body.add(f);}
   const flame=new T.Mesh(missileExhaust,new T.MeshBasicMaterial({color:0xffbc63,toneMapped:false,transparent:true,depthWrite:false}));flame.name='missile-exhaust';flame.position.y=-1.0;flame.rotation.z=Math.PI;body.add(flame);body.visible=false;this.scene.add(body);
   this.missiles.push({body,flame,smokeCarry:0,lane,age:0,delay:timing?0:spec.delay,life:timing?.duration??(.60+spec.arc*.045),start,heading,arc:spec.arc,target,damage:spec.damage,launched:false,last:start.clone(),side:spec.side,launchOrigin,initialOrigin:origin.clone(),cosmetic,airOnly});
  }
 }
 microSalvo(origin:T.Vector3,heading:number,side:number,lane:number,target:LockTarget,damage:number,airOnly=false,visualDuration?:number,localSalvo=false){
  const body=new T.Group();body.name='bastion-micro-missile';body.scale.setScalar(.48);
  const hull=new T.Mesh(rocket,new T.MeshStandardMaterial({color:0xe3b32c,roughness:.68,metalness:.12})),nose=new T.Mesh(missileNose,new T.MeshStandardMaterial({color:0xffd34a,roughness:.60}));nose.position.y=.62;
  const collar=new T.Mesh(microCollarGeo,new T.MeshStandardMaterial({color:0x3b4140,roughness:.8}));collar.position.y=-.38;
  const flame=new T.Mesh(missileExhaust,new T.MeshBasicMaterial({color:0xffba52,toneMapped:false,transparent:true,depthWrite:false}));flame.name='missile-exhaust';flame.rotation.z=Math.PI;flame.position.y=-.88;
  body.add(hull,nose,collar,flame);body.visible=false;this.scene.add(body);
  const start=origin.clone();
  this.missiles.push({body,flame,smokeCarry:0,lane,age:0,delay:visualDuration?0:.012+(lane%2)*.028,life:visualDuration??(.66+(lane%3)*.035),start,heading,arc:0,target,damage,launched:false,last:start.clone(),side,launchOrigin:()=>origin.clone(),initialOrigin:origin.clone(),cosmetic:visualDuration!==undefined,micro:true,airOnly,localSalvo});
 }
 private removeMissile(m:Missile){m.trail?.finish();m.trail=undefined;this.scene.remove(m.body);const materials=new Set<T.Material>();m.body.traverse(o=>{if(o instanceof T.Mesh)materials.add(o.material as T.Material);});for(const mat of materials)mat.dispose();}
 clear(){for(const w of this.wrecks)this.scene.remove(w.root);this.wrecks=[];for(const c of this.clouds)this.releaseCloud(c.sprite);this.clouds=[];for(const s of this.scars){this.scene.remove(s.mesh);this.scarPool.push(s.mesh);}this.scars=[];for(const p of this.particles)this.release(p.mesh);this.particles=[];for(const p of this.projectiles)this.removeProjectile(p);this.projectiles=[];for(const m of this.missiles)this.removeMissile(m);this.missiles=[];for(const t of this.trails){this.scene.remove(t.mesh);this.trailPool.push(t);}this.trails=[];this.trailTime=0;}
 update(dt:number){
  this.trailTime+=dt;
  this.wrecks=this.wrecks.filter(w=>{w.age+=dt;if(w.age>90){this.scene.remove(w.root);return false;}if(w.age>85)w.root.scale.y=Math.max(.05,(90-w.age)/5);return true;});
  this.projectiles=this.projectiles.filter(p=>{
   p.age+=dt;const t=Math.min(1,p.age/p.life),profile=p.trajectory;
   if(profile.motion==='beam'){(p.trace.material as T.MeshBasicMaterial).opacity=.95*(1-t);if(p.halo)(p.halo.material as T.MeshBasicMaterial).opacity=.38*(1-t);if(t<1)return true;this.removeProjectile(p);return false;}
   const sample=(u:number)=>{const v=p.start.clone().lerp(p.end,u);v.y+=pathLift(profile,p.distance,u);return v;};
   const next=sample(t),v=next.clone().sub(p.mesh.position);if(v.lengthSq()>.00001)p.mesh.quaternion.setFromUnitVectors(up,v.normalize());p.mesh.position.copy(next);
   if(profile.trail==='smoke'){if(Math.floor(p.age/.07)>Math.floor((p.age-dt)/.07))this.cloud(next,0x9b9b90,.32,.96,.76,new T.Vector3(.1,.28,0),.64);}else{const tail=sample(Math.max(0,t-profile.trailTime/p.life)),delta=next.clone().sub(tail),len=delta.length();if(len>.001){p.trace.visible=true;p.trace.position.copy(tail).lerp(next,.5);p.trace.quaternion.setFromUnitVectors(up,delta.divideScalar(len));const w=profile.trailWidth;p.trace.scale.set(w,len,w);}}
   if(t<1)return true;
   this.removeProjectile(p);if(p.gatling)this.gatlingImpact(p.end,p.start.clone().sub(p.end).normalize());else if(p.salvo)this.salvoGroundImpact(p.end,p.start.clone().sub(p.end).normalize());else this.impact(p.end,p.weapon,p.start.clone().sub(p.end).normalize());if(!p.cosmetic&&(p.weapon==='shell'||p.weapon==='artillery'))this.onStructureImpact?.(p.end,p.weapon==='artillery'?76:38,p.weapon==='artillery'?5.5:3.2);return false;
  });
  this.missiles=this.missiles.filter(m=>{m.age+=dt;if(m.age<m.delay)return true;if(!m.launched){m.launched=true;const offset=m.launchOrigin().sub(m.initialOrigin);m.start.add(offset);m.last.copy(m.start);m.smokeCarry=0;m.body.position.copy(m.start);m.body.visible=true;m.trail=this.acquireTrail(m);const launchDirection=(m.micro?microSalvoPosition(m.start,m.heading,m.target.position(),.001,m.side,m.lane):circusPosition(m.start,m.heading,m.target.position(),.001,m.side,m.lane,m.arc)).sub(m.start).normalize();m.body.quaternion.setFromUnitVectors(up,launchDirection);m.trail?.append(m.start.clone().addScaledVector(launchDirection,m.micro?-.56:-1.18),this.trailTime-Math.min(dt,m.age-m.delay));battleAudio.play(guidedMissile.sound,m.start);
   if(m.micro&&m.cosmetic)this.reserveFlash(1);
   if(m.micro&&this.particles.length<180){
    this.particle(m.start,0xffda84,.47,.07,.115);
    const jet=this.particles[this.particles.length-1];
    jet.mesh.geometry=flashCore;jet.mesh.name='bastion-port-flare';
    jet.mesh.quaternion.setFromUnitVectors(up,launchDirection);jet.flashStretch=2.2;
    jet.mesh.scale.set(.47,.47*jet.flashStretch,.47);jet.fresh=true;
    (jet.mesh.material as T.MeshBasicMaterial).toneMapped=false;
    this.cloud(m.start,0xd8c6ad,.29,1.16,.31,new T.Vector3(launchDirection.x*.77,.82,launchDirection.z*.77),.45);
   }else this.particle(m.start,color.hot,.3,.8,.16);}
   const t=Math.min(1,(m.age-m.delay)/m.life),end=m.target.position();
   const next=m.micro?microSalvoPosition(m.start,m.heading,end,t,m.side,m.lane):circusPosition(m.start,m.heading,end,t,m.side,m.lane,m.arc);
   const v=next.clone().sub(m.last),distance=v.length();if(distance>.00001)m.body.quaternion.setFromUnitVectors(up,v.clone().divideScalar(distance));m.body.position.copy(next);
   m.flame.scale.y=.82+.22*Math.sin(m.age*65);m.flame.position.y=-.56-.44*m.flame.scale.y;
   // Ribbon starts at the exhaust tip, follows the actual displayed path,
   // then persists after impact. Sparse soft puffs support the dense core.
   if(m.trail){const tail=next.clone().add(new T.Vector3(0,(-.56-.88*m.flame.scale.y)*(m.micro?.48:1),0).applyQuaternion(m.body.quaternion));m.trail.append(tail,this.trailTime);}
   const step=2.35;let emitted=0;
   for(let d=step-m.smokeCarry;d<=distance&&emitted<3;d+=step,emitted++){
    if(this.clouds.length>=56)break;
    const q=m.last.clone().addScaledVector(v,d/Math.max(.001,distance));q.addScaledVector(v,-.58/Math.max(.001,distance));
    this.cloud(q,0xd0d1c5,.44,1.28,1.05,new T.Vector3(.07,.16,.025),.48,.94);
   }
   m.smokeCarry=(m.smokeCarry+distance)%step;m.last.copy(next);
   if(t<1)return true;this.burst(end,!m.micro);if(m.micro&&!m.airOnly&&!this.terrain.isWater(end.x,end.z))this.mark(end.clone().setY(Math.max(.15,this.terrain.surfaceY(end.x,end.z)+.05)),2.45,true,true);if(m.micro&&!m.airOnly&&this.particles.length<174){this.particle(end.clone().setY(.23),color.hot,.38,2.45,.23,new T.Vector3(),true);this.particle(end,color.fire,.35,1.25,.23);if(!this.terrain.isWater(end.x,end.z))this.onGroundDisturbance?.(end.x,end.z,2.7,.45);}if(!m.cosmetic){if(!m.airOnly)this.onStructureImpact?.(end,m.micro?21:65,m.micro?2.7:4.8);if(m.target.alive())m.target.hit(m.damage);}this.removeMissile(m);return false;});
  this.trails=this.trails.filter(t=>{if(t.update(this.trailTime))return true;this.scene.remove(t.mesh);this.trailPool.push(t);return false;});
  this.clouds=this.clouds.filter(c=>{c.age+=dt;const t=c.age/c.life;if(t>=1){this.releaseCloud(c.sprite);return false;}c.sprite.position.addScaledVector(c.velocity,dt);const size=T.MathUtils.lerp(c.size,c.end,Math.sqrt(t));c.sprite.scale.set(size,size*c.flatten,1);c.sprite.material.opacity=c.opacity*Math.min(1,t*12)*(1-t);return true;});
  this.scars=this.scars.filter(s=>{s.age+=dt;if(s.age>=50){this.scene.remove(s.mesh);this.scarPool.push(s.mesh);return false;}(s.mesh.material as T.MeshBasicMaterial).opacity=(s.crater?.91:.73)*Math.min(1,(50-s.age)/10);return true;});
  this.particles=this.particles.filter(p=>{if(p.fresh){p.fresh=false;return true;}p.age+=dt;const t=p.age/p.life;if(t>=1){this.release(p.mesh);return false;}p.mesh.position.addScaledVector(p.velocity,dt);const scale=T.MathUtils.lerp(p.start,p.end,t);if(p.flashStretch)p.mesh.scale.set(scale,scale*p.flashStretch,scale);else p.mesh.scale.setScalar(scale);(p.mesh.material as T.MeshBasicMaterial).opacity=(1-t)*.9;return true;});
 }
}
