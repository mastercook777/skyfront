import {describe,it,expect} from 'vitest';
import {advanceDock,inDock,stableDock,hqRepairZone,incomeFor,tickProduction,LOAD_SECONDS,balancedChoice,ROLE_WEIGHT} from './operations';
import {Army,deck} from './army';
import {Rival} from './rival';
import {Combat} from './combat';
import {Territory} from './territory';
import * as T from 'three';
describe('warfront operations',()=>{
 it('retains partial loading during short movement, resumes and completes',()=>{let s=advanceDock({progress:0,pause:0},LOAD_SECONDS/2,true,true);expect(s.progress).toBeCloseTo(.5);s=advanceDock(s,.4,true,false);expect(s.progress).toBeCloseTo(.5);s=advanceDock(s,LOAD_SECONDS/2,true,true);expect(s.progress).toBe(1);expect(s.pause).toBe(0);});
 it('decays after grace, resets outside eligible pad, and uses hysteresis',()=>{const p={x:0,z:0};expect(inDock(3.8,0,p)).toBe(false);expect(inDock(3.8,0,p,true)).toBe(true);expect(inDock(4.3,0,p,true)).toBe(false);expect(stableDock(6,.4)).toBe(true);expect(stableDock(9,.1)).toBe(false);expect(advanceDock({progress:.8,pause:.7},.2,true,false).progress).toBeLessThan(.8);expect(advanceDock({progress:.8,pause:0},.01,false,true).progress).toBe(0);});
 it('heals across the friendly HQ service area without a pad and mirrors sides',()=>{expect(hqRepairZone(-41,9)).toBe(true);expect(hqRepairZone(-50,-10)).toBe(true);expect(hqRepairZone(41,9,-1)).toBe(true);expect(hqRepairZone(41,9)).toBe(false);expect(hqRepairZone(-36,0)).toBe(false);});
 it('runs parallel paid jobs without completing queued jobs prematurely',()=>{const q=[{card:'inf',remaining:1},{card:'tank',remaining:2},{card:'art',remaining:3}];expect(tickProduction(q,1,2)).toEqual(['inf']);expect(q.map(j=>j.remaining)).toEqual([1,3]);expect(tickProduction(q,1,2)).toEqual(['tank']);expect(q[0].remaining).toBe(2);expect(incomeFor(0)).toBe(15);expect([0,1,2,3].map(incomeFor)).toEqual([15,18,20,21]);});
});

describe('automatic composition',()=>{
 it('prioritizes missing expensive roles rather than buying more cheap infantry',()=>{const counts={infantry:9,tank:0,artillery:3,aa:3,repair:2};expect(balancedChoice(deck,c=>counts[c.id])?.id).toBe('tank');});
 it('converges to relative enabled mix and excludes disabled roles',()=>{const counts={infantry:0,tank:0,artillery:0,aa:0,repair:0};for(let i=0;i<100;i++){const c=balancedChoice(deck,c=>counts[c.id])!;counts[c.id]++;}expect(counts).toEqual(ROLE_WEIGHT);const enabled=deck.filter(c=>c.id!=='infantry');expect(balancedChoice(enabled,()=>0)?.id).toBe('tank');});
 it('card toggles are independent of credits and stop both automatic paths without deleting stock',()=>{const a=new Army(new T.Scene(),new T.Group());a.credits=0;a.ready.push(deck[0]);a.toggleAuto(deck[0]);expect(a.auto.has('infantry')).toBe(false);expect(a.stock(deck[0])).toBe(1);a.toggleAuto(deck[0]);expect(a.auto.has('infantry')).toBe(true);});
});

describe('field airlift',()=>{it('recovers one living unit and preserves its identity and HP through drop without creating XP or extra units',()=>{const a=new Army(new T.Scene(),new T.Group());expect(a.spawnFormationUnit(deck[0],-30,0,0)).toBe(true);const u=a.units[0];u.hp=12;const total=a.total;expect(a.pickup(-30,0,false)).toBe(false);expect(a.pickup(-30,0,true)).toBe(true);expect(a.units.length).toBe(0);expect(a.cargo.length).toBe(1);expect(a.total).toBe(total);expect(a.pickup(-30,0,true)).toBe(false);expect(a.drop(-28,0,true,5,true)).toBe(true);expect(a.units[0]).toBe(u);expect(u.hp).toBe(12);expect(u.shield).toBe(0);expect(a.freshDeployed).toBe(0);expect(a.total).toBe(total);});});

describe('automatic reinforcement integration',()=>{
 it('dispatches the first paid infantry without waiting for a duplicate, for both teams',()=>{const scene=new T.Scene(),a=new Army(scene,new T.Group()),c=new Combat(scene),r=new Rival(scene),t=new Territory(scene);expect(a.reserve).toBe(false);for(let i=0;i<23;i++){a.update(.1,-41,0,true,c,t);r['produce'](.1,t,c,i*.1,a.units);}expect(a.autoDeployed).toBe(1);expect(r.autoDeployed).toBe(1);expect(a.units[0].card.id).toBe('infantry');expect(c.enemies[0].card.id).toBe('infantry');expect(a.credits).toBeCloseTo(r.credits);});
 it('optional hold retains first stock but turning it off releases it without a new purchase',()=>{const scene=new T.Scene(),a=new Army(scene,new T.Group()),c=new Combat(scene),t=new Territory(scene);a.auto=new Set(['infantry']);a.reserve=true;a.credits=0;a.income=0;a.ready.push(deck[0]);a.update(2,-41,0,true,c,t);expect(a.autoDeployed).toBe(0);expect(a.stock(deck[0])).toBe(1);a.reserve=false;a.update(.1,-41,0,true,c,t);expect(a.autoDeployed).toBe(1);expect(a.stock(deck[0])).toBe(0);expect(a.credits).toBe(0);a.reset();expect(a.reserve).toBe(false);});
 it('keeps paid output and stock accounting symmetric through the opening with no airlift',()=>{const scene=new T.Scene(),a=new Army(scene,new T.Group()),c=new Combat(scene),r=new Rival(scene),t=new Territory(scene);for(let i=0;i<100;i++){a.update(.1,-41,0,true,c,t);r['produce'](.1,t,c,i*.1,a.units);}expect(a.autoDeployed).toBeGreaterThan(2);expect(a.autoDeployed).toBe(r.autoDeployed);expect(a.credits).toBeCloseTo(r.credits);expect(a.ready.length).toBe(r.ready.length);expect(a.queue.map(j=>j.card.id)).toEqual(r.queue.map(j=>j.card.id));expect(a.total).toBe(c.enemies.length+r.ready.length+r.queue.length+r.cargo.length);});
});

it('credits retain a base floor and outpost income has diminishing returns',()=>{expect(incomeFor(-1)).toBe(15);expect(incomeFor(4)).toBe(21);expect(incomeFor(2)-incomeFor(1)).toBe(2);expect(incomeFor(3)/incomeFor(0)).toBe(1.4);});
it('counts every destroyed blue ground troop once for rival team XP',()=>{const scene=new T.Scene(),a=new Army(scene,new T.Group()),c=new Combat(scene),r=new Rival(scene),t=new Territory(scene);c.rival=r;a.spawnFormationUnit(deck[0],-30,0,0);a.units[0].hp=0;a.update(.1,-41,0,true,c,t);expect(r.kills).toBe(1);a.update(.1,-41,0,true,c,t);expect(r.kills).toBe(1);});
