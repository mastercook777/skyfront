import * as T from 'three';
import {missilePlan} from './war';
export type Weapon='bullet'|'shell'|'artillery'|'repair'|'pierce'|'aa';
export type LockTarget={position:()=>T.Vector3;alive:()=>boolean;hit:(damage:number)=>void};
type Particle={mesh:T.Mesh;age:number;life:number;start:number;end:number;velocity:T.Vector3};
type Projectile={mesh:T.Mesh;start:T.Vector3;end:T.Vector3;age:number;life:number;arc:number;weapon:Weapon;enemy:boolean};
type Missile={body:T.Group;trail:T.Vector3[];line:T.Line;age:number;delay:number;life:number;start:T.Vector3;control:T.Vector3;target:LockTarget;damage:number;launched:boolean;last:T.Vector3;side:number;launchOrigin:()=>T.Vector3;initialOrigin:T.Vector3};
type Lock={mesh:T.Group;target:LockTarget;age:number;life:number};
const slashGeo=new T.RingGeometry(3.45,4.20,32,1,Math.PI*.14,Math.PI*.72),slashCore=new T.RingGeometry(3.82,4.04,32,1,Math.PI*.14,Math.PI*.72),sparkGeo=new T.CapsuleGeometry(.055,.36,2,5);
const ball=new T.IcosahedronGeometry(1,0),ring=new T.RingGeometry(.8,1,32),bullet=new T.CapsuleGeometry(.085,.68,2,5),shell=new T.CapsuleGeometry(.14,.48,2,6),rocket=new T.CapsuleGeometry(.15,.85,3,6),cone=new T.ConeGeometry(.18,.65,6),up=new T.Vector3(0,1,0);
const color={blue:0x9eefff,orange:0xffa858,hot:0xffe3a0,fire:0xff963e,smoke:0x65777b,dust:0xb6b9a1,green:0x8decc3,white:0xffffff,red:0xff795b};
export class BattleFX{
 private particles:Particle[]=[];private projectiles:Projectile[]=[];private missiles:Missile[]=[];private locks:Lock[]=[];private pool:T.Mesh[]=[];
 constructor(private scene:T.Scene){}
 onStructureImpact?: (point:T.Vector3,damage:number,radius:number)=>void;
 private particle(pos:T.Vector3,c:number,start:number,end:number,life:number,velocity=new T.Vector3(),isRing=false){
  if(this.particles.length>=180)return;
  const mesh=this.pool.pop()??new T.Mesh(ball,new T.MeshBasicMaterial({transparent:true,depthWrite:false,side:T.DoubleSide}));
  mesh.geometry=isRing?ring:ball;const mat=mesh.material as T.MeshBasicMaterial;mat.color.setHex(c);mat.opacity=.9;mesh.position.copy(pos);mesh.rotation.set(isRing?-Math.PI/2:0,0,0);mesh.scale.setScalar(start);this.scene.add(mesh);this.particles.push({mesh,age:0,life,start,end,velocity});
 }
 private release(mesh:T.Mesh){this.scene.remove(mesh);if(this.pool.length<180)this.pool.push(mesh);else (mesh.material as T.Material).dispose();}
 burst(pos:T.Vector3,large=false,c=color.fire){
  const p=pos.clone();p.y+=.35;
  this.particle(p,color.hot,large?.8:.23,large?2.1:.65,large?.26:.16);
  this.particle(p,c,large?.5:.15,large?2.6:.85,large?.42:.22);
  if(large){this.particle(new T.Vector3(p.x,.25,p.z),color.hot,.5,4.3,.45,new T.Vector3(),true);
   for(let i=0;i<6;i++){const a=i*Math.PI/3;this.particle(p,i%2?color.fire:color.hot,.2,.08,.35,new T.Vector3(Math.cos(a)*5,2+Math.random()*3,Math.sin(a)*5));}
   for(let i=0;i<3;i++)this.particle(p.clone().add(new T.Vector3((i-1)*.6,.2,0)),color.smoke,.55,2.3,1.1,new T.Vector3(.3,1.9,.2));
  }
 }
 slash(x:number,z:number,angle:number,enemy=false,hit=false){
  const c=enemy?color.orange:color.blue,pos=new T.Vector3(x,1.4,z);
  if(this.particles.length<178){this.particle(pos,c,1,1.035,hit?.17:.11);const a=this.particles[this.particles.length-1].mesh;a.geometry=slashGeo;a.rotation.set(-Math.PI/2,0,angle+Math.PI);
   this.particle(pos.clone().add(new T.Vector3(0,.035,0)),color.white,1,1.02,.10);const core=this.particles[this.particles.length-1].mesh;core.geometry=slashCore;core.rotation.copy(a.rotation);}
 }
 saberHit(x:number,z:number,enemy=false,secondary=false){
  const p=new T.Vector3(x,1.15,z),c=enemy?color.orange:color.blue;
  this.particle(p,color.white,secondary?.23:.42,secondary?.55:1.05,.10);
  this.particle(p,c,.22,secondary?.8:1.4,.23);
  for(let i=0;i<(secondary?4:9)&&this.particles.length<180;i++){const a=i*2.39996,v=new T.Vector3(Math.sin(a)*(3+i*.18),1.8+i*.33,Math.cos(a)*(3+i*.18));
   this.particle(p,i%2?color.hot:c,1,.16,.16+i*.012,v);const s=this.particles[this.particles.length-1].mesh;s.geometry=sparkGeo;s.quaternion.setFromUnitVectors(up,v.clone().normalize());}
 }
 pulse(pos:T.Vector3,c=color.blue,size=5){this.particle(new T.Vector3(pos.x,.3,pos.z),c,.8,size,.65,new T.Vector3(),true);for(let i=0;i<5;i++){const a=i*1.257;this.particle(pos.clone(),c,.17,.08,.5,new T.Vector3(Math.cos(a)*3,3,Math.sin(a)*3));}}
 shot(a:T.Vector3,b:T.Vector3,enemy=false,weapon:Weapon='bullet'){
  const c=weapon==='repair'?color.green:weapon==='pierce'?color.hot:enemy?color.orange:color.blue;
  this.particle(a,c,weapon==='artillery'||weapon==='shell'?.36:.18,weapon==='artillery'||weapon==='shell'?.92:.48,.10);
  if(weapon==='artillery'||weapon==='shell'||weapon==='aa')this.particle(a,color.smoke,.20,.66,.42,new T.Vector3(0,.8,0));
  if(this.projectiles.length>=96)return;
  const mesh=new T.Mesh(weapon==='bullet'||weapon==='pierce'?bullet:weapon==='aa'?rocket:shell,new T.MeshBasicMaterial({color:c}));mesh.position.copy(a);this.scene.add(mesh);
  const d=a.distanceTo(b),life=weapon==='artillery'?Math.max(.28,d/35):Math.max(.065,d/(weapon==='shell'?58:weapon==='aa'?45:100));
  this.projectiles.push({mesh,start:a.clone(),end:b.clone(),age:0,life,arc:weapon==='artillery'?Math.min(7,d*.36):weapon==='shell'?.7:weapon==='aa'?1.6:0,weapon,enemy});
 }
 salvo(origin:T.Vector3,heading:number,targets:LockTarget[],enemy=false,launchOrigin=()=>origin.clone()){
  const chosen=targets.slice(0,3),plan=missilePlan(chosen.length),team=enemy?color.orange:color.blue;
  for(const target of chosen){
   const group=new T.Group();const m=new T.MeshBasicMaterial({color:team,transparent:true,opacity:.9,side:T.DoubleSide,depthWrite:false});
   const r=new T.Mesh(ring,m);r.rotation.x=-Math.PI/2;r.scale.setScalar(2.7);group.add(r);
   for(let i=0;i<4;i++){const tick=new T.Mesh(new T.BoxGeometry(.25,.07,.85),m);const a=i*Math.PI/2;tick.position.set(Math.sin(a)*3,0,Math.cos(a)*3);tick.rotation.y=a;group.add(tick);}
   group.position.copy(target.position());group.position.y=.42;this.scene.add(group);this.locks.push({mesh:group,target,age:0,life:2.1});
  }
  for(const spec of plan){
   const target=chosen[spec.target],start=origin.clone().add(new T.Vector3(Math.cos(heading)*spec.side*1.15,.2,-Math.sin(heading)*spec.side*1.15));
   const control=start.clone().add(new T.Vector3(Math.cos(heading)*spec.side*(5+spec.arc*.4)+Math.sin(heading)*2,spec.arc,-Math.sin(heading)*spec.side*(5+spec.arc*.4)+Math.cos(heading)*2));
   const body=new T.Group(),m=new T.Mesh(rocket,new T.MeshBasicMaterial({color:0xe6f4f4})),flame=new T.Mesh(cone,new T.MeshBasicMaterial({color:team}));flame.position.y=-.85;flame.rotation.z=Math.PI;body.add(m,flame);body.visible=false;this.scene.add(body);
   const line=new T.Line(new T.BufferGeometry().setFromPoints([start,start]),new T.LineBasicMaterial({color:0xd8e5df,transparent:true,opacity:.75,depthWrite:false}));line.visible=false;this.scene.add(line);
   this.missiles.push({body,line,trail:[start.clone()],age:0,delay:spec.delay,life:.60+spec.arc*.045,start,control,target,damage:spec.damage,launched:false,last:start.clone(),side:spec.side,launchOrigin,initialOrigin:origin.clone()});
  }
 }
 private removeMissile(m:Missile){this.scene.remove(m.body,m.line);m.body.traverse(o=>{if(o instanceof T.Mesh)(o.material as T.Material).dispose();});m.line.geometry.dispose();(m.line.material as T.Material).dispose();}
 private removeLock(l:Lock){this.scene.remove(l.mesh);l.mesh.traverse(o=>{if(o instanceof T.Mesh){if(o.geometry!==ring)o.geometry.dispose();}});const m=l.mesh.children[0] as T.Mesh;(m.material as T.Material).dispose();}
 clear(){for(const p of this.particles)this.release(p.mesh);this.particles=[];for(const p of this.projectiles){this.scene.remove(p.mesh);(p.mesh.material as T.Material).dispose();}this.projectiles=[];for(const m of this.missiles)this.removeMissile(m);this.missiles=[];for(const l of this.locks)this.removeLock(l);this.locks=[];}
 update(dt:number){
  this.projectiles=this.projectiles.filter(p=>{p.age+=dt;const t=Math.min(1,p.age/p.life),next=p.start.clone().lerp(p.end,t);next.y+=Math.sin(t*Math.PI)*p.arc;const v=next.clone().sub(p.mesh.position);if(v.lengthSq()>.00001)p.mesh.quaternion.setFromUnitVectors(up,v.normalize());p.mesh.position.copy(next);if(t<1){if(p.weapon==='aa'&&Math.floor(p.age/.055)>Math.floor((p.age-dt)/.055))this.particle(next,color.dust,.10,.34,.33,new T.Vector3(0,.25,0));return true;}this.scene.remove(p.mesh);(p.mesh.material as T.Material).dispose();if(p.weapon==='repair')this.particle(p.end,color.green,.18,.7,.25);else {this.burst(p.end,p.weapon==='artillery',p.weapon==='pierce'?color.hot:color.fire);if(p.weapon==='shell'||p.weapon==='artillery')this.onStructureImpact?.(p.end,p.weapon==='artillery'?76:38,p.weapon==='artillery'?5.5:3.2);}return false;});
  this.missiles=this.missiles.filter(m=>{m.age+=dt;if(m.age<m.delay)return true;if(!m.launched){m.launched=true;const offset=m.launchOrigin().sub(m.initialOrigin);m.start.add(offset);m.control.add(offset);m.last.copy(m.start);m.trail=[m.start.clone()];m.line.geometry.dispose();m.line.geometry=new T.BufferGeometry().setFromPoints([m.start,m.start]);m.body.position.copy(m.start);m.body.visible=m.line.visible=true;this.particle(m.start,color.hot,.3,.8,.16);}
   const t=Math.min(1,(m.age-m.delay)/m.life),end=m.target.position(),u=1-t;
   const next=m.start.clone().multiplyScalar(u*u).addScaledVector(m.control,2*u*t).addScaledVector(end,t*t);next.y+=Math.sin(t*Math.PI*2)*m.side*.7;
   const v=next.clone().sub(m.last);if(v.lengthSq()>.00001)m.body.quaternion.setFromUnitVectors(up,v.normalize());m.body.position.copy(next);m.last.copy(next);
   if(m.trail[m.trail.length-1].distanceTo(next)>.55){m.trail.push(next.clone());if(m.trail.length>18)m.trail.shift();m.line.geometry.dispose();m.line.geometry=new T.BufferGeometry().setFromPoints(m.trail);this.particle(next,color.dust,.12,.48,.55,new T.Vector3(0,.28,0));}
   if(t<1)return true;this.burst(end,true);this.onStructureImpact?.(end,65,4.8);if(m.target.alive())m.target.hit(m.damage);this.removeMissile(m);return false;});
  this.locks=this.locks.filter(l=>{l.age+=dt;if(l.age>=l.life||!l.target.alive()){this.removeLock(l);return false;}l.mesh.position.copy(l.target.position());l.mesh.position.y=.4;l.mesh.rotation.y+=dt*2;l.mesh.scale.setScalar(1+.08*Math.sin(l.age*18));return true;});
  this.particles=this.particles.filter(p=>{p.age+=dt;const t=p.age/p.life;if(t>=1){this.release(p.mesh);return false;}p.mesh.position.addScaledVector(p.velocity,dt);p.mesh.scale.setScalar(T.MathUtils.lerp(p.start,p.end,t));(p.mesh.material as T.MeshBasicMaterial).opacity=(1-t)*.9;return true;});
 }
}
