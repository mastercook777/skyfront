import {describe,it,expect} from 'vitest';
import {Hero,heroDeck,bastionHeroDeck} from './hero';
describe('Hero Deck',()=>{
 it('earns its first offer from time alone and applies a level after choosing',()=>{const h=new Hero(()=>0);for(let i=0;i<24;i++)h.update(1,0,0,[]);expect(h.offers).toHaveLength(0);h.update(1,0,0,[]);expect(h.xp).toBe(25);expect(h.offers).toHaveLength(3);h.choose(h.offers[0].id);expect(h.level).toBe(2);expect(h.next).toBe(85);});
 it('draws three different branches and removes selected card',()=>{const h=new Hero(()=>0);h.grantDebug();expect(h.offers.length).toBe(3);expect(new Set(h.offers.map(c=>c.branch)).size).toBe(3);const id=h.offers[0].id;expect(h.choose(id)?.id).toBe(id);h.grantDebug();expect(h.offers.some(c=>c.id===id)).toBe(false);});
 it('only grants first capture XP and caps action bonuses',()=>{const h=new Hero();h.update(1,100,100,['A']);expect(h.xp).toBe(23);h.update(1,100,100,['A']);expect(h.xp).toBe(24);});
 it('limits upgrades and resets state',()=>{const h=new Hero(()=>0);for(let i=0;i<5;i++){h.grantDebug();expect(h.choose(h.offers[0].id)).not.toBeNull();}expect(h.level).toBe(6);expect(h.next).toBeNull();h.reset();expect(h.level).toBe(1);expect(h.xp).toBe(0);});
 it('excludes extra active skills',()=>{const h=new Hero(()=>.99);h.grantDebug();const a=h.offers.find(c=>c.kind==='active')!;h.choose(a.id);h.grantDebug();expect(h.offers.every(c=>c.kind!=='active')).toBe(true);});
});

it('Vanguard has an independent baseline missile weapon and passive upgrades',()=>{const h=new Hero();expect(h.missileInterval).toBe(6);expect(h.missileProfile.targets).toBe(3);expect(h.missileProfile.perTarget).toBe(2);h.missileCooldown=6;h.update(1,0,0,[]);expect(h.missileCooldown).toBe(5);expect(h.cooldown).toBe(0);expect(h.active).toBeNull();});

it('missile rack and reload upgrades independently alter coverage and cadence',()=>{const h=new Hero();h.offers=[heroDeck.find(c=>c.id==='missiles')!];h.choose('missiles');expect(h.missileProfile).toEqual({targets:4,perTarget:3,damage:9});expect(h.missileInterval).toBe(6);h.offers=[heroDeck.find(c=>c.id==='missileCycle')!];h.choose('missileCycle');expect(h.missileInterval).toBe(4);expect(h.active).toBeNull();});

it('VF-02 playtest draws only compatible upgrades while leaving Vanguard unchanged',()=>{
 const h=new Hero(()=>0,bastionHeroDeck);
 for(let i=0;i<5;i++){h.grantDebug();expect(h.offers).toHaveLength(3);expect(h.offers.every(c=>!['twin','pierce','missiles','missileCycle'].includes(c.id))).toBe(true);expect(h.choose(h.offers[0].id)).not.toBeNull();}
 expect(new Hero(()=>0).missileInterval).toBe(6);
 const v=new Hero(()=>0);v.grantDebug();expect(v.offers[0].id).toBe('twin');
});

it('Bastion has a distinct 13-card pool with independent passive effects',()=>{
 const h=new Hero(()=>0,bastionHeroDeck);
 expect(bastionHeroDeck).toHaveLength(13);expect(heroDeck).toHaveLength(13);
 expect([h.bastionGatlingScale,h.bastionSpinup,h.bastionSalvoInterval,h.bastionAimScale]).toEqual([1,.16,12,.5]);
 for(const id of ['gatlingBoost','gatlingSpinup','salvoReload','salvoMobility'] as const){
  h.offers=[bastionHeroDeck.find(c=>c.id===id)!];expect(h.choose(id)?.id).toBe(id);expect(heroDeck.some(c=>String(c.id)===id)).toBe(false);
 }
 expect([h.bastionGatlingScale,h.bastionSpinup,h.bastionSalvoInterval,h.bastionAimScale]).toEqual([1.1,.08,10,.7]);
 expect(h.active).toBeNull();h.reset();expect(h.bastionSalvoInterval).toBe(12);
});
