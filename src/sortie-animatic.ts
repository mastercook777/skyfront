import * as T from 'three';
import {createAircraft,poseAircraft} from './vehicle';
import {createMech,poseMech} from './mech';
import {TransformationRig} from './transformation';
import {createUnitModel,aimUnit,type UnitKind} from './unit-art';
import {cargoScale} from './unit-scale';
import {world} from './world';
import {BattlePanorama,panoramaRoles} from './sortie-battlefield';
import {isRaidShot,raidPose,raidCargo,raidCamera,raidImpact,raidGroundSpeed,ascentSkyPose,RAID_HIT,RAID_TARGETS} from './sortie-raid';
import {FlightAtmosphere,FlightWake,flightComposition,polishedFlight,flightCloudMotion,cloudCycle} from './sortie-flight';
import {airliftPose,clamp,ease,animaticPose,ASCENT_HANDOFF,type AnimaticShot} from './sortie-timeline';

// P2.13 animatic: deterministic choreography, existing art and actual game models.
// The painted sky, live 3D and screen-space cloud veil are independently composited.
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const fract=(v:number)=>v-Math.floor(v);
function puffTexture(){
 const c=document.createElement('canvas');c.width=256;c.height=128;const ctx=c.getContext('2d')!;
 for(let i=0;i<27;i++){const x=30+(i*79%194),y=34+(i*43%60),r=15+(i*17%28);const g=ctx.createRadialGradient(x,y,2,x,y,r);g.addColorStop(0,'rgba(255,255,255,.47)');g.addColorStop(.55,'rgba(255,255,255,.23)');g.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);}
 return c;
}
function illuminate(s:T.Scene){
 s.add(new T.HemisphereLight(0xe1edff,0x71655b,1.75));const sun=new T.DirectionalLight(0xffdbad,3.3);sun.position.set(-25,35,-35);s.add(sun);const rim=new T.DirectionalLight(0x99c8ff,1.6);rim.position.set(20,14,20);s.add(rim);
}
const cargoKinds:UnitKind[]=['tank','infantry','rocket'];
const lineKinds:UnitKind[]=['heavyTank','tank','infantry','rocket','aa','infantry'];
export class SortieAnimatic{
 private readonly renderer:T.WebGLRenderer;
 private readonly camera=new T.PerspectiveCamera(48,16/9,.1,240);
 private readonly air=new T.Scene();
 private readonly ground=new T.Scene();
 private readonly plane=createAircraft();
 private readonly wingmen=[createAircraft(),createAircraft()];
 private readonly enemies=[createAircraft(true),createAircraft(true)];
 private readonly hero=new T.Group();
 private readonly groundPlane=createAircraft();
 private readonly mech=createMech();
 private readonly bridge:TransformationRig;
 private readonly cargo=cargoKinds.map(k=>createUnitModel(k));
 private readonly troops=Array.from({length:12},(_,i)=>createUnitModel(lineKinds[i%6],i>=6));
 private readonly clouds:T.Sprite[]=[];
 private readonly smoke:T.Sprite[]=[];
 private readonly dust:T.Sprite[]=[];
 private readonly bursts:T.Sprite[]=[];
 private readonly tracers:T.Mesh<T.BoxGeometry,T.MeshBasicMaterial>[]=[];
 private readonly contrails:T.Mesh<T.CylinderGeometry,T.MeshBasicMaterial>[]=[];
 private readonly missiles:T.Mesh<T.SphereGeometry,T.MeshBasicMaterial>[]=[];
 private readonly missileTrails:T.Line<T.BufferGeometry,T.LineBasicMaterial>[]=[];
 private readonly airBursts:T.Sprite[]=[];
 private readonly cloudImage=puffTexture();
 private readonly cloudTex=new T.CanvasTexture(this.cloudImage);
 private readonly ctx:CanvasRenderingContext2D;
 private readonly flight:FlightAtmosphere;
 private readonly panorama:BattlePanorama;
 private readonly cleave=new T.Mesh(new T.RingGeometry(2.2,4.7,48,1,-1.18,2.36),new T.MeshBasicMaterial({color:0xa5f5ff,side:T.DoubleSide,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending}));
 private readonly hitFlashes:T.Sprite[]=[];
 private readonly hitSparks:T.Mesh<T.BoxGeometry,T.MeshBasicMaterial>[]=[];
 private readonly raidJet=new T.PointLight(0x8fdcff,0,12,2);
 private readonly climbClouds:T.Sprite[]=[];
 private readonly climbPlumes:T.Sprite[]=[];
 private readonly supportShots:T.Mesh<T.BoxGeometry,T.MeshBasicMaterial>[]=[];
 private readonly supportFlashes:T.Sprite[]=[];
 private readonly wakes:FlightWake[]=[];
 private readonly flightSun=new T.DirectionalLight(0xffddb0,2.2);
 private readonly flightFill=new T.DirectionalLight(0xaccdff,1.05);
 constructor(canvas:HTMLCanvasElement,private readonly sky:HTMLImageElement,private readonly plate:HTMLImageElement,private readonly veil:HTMLCanvasElement,private readonly flightBack:HTMLCanvasElement){
  this.renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});
  this.renderer.setSize(1280,720,false);this.renderer.outputColorSpace=T.SRGBColorSpace;this.renderer.toneMapping=T.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.13;this.renderer.setClearColor(0,0);
  this.cloudTex.colorSpace=T.SRGBColorSpace;this.ctx=veil.getContext('2d')!;this.flight=new FlightAtmosphere(flightBack,veil,sky);
  illuminate(this.air);illuminate(this.ground);this.flightSun.position.set(35,27,34);this.flightFill.position.set(-20,4,-20);this.air.add(this.flightSun,this.flightFill);this.air.fog=new T.FogExp2(0xaabfd1,.005);this.ground.background=new T.Color(0x9ba6ad);this.ground.fog=new T.FogExp2(0x9ba6ad,.019);
  this.air.add(this.plane,...this.wingmen,...this.enemies);
  this.ground.add(this.hero,...this.cargo,...this.troops);this.hero.add(this.groundPlane,this.mech.root);this.bridge=new TransformationRig(this.groundPlane,this.mech,this.hero);
  world(this.ground);this.panorama=new BattlePanorama(this.ground,this.flight.clouds[1]);
  const sprite=(s:T.Scene,color:number)=>{const o=new T.Sprite(new T.SpriteMaterial({map:this.cloudTex,color,transparent:true,depthWrite:false,opacity:.8}));s.add(o);return o;};
  this.ground.add(this.cleave,this.raidJet);this.cleave.rotation.set(-Math.PI/2,0,0);
  for(let i=0;i<3;i++){const s=sprite(this.ground,0xffb354);s.material.blending=T.AdditiveBlending;this.hitFlashes.push(s);const f=sprite(this.ground,0xffdf9d);f.material.blending=T.AdditiveBlending;this.supportFlashes.push(f);const m=new T.Mesh(new T.BoxGeometry(i===2?.13:.065,i===2?.13:.065,i===0?2.2:i===1?1.4:1.1),new T.MeshBasicMaterial({color:i===2?0xffa65a:0xffe5a6}));this.ground.add(m);this.supportShots.push(m);}
  for(let i=0;i<24;i++){const m=new T.Mesh(new T.BoxGeometry(.055,.055,.9),new T.MeshBasicMaterial({color:i%3===0?0xffe3a4:0xff922f,transparent:true,depthWrite:false}));this.ground.add(m);this.hitSparks.push(m);}
  for(let i=0;i<9;i++){const s=sprite(this.ground,0xffffff);s.material.map=this.flight.clouds[i%3];s.visible=false;this.climbClouds.push(s);}
  for(let i=0;i<8;i++){const s=sprite(this.ground,0xa5dbff);s.material.blending=T.AdditiveBlending;s.visible=false;this.climbPlumes.push(s);}
  for(let i=0;i<30;i++)this.clouds.push(sprite(this.air,0xf3f6ff));
  for(let i=0;i<24;i++)this.smoke.push(sprite(this.ground,i%3===0?0x746b65:0x91877b));
  for(let i=0;i<12;i++)this.dust.push(sprite(this.ground,0xc3b197));
  for(let i=0;i<8;i++){const s=sprite(this.ground,0xffa345);s.material.blending=T.AdditiveBlending;this.bursts.push(s);}
  for(let i=0;i<24;i++){const m=new T.Mesh(new T.BoxGeometry(.07,.07,1.8),new T.MeshBasicMaterial({color:i%3===0?0xffa25c:0xffe6b4}));this.ground.add(m);this.tracers.push(m);}
  for(let i=0;i<6;i++){const m=new T.Mesh(new T.CylinderGeometry(.015,.11,12,6),new T.MeshBasicMaterial({color:0xd9f2ff,transparent:true,opacity:.37,depthWrite:false}));m.rotation.x=Math.PI/2;this.air.add(m);this.contrails.push(m);}
  for(let i=0;i<6;i++)this.wakes.push(new FlightWake(this.air));
  for(let i=0;i<8;i++){
   const m=new T.Mesh(new T.SphereGeometry(.11,6,5),new T.MeshBasicMaterial({color:0xffe3b4}));this.air.add(m);this.missiles.push(m);
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.BufferAttribute(new Float32Array(22*3),3));const l=new T.Line(geo,new T.LineBasicMaterial({color:0xf2f1dc,transparent:true,opacity:.8}));l.frustumCulled=false;this.air.add(l);this.missileTrails.push(l);
  }
  for(let i=0;i<4;i++){const o=sprite(this.air,0xffb36b);o.material.blending=T.AdditiveBlending;this.airBursts.push(o);}
 }
 private airFrame(t:number,p:number,id:AnimaticShot){
  const q=animaticPose(id,p),polish=polishedFlight(id),compose=flightComposition(id,p),attack=id==='missiles',formation=id==='formation'||id==='descent'||id==='callback'||id==='title';
  const bank=id==='descent'?.46*q.dive:attack?-.24*Math.sin(Math.PI*p):-.09*Math.sin(t*.75);
  const diveY=-10*q.dive,climbY=id==='ascent'?-7+10*ease((p-.71)/.29):0;
  this.plane.position.set(0,5+diveY+climbY,15*q.surge+9*q.dive+(id==='ascent'?8*ease((p-.71)/.29):0));
  this.plane.rotation.set(id==='descent'?.79*q.dive:id==='ascent'?-.48*(1-ease((p-.72)/.28)):attack?-.08*(1-q.surge):0,0,bank);
  const climb=id==='ascent'?ascentSkyPose(p):null;
  if(climb){this.plane.position.set(climb.x,climb.y,climb.z);this.plane.rotation.set(climb.pitch,0,climb.bank);}
  poseAircraft(this.plane,0,28+22*q.surge,t*1000,true);
  this.wingmen.forEach((o,i)=>{const side=i===0?-1:1;o.visible=formation;o.position.set(side*(6.8+22*(1-q.join)),4.6+i*.45,-5.7-i*.8-13*(1-q.join));o.rotation.set(0,-side*.26*(1-q.join),side*(.04+.18*(1-q.join)));poseAircraft(o,0,28,t*1000,true);});
  this.enemies.forEach((o,i)=>{o.visible=attack&&p<.83+i*.06;o.position.set(-8+i*16,7+i*2,33+p*4);o.rotation.set(0,0,.12*(i?1:-1));poseAircraft(o,0,24,t*1000,true);});
  this.flightSun.visible=polish;this.flightFill.visible=polish;
  this.clouds.forEach((s,i)=>{const motion=flightCloudMotion(i,t);s.position.set((i*31%94)-47,-6+(i%5)*.8,motion.z);s.scale.set(18+i%5*4,5+i%3*1.6,1);s.material.map=polish?this.flight.clouds[i%3]:this.cloudTex;s.material.color.setHex(polish?0xffffff:0xf3f6ff);s.material.opacity=(polish?.45+(i%4)*.09:.48+(i%4)*.10)*motion.opacity;});
  this.contrails.forEach((m,i)=>{const o=i<2?this.plane:this.wingmen[Math.floor(i/2)-1];m.visible=o.visible&&!polish;m.position.copy(o.position).add(V(i%2===0?-1.1:1.1,-.1,-10).applyQuaternion(o.quaternion));m.quaternion.copy(o.quaternion).multiply(new T.Quaternion().setFromAxisAngle(V(1,0,0),Math.PI/2));m.scale.y=1+q.surge*.8;});
  this.missiles.forEach((m,i)=>{
   const f=clamp((p-i*.033)/.56),target=this.enemies[i%2].position,side=i%2?1:-1;
   const path=(u:number)=>V(T.MathUtils.lerp(side*1.1,target.x,u)+side*Math.sin(Math.PI*u)*(3+i*.75),5+(target.y-5)*u+Math.sin(Math.PI*u)*(2.0+i%3*2.1),-1+u*(target.z+1));
   const visible=attack&&p>i*.033&&f<.998;m.visible=visible;m.position.copy(path(f));const l=this.missileTrails[i];l.visible=attack&&f>0&&p<.97;
   const attr=l.geometry.getAttribute('position') as T.BufferAttribute;
   for(let j=0;j<22;j++){const v=path(f*j/21);attr.setXYZ(j,v.x,v.y,v.z);}attr.needsUpdate=true;l.material.opacity=.65*(1-ease((p-.83)/.14));
  });
  this.airBursts.forEach((s,i)=>{const f=clamp((p-.57-i*.06)/.19);s.visible=attack&&f>0&&f<1;s.position.copy(this.enemies[i%2].position).add(V((i-1.5)*1.2,0,0));s.scale.setScalar(1+f*8);s.material.opacity=.9*Math.sin(Math.PI*f);});
  // The callback and title use the same camera path, with continuous shot-local flight.
  this.camera.fov=attack?50+7*q.surge:48+4*q.surge;
  const pull=q.pull;
  const h=this.plane.position.y;
  this.camera.position.set(attack?-13+4*p:-13-8*pull+4*q.surge,h+5+4*pull+4*q.dive,this.plane.position.z+(attack?-20:-24-12*pull)-7*q.surge);
  this.camera.lookAt(0,h-5*q.dive,this.plane.position.z+(attack?16:3+4*pull));
  if(polish&&!attack&&!climb){
   this.camera.fov=compose.fov+q.dive*5+q.surge*3;
   this.camera.position.set(compose.side+q.surge*3,h+compose.height+4*q.dive,this.plane.position.z-compose.distance-6*q.surge);
   this.camera.lookAt(0,h-5+compose.lookY-4*q.dive,this.plane.position.z+4);
  }
  if(climb){this.camera.fov=climb.fov;this.camera.position.set(climb.x+climb.side,climb.y+climb.height,climb.z+climb.back);this.camera.lookAt(climb.x+climb.lookX,climb.y+climb.lookY,climb.z+climb.lookZ);}
  this.camera.updateProjectionMatrix();
  this.wakes.forEach((wake,i)=>{const o=i<2?this.plane:this.wingmen[Math.floor(i/2)-1];wake.update(o,i%2===0?-1:1,this.camera,t,compose.wind,polish&&o.visible);});
  this.renderer.render(this.air,this.camera);
 }
 private groundFrame(t:number,p:number,id:AnimaticShot){
  if(!isRaidShot(id))return {carried:0,grounded:0,form:0,kills:0,heroX:0,heroZ:0,engaged:0};
  const drop=id==='airlift',ground=id==='ground',ascent=id==='ascent',pose=raidPose(id,p),cargo=raidCargo(id,p),shot=raidCamera(id,p),f=pose.form;
  this.panorama.update(t,true);(this.ground.fog as T.FogExp2).density=shot.fog;
  this.hero.position.set(pose.x,pose.y,pose.z);this.hero.rotation.set(0,pose.yaw,0);
  this.groundPlane.rotation.set(pose.pitch,0,pose.bank);
  poseAircraft(this.groundPlane,f,ascent?45:34,t*1000,true);
  // Use the real saber rig, not a stand-in slash over an idle mech.
  this.mech.equipment.reset();this.mech.aimBlend=0;this.mech.aimYaw=0;
  this.mech.motion.previousHeading=null;this.mech.motion.previousStride=0;this.mech.motion.accel=0;this.mech.motion.turn=0;
  poseMech(this.mech,t*7,ground?raidGroundSpeed(t):0,f,null,pose.melee);
  this.bridge.update(f);this.hero.updateMatrixWorld(true);
  this.cargo.forEach((u,i)=>{
   const q=cargo[i],s=cargoScale(cargoKinds[i]),moving=q.phase==='grounded';
   if(q.phase==='carried'){u.position.copy(this.groundPlane.localToWorld(V((i-1)*1.1,-1.05,-.55)));u.quaternion.copy(this.hero.quaternion);u.scale.setScalar(s);}else{u.position.set(q.x,q.y,q.z);u.rotation.set(0,q.yaw,0);u.scale.setScalar(s+(1-s)*ease(q.fall/.6));}
   // Sample the existing troop joints by distance, so seeking is reproducible.
   for(let n=0;n<2;n++){const phase=q.travel*5.3+n*.65,amp=moving?ease(q.age/.14)*(1-.45*ease(q.age/3)):0;
    for(let k=0;k<2;k++){const swing=Math.sin(phase+k*Math.PI)*amp,leg=u.getObjectByName('leg'+n+k),knee=u.getObjectByName('knee'+n+k),arm=u.getObjectByName('arm'+n+k);if(leg)leg.rotation.x=.62*swing;if(knee)knee.rotation.x=-.5*Math.max(0,-swing);if(arm)arm.rotation.x=(i===2?(k===1?-.65:-.38):(k===1?-.78:-.56))-.16*swing;}
    const trooper=u.getObjectByName('trooper'+n);if(trooper)trooper.position.y=.04*Math.abs(Math.sin(phase))*amp;
   }
   for(const side of [-1,1]){const track=u.getObjectByName('track'+side);if(track)track.position.z=moving?(q.travel*.30%.15)-.075:0;}
   const target=V(q.target.x,1,q.target.z);
   if(moving)aimUnit(u,target);else for(const n of ['aim0','aim1']){const mount=u.getObjectByName(n);if(mount)mount.rotation.y=0;}
   u.updateMatrixWorld(true);
   const muzzle=u.getObjectByName('muzzle0')?.getWorldPosition(V())??u.position.clone().add(V(0,1,0));
   const flash=this.supportFlashes[i],shot=this.supportShots[i],travel=clamp(q.cycle/(i===2?.23:.12));
   flash.visible=q.fire&&q.cycle<.075;flash.position.copy(muzzle);flash.scale.setScalar((i===0?2.2:i===1?1.1:1.7)*(1-.7*clamp(q.cycle/.075)));flash.material.opacity=1-clamp(q.cycle/.075);
   shot.visible=q.fire&&travel<1;shot.position.copy(muzzle).lerp(target,travel);shot.quaternion.setFromUnitVectors(V(0,0,1),target.clone().sub(muzzle).normalize());
  });
  let kills=0;
  this.troops.forEach((u,i)=>{
   u.visible=true;u.scale.setScalar(1);u.rotation.set(0,i>=6?-Math.PI/2:Math.PI/2,0);
   if(i>=6&&i<9){const j=i-6,target=RAID_TARGETS[j],hit=raidImpact(t,j);if(hit.destroyed)kills++;u.visible=hit.visible;u.position.set(target.x+Math.max(0,hit.age)*4,Math.max(0,Math.sin(Math.PI*clamp(hit.age/.23)))*.55,target.z);u.rotation.z=hit.destroyed?1.05*ease(hit.age/.23):0;}
   else {const j=i%6;u.position.set((i>=9?18:-18)+(i>=9?-1:1)*clamp((t-19)/6)*4+(j%3)*2.4,0,(i>=9?0:-28)+(Math.floor(j/3)-.5)*4+(j%3-1)*2.1);}
  });
  this.smoke.forEach((s,i)=>{const q=fract(t*.47+i*.137),x=-19+(i%6)*6.1,z=(Math.floor(i/6)-1.5)*6.5;s.position.set(x+q*2,1+q*6,z+Math.sin(i)*2);s.scale.set(3+q*5,2+q*4,1);s.material.opacity=.48*Math.sin(Math.PI*q);});
  this.dust.forEach((s,i)=>{const u=cargo[i%3],q=drop?u.dust:ground?clamp((p-.24)/.30):ascent?clamp(p/.75):0;s.visible=q>0&&q<1;s.position.set((drop?u.landX:pose.x)+Math.sin(i*2.4)*q*4,.4+q*1.5,(drop?u.landZ:pose.z)+Math.cos(i*2.4)*q*4);s.scale.set(2+q*4,1+q*1.7,1);s.material.opacity=.62*Math.sin(Math.PI*q);});
  this.bursts.forEach((s,i)=>{const q=fract(t*1.6+i*.173);s.position.set(-13+i*3.2,.65+q*1.9,(i%3-1)*6);s.visible=q<.37;s.scale.setScalar(.7+q*8);s.material.opacity=.9*(1-q/.37);});
  this.tracers.forEach((m,i)=>{const q=fract(t*3.7+i*.113);m.position.set(-27+q*36,1.1+(i%3)*.3,(i%7-3)*2.7);m.rotation.y=Math.PI/2;});
  const strike=clamp((t-(RAID_HIT-.09))/.30);
  this.cleave.visible=strike>0&&strike<1;this.cleave.position.set(38.2,1.35,13);this.cleave.rotation.set(-Math.PI/2,0,0);this.cleave.scale.setScalar(.86+.34*strike);this.cleave.material.opacity=.80*Math.sin(Math.PI*strike);
  this.hitFlashes.forEach((s,i)=>{const h=raidImpact(t,i),r=RAID_TARGETS[i];s.visible=h.burst>0;s.position.set(r.x,.8+Math.max(0,h.age)*2,r.z);s.scale.setScalar(1.8+Math.max(0,h.age)*9);s.material.opacity=h.burst;});
  this.hitSparks.forEach((m,i)=>{const j=Math.floor(i/8),h=raidImpact(t,j),r=RAID_TARGETS[j],age=Math.max(0,h.age),angle=i*2.399;
   m.visible=h.age>=0&&age<.34;m.position.set(r.x+Math.cos(angle)*age*12,.8+age*5-age*age*14,r.z+Math.sin(angle)*age*12);m.rotation.set(-.4,angle,0);m.material.opacity=1-clamp(age/.34);});
  this.climbClouds.forEach((s,i)=>{s.visible=ascent&&p>.22;const f=ease((p-.22)/.22);s.position.set(pose.x+(i%3-1)*13+7,13+(i%4)*3.7,pose.z+(Math.floor(i/3)-1)*16);s.scale.set(24+i%3*8,8+i%4*2,1);s.material.opacity=f*(.39+.08*(i%3));});
  this.climbPlumes.forEach((s,i)=>{const age=i*.055,back=Math.max(0,p-age),old=raidPose('ascent',back);s.visible=ascent&&p>age;s.position.set(old.x-.45,old.y-.9,old.z+(i%2?-.48:.48));s.scale.set(1.15+i*.23,2.1+i*.42,1);s.material.opacity=.75*ease((p-age)/.05)*(1-i/9);});
  this.raidJet.position.set(pose.x,pose.y+.5,pose.z);this.raidJet.intensity=ascent?22*ease(p/.10)*(1-.4*ease((p-.5)/.2)):0;
  this.camera.fov=shot.fov;this.camera.position.set(shot.x,shot.y,shot.z);this.camera.lookAt(shot.tx,shot.ty,shot.tz);
  this.camera.updateProjectionMatrix();this.renderer.render(this.ground,this.camera);
  return {carried:cargo.filter(u=>u.phase==='carried').length,grounded:cargo.filter(u=>u.phase==='grounded').length,form:f,kills,heroX:pose.x,heroZ:pose.z,engaged:cargo.filter(u=>u.fire).length};
 }
 private cloudVeil(t:number,amount:number){
  const c=this.ctx;c.clearRect(0,0,1280,720);if(amount<=.001)return;
  c.globalAlpha=amount;c.fillStyle='#e0e9ed';c.fillRect(0,0,1280,720);
  for(let i=0;i<12;i++){const cycle=cloudCycle(i*.319+t*.12,.24,.20),x=cycle.phase*1900-400,y=(i*131%840)-90,w=580+(i%4)*140;c.globalAlpha=amount*.85*cycle.opacity;c.drawImage(this.cloudImage,x-w/2,y-160,w,320);}
  c.globalAlpha=1;
 }
 render(id:AnimaticShot,p:number,t:number){
  const q=animaticPose(id,p),ground=id==='approach'||id==='airlift'||id==='ground'||(id==='descent'&&p>=.50)||(id==='ascent'&&p<ASCENT_HANDOFF),air=!ground;
  const polished=air&&polishedFlight(id);this.flightBack.hidden=!polished;this.plate.hidden=!air||polished;this.plate.src=this.sky.src;this.plate.style.transform='scale(1.08) translate('+(-1.8*Math.sin(t*.27))+'%, '+(id==='descent'?2*p:0)+'%)';
  if(polished)this.flight.background(t,id,p);
  let counts={carried:0,grounded:0,form:0,kills:0,heroX:0,heroZ:0,engaged:0};if(ground)counts=this.groundFrame(t,p,id);else this.airFrame(t,p,id);
  if(id==='ascent'){this.ctx.clearRect(0,0,1280,720);if(q.veil>.001)this.flight.crossing(t,p,q.veil);}else this.cloudVeil(t,q.veil);if(polished)this.flight.foreground(t,id,p,1-ease(q.veil));
  return {...q,...counts,form:ground?counts.form:q.form,polished,panorama:ground?panoramaRoles.length:0,layer:ground?'battlefield':'painted-sky'};
 }
}
