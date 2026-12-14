// Shared approved Vanguard 07 bindings. Legacy factories stay available for the rival and Lab comparisons.
import * as T from 'three';
import {createAircraft} from './vehicle';
import {createMech} from './mech';
import {TransformationRig} from './transformation';
import {refine} from './astra/refine';
import {poseStudy} from './astra/balance';
import {flightStudy,matchShoulders,packNose} from './astra/flight-07';

export function createVanguardAircraft(enemy=false,near=false){return enemy?createAircraft(true):flightStudy(near);}
export function createVanguardMech(near=false){const mech=refine(createMech(),near);mech.root.userData.vanguardModel='astra-07';return mech;}
export const poseVanguardMech=poseStudy;
export const vanguardVisual={create:()=>createVanguardMech(),pose:poseVanguardMech,aircraft:()=>createVanguardAircraft(),matchForms:matchShoulders,packForm:packNose};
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
