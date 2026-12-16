import * as T from 'three';
import {createVanguardAircraft,createVanguardBridge,createVanguardMech} from './vanguard-production';
import {poseAircraft,type FlightRig} from './vehicle';
import type {createBastion} from './bastion/rig';
import type {DockFrame} from './hangar-lift';

export const apronZ=8.7;
export const formDuration=4.25;
export function conversionPose(t:number){
 const slide=T.MathUtils.smootherstep(t,0,2.4);
 return {slide,deploy:T.MathUtils.smootherstep(t,2.3,formDuration),z:slide*apronZ};
}
export function dockVanguard(scene:T.Scene){
 const mech=createVanguardMech(),plane=createVanguardAircraft(false,true);
 const bridge=createVanguardBridge(plane,mech,scene);
 scene.add(plane);
 poseAircraft(plane,0,0,0,false);
 const rig=plane.userData.flightRig as FlightRig;
 const pose=(form:number)=>{
  bridge.update(form);
  for(const plume of rig.plumes)plume.visible=false;
 };
 pose(1);
 return {mech,plane,pose,bridge};
}

export function createTransfer(scene:T.Scene,v:ReturnType<typeof dockVanguard>){
 // A low shuttle rides the existing rails. It stops clear of the crew aisle
 // before the real transformation rigs are allowed to spread the wings.
 const carrier=new T.Group();scene.add(carrier);
 const geo=new T.BoxGeometry(),steel=new T.MeshStandardMaterial({color:0x344359}),
 amber=new T.MeshStandardMaterial({color:0xd6913c}),dark=new T.MeshStandardMaterial({color:0x182334});
 function part(x:number,y:number,z:number,w:number,h:number,d:number,mat:T.Material){
  const m=new T.Mesh(geo,mat);m.position.set(x,y,z);m.scale.set(w,h,d);m.receiveShadow=m.castShadow=true;carrier.add(m);return m;
 }
 const pins:T.Mesh[]=[];
 for(const s of [-1,1]){
  part(1.77*s,.16,0,.48,.32,3.2,dark);
  part(1.77*s,.34,0,.51,.08,3.3,steel);
  for(const z of [-1.37,1.37])part(1.77*s,.4,z,.53,.068,.28,amber);
  part(s*1.01,.31,.05,1.21,.14,2.45,steel);
  part(0,.18,s*.78,3.54,.22,.32,dark);
  pins.push(part(s*.73,.4,-.54,.32,1,.32,amber));
 }
 part(0,.23,.99,.52,.25,.93,steel);
 pins.push(part(0,.4,1.21,.23,1,.22,steel));
 const caps=pins.map(pin=>part(pin.position.x,0,pin.position.z,.38,.1,.36,amber));
 const contact=scene.getObjectByName('contact') as T.Mesh<T.PlaneGeometry,T.MeshBasicMaterial>|undefined;
 carrier.visible=false;
 let b:ReturnType<typeof createBastion>|undefined;
 const base=v.mech.root.position.y;
 let start:number|null=null,flight=false;
 let current=conversionPose(0);
 const pose=(frame:DockFrame,t:number)=>{
  current=conversionPose(t);
  const {z,deploy}=current;
  const lift=T.MathUtils.smootherstep(t,0,.34);
  carrier.visible=lift>0;carrier.position.set(0,(lift-1)*.46,z);
  if(contact)contact.material.opacity=1-lift;
  for(const [i,pin] of pins.entries()){
   // Deck-to-belly heights at the three support points of each posed hull.
   const stop=frame==='bastion'?1.56:[.89,.94,1.21][i];
   pin.scale.y=.01+deploy*(stop-.33);pin.position.y=.25+pin.scale.y/2;
   caps[i].position.y=.285+pin.scale.y;
  }
  const clearance=.52*Math.sin(deploy*Math.PI)**2;
  const y=.38*lift+clearance;
  if(frame==='vanguard'){
   v.mech.root.position.set(0,base+y,z);
   v.plane.position.set(0,1.45+clearance,z);v.plane.rotation.y=.05;
   v.pose(1-deploy);
  }else if(b){
   b.root.position.set(0,.015+y-1.84*deploy**3,z);
   b.update(1-deploy);
   for(const plume of b.plumes)plume.visible=false;
  }
 };
 return {
  get pose(){return current;},
  get active(){return start!==null;},
  get flight(){return flight;},
  register(rig:ReturnType<typeof createBastion>){b=rig;},
  begin(time:number){if(start===null)start=time;},
  update(frame:DockFrame,time:number,immediate:boolean){
   if(start===null)return;
   const dt=immediate?formDuration:Math.min(time-start,formDuration);
   pose(frame,flight?formDuration-dt:dt);
   if(dt>=formDuration){flight=!flight;start=null;}
  },
  dispose(){carrier.removeFromParent();geo.dispose();steel.dispose();amber.dispose();dark.dispose();}
 };
}
