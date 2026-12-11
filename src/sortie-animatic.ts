import * as T from 'three';
import {createAircraft,poseAircraft} from './vehicle';
import {createMech,poseMech} from './mech';
import {TransformationRig} from './transformation';
import {createUnitModel,type UnitKind} from './unit-art';
import {cargoScale} from './unit-scale';
import {world} from './world';
import {BattlePanorama,battlefieldCamera,panoramaRoles} from './sortie-battlefield';
import {FlightAtmosphere,FlightWake,flightComposition,polishedFlight,flightCloudMotion,cloudCycle} from './sortie-flight';
import {airliftPose,clamp,ease,animaticPose,type AnimaticShot} from './sortie-timeline';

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
  const diveY=-10*q.dive,climbY=id==='ascent'?-5*(1-ease((p-.71)/.29)):0;
  this.plane.position.set(0,5+diveY+climbY,15*q.surge+9*q.dive);
  this.plane.rotation.set(id==='descent'?.79*q.dive:id==='ascent'?-.48*(1-ease((p-.72)/.28)):attack?-.08*(1-q.surge):0,0,bank);
  poseAircraft(this.plane,0,28+22*q.surge,t*1000,true);
  this.wingmen.forEach((o,i)=>{const side=i===0?-1:1;o.visible=formation;o.position.set(side*(6.8+22*(1-q.join)),4.6+i*.45,-5.7-i*.8-13*(1-q.join));o.rotation.set(0,-side*.26*(1-q.join),side*(.04+.18*(1-q.join)));poseAircraft(o,0,28,t*1000,true);});
  this.enemies.forEach((o,i)=>{o.visible=attack&&p<.83+i*.06;o.position.set(-8+i*16,7+i*2,33+p*4);o.rotation.set(0,0,.12*(i?1:-1));poseAircraft(o,0,24,t*1000,true);});
  this.flightSun.visible=polish;this.flightFill.visible=polish;
  this.clouds.forEach((s,i)=>{const motion=flightCloudMotion(i,t);s.position.set((i*31%94)-47,-6+(i%5)*.8,motion.z);s.scale.set(18+i%5*4,5+i%3*1.6,1);s.material.map=polish?this.flight.clouds[i%3]:this.cloudTex;s.material.color.setHex(polish?0xffffff:0xf3f6ff);s.material.opacity=(polish?.45+(i%4)*.09:.48+(i%4)*.10)*motion.opacity;});
  this.contrails.forEach((m,i)=>{const o=i<2?this.plane:this.wingmen[Math.floor(i/2)-1];m.visible=o.visible&&!polish;m.position.copy(o.position).add(V(i%2===0?-1.1:1.1,-.1,-10).applyQuaternion(o.quaternion));m.quaternion.copy(o.quaternion).multiply(new T.Quaternion().setFromAxisAngle(V(1,0,0),Math.PI/2));m.scale.y=1+q.surge*.8;});
  this.missiles.forEach((m,i)=>{
   const f=clamp((p-.10-i*.035)/.62),target=this.enemies[i%2].position,side=i%2?1:-1;
   const path=(u:number)=>V(T.MathUtils.lerp(side*1.1,target.x,u)+side*Math.sin(Math.PI*u)*(3+i*.75),5+(target.y-5)*u+Math.sin(Math.PI*u)*(2.0+i%3*2.1),-1+u*(target.z+1));
   const visible=attack&&p>.10+i*.035&&f<.998;m.visible=visible;m.position.copy(path(f));const l=this.missileTrails[i];l.visible=attack&&f>0&&p<.97;
   const attr=l.geometry.getAttribute('position') as T.BufferAttribute;
   for(let j=0;j<22;j++){const v=path(f*j/21);attr.setXYZ(j,v.x,v.y,v.z);}attr.needsUpdate=true;l.material.opacity=.65*(1-ease((p-.83)/.14));
  });
  this.airBursts.forEach((s,i)=>{const f=clamp((p-.73-i*.035)/.19);s.visible=attack&&f>0&&f<1;s.position.copy(this.enemies[i%2].position).add(V((i-1.5)*1.2,0,0));s.scale.setScalar(1+f*8);s.material.opacity=.9*Math.sin(Math.PI*f);});
  // The callback and title use the same camera path, with continuous shot-local flight.
  this.camera.fov=attack?50+7*q.surge:48+4*q.surge;
  const pull=q.pull;
  const h=this.plane.position.y;
  this.camera.position.set(attack?-13+4*p:-13-8*pull+4*q.surge,h+5+4*pull+4*q.dive,this.plane.position.z+(attack?-20:-24-12*pull)-7*q.surge);
  this.camera.lookAt(0,h-5*q.dive,this.plane.position.z+(attack?16:3+4*pull));
  if(polish){
   this.camera.fov=compose.fov+q.dive*5+q.surge*3;
   this.camera.position.set(compose.side+q.surge*3,h+compose.height+4*q.dive,this.plane.position.z-compose.distance-6*q.surge);
   this.camera.lookAt(0,h-5+compose.lookY-4*q.dive,this.plane.position.z+4);
  }
  this.camera.updateProjectionMatrix();
  this.wakes.forEach((wake,i)=>{const o=i<2?this.plane:this.wingmen[Math.floor(i/2)-1];wake.update(o,i%2===0?-1:1,this.camera,t,compose.wind,polish&&o.visible);});
  this.renderer.render(this.air,this.camera);
 }
 private groundFrame(t:number,p:number,id:AnimaticShot){
  const drop=id==='airlift',descent=id==='descent',ascent=id==='ascent',a=airliftPose(drop?p:descent?0:1),g=drop?p:descent?0:ascent?2+p:1+p;
  const q=animaticPose(id,p),f=q.form,entry=ease((p-.5)/.5),wide=descent||drop;
  this.panorama.update(t,wide);(this.ground.fog as T.FogExp2).density=wide?battlefieldCamera(descent?'descent':'airlift',p).fog:.019;
  this.hero.position.set(drop?a.x:descent?-52+17*entry:ascent?2+12*q.climb:-5+7*p,drop?a.y:descent?36-29.5*entry:ascent?17*q.climb:8.8*(1-ease(p/.56)),0);
  this.hero.rotation.set(0,Math.PI/2,drop?-.12*Math.sin(Math.PI*p):0);
  this.groundPlane.rotation.x=descent?.78*(1-entry):ascent?-.55*q.climb:0;
  poseAircraft(this.groundPlane,f,26,t*1000,true);poseMech(this.mech,t*6,id==='ground'?3.8*ease((p-.5)/.2):0,f,.12);this.bridge.update(f);
  this.hero.updateMatrixWorld(true);
  this.cargo.forEach((u,i)=>{const q=a.units[i],s=cargoScale(cargoKinds[i]);if(q.phase==='carried'){u.position.copy(this.groundPlane.localToWorld(V((i-1)*1.1,-1.05,-.55)));u.quaternion.copy(this.hero.quaternion);u.scale.setScalar(s);}else{u.position.set(q.x+(id==='ground'?p*7:id==='ascent'?7+p*4:0),q.y,q.z);u.rotation.set(0,Math.PI/2,0);u.scale.setScalar(s+(1-s)*ease(q.fall/.6));}});
  this.troops.forEach((u,i)=>{const enemy=i>=6,j=i%6;u.position.set((enemy?10:-30)+(enemy?-4:9)*g+(j%3)*2.4,0,(Math.floor(j/3)-.5)*9+(j%3-1)*2.5);u.rotation.y=enemy?-Math.PI/2:Math.PI/2;});
  this.smoke.forEach((s,i)=>{const q=fract(t*.47+i*.137),x=-19+(i%6)*6.1,z=(Math.floor(i/6)-1.5)*6.5;s.position.set(x+q*2,1+q*6,z+Math.sin(i)*2);s.scale.set(3+q*5,2+q*4,1);s.material.opacity=.48*Math.sin(Math.PI*q);});
  this.dust.forEach((s,i)=>{const u=a.units[i%3],q=drop?u.dust:id==='ground'?clamp((p-.43)/.35):ascent?clamp(p/.55):0;s.visible=q>0&&q<1;s.position.set((drop?u.landX:this.hero.position.x)+Math.sin(i*2.4)*q*4,.4+q*1.5,(drop?u.z:0)+Math.cos(i*2.4)*q*4);s.scale.set(2+q*4,1+q*1.7,1);s.material.opacity=.55*Math.sin(Math.PI*q);});
  this.bursts.forEach((s,i)=>{const q=fract(t*1.6+i*.173);s.position.set(-13+i*3.2,.65+q*1.9,(i%3-1)*6);s.visible=q<.37;s.scale.setScalar(.7+q*8);s.material.opacity=.9*(1-q/.37);});
  this.tracers.forEach((m,i)=>{const q=fract(t*3.7+i*.113);m.position.set(-27+q*36,1.1+(i%3)*.3,(i%7-3)*2.7);m.rotation.y=Math.PI/2;});
  const center=drop?-24+12*p:descent?-36+12*entry:ascent?-7+16*q.climb:-12+5*p;
  // Keep the main action in a ~45 degree oblique, not level model inspection.
  this.camera.fov=46;this.camera.position.set(center-17,24-(id==='ground'?3*p:0)+ (ascent?12*q.climb:descent?7*(1-entry):0),-20);this.camera.lookAt(center,ascent?10*q.climb:descent?5*(1-entry)+1.1:1.1,0);
  if(wide){const shot=battlefieldCamera(descent?'descent':'airlift',p);this.camera.fov=shot.fov;this.camera.position.set(shot.x,shot.y,shot.z);this.camera.lookAt(shot.tx,shot.ty,shot.tz);}
  this.camera.updateProjectionMatrix();this.renderer.render(this.ground,this.camera);
  return {carried:a.units.filter(u=>u.phase==='carried').length,grounded:a.units.filter(u=>u.phase==='grounded').length,form:f};
 }
 private cloudVeil(t:number,amount:number){
  const c=this.ctx;c.clearRect(0,0,1280,720);if(amount<=.001)return;
  c.globalAlpha=amount;c.fillStyle='#e0e9ed';c.fillRect(0,0,1280,720);
  for(let i=0;i<12;i++){const cycle=cloudCycle(i*.319+t*.12,.24,.20),x=cycle.phase*1900-400,y=(i*131%840)-90,w=580+(i%4)*140;c.globalAlpha=amount*.85*cycle.opacity;c.drawImage(this.cloudImage,x-w/2,y-160,w,320);}
  c.globalAlpha=1;
 }
 render(id:AnimaticShot,p:number,t:number){
  const q=animaticPose(id,p),ground=id==='airlift'||id==='ground'||(id==='descent'&&p>=.50)||(id==='ascent'&&p<.71),air=!ground;
  const polished=air&&polishedFlight(id);this.flightBack.hidden=!polished;this.plate.hidden=!air||polished;this.plate.src=this.sky.src;this.plate.style.transform='scale(1.08) translate('+(-1.8*Math.sin(t*.27))+'%, '+(id==='descent'?2*p:0)+'%)';
  if(polished)this.flight.background(t,id,p);
  let counts={carried:0,grounded:0,form:0};if(ground)counts=this.groundFrame(t,p,id);else this.airFrame(t,p,id);
  this.cloudVeil(t,q.veil);if(polished)this.flight.foreground(t,id,p,1-ease(q.veil));
  return {...q,...counts,form:q.form,polished,panorama:ground&&(id==='descent'||id==='airlift')?panoramaRoles.length:0,layer:ground?'battlefield':'painted-sky'};
 }
}
