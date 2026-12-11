import {describe,it,expect} from 'vitest';
import {PRESETS,parseDeck,ids,deckWarnings,rivalDeck} from './decks';
import {unitCatalog} from './army';
describe('free army decks',()=>{
 it('accepts all 56 unique five-card combinations including no infantry or armor',()=>{let count=0;for(let mask=0;mask<256;mask++){const cards=unitCatalog.filter((_,i)=>mask&(1<<i));if(cards.length!==5)continue;expect(parseDeck(ids(cards))).toEqual(cards);count++;}expect(count).toBe(56);});
 it('rejects duplicates, unknown ids and wrong counts',()=>{expect(parseDeck(['infantry','tank','tank','aa','repair'])).toBeNull();expect(parseDeck(['infantry','tank','x','aa','repair'])).toBeNull();expect(parseDeck([])).toBeNull();expect(parseDeck(null)).toBeNull();});
 it('warns rather than blocks decks without capture or AA',()=>{expect(deckWarnings(unitCatalog.filter(c=>!['infantry','aa','rocket','heavyTank'].includes(c.id)))).toHaveLength(2);});
 it('varied AI uses a different valid preset, mirror preserves order, named preset is independent',()=>{for(const own of Object.values(PRESETS)){for(const roll of [0,.5,.999]){const enemy=rivalDeck(own,'varied',()=>roll);expect(parseDeck(ids(enemy))).toEqual(enemy);expect(ids(enemy).sort()).not.toEqual(ids(own).sort());}expect(rivalDeck(own,'mirror')).toEqual(own);expect(rivalDeck(own,'classic')).toEqual(PRESETS.classic);}});
});
