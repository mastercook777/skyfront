import * as T from 'three';
import {createVanguardAircraft,createVanguardBridge,createVanguardMech} from './vanguard-production';
import {poseAircraft,type FlightRig} from './vehicle';
import type {createBastion} from './bastion/rig';
import {installCradle,pocket} from './hangar-cradle';
import type {DockFrame} from './hangar-lift';

export const apronZ=8.7;
export const formDuration=4.25;
export function conversionPose(t:number){
 const lift=T.MathUtils.smootherstep(t,0,.52);
 const slide=T.MathUtils.smootherstep(t,.52,2.48);
 return {lift,slide,deploy:T.MathUtils.smootherstep(t,2.48,formDuration),z:slide*apronZ};
}
export function dockVanguard(scene:T.Scene,closeup=false){
 const mech=createVanguardMech(closeup),plane=createVanguardAircraft(false,true);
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

export function createTransfer(v:ReturnType<typeof dockVanguard>,liftBed:{sled:T.Group;follower:T.Group}){
 const {sled,follower}=liftBed;
 const cradle=installCradle(sled);
 const contact=sled.getObjectByName('contact') as T.Mesh<T.PlaneGeometry,T.MeshBasicMaterial>|undefined;
 let b:ReturnType<typeof createBastion>|undefined;
 const base=v.mech.root.position.y;
 let start:number|null=null,flight=false;
 let current=conversionPose(0);
 const pose=(frame:DockFrame,t:number,height=0,distance=0)=>{
  current=conversionPose(t);
  const {z,deploy,lift}=current;
  sled.position.set(0,pocket.stroke*lift+height,z);
  follower.position.y=pocket.stroke*(lift-1);
  if(contact)contact.material.opacity=1-T.MathUtils.smoothstep(deploy,0,.24);
  cradle.update(frame,deploy);
  const clearance=.52*Math.sin(deploy*Math.PI)**2;
  const y=sled.position.y+clearance;
  if(frame==='vanguard'){
   v.mech.root.position.set(0,base+y,z);
   v.plane.position.set(0,1.45+height+clearance,z+distance);v.plane.rotation.y=.05;
   v.pose(1-deploy);
  }else if(b){
   b.root.position.set(0,.015+y-1.84*deploy**3,z+distance);
   b.update(1-deploy);
   for(const plume of b.plumes)plume.visible=false;
  }
  return frame==='vanguard'?{root:v.plane,plumes:(v.plane.userData.flightRig as FlightRig).plumes}:b;
 };
 return {
  get pose(){return current;},
  get active(){return start!==null;},
  get flight(){return flight;},
  sample:pose,
  register(rig:ReturnType<typeof createBastion>){b=rig;},
  async wing(frame:DockFrame,scene:T.Scene){
   // Use the idle dock rig when present. Only Breakwater requests a wingman.
   if(frame==='bastion'){
    v.pose(0);
    v.plane.visible=false;
    return {root:v.plane,plumes:(v.plane.userData.flightRig as FlightRig).plumes};
   }
   const partner=b??(await import('./bastion/rig')).createBastion(false);
   partner.update(0);
   partner.root.visible=false;
   if(!partner.root.parent)scene.add(partner.root);
   return {root:partner.root,plumes:partner.plumes};
  },
  begin(time:number){if(start===null)start=time;},
  update(frame:DockFrame,time:number,immediate:boolean){
   if(start===null)return;
   const dt=immediate?formDuration:Math.min(time-start,formDuration);
   pose(frame,flight?formDuration-dt:dt);
   if(dt>=formDuration){flight=!flight;start=null;}
  },
  dispose:cradle.dispose
 };
}
