import * as T from 'three';
import {createVanguardDisplayMech,poseVanguardMech,createVanguardEscorts} from './vanguard-production';
import {poseAircraft,type FlightRig} from './vehicle';
import {dockVanguard} from './hangar-transfer';
import {dryDock} from './hangar-service';
import {transitSample,trolleyYaw} from './hangar-motion';
// Reference plate and camera share one registration. Never stretch the painting to fit a phone.
export const PLATE_ASPECT=1672/941;
export const BAY_PITCH=45;
const REF_FOV=35,AZIMUTH=-32*Math.PI/180,RANGE=21.2;
const ANCHOR_X=.426,ANCHOR_Y=.473;
export function bayCamera(aspect=PLATE_ASPECT,service=false,travel={slide:0,deploy:0,z:0},camera=new T.PerspectiveCamera(REF_FOV,aspect,.1,100)){
 const {slide,deploy,z}=travel;
 const angle=service?(-16-15*slide)*Math.PI/180:AZIMUTH;
 const range=service?24.45+.8*slide:RANGE;
 const pitch=service?dryDock.pitch+10*slide:BAY_PITCH;
 const targetY=2.65+.38*slide-1.52*deploy;
 camera.aspect=aspect;
 camera.position.set(Math.sin(angle)*range,targetY+Math.tan(pitch*Math.PI/180)*range,z+Math.cos(angle)*range);
 camera.lookAt(0,targetY,z);
 // Cover-crop is equivalent to scaling the reference projection by max(width ratio,height ratio).
 const sx=Math.max(1,PLATE_ASPECT/aspect),sy=Math.max(1,aspect/PLATE_ASPECT);
 camera.fov=T.MathUtils.radToDeg(2*Math.atan(Math.tan(T.MathUtils.degToRad(REF_FOV/2))/sy));
 camera.updateProjectionMatrix();
 const m=camera.projectionMatrix.elements;
 m[8]=(1-2*(service ? .428:ANCHOR_X))*sx;m[9]=(2*(service ? .468:ANCHOR_Y)-1)*sy;
 camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
 camera.updateMatrixWorld(true);return camera;
}
const ref=bayCamera(),ray=new T.Raycaster(),ground=new T.Plane(new T.Vector3(0,1,0),0);
function floorPoint(x:number,y:number){ray.setFromCamera(new T.Vector2(x*2-1,1-y*2),ref);const p=new T.Vector3();if(!ray.ray.intersectPlane(ground,p))throw Error('Invalid painted floor registration');return p;}
const cloth=(color:number)=>new T.MeshStandardMaterial({color,roughness:.92,metalness:0});
const overalls=cloth(0x394d5f),vest=cloth(0xd6a64b),helmet=cloth(0xe2d7a9),boots=cloth(0x26303a),skin=cloth(0xc3a184),steel=cloth(0x617783);
// Follow the shallow diagonal of the painted rear service lane, not the observation camera.
export const escortParking=[{serial:'02',x:.250,y:.427,yaw:1.24},{serial:'03',x:.370,y:.358,yaw:1.24}] as const;
export const parkedEscortScale=.66;
const wheelGeo=new T.CylinderGeometry(.15,.15,.10,10),boxGeo=new T.BoxGeometry(1,1,1);
function part(parent:T.Object3D,w:number,h:number,d:number,m:T.Material,x=0,y=0,z=0){const o=new T.Mesh(boxGeo,m);o.scale.set(w,h,d);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;}
function group(parent:T.Object3D,x=0,y=0,z=0){const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;}
function worker(scene:T.Scene,color:T.Material,service:boolean){
 const root=group(scene),body=group(root,0,.54,0),legs:T.Group[]=[],knees:T.Group[]=[],arms:T.Group[]=[],elbows:T.Group[]=[];
 part(body,.30,.32,.19,color,0,.21,0);part(body,.30,.055,.20,vest,0,.13,.006);part(body,.23,.10,.16,overalls,0,.03,0);
 const head=new T.Mesh(new T.SphereGeometry(.116,10,7),skin);head.position.set(0,.48,0);body.add(head);head.castShadow=true;
 const cap=new T.Mesh(new T.SphereGeometry(.132,10,7,0,Math.PI*2,0,Math.PI*.58),helmet);cap.position.set(0,.50,0);body.add(cap);cap.castShadow=true;part(body,.25,.035,.28,helmet,0,.50,.035);
 if(service){
  part(body,.18,.065,.045,boots,0,.503,.105);
  part(body,.31,.034,.215,helmet,0,.122,0);
 }
 for(const s of [-1,1]){
  if(service){
   // Ear defenders and reflective shoulder tape follow the torso during inspections.
   part(body,.053,.119,.105,boots,s*.122,.483,0);
   part(body,.04,.25,.209,helmet,s*.092,.234,0);
  }
  const hip=group(root,s*.085,.53,0),knee=group(hip,0,-.25,0);part(hip,.115,.24,.12,overalls,0,-.12,0);part(knee,.10,.23,.10,overalls,0,-.115,0);part(knee,.12,.075,.20,boots,0,-.245,.04);legs.push(hip);knees.push(knee);
  const arm=group(body,s*.19,.33,0),elbow=group(arm,0,-.16,0);part(arm,.09,.16,.105,color,0,-.08,0);part(elbow,.085,.15,.09,overalls,0,-.075,0);part(elbow,.09,.07,.095,skin,0,-.17,0);arms.push(arm);elbows.push(elbow);
 }
 return {root,body,legs,knees,arms,elbows};
}
type Route={a:T.Vector3;b:T.Vector3;speed:number;hold:number;phase:number};
function route(ax:number,ay:number,bx:number,by:number,speed:number,hold:number,phase:number):Route{return {a:floorPoint(ax,ay),b:floorPoint(bx,by),speed,hold,phase};}
function sample(r:Route,t:number){
 const s=transitSample(r.a.distanceTo(r.b),r.speed,r.hold,r.phase,t);
 const a=s.reverse?r.b:r.a,b=s.reverse?r.a:r.b;
 return {...s,a,b,heading:Math.atan2(b.x-a.x,b.z-a.z)};
}
function trolley(scene:T.Scene,service:boolean){
 const root=group(scene),amber=cloth(0xb89650),dark=cloth(0x28323c);
 part(root,1.05,.22,.66,dark,0,.23,0);part(root,.72,.43,.60,steel,0,.48,-.03);part(root,.78,.07,.65,amber,0,.73,-.03);
 part(root,.76,.045,.04,amber,0,.31,.35);part(root,.76,.045,.04,amber,0,.31,-.35);part(root,.055,.37,.05,dark,.36,.68,-.26);
 const beaconMat=new T.MeshBasicMaterial({color:0xffbc5e});part(root,.12,.12,.12,beaconMat,.36,.90,-.26);
 if(service){
  // A recessed battery pack, wheel guards and an inspection terminal on the shuttle.
  const enamel=cloth(0xdb9b3e),screen=new T.MeshBasicMaterial({color:0x98dae3});
  part(root,.58,.045,.52,dark,-.05,.78,-.03);
  for(const x of [-.21,-.05,.11])part(root,.11,.05,.43,steel,x,.82,-.03);
  for(const side of [-1,1]){
   part(root,.96,.075,.11,enamel,0,.33,side*.35);
   part(root,.68,.20,.05,dark,0,.51,side*.30);
   part(root,.42,.115,.05,steel,-.08,.51,side*.33);
   part(root,.075,.115,.05,helmet,.23,.51,side*.33);
  }
  part(root,.08,.4,.11,steel,-.39,.79,.04);
  part(root,.13,.23,.38,dark,-.39,1,.04);
  part(root,.02,.14,.28,screen,-.46,1,.04);
 }
 // The chassis runs along local X; axles run along Z, with rolling pivots.
 const wheels:T.Group[]=[];for(const x of [-.36,.36])for(const z of [-.34,.34]){const pivot=group(root,x,.15,z),w=new T.Mesh(wheelGeo,dark);w.rotation.x=Math.PI/2;w.castShadow=true;pivot.add(w);wheels.push(pivot);}
 const front=new T.MeshBasicMaterial({color:0xffe3ac}),rear=new T.MeshBasicMaterial({color:0xa94d35});
 for(const z of [-.20,.20]){part(root,.028,.075,.10,front,.534,.31,z);part(root,.028,.065,.08,rear,-.534,.31,z);}
 const beaconLight=new T.PointLight(0xffae55,.65,2.5,2);beaconLight.position.set(.36,1.03,-.26);root.add(beaconLight);
 return {root,beaconMat,wheels,beaconLight};
}
// Static flight-form escorts use the exact approved production paint.
// Register them on the existing painted floor, behind the hero and staff lanes.
// Keep the existing small supports; align the airframes and their real shadows to the plate.
export function buildParkedEscorts(scene:T.Scene,service=false){
 const escorts=createVanguardEscorts(false);
 for(const [i,plane] of escorts.entries()){
  const slot=escortParking[i],rig=plane.userData.flightRig as FlightRig;
  poseAircraft(plane,0,0,0,false);
  for(const plume of rig.plumes)plume.visible=false;
  // Grounded stance, no animated thrust or new shadow-map passes.
  const bay=group(scene);bay.name='parked-r7-'+slot.serial;if(service){
   const {x,z,yaw}=dryDock.parking[i];bay.position.set(x,0,z);bay.rotation.y=yaw;
  }else{bay.position.copy(floorPoint(slot.x,slot.y));bay.rotation.y=slot.yaw;}
  bay.add(plane);
  // Common physical proportions; perspective supplies the depth difference.
  plane.scale.setScalar(service ? .66 : parkedEscortScale);
  const hull=new T.Box3();
  plane.updateMatrixWorld(true);
  plane.traverseVisible(o=>{if(o instanceof T.Mesh)hull.union(new T.Box3().setFromObject(o));});
  plane.position.y=.28-hull.min.y;
  const strut=cloth(0x53606a),rubber=cloth(0x26303a);
  for(const [x,z] of [[-.86,-.65],[.86,-.65],[0,1.24]]){
   part(bay,.12,.35,.12,strut,x,.22,z);
   const wheel=new T.Mesh(wheelGeo,rubber);wheel.name='parking-wheel';wheel.rotation.z=Math.PI/2;wheel.position.set(x,.15,z);wheel.castShadow=true;bay.add(wheel);
  }
  bay.userData.serial=slot.serial;
  // Use the same directional shadow map and painted-floor receiver as Vanguard.
  // Only substantial opaque hull surfaces cast; tiny panel markings and FX do not.
  plane.traverse(o=>{if(o instanceof T.Mesh)o.castShadow=false;});
  const size=new T.Vector3(),scale=new T.Vector3();
  plane.traverseVisible(o=>{
   if(!(o instanceof T.Mesh))return;
   const materials=Array.isArray(o.material)?o.material:[o.material];
   if(!materials.some(m=>m instanceof T.MeshStandardMaterial&&!m.transparent))return;
   o.geometry.computeBoundingBox();
   if(!o.geometry.boundingBox)return;
   o.geometry.boundingBox.getSize(size).multiply(o.getWorldScale(scale));
   o.castShadow=Math.max(size.x,size.y,size.z)>.28;
  });
 }
 return escorts;
}
export function buildBay(service=false,closeup=false){
 const scene=new T.Scene();scene.add(new T.HemisphereLight(0xd8e0ed,0x6b606d,service ? .62 : 1.21));
 const key=new T.DirectionalLight(service?0xb4d9ff:0xffdfbe,service?2.81:2.23);key.position.set(-11,17,-8);key.castShadow=true;key.shadow.mapSize.set(1024,1024);Object.assign(key.shadow.camera,{left:-13,right:13,top:13,bottom:-13,near:.5,far:45});key.shadow.camera.updateProjectionMatrix();key.shadow.normalBias=.023;key.shadow.bias=-.00025;key.shadow.radius=2;scene.add(key,key.target);
 const bounce=new T.DirectionalLight(service?0xffd3a8:0xa4cfe3,service ? .62:.68);bounce.position.set(7,7,10);scene.add(bounce);
 // Local work lights lift the front armour while leaving the rear parking lane in shade.
 // No extra shadow maps: the established directional shadow remains authoritative.
 const lamps=service?[[-2.6,2.8,7.1,36,0xe0f2ff],[3.47,.32,3.25,13,0xffa259]]:[[.40,.48,3.7,13,0xffba78],[.65,.49,3.3,15,0xffba78]];
 for(const [x,z,height,power,color] of lamps){
  const lamp=new T.PointLight(color,power,10,2);
  if(service)lamp.position.set(x,height,z);
  else{lamp.position.copy(floorPoint(x,z));lamp.position.y=height;}
  scene.add(lamp);
 }
 // Invisible receiving plane leaves the real painted floor visible; all moving subjects share its depth.
 const shadow=new T.Mesh(new T.PlaneGeometry(60,60),new T.ShadowMaterial({opacity:service ? .47 : .32,color:service?0x0b1022:0x000000}));shadow.name='bay-receiver';shadow.rotation.x=-Math.PI/2;shadow.receiveShadow=true;scene.add(shadow);
 const conversion=service?dockVanguard(scene,closeup):undefined;
 const mech=conversion?.mech??createVanguardDisplayMech();scene.add(mech.root);poseVanguardMech(mech,0,0,1,null);mech.root.rotation.y=service ? .05:-.10;
 if(service)mech.root.scale.multiplyScalar(1.04);
 mech.root.updateMatrixWorld(true);
 const bounds=new T.Box3();for(const foot of mech.feet)bounds.union(new T.Box3().setFromObject(foot));
 if(Number.isFinite(bounds.min.y))mech.root.position.y=.015-bounds.min.y;
 const escorts=buildParkedEscorts(scene,service);
 const track=([ax,az,bx,bz,speed,hold,phase]:readonly number[],height=0):Route=>({
  a:new T.Vector3(ax,height,az),b:new T.Vector3(bx,height,bz),speed,hold,phase
 });
 // Register paths to clear painted floor lanes, not arbitrary world coordinates. Distinct duties, phases and speeds.
 const staff=[
  {model:worker(scene,vest,service),route:service?track(dryDock.crew[0]):route(.267,.540,.318,.591,.68,1.8,1.2)},
  {model:worker(scene,overalls,service),route:service?track(dryDock.crew[1]):route(.556,.511,.608,.548,.55,2.6,4.2)},
  {model:worker(scene,vest,service),route:service?track(dryDock.crew[2],2.18):route(.326,.607,.359,.631,.48,3.2,2.7)}
 ];
 const cart=trolley(scene,service),cartRoute=service?track(dryDock.shuttle):route(.544,.603,.631,.567,.82,3.6,0);
 if(service){
  cart.root.name='inspection-shuttle';
  staff.forEach(({model},i)=>{model.root.name='ground-crew-'+i;});
 }
 // A service shuttle reverses along its lane instead of rotating 180 degrees at a stop.
 cart.root.rotation.y=trolleyYaw(cartRoute.b.x-cartRoute.a.x,cartRoute.b.z-cartRoute.a.z);
 let previousTime=-1;
 function update(time:number,report=true){
  const dt=previousTime<0||time<previousTime?0:Math.min(.2,time-previousTime);previousTime=time;
  const cartSample=sample(cartRoute,time);
  cart.root.position.lerpVectors(cartSample.a,cartSample.b,cartSample.progress);
  for(const wheel of cart.wheels)wheel.rotation.z=-cartSample.distance/.15;
  let duty='transit';
  for(const [index,{model:m,route:r}] of staff.entries()){
   const p=sample(r,time);m.root.position.lerpVectors(p.a,p.b,p.progress);const target=index===1?cart.root.position:mech.root.position;
   const inspect=Math.atan2(target.x-m.root.position.x,target.z-m.root.position.z);
   const amp=p.velocity,phase=p.stride;
   // Ease between facing the equipment and the walking heading, using time-based smoothing.
   const turn=Math.atan2(Math.sin(p.heading-inspect),Math.cos(p.heading-inspect));
   const desired=inspect+turn*T.MathUtils.smoothstep(amp,0,.65);
   const delta=Math.atan2(Math.sin(desired-m.root.rotation.y),Math.cos(desired-m.root.rotation.y));
   m.root.rotation.y+=time===0?delta:delta*(1-Math.exp(-dt*9));
   m.body.position.y=.54+amp*.014*(1-Math.cos(2*phase));
   const wave=.5+.5*Math.sin(time*2.6+index*.8),cartCheck=index===1&&!cartSample.active;
   for(let i=0;i<2;i++){
    const q=phase+i*Math.PI,s=Math.sin(q),inspectArm=i===(cartCheck?0:1);
    const idleArm=inspectArm?(cartCheck?-.64-.28*wave:-.28-.21*wave):-.05;
    const idleElbow=inspectArm?(cartCheck?-.75:-.68-.13*wave):-.17;
    m.legs[i].rotation.x=amp*.38*s;m.knees[i].rotation.x=amp*.32*Math.max(0,-s);
    m.arms[i].rotation.x=T.MathUtils.lerp(idleArm,-.32*s,amp);
    m.elbows[i].rotation.x=T.MathUtils.lerp(idleElbow,-.10-.13*Math.max(0,s),amp);
   }
   if(amp<.08){if(cartCheck)duty='cart-check';else if(duty==='transit')duty='frame-check';}
  }
  scene.userData.crewDuty=duty;
  const beaconOn=time%1.4<.4;cart.beaconMat.color.setHex(beaconOn?0xffdf91:0xa46b29);cart.beaconLight.intensity=beaconOn?1.1:.12;
  if(!report)return '';
  return staff.map(s=>s.model.root.position.x.toFixed(3)+','+s.model.root.position.z.toFixed(3)).join(';');
 }
 update(0);return {scene,mech,escorts,update,conversion,boxGeo,serviceActors:[...staff.map(s=>s.model.root),cart.root]};
}
