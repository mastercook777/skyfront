// Production shares the R4.3 shell and action controller with the driving lab.
// The comparison hull and the common flight/footwork bindings live in vanguard-astra.
import * as T from 'three';
import {createVanguardAircraft,createVanguardBridge,vanguardVisual as astraVisual} from './vanguard-astra';
import {createR43} from './vanguard-lab/rig';
import {closedHand} from './vanguard-lab/arms';
import {createActionMotion} from './vanguard-lab/action';

export {createVanguardAircraft,createVanguardBridge,createVanguardEscorts,poseVanguardMech,vanguardLivery} from './vanguard-astra';

export function createVanguardMech(closeup=false){
 const mech=createR43(closeup);
 closedHand(mech.hands[0],-1)('empty');
 return mech;
}

export function createVanguardGroundMotion(){
 return createActionMotion('forward',1.25);
}

export const vanguardVisual={...astraVisual,create:createVanguardMech,createGroundMotion:createVanguardGroundMotion};

export function createVanguardDisplayMech(){
 const mech=createVanguardMech(),plane=createVanguardAircraft(false,true);
 // Pair the parked shoulders and nose in the same order as the live conversion.
 createVanguardBridge(plane,mech,new T.Group()).update(1);
 return mech;
}
