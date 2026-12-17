import type {HeroFrame} from './hero';

// Product availability is separate from the set of implemented combat frames.
// Bastion's battle implementation is ready; pilot, comms and departure assets
// are not released yet. Never infer availability from a Hangar preview or Lab.
export const releasedBattleFrames:Readonly<Record<HeroFrame,boolean>>=Object.freeze({
 vanguard:true,
 bastion:false,
});

export function releasedBattleFrame(requested:unknown):HeroFrame{
 return requested==='bastion'&&releasedBattleFrames.bastion?'bastion':'vanguard';
}

export function productionBattleFrame(query:URLSearchParams):HeroFrame{
 // Existing Simulator lessons are authored for Vanguard.
 return query.get('sim')==='1'?'vanguard':releasedBattleFrame(query.get('frame'));
}
