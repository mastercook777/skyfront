import type {OpeningV2} from './op-v2/direction';
import * as T from 'three';
import {poseAircraft,type FlightRig} from './vehicle';
import type {TransformationRig} from './transformation';
import {createVanguardAircraft,createVanguardMech,poseVanguardMech,createVanguardBridge,createVanguardEscorts} from './vanguard-production';
import {createUnitModel,aimUnit,type UnitKind} from './unit-art';
import {cargoScale} from './unit-scale';
import {createSortieLandscape} from './sortie-landscape';
import {SalvoFX,salvoCue,salvoHullPose,salvoHero,salvoHatch,salvoCamera,SALVO_END} from './sortie-salvo';
import {drawSalvoCutins} from './sortie-salvo-cutin';
import {RaidPropulsion,RaidEntryWake} from './sortie-entry-fx';
import {CinematicCleave,cleaveEnvelope} from './sortie-cleave';
import {BattlePanorama,panoramaRoles,panoramaSceneryClear} from './sortie-battlefield';
import {isRaidShot,raidPose,raidCargo,raidCamera,raidImpact,raidGroundSpeed,raidThrottle,ascentSkyPose,RAID_HIT,RAID_TARGETS,RAID_LIFT_X} from './sortie-raid';
import {FlightAtmosphere,FlightWake,flightComposition,polishedFlight,flightCloudMotion,cloudCycle,titleFlightMotion} from './sortie-flight';
import {airliftPose,clamp,ease,animaticPose,callbackWingmanPose,ASCENT_HANDOFF,RAID_DROP_START,RAID_ASCENT_START,RAID_GROUND_START,type AnimaticShot} from './sortie-timeline';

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
 private readonly plane:ReturnType<typeof createVanguardAircraft>;
 private readonly wingmen:T.Group[];
 private readonly enemies:T.Group[];
 private readonly hero=new T.Group();
 private readonly groundPlane!:ReturnType<typeof createVanguardAircraft>;
 private readonly raidPropulsion!:RaidPropulsion;
 private readonly entryWake!:RaidEntryWake;
 private readonly mech!:ReturnType<typeof createVanguardMech>;
 private readonly bridge!:TransformationRig;
 private readonly cargo:ReturnType<typeof createUnitModel>[];
 private readonly troops:ReturnType<typeof createUnitModel>[];
 private readonly contactShadows:T.Mesh<T.PlaneGeometry,T.MeshBasicMaterial>[]=[];
 private readonly clouds:T.Sprite[]=[];
 private readonly smoke:T.Sprite[]=[];
 private readonly dust:T.Sprite[]=[];
 private readonly bursts:T.Sprite[]=[];
 private readonly tracers:T.Mesh<T.BoxGeometry,T.MeshBasicMaterial>[]=[];
 private readonly contrails:T.Mesh<T.CylinderGeometry,T.MeshBasicMaterial>[]=[];
 private readonly salvo:SalvoFX|null;
 private readonly cloudImage=puffTexture();
 private readonly cloudTex=new T.CanvasTexture(this.cloudImage);
 private readonly ctx:CanvasRenderingContext2D;
 private readonly flight:FlightAtmosphere;
 private readonly panorama!:BattlePanorama;
 private readonly cleave!:CinematicCleave;
 private readonly raidJet=new T.PointLight(0xffa35c,0,12,2);
 private readonly climbClouds:T.Sprite[]=[];
 private readonly supportShots:T.Mesh<T.BoxGeometry,T.MeshBasicMaterial>[]=[];
 private readonly supportFlashes:T.Sprite[]=[];
 private readonly wakes:FlightWake[]=[];
 private readonly flightSun=new T.DirectionalLight(0xffddb0,2.2);
 private readonly flightFill=new T.DirectionalLight(0xaccdff,1.05);
 constructor(canvas:HTMLCanvasElement,private readonly sky:HTMLImageElement,private readonly plate:HTMLImageElement,private readonly veil:HTMLCanvasElement,private readonly flightBack:HTMLCanvasElement,private readonly consoleArt:HTMLImageElement,private readonly releaseReady:HTMLImageElement,private readonly releasePressed:HTMLImageElement,private readonly battlePreview=false,private readonly skyOnly=false,private readonly cut?:OpeningV2){
  const field=cut?.reel?.studio?.field;
  this.plane=createVanguardAircraft(false,!!cut);
  const lightSky=skyOnly&&matchMedia('(pointer:coarse)').matches;
  this.wingmen=skyOnly?[]:[...createVanguardEscorts(!!field)];this.enemies=skyOnly?[]:Array.from({length:4},()=>createVanguardAircraft(true));
  this.cargo=skyOnly?[]:cargoKinds.map(k=>createUnitModel(k,false,!!field));this.troops=skyOnly?[]:Array.from({length:12},(_,i)=>createUnitModel(lineKinds[i%6],i>=6,!!field));
  this.renderer=new T.WebGLRenderer({canvas,antialias:!lightSky,alpha:true,powerPreference:'high-performance'});
  if(cut)cut.resolution(this.renderer);else this.renderer.setSize(skyOnly&&matchMedia('(pointer:coarse)').matches?960:1280,skyOnly&&matchMedia('(pointer:coarse)').matches?540:720,false);this.renderer.outputColorSpace=T.SRGBColorSpace;this.renderer.toneMapping=T.ACESFilmicToneMapping;this.renderer.toneMappingExposure=field?1.0:1.13;this.renderer.setClearColor(0,0);
  this.cloudTex.colorSpace=T.SRGBColorSpace;this.ctx=veil.getContext('2d')!;this.flight=new FlightAtmosphere(flightBack,veil,sky);
  illuminate(this.air);illuminate(this.ground);this.flightSun.position.set(35,27,34);this.flightFill.position.set(-20,4,-20);this.air.add(this.flightSun,this.flightFill);this.air.fog=new T.FogExp2(0xaabfd1,.005);this.ground.background=new T.Color(0x9ba6ad);this.ground.fog=new T.FogExp2(0x9ba6ad,.019);
  this.air.add(this.plane,...this.wingmen,...this.enemies);
  canvas.dataset.vanguardModel=String(this.plane.userData.airframeStyle);
  canvas.dataset.vanguardLivery=String(this.plane.userData.vanguardLivery);
  canvas.dataset.escortSerials=this.wingmen.map(o=>o.userData.escortSerial).join(',');
  const sprite=(s:T.Scene,color:number)=>{const o=new T.Sprite(new T.SpriteMaterial({map:this.cloudTex,color,transparent:true,depthWrite:false,opacity:.8}));s.add(o);return o;};
  if(!this.skyOnly){
  this.groundPlane=createVanguardAircraft(false,!!cut);this.raidPropulsion=new RaidPropulsion(this.groundPlane);this.entryWake=new RaidEntryWake(this.ground);this.mech=field?.create()??createVanguardMech(!!cut);
  canvas.dataset.groundModel=this.mech.root.userData.vanguardModel;
  this.ground.add(this.hero,...this.cargo,...this.troops);
  const shade=document.createElement('canvas');shade.width=shade.height=64;const sh=shade.getContext('2d')!,grad=sh.createRadialGradient(32,32,3,32,32,31);grad.addColorStop(0,'rgba(22,27,23,.8)');grad.addColorStop(.5,'rgba(22,27,23,.48)');grad.addColorStop(1,'rgba(22,27,23,0)');sh.fillStyle=grad;sh.fillRect(0,0,64,64);
  const shadowTex=new T.CanvasTexture(shade);
  for(let i=0;i<7;i++){const m=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:shadowTex,transparent:true,depthWrite:false,opacity:.7,polygonOffset:true,polygonOffsetFactor:-1}));m.rotation.x=-Math.PI/2;this.ground.add(m);this.contactShadows.push(m);}
  this.hero.add(this.groundPlane,this.mech.root);this.bridge=createVanguardBridge(this.groundPlane,this.mech,this.hero);
  createSortieLandscape(this.ground,panoramaSceneryClear,!!field);this.panorama=new BattlePanorama(this.ground,this.flight.clouds[1],!!field);
  if(!field)cut?.reel?.studio?.miniatures(this.cargo,this.troops.slice(6,9));
  this.ground.add(this.raidJet);this.cleave=new CinematicCleave(this.ground,this.cloudTex,this.troops.slice(6,9));
  for(let i=0;i<3;i++){const f=sprite(this.ground,0xffdf9d);f.material.blending=T.AdditiveBlending;this.supportFlashes.push(f);const m=new T.Mesh(new T.BoxGeometry(i===2?.13:.065,i===2?.13:.065,i===0?2.2:i===1?1.4:1.1),new T.MeshBasicMaterial({color:i===2?0xffa65a:0xffe5a6}));this.ground.add(m);this.supportShots.push(m);}
  for(let i=0;i<9;i++){const s=sprite(this.ground,0xffffff);s.material.map=this.flight.clouds[i%3];s.visible=false;this.climbClouds.push(s);}
  for(let i=0;i<24;i++)this.smoke.push(sprite(this.ground,i%3===0?0x746b65:0x91877b));
  for(let i=0;i<12;i++)this.dust.push(sprite(this.ground,0xc3b197));
  for(let i=0;i<8;i++){const s=sprite(this.ground,0xffa345);s.material.blending=T.AdditiveBlending;this.bursts.push(s);}
  for(let i=0;i<24;i++){const m=new T.Mesh(new T.BoxGeometry(.07,.07,1.8),new T.MeshBasicMaterial({color:i%3===0?0xffa25c:0xffe6b4}));this.ground.add(m);this.tracers.push(m);}
  }
  for(let i=0;i<(lightSky?20:30);i++)this.clouds.push(sprite(this.air,0xf3f6ff));
  for(let i=0;i<(skyOnly?2:6);i++){const m=new T.Mesh(new T.CylinderGeometry(.015,.11,12,6),new T.MeshBasicMaterial({color:0xd9f2ff,transparent:true,opacity:.37,depthWrite:false}));m.rotation.x=Math.PI/2;this.air.add(m);this.contrails.push(m);}
  for(let i=0;i<(skyOnly?2:6);i++)this.wakes.push(new FlightWake(this.air));
  this.salvo=skyOnly?null:new SalvoFX(this.air,this.cloudTex);
  cut?.light(this.air,this.ground,this.hero,this.plane,this.wingmen,this.cargo,this.troops);
  cut?.reel?.studio?.dress(this.ground,this.sky,t=>{
   const p=(t-RAID_GROUND_START)/(RAID_ASCENT_START-RAID_GROUND_START);
   const pose=raidPose('ground',p);
   this.hero.position.set(pose.x,pose.y,pose.z);this.hero.rotation.set(0,pose.yaw,0);
   this.poseBody(t,1,pose.melee,true);
   return this.mech.blade;
  });
 }
 dispose(){this.renderer.dispose();this.renderer.forceContextLoss();this.air.clear();this.ground.clear();}
 disposeSkyPreview(){if(this.skyOnly)this.dispose();}
 drawEntryCloud(c:CanvasRenderingContext2D,t:number,amount:number){
  c.clearRect(0,0,1280,720);if(amount<=.001)return;
  c.save();
  // Live sortie already dissolves the last sky frame into the real world.
  // Never stack the OP's full-white veil or a second full-screen gradient.
  if(this.skyOnly){
   // Peripheral parallax banks, never a full-screen white fill. The central
   // flight corridor is protected by an alpha-only radial mask.
   const age=t-.5;
   for(let i=0;i<4;i++){const side=i%2?1:-1,near=i>=2,travel=Math.max(0,t)* (near?240:115),w=near?900:720,h=near?440:310;
    const x=side<0?-w*.56-travel:1280-w*.44+travel,y=(i<2?-80:395)+side*age*(near?90:38);
    c.globalAlpha=amount*(near?.48:.32);c.drawImage(this.flight.clouds[i%3].image as HTMLCanvasElement,x,y,w,h);
   }
   // A few soft airflow streaks pull away from the center, disappearing with the cloud.
   c.lineCap='round';for(let i=0;i<10;i++){const angle=(i%5-2)*.22+(i<5?Math.PI:0),r=440+(i%3)*85+Math.max(0,t)*140,x=640+Math.cos(angle)*r,y=360+Math.sin(angle)*r*.64,l=45+(i%4)*20;c.globalAlpha=amount*.13;c.strokeStyle='#d9edf3';c.lineWidth=1.1;c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(angle)*l,y+Math.sin(angle)*l*.64);c.stroke();}
   c.globalCompositeOperation='destination-in';c.globalAlpha=1;
   const mask=c.createRadialGradient(640,360,145,640,360,650);mask.addColorStop(0,'rgba(0,0,0,0)');mask.addColorStop(.42,'rgba(0,0,0,.18)');mask.addColorStop(1,'rgba(0,0,0,1)');c.fillStyle=mask;c.fillRect(0,0,1280,720);c.restore();return;
  }
  const g=c.createLinearGradient(0,0,1280,720);g.addColorStop(0,'#dce8ee');g.addColorStop(.65,'#cedfe8');g.addColorStop(1,'#e7edf0');c.globalAlpha=amount*amount;c.fillStyle=g;c.fillRect(0,0,1280,720);
  for(let i=0;i<(this.skyOnly&&matchMedia('(pointer:coarse)').matches?3:5);i++){const age=t-.5,x=-340+i*364-age*(190+i*21),y=-135+(i*193%620)-age*(85+i*9);c.globalAlpha=amount*(.68+i%2*.13);c.drawImage(this.flight.clouds[i%3].image as HTMLCanvasElement,x,y,1030+i%3*160,490+i%2*155);}
  c.restore();
 }
 private airFrame(t:number,p:number,id:AnimaticShot){
  const q=animaticPose(id,p),polish=polishedFlight(id),compose=flightComposition(id,p),attack=id==='missiles',formation=id==='formation'||id==='descent'||id==='callback'||id==='title';
  const bank=id==='descent'?(this.skyOnly?.13:.46)*q.dive:attack?-.24*Math.sin(Math.PI*p):-.09*Math.sin(t*.75);
  const diveY=-10*q.dive,climbY=id==='ascent'?-7+10*ease((p-.71)/.29):0;
  this.plane.position.set(0,5+diveY+climbY,15*q.surge+9*q.dive+(id==='ascent'?8*ease((p-.71)/.29):0));
  this.plane.rotation.set(id==='descent'?(this.skyOnly?.40:.79)*q.dive:id==='ascent'?-.48*(1-ease((p-.72)/.28)):attack?-.08*(1-q.surge):0,0,bank);
  const climb=id==='ascent'?ascentSkyPose(p):null;
  if(climb){this.plane.position.set(climb.x,climb.y,climb.z);this.plane.rotation.set(climb.pitch,0,climb.bank);}
  if(attack){const h=salvoHero(t);this.plane.position.set(h.x,h.y,h.z);this.plane.rotation.set(h.pitch,0,h.bank);}
  poseAircraft(this.plane,0,28+22*q.surge,t*1000,true);
  const hatch=attack?salvoHatch(t):0;const flightRig=this.plane.userData.flightRig as FlightRig;
  for(const rack of flightRig.missileRacks){const lid=rack.getObjectByName('armored-magazine-hatch');if(lid){lid.rotation.x=-.93*hatch;lid.position.y=.405+.28*hatch;lid.position.z=.03-.18*hatch;}}
  this.wingmen.forEach((o,i)=>{const side=i===0?-1:1;o.visible=formation&&!this.battlePreview;if(!o.visible)return;o.position.set(side*(6.8+22*(1-q.join)),4.6+i*.45,-5.7-i*.8-13*(1-q.join));o.rotation.set(0,-side*.26*(1-q.join),side*(.04+.18*(1-q.join)));if(id==='callback'){const w=callbackWingmanPose(t,i,this.plane.position.z);o.position.set(w.x,w.y,w.z);o.rotation.set(0,w.yaw,w.bank);}poseAircraft(o,0,28,t*1000,true);});
  this.enemies.forEach((o,i)=>{const e=salvoHullPose(i,t);o.visible=(attack||id==='ascent')&&e.visible;if(!o.visible)return;o.position.set(e.x,e.y,e.z);o.rotation.set(e.pitch,0,e.roll);poseAircraft(o,0,24,t*1000,e.engine);for(const plume of (o.userData.flightRig as FlightRig).plumes)plume.visible=e.engine;});
  this.flightSun.visible=polish;this.flightFill.visible=polish;
  this.clouds.forEach((s,i)=>{const motion=flightCloudMotion(i,t);s.position.set((i*31%94)-47,-6+(i%5)*.8,motion.z);s.scale.set(18+i%5*4,5+i%3*1.6,1);s.material.map=polish?this.flight.clouds[i%3]:this.cloudTex;s.material.color.setHex(polish?0xffffff:0xf3f6ff);s.material.opacity=(polish?.45+(i%4)*.09:.48+(i%4)*.10)*motion.opacity;});
  this.contrails.forEach((m,i)=>{const o=i<2?this.plane:this.wingmen[Math.floor(i/2)-1];m.visible=o.visible&&!polish;if(!m.visible)return;m.position.copy(o.position).add(V(i%2===0?-1.1:1.1,-.1,-10).applyQuaternion(o.quaternion));m.quaternion.copy(o.quaternion).multiply(new T.Quaternion().setFromAxisAngle(V(1,0,0),Math.PI/2));m.scale.y=1+q.surge*.8;});
  // The callback and title use the same camera path, with continuous shot-local flight.
  this.camera.fov=attack?50+9*ease(p/.25)+4*q.surge:48+4*q.surge;
  const pull=q.pull;
  const h=this.plane.position.y;
  this.camera.position.set(attack?-13+5*ease(p/.35):-13-8*pull+4*q.surge,h+5+4*pull+4*q.dive,this.plane.position.z+(attack?-20-12*ease(p/.28):-24-12*pull)-7*q.surge);
  this.camera.lookAt(0,h-5*q.dive,this.plane.position.z+(attack?16+8*ease(p/.30):3+4*pull));
  if(polish&&!attack&&!climb){
   this.camera.fov=compose.fov+q.dive*5+q.surge*3;
   this.camera.position.set(compose.side+q.surge*3,h+compose.height+4*q.dive,this.plane.position.z-compose.distance-6*q.surge);
   this.camera.lookAt(compose.lookX,h-5+compose.lookY-4*q.dive,this.plane.position.z+4);
  }
  if(climb){this.camera.fov=climb.fov;this.camera.position.set(climb.x+climb.side,climb.y+climb.height,climb.z+climb.back);this.camera.lookAt(climb.x+climb.lookX,climb.y+climb.lookY,climb.z+climb.lookZ);}
  if(attack){const c=salvoCamera(t);this.camera.fov=c.fov;this.camera.position.set(c.x,c.y,c.z);this.camera.lookAt(c.tx,c.ty,c.tz);}
  this.cut?.airCamera(this.camera,id,p,t);
  this.camera.updateProjectionMatrix();
  // Post-callback: coordinated climbing right turn, then independent station keeping. Camera is set before applying the aircraft offsets.
  if(id==='title')for(const [i,o] of [this.plane,...this.wingmen].entries()){const m=titleFlightMotion(t,i);o.position.x+=m.x;o.position.y+=m.y;o.position.z+=m.z;o.rotation.x+=m.pitch;o.rotation.y+=m.yaw;o.rotation.z+=m.roll;}
  this.wakes.forEach((wake,i)=>{const o=i<2?this.plane:this.wingmen[Math.floor(i/2)-1];wake.update(o,i%2===0?-1:1,this.camera,t,compose.wind,polish&&o.visible);});
  const salvo=this.salvo?.update(t,this.camera,attack)??{missiles:0,trails:0,hits:0};this.renderer.render(this.air,this.camera);return salvo;
 }
 private poseBody(t:number,f:number,melee:number,ground:boolean){
  // Use the real saber rig, not a stand-in slash over an idle mech.
  this.mech.equipment.reset();this.mech.aimBlend=0;this.mech.aimYaw=0;
  this.mech.motion.previousHeading=null;this.mech.motion.previousStride=0;this.mech.motion.accel=0;this.mech.motion.turn=0;
  const reel=this.cut?.reel;
  if(reel?.studio?.field){
   reel.studio.field.pose(this.mech,t,f);
   reel.studio.plant(this.mech,t);
  }else{
   poseVanguardMech(this.mech,t*7,ground?raidGroundSpeed(t):0,f,null,reel?.swingTime(t,melee)??melee);
   reel?.body(this.mech,t);
  }
  this.bridge.update(f);this.hero.updateMatrixWorld(true);
 }
 private groundFrame(t:number,p:number,id:AnimaticShot){
  if(!isRaidShot(id))return {carried:0,grounded:0,form:0,kills:0,heroX:0,heroZ:0,engaged:0,cleaveShards:0,cleaveSparks:0,cleaveFlash:0,throttle:0,entryWake:false};
  const drop=id==='airlift',ground=id==='ground',ascent=id==='ascent',pose=raidPose(id,p),source=raidCargo(id,p),shot=this.cut?.tracking(id,p,t)??raidCamera(id,p),f=pose.form;
  const studio=this.cut?.reel?.studio,landings=studio?.deploy(source,t),cargo=landings??source;
  this.panorama.update(t,true);(this.ground.fog as T.FogExp2).density=shot.fog;
  this.hero.position.set(pose.x,pose.y,pose.z);this.hero.rotation.set(0,pose.yaw,0);
  this.groundPlane.rotation.set(pose.pitch,0,pose.bank);
  const throttle=raidThrottle(id,p);poseAircraft(this.groundPlane,f,throttle*25,t*1000,true);
  this.raidPropulsion.update(throttle,t,f);
  this.poseBody(t,f,pose.melee,ground);
  this.cargo.forEach((u,i)=>{
   const q=cargo[i],s=cargoScale(cargoKinds[i]),moving=q.phase==='grounded';u.visible=!this.battlePreview;
   if(q.phase==='carried'){u.position.copy(this.groundPlane.localToWorld(V(studio?.bay(i)??(i-1)*1.1,-1.05,-.55)));u.quaternion.copy(this.hero.quaternion);u.scale.setScalar(s);}else{u.position.set(q.x,q.y,q.z);u.rotation.set(0,q.yaw,0);u.scale.setScalar(s+(1-s)*ease(q.fall/.6));}
   if(landings&&q.phase!=='carried'){
    const a=landings[i];
    u.rotation.set(a.pitch,q.yaw,a.roll,'YXZ');
    u.scale.setScalar(s+(1-s)*ease(q.fall/.92));
    u.scale.y*=1-(i===0?.066:.147)*a.cushion;
   }
   // Sample the existing troop joints by distance, so seeking is reproducible.
   for(let n=0;n<2;n++){const phase=q.travel*5.3+n*.65,amp=moving?ease(q.age/.14)*(1-.45*ease(q.age/3)):0;
    for(let k=0;k<2;k++){const swing=Math.sin(phase+k*Math.PI)*amp,leg=u.getObjectByName('leg'+n+k),knee=u.getObjectByName('knee'+n+k),arm=u.getObjectByName('arm'+n+k);if(leg)leg.rotation.x=.62*swing;if(knee)knee.rotation.x=-.5*Math.max(0,-swing);if(arm)arm.rotation.x=(i===2?(k===1?-.65:-.38):(k===1?-.78:-.56))-.16*swing;}
    const trooper=u.getObjectByName('trooper'+n);if(trooper)trooper.position.y=.04*Math.abs(Math.sin(phase))*amp;
   }
   for(const side of [-1,1]){const track=u.getObjectByName('track'+side);if(track)track.position.z=moving?(q.travel*.30%.15)-.075:0;}
   const target=V(q.target.x,1,q.target.z);
   if(moving)aimUnit(u,target);else for(const n of ['aim0','aim1']){const mount=u.getObjectByName(n);if(mount)mount.rotation.y=0;}
   if(studio&&moving)for(const n of ['aim0','aim1']){
    const mount=u.getObjectByName(n);
    if(mount)mount.rotation.y*=ease(q.age/.115);
   }
   u.updateMatrixWorld(true);
   const muzzle=u.getObjectByName('muzzle0')?.getWorldPosition(V())??u.position.clone().add(V(0,1,0));
   const flash=this.supportFlashes[i],shot=this.supportShots[i],travel=clamp(q.cycle/(i===2?.23:.12));
   flash.visible=!this.battlePreview&&q.fire&&q.cycle<.075;flash.position.copy(muzzle);flash.scale.setScalar((i===0?2.2:i===1?1.1:1.7)*(1-.7*clamp(q.cycle/.075)));flash.material.opacity=1-clamp(q.cycle/.075);
   shot.visible=!this.battlePreview&&q.fire&&travel<1;shot.position.copy(muzzle).lerp(target,travel);shot.quaternion.setFromUnitVectors(V(0,0,1),target.clone().sub(muzzle).normalize());
  });
  let kills=0;
  this.troops.forEach((u,i)=>{
   u.visible=!this.battlePreview&&i>=6&&i<9;u.scale.setScalar(1);u.rotation.set(0,i>=6?-Math.PI/2:Math.PI/2,0);
   if(i>=6&&i<9){const j=i-6,target=RAID_TARGETS[j],hit=raidImpact(t,j);if(hit.destroyed)kills++;u.visible=!this.battlePreview&&hit.visible;u.position.set(target.x+Math.max(0,hit.age)*4,Math.max(0,Math.sin(Math.PI*clamp(hit.age/.23)))*.55,target.z);u.rotation.z=hit.destroyed?1.05*ease(hit.age/.23):0;}
   // Remaining line actors are represented by the collision-checked panorama batch.
  });
  const shadowActors=[this.hero,...this.cargo,...this.troops.slice(6,9)];
  this.contactShadows.forEach((s,i)=>{const actor=shadowActors[i],y=actor.position.y; s.visible=actor.visible&&y<16;s.position.set(actor.position.x,.055,actor.position.z);s.rotation.set(-Math.PI/2,0,actor.rotation.y);const w=i===0?5.5:i===4?4.8:i===1||i===5?4.0:1.8;s.scale.set(w*(1+y*.045),w*.70*(1+y*.045),1);s.material.opacity=.72*(1-ease(y/16));});
  this.smoke.forEach((s,i)=>{const q=fract(t*.47+i*.137),x=-19+(i%6)*6.1,z=(Math.floor(i/6)-1.5)*6.5;s.position.set(x+q*2,1+q*6,z+Math.sin(i)*2);s.scale.set(3+q*5,2+q*4,1);s.material.opacity=.48*Math.sin(Math.PI*q);});
  this.dust.forEach((s,i)=>{const u=cargo[i%3],q=drop?u.dust:ground?clamp((p-.24)/.30):ascent?clamp(p/.16):0;s.visible=q>0&&q<1;s.position.set((drop?u.landX:ascent?RAID_LIFT_X:pose.x)+Math.sin(i*2.4)*q*4,.4+q*1.5,(drop?u.landZ:pose.z)+Math.cos(i*2.4)*q*4);s.scale.set(2+q*4,1+q*1.7,1);s.material.opacity=.62*Math.sin(Math.PI*q);});
  this.bursts.forEach((s,i)=>{const q=fract(t*1.6+i*.173);s.position.set(-13+i*3.2,.65+q*1.9,(i%3-1)*6);s.visible=q<.37;s.scale.setScalar(.7+q*8);s.material.opacity=.9*(1-q/.37);});
  this.tracers.forEach((m,i)=>{const q=fract(t*3.7+i*.113);m.position.set(-27+q*36,1.1+(i%3)*.3,(i%7-3)*2.7);m.rotation.y=Math.PI/2;});
  // Dedicated cinematic effect replaces the gameplay-like static ring.
  this.mech.bladeTrail.ribbon.visible=false;
  const cleave=this.cleave.update(t,!!this.cut?.reel?.studio),hit=cleaveEnvelope(t);
  this.climbClouds.forEach((s,i)=>{s.visible=ascent&&p>.22;const f=ease((p-.22)/.22);s.position.set(pose.x+(i%3-1)*13+7,13+(i%4)*3.7,pose.z+(Math.floor(i/3)-1)*16);s.scale.set(24+i%3*8,8+i%4*2,1);s.material.opacity=f*(.39+.08*(i%3));});
  this.raidJet.position.set(pose.x,pose.y+.5,pose.z);this.raidJet.intensity=ascent?22*throttle*ease(p/.07):(!ground?3.5*throttle:0);
  const kick=hit.shock*.28;this.camera.fov=shot.fov-hit.flash*.75;this.camera.position.set(shot.x+kick*Math.sin(hit.age*74),shot.y+kick*.52*Math.cos(hit.age*93),shot.z);if(this.battlePreview&&id==='approach'){const w=ease((p-.35)/.65);this.camera.position.lerp(V(pose.x-26,pose.y+32,pose.z-24),w);this.camera.fov=shot.fov+(45-shot.fov)*w;this.camera.lookAt(shot.tx+(pose.x-shot.tx)*w,shot.ty+(pose.y-shot.ty)*w,shot.tz+(pose.z-shot.tz)*w);}else this.camera.lookAt(shot.tx,shot.ty,shot.tz);
  studio?.animate(t,this.mech);this.cut?.bank(this.camera,t);this.camera.updateProjectionMatrix();this.entryWake.update(t,this.camera,(id==='descent'||id==='approach'||id==='airlift')&&t<RAID_DROP_START+.42);this.renderer.render(this.ground,this.camera);
  return {carried:cargo.filter(u=>u.phase==='carried').length,grounded:cargo.filter(u=>u.phase==='grounded').length,form:f,kills,heroX:pose.x,heroZ:pose.z,engaged:cargo.filter(u=>u.fire).length,cleaveShards:cleave.shards,cleaveSparks:cleave.sparks,cleaveFlash:cleave.flash,throttle,entryWake:id==='descent'||id==='approach'||id==='airlift'&&t<RAID_DROP_START+.42};
 }
 private cloudVeil(t:number,amount:number){
  const c=this.ctx;c.clearRect(0,0,1280,720);if(amount<=.001)return;
  c.globalAlpha=amount;c.fillStyle='#e0e9ed';c.fillRect(0,0,1280,720);
  for(let i=0;i<12;i++){const cycle=cloudCycle(i*.319+t*.12,.24,.20),x=cycle.phase*1900-400,y=(i*131%840)-90,w=580+(i%4)*140;c.globalAlpha=amount*.85*cycle.opacity;c.drawImage(this.cloudImage,x-w/2,y-160,w,320);}
  c.globalAlpha=1;
 }
 render(id:AnimaticShot,p:number,t:number){
  const q=animaticPose(id,p),ground=id==='approach'||id==='airlift'||id==='ground'||(id==='descent'&&p>=.50)||(id==='ascent'&&p<ASCENT_HANDOFF),air=!ground;
  if(ground&&this.skyOnly)throw Error('Sky-only sortie cannot render staged battlefield');
  const polished=air&&polishedFlight(id),hidePlate=!air||polished;if(this.flightBack.hidden===polished)this.flightBack.hidden=!polished;if(this.plate.hidden!==hidePlate)this.plate.hidden=hidePlate;if(!hidePlate){if(this.plate.src!==this.sky.src)this.plate.src=this.sky.src;this.plate.style.transform='scale(1.08) translate('+(-1.8*Math.sin(t*.27))+'%, '+(id==='descent'?2*p:0)+'%)';}
  if(polished){if(this.cut)this.cut.sky(this.flightBack,t,id,p,()=>this.flight.background(t,id,p));else this.flight.background(t,id,p);}
  let salvo={missiles:0,trails:0,hits:0};let counts={carried:0,grounded:0,form:0,kills:0,heroX:0,heroZ:0,engaged:0,cleaveShards:0,cleaveSparks:0,cleaveFlash:0,throttle:0,entryWake:false};if(ground)counts=this.groundFrame(t,p,id);else salvo=this.airFrame(t,p,id);
  if(this.skyOnly){this.ctx.clearRect(0,0,1280,720);}else if(id==='ascent'){this.ctx.clearRect(0,0,1280,720);if(q.veil>.001)this.flight.crossing(t,p,q.veil);}else this.cloudVeil(t,q.veil);if(polished)this.flight.foreground(t,id,p,this.skyOnly?1:1-ease(q.veil));this.cut?.optics(this.ctx,this.camera,ground,this.plane,t,id,p,q.veil);if(ground){this.cleave.overlay(this.ctx,this.camera,t);this.cut?.reel?.strike(this.ctx,t);}if(id==='missiles'){const draw=this.cut?.reel?.salvo??drawSalvoCutins;draw(this.ctx,t,this.consoleArt,this.releaseReady,this.releasePressed);}
  return {...q,...counts,...salvo,enemyCount:!ground&&(id==='ascent'||id==='missiles')?this.enemies.filter(e=>e.visible).length:0,salvoCamera:id==='missiles'?salvoCamera(t).phase:'none',locked:id==='missiles'?salvoCue(t).locked:0,cutinLeft:id==='missiles'?salvoCue(t).left:0,cutinRight:id==='missiles'?salvoCue(t).right:0,form:ground?counts.form:q.form,polished,panorama:ground?panoramaRoles.length:0,layer:ground?'battlefield':'painted-sky'};
 }
}
