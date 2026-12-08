import {describe,it,expect} from 'vitest';
import {Hero} from './hero';
describe('Hero Deck',()=>{
 it('draws three different branches and removes selected card',()=>{const h=new Hero(()=>0);h.grantDebug();expect(h.offers.length).toBe(3);expect(new Set(h.offers.map(c=>c.branch)).size).toBe(3);const id=h.offers[0].id;expect(h.choose(id)?.id).toBe(id);h.grantDebug();expect(h.offers.some(c=>c.id===id)).toBe(false);});
 it('only grants first capture XP and caps action bonuses',()=>{const h=new Hero();h.update(1,100,100,['A']);expect(h.xp).toBe(23);h.update(1,100,100,['A']);expect(h.xp).toBe(24);});
 it('limits upgrades and resets state',()=>{const h=new Hero(()=>0);for(let i=0;i<5;i++){h.grantDebug();expect(h.choose(h.offers[0].id)).not.toBeNull();}expect(h.level).toBe(6);expect(h.next).toBeNull();h.reset();expect(h.level).toBe(1);expect(h.xp).toBe(0);});
 it('excludes extra active skills',()=>{const h=new Hero(()=>.99);h.grantDebug();const a=h.offers.find(c=>c.kind==='active')!;h.choose(a.id);h.grantDebug();expect(h.offers.every(c=>c.kind!=='active')).toBe(true);});
});
