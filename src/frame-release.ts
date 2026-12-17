import type {HeroFrame} from './hero';

// Product availability is separate from the set of implemented combat frames.
// Keep historical models and simulator lessons independent of the roster.
export const releasedBattleFrames:Readonly<Record<HeroFrame,boolean>>=Object.freeze({
 vanguard:true,
 bastion:true,
});

export function releasedBattleFrame(requested:unknown):HeroFrame{
 return requested==='bastion'&&releasedBattleFrames.bastion?'bastion':'vanguard';
}

export function productionBattleFrame(query:URLSearchParams):HeroFrame{
 // Existing Simulator lessons are authored for Vanguard.
 return query.get('sim')==='1'?'vanguard':releasedBattleFrame(query.get('frame'));
}
