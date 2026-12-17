import type {BattleMechVisual} from './main';
import type {HeroFrame} from './hero';
import {createMech,poseMech} from './mech';
import {createBastion} from './bastion/rig';
import {RetreatController} from './astra/backstep';
import {vanguardVisual} from './vanguard-production';
import {productionBattleFrame} from './frame-release';

// The shipped battle mount and the comparison Lab use the same adapters.
// Construction remains lazy: an unreleased frame does not create a second rig.
const bastionVisual:BattleMechVisual={
 frame:'bastion',
 create:createMech,
 pose:poseMech,
 createRetreat:()=>new RetreatController(),
 createPlayable:()=>createBastion(typeof matchMedia==='undefined'||!matchMedia('(pointer:coarse)').matches),
};
const approvedVanguard:BattleMechVisual={...vanguardVisual,frame:'vanguard'};

export function battleVisualForFrame(frame:HeroFrame):BattleMechVisual{
 return frame==='bastion'?bastionVisual:approvedVanguard;
}

export function productionBattleVisual(query:URLSearchParams,departure?:HeroFrame):BattleMechVisual{
 // Only an actual in-memory deck handoff may opt into the unreleased adapter.
 if(departure==='bastion'&&query.get('deploy')==='hub'&&query.get('sim')!=='1')return bastionVisual;
 return battleVisualForFrame(productionBattleFrame(query));
}
