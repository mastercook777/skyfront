import * as T from 'three';
import {createMech,poseMech} from './mech';
// Reference plate and camera share one registration. Never stretch the painting to fit a phone.
export const PLATE_ASPECT=1672/941;
export const BAY_PITCH=45;
const REF_FOV=35,AZIMUTH=-32*Math.PI/180,RANGE=21.2;
const ANCHOR_X=.426,ANCHOR_Y=.473;
export function bayCamera(aspect=PLATE_ASPECT){
 const camera=new T.PerspectiveCamera(REF_FOV,aspect,.1,100);
 camera.position.set(Math.sin(AZIMUTH)*RANGE,2.65+RANGE,Math.cos(AZIMUTH)*RANGE);
 camera.lookAt(0,2.65,0);
 // Cover-crop is equivalent to scaling the reference projection by max(width ratio,height ratio).
 const sx=Math.max(1,PLATE_ASPECT/aspect),sy=Math.max(1,aspect/PLATE_ASPECT);
 camera.fov=T.MathUtils.radToDeg(2*Math.atan(Math.tan(T.MathUtils.degToRad(REF_FOV/2))/sy));
 camera.updateProjectionMatrix();
 const m=camera.projectionMatrix.elements;
 m[8]=(1-2*ANCHOR_X)*sx;m[9]=(2*ANCHOR_Y-1)*sy;
 camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
 camera.updateMatrixWorld(true);return camera;
}
const ref=bayCamera(),ray=new T.Raycaster(),ground=new T.Plane(new T.Vector3(0,1,0),0);
function floorPoint(x:number,y:number){ray.setFromCamera(new T.Vector2(x*2-1,1-y*2),ref);const p=new T.Vector3();if(!ray.ray.intersectPlane(ground,p))throw Error('Invalid painted floor registration');return p;}
const cloth=(color:number)=>new T.MeshStandardMaterial({color,roughness:.92,metalness:0});
const overalls=cloth(0x394d5f),vest=cloth(0xd6a64b),helmet=cloth(0xe2d7a9),boots=cloth(0x26303a),skin=cloth(0xc3a184),steel=cloth(0x617783);
const wheelGeo=new T.CylinderGeometry(.15,.15,.10,10),boxGeo=new T.BoxGeometry(1,1,1);
function part(parent:T.Object3D,w:number,h:number,d:number,m:T.Material,x=0,y=0,z=0){const o=new T.Mesh(boxGeo,m);o.scale.set(w,h,d);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;parent.add(o);return o;}
function group(parent:T.Object3D,x=0,y=0,z=0){const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;}
function worker(scene:T.Scene,color:T.Material){
 const root=group(scene),body=group(root,0,.54,0),legs:T.Group[]=[],knees:T.Group[]=[],arms:T.Group[]=[],elbows:T.Group[]=[];
 part(body,.30,.32,.19,color,0,.21,0);part(body,.30,.055,.20,vest,0,.13,.006);part(body,.23,.10,.16,overalls,0,.03,0);
 const head=new T.Mesh(new T.SphereGeometry(.116,10,7),skin);head.position.set(0,.48,0);body.add(head);head.castShadow=true;
 const cap=new T.Mesh(new T.SphereGeometry(.132,10,7,0,Math.PI*2,0,Math.PI*.58),helmet);cap.position.set(0,.50,0);body.add(cap);cap.castShadow=true;part(body,.25,.035,.28,helmet,0,.50,.035);
 for(const s of [-1,1]){
  const hip=group(root,s*.085,.53,0),knee=group(hip,0,-.25,0);part(hip,.115,.24,.12,overalls,0,-.12,0);part(knee,.10,.23,.10,overalls,0,-.115,0);part(knee,.12,.075,.20,boots,0,-.245,.04);legs.push(hip);knees.push(knee);
  const arm=group(body,s*.19,.33,0),elbow=group(arm,0,-.16,0);part(arm,.09,.16,.105,color,0,-.08,0);part(elbow,.085,.15,.09,overalls,0,-.075,0);part(elbow,.09,.07,.095,skin,0,-.17,0);arms.push(arm);elbows.push(elbow);
 }
 return {root,body,legs,knees,arms,elbows};
}
type Route={a:T.Vector3;b:T.Vector3;speed:number;hold:number;phase:number};
function route(ax:number,ay:number,bx:number,by:number,speed:number,hold:number,phase:number):Route{return {a:floorPoint(ax,ay),b:floorPoint(bx,by),speed,hold,phase};}
function sample(r:Route,t:number){
 const length=r.a.distanceTo(r.b),walk=length/r.speed,period=2*(walk+r.hold),q=((t+r.phase)%period+period)%period;
 const reverse=q>=walk+r.hold,u=reverse?q-walk-r.hold:q,active=u<walk,progress=Math.min(1,u/walk);
 const a=reverse?r.b:r.a,b=reverse?r.a:r.b;
 return {a,b,active,progress,heading:Math.atan2(b.x-a.x,b.z-a.z),stride:progress*length/.64*Math.PI*2};
}
function trolley(scene:T.Scene){
 const root=group(scene),amber=cloth(0xb89650),dark=cloth(0x28323c);
 part(root,1.05,.22,.66,dark,0,.23,0);part(root,.72,.43,.60,steel,0,.48,-.03);part(root,.78,.07,.65,amber,0,.73,-.03);
 part(root,.76,.045,.04,amber,0,.31,.35);part(root,.76,.045,.04,amber,0,.31,-.35);part(root,.055,.37,.05,dark,.36,.68,-.26);
 const beaconMat=new T.MeshBasicMaterial({color:0xffbc5e});part(root,.12,.12,.12,beaconMat,.36,.90,-.26);
 const wheels:T.Mesh[]=[];for(const x of [-.46,.46])for(const z of [-.22,.22]){const pivot=group(root,x,.15,z),w=new T.Mesh(wheelGeo,dark);w.rotation.z=Math.PI/2;w.castShadow=true;pivot.add(w);wheels.push(w);}
 const beaconLight=new T.PointLight(0xffae55,.65,2.5,2);beaconLight.position.set(.36,1.03,-.26);root.add(beaconLight);
 return {root,beaconMat,wheels,beaconLight};
}
export function buildBay(){
 const scene=new T.Scene();scene.add(new T.HemisphereLight(0xd8e0ed,0x6b606d,1.21));
 const key=new T.DirectionalLight(0xffdfbe,2.23);key.position.set(-11,17,-8);key.castShadow=true;key.shadow.mapSize.set(1024,1024);Object.assign(key.shadow.camera,{left:-13,right:13,top:13,bottom:-13,near:.5,far:45});key.shadow.camera.updateProjectionMatrix();key.shadow.normalBias=.023;key.shadow.bias=-.00025;key.shadow.radius=2;scene.add(key,key.target);
 const bounce=new T.DirectionalLight(0xa4cfe3,.68);bounce.position.set(7,7,10);scene.add(bounce);
 // Actual local warm service lamps affect the live StandardMaterial models, not baked stickers.
 // No extra shadow maps: the established directional shadow remains authoritative.
 for(const [x,y,height,power] of [[.40,.48,3.7,13],[.65,.49,3.3,15]]){
  const lamp=new T.PointLight(0xffba78,power,10,2);lamp.position.copy(floorPoint(x,y));lamp.position.y=height;scene.add(lamp);
 }
 // Invisible receiving plane leaves the real painted floor visible; all moving subjects share its depth.
 const shadow=new T.Mesh(new T.PlaneGeometry(60,60),new T.ShadowMaterial({opacity:.32}));shadow.rotation.x=-Math.PI/2;shadow.receiveShadow=true;scene.add(shadow);
 const mech=createMech();scene.add(mech.root);poseMech(mech,0,0,1,null);mech.root.rotation.y=-.10;mech.root.updateMatrixWorld(true);
 const bounds=new T.Box3();for(const foot of mech.feet)bounds.union(new T.Box3().setFromObject(foot));
 if(Number.isFinite(bounds.min.y))mech.root.position.y=.015-bounds.min.y;
 // Register paths to clear painted floor lanes, not arbitrary world coordinates. Distinct duties, phases and speeds.
 const staff=[
  {model:worker(scene,vest),route:route(.267,.540,.318,.591,.68,1.8,1.2)},
  {model:worker(scene,overalls),route:route(.556,.511,.608,.548,.55,2.6,4.2)},
  {model:worker(scene,vest),route:route(.326,.607,.359,.631,.48,3.2,2.7)}
 ];
 const cart=trolley(scene),cartRoute=route(.544,.603,.631,.567,.82,3.6,0);
 function update(time:number){
  // The trolley eases into its stops; nearby crew use those stops to inspect and signal.
  const cartSample=sample(cartRoute,time),travel=T.MathUtils.smoothstep(cartSample.progress,0,1);
  cart.root.position.lerpVectors(cartSample.a,cartSample.b,travel);cart.root.rotation.y=cartSample.heading;
  let duty='transit';
  for(const [index,{model:m,route:r}] of staff.entries()){
   const p=sample(r,time);m.root.position.lerpVectors(p.a,p.b,p.progress);const target=index===1?cart.root.position:mech.root.position;
   const inspect=Math.atan2(target.x-m.root.position.x,target.z-m.root.position.z);
   const desired=p.active?p.heading:inspect;
   const delta=Math.atan2(Math.sin(desired-m.root.rotation.y),Math.cos(desired-m.root.rotation.y));
   m.root.rotation.y+=time===0?delta:delta*.19;
   const phase=p.stride,amp=p.active?1:0;
   m.body.position.y=.54+amp*.018*(1-Math.cos(2*phase));
   for(let i=0;i<2;i++){const q=phase+i*Math.PI,s=Math.sin(q);m.legs[i].rotation.x=amp*.42*s;m.knees[i].rotation.x=amp*.34*Math.max(0,-s);m.arms[i].rotation.x=-amp*.35*s;m.elbows[i].rotation.x=p.active?-.10-.13*Math.max(0,s):-.20-.17*(1+Math.sin(time*1.9+i*.4));}
   if(!p.active){
    const wave=.5+.5*Math.sin(time*2.6+index*.8);
    if(index===1&&!cartSample.active){m.arms[0].rotation.x=-.64-.28*wave;m.elbows[0].rotation.x=-.75;duty='cart-check';}
    else{m.arms[1].rotation.x=-.28-.21*wave;m.elbows[1].rotation.x=-.68-.13*wave;if(duty==='transit')duty='frame-check';}
   }
  }
  scene.userData.crewDuty=duty;
  const beaconOn=time%1.4<.4;cart.beaconMat.color.setHex(beaconOn?0xffdf91:0xa46b29);cart.beaconLight.intensity=beaconOn?1.1:.12;
  return staff.map(s=>s.model.root.position.x.toFixed(3)+','+s.model.root.position.z.toFixed(3)).join(';');
 }
 update(0);return {scene,mech,update};
}
