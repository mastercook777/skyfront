// Shared flight, conversion and gait primitives. Keep the original Astra 07 shell for comparisons and archived cinematics.
import * as T from 'three';
import {createAircraft} from './vehicle';
import {createMech} from './mech';
import {TransformationRig} from './transformation';
import {refine} from './astra/refine';
import {poseStudy} from './astra/balance';
import {GroundMotion,type PelvisOffset} from './astra/ground-motion';
import {advanceRunPace} from './astra/run-pace';
import {RetreatController} from './astra/backstep';
import {flightStudy,matchShoulders,packNose} from './astra/flight-07';
import {createR7Wingman} from './astra/wingman';

export const vanguardLivery='a2-key';
export function createVanguardEscorts(near=false){return [createR7Wingman('02',near),createR7Wingman('03',near)] as const;}

export function createVanguardAircraft(enemy=false,near=false){if(enemy)return createAircraft(true);const plane=flightStudy(near,'edge-flow','key');plane.userData.vanguardLivery=vanguardLivery;return plane;}
export function createVanguardMech(near=false){const mech=refine(createMech(),near,true);mech.root.userData.vanguardModel='astra-07';mech.root.userData.vanguardLivery=vanguardLivery;return mech;}
export const poseVanguardMech=poseStudy;
// Per-battle controller: never share contact anchors or inertia between rigs/scenes.
export function createVanguardGroundMotion(offset?:PelvisOffset,saberRun=false){
 const motion=new GroundMotion(offset,saberRun);motion.variant='d4';
 return {pose:motion.pose,plant:motion.plant.bind(motion),advance:(phase:number,distance:number,stride:number)=>advanceRunPace(phase,distance,stride,'e3'),resetContact:()=>{motion.setBackstep(0);motion.resetContact()},setBackstep:(weight:number)=>motion.setBackstep(weight)};
}
export const vanguardVisual={create:()=>createVanguardMech(),pose:poseVanguardMech,createGroundMotion:createVanguardGroundMotion,createRetreat:()=>new RetreatController(),aircraft:()=>createVanguardAircraft(),matchForms:matchShoulders,packForm:packNose};
export function createVanguardBridge(plane:T.Group,mech:ReturnType<typeof createMech>,parent:T.Object3D){
 matchShoulders(plane,mech);
 const bridge=new TransformationRig(plane,mech,parent);
 packNose(bridge);return bridge;
}
export function createVanguardDisplayMech(near=false){
 const mech=createVanguardMech(near),plane=createVanguardAircraft(false,near);
 // The parked/display form uses the same paired shoulder and packed nose geometry.
 const staging=new T.Group();
 const bridge=createVanguardBridge(plane,mech,staging);
 bridge.update(1);
 return mech;
}
