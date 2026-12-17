import {describe,it,expect} from 'vitest';
import {PRESETS,parseDeck,ids,deckWarnings,rivalDeck,readBattleSetup,saveBattleSetup,replaceDeckSlot,hubLaunchHref,parseHubLaunch,rematchHref,parseRematchLaunch} from './decks';
import {unitCatalog} from './army';
describe('free army decks',()=>{
 it('accepts all 56 unique five-card combinations including no infantry or armor',()=>{let count=0;for(let mask=0;mask<256;mask++){const cards=unitCatalog.filter((_,i)=>mask&(1<<i));if(cards.length!==5)continue;expect(parseDeck(ids(cards))).toEqual(cards);count++;}expect(count).toBe(56);});
 it('rejects duplicates, unknown ids and wrong counts',()=>{expect(parseDeck(['infantry','tank','tank','aa','repair'])).toBeNull();expect(parseDeck(['infantry','tank','x','aa','repair'])).toBeNull();expect(parseDeck([])).toBeNull();expect(parseDeck(null)).toBeNull();});
 it('warns rather than blocks decks without capture or AA',()=>{expect(deckWarnings(unitCatalog.filter(c=>!['infantry','aa','rocket','heavyTank'].includes(c.id)))).toHaveLength(2);});
 it('varied AI uses a different valid preset, mirror preserves order, named preset is independent',()=>{for(const own of Object.values(PRESETS)){for(const roll of [0,.5,.999]){const enemy=rivalDeck(own,'varied',()=>roll);expect(parseDeck(ids(enemy))).toEqual(enemy);expect(ids(enemy).sort()).not.toEqual(ids(own).sort());}expect(rivalDeck(own,'mirror')).toEqual(own);expect(rivalDeck(own,'classic')).toEqual(PRESETS.classic);}});
});

describe('Hub battle preparation',()=>{
 it('swaps a reserve into the selected slot without changing any other slot',()=>{
  const cards=PRESETS.heavy;const changed=replaceDeckSlot(cards,1,'tank')!;
  expect(ids(changed)).toEqual(['infantry','tank','helicopter','rocket','repair']);
  expect(parseDeck(ids(changed))).toEqual(changed);
  expect(replaceDeckSlot(cards,1,'infantry')).toBeNull();expect(replaceDeckSlot(cards,5,'tank')).toBeNull();
 });
 it('round trips a saved lineup and exact ordered launch snapshot, even without storage',()=>{
  const map=new Map<string,string>();const storage={getItem:(key:string)=>map.get(key)??null,setItem:(key:string,v:string)=>{map.set(key,v);}};
  const setup={cards:PRESETS.heavyMixed,opponent:'mirror' as const};expect(saveBattleSetup(setup,storage)).toBe(true);
  expect(readBattleSetup(storage)).toEqual(setup);
  expect(parseHubLaunch(new URL(hubLaunchHref(setup),'https://example.test/').searchParams)).toEqual(setup);
  expect(rivalDeck(setup.cards,setup.opponent)).toEqual(setup.cards);
  expect(parseHubLaunch(new URLSearchParams('deploy=hub&army=infantry,tank,tank,aa,repair&rival=mirror'))).toBeNull();
  expect(parseHubLaunch(new URLSearchParams('deploy=hub&army='+ids(setup.cards).join(',')+'&rival=invalid'))).toBeNull();
  expect(readBattleSetup({getItem(){throw Error('blocked');}}).cards).toEqual(PRESETS.heavy);
 });
});

import {productionBattleFrame,releasedBattleFrames} from './frame-release';
it('ships Bastion through Hub and direct launch without changing default or training',()=>{
 const setup={cards:PRESETS.heavyMixed,opponent:'mirror' as const};
 const requested=hubLaunchHref(setup,'bastion');
 expect(requested).not.toBe(hubLaunchHref(setup));
 const q=new URL(requested,'https://example.test/').searchParams;
 expect(q.get('frame')).toBe('bastion');
 expect(parseHubLaunch(q)).toEqual(setup);
 expect(releasedBattleFrames.bastion).toBe(true);
 for(const input of ['','frame=BASTION','model=bastion','frame=bastion&sim=1','frame=unknown']){
  expect(productionBattleFrame(new URLSearchParams(input))).toBe('vanguard');
 }
});

import {productionBattleVisual} from './battle-frames';
it('only accepts a VF-02 deck handoff for a real non-simulator Hub launch',()=>{
 const q=new URLSearchParams('deploy=hub&preview=bastion&frame=bastion');
 expect(productionBattleVisual(q).frame).toBe('bastion');
 expect(productionBattleVisual(new URLSearchParams('prepare=1&frame=bastion')).frame).toBe('bastion');
 expect(productionBattleVisual(q,'vanguard').frame).toBe('vanguard');
 expect(productionBattleVisual(q,'bastion').frame).toBe('bastion');
 expect(productionBattleVisual(new URLSearchParams('prepare=1'),'bastion').frame).toBe('vanguard');
 q.set('sim','1');
 expect(productionBattleVisual(q,'bastion').frame).toBe('vanguard');
});


it('rematches both committed lineups, frames and opponent preference without re-rolling varied AI',()=>{
 const snapshot={setup:{cards:PRESETS.heavyMixed,opponent:'varied' as const},frame:'bastion' as const,enemy:PRESETS.rocket,rivalFrame:'vanguard' as const};
 for(const destination of ['hub','battle'] as const){
  const url=new URL(rematchHref(snapshot,destination),'https://example.test/');
  expect(url.pathname).toBe(destination==='hub'?'/hangar.html':'/game.html');
  expect(parseRematchLaunch(url.searchParams)).toEqual(snapshot);
  expect(parseHubLaunch(url.searchParams)).toEqual(snapshot.setup);
  url.searchParams.set('enemyArmy','infantry,tank,tank,aa,repair');
  expect(parseRematchLaunch(url.searchParams)).toBeNull();
 }
 expect(parseRematchLaunch(new URL(hubLaunchHref(snapshot.setup),'https://example.test/').searchParams)).toBeNull();
});
