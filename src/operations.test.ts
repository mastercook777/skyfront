import {describe,it,expect} from 'vitest';
import {advanceDock,inDock,stableDock,hqRepairZone,incomeFor,tickProduction,LOAD_SECONDS,balancedChoice,ROLE_WEIGHT} from './operations';
import {Army,deck} from './army';
import * as T from 'three';
describe('warfront operations',()=>{
 it('retains partial loading during short movement, resumes and completes',()=>{let s=advanceDock({progress:0,pause:0},LOAD_SECONDS/2,true,true);expect(s.progress).toBeCloseTo(.5);s=advanceDock(s,.4,true,false);expect(s.progress).toBeCloseTo(.5);s=advanceDock(s,LOAD_SECONDS/2,true,true);expect(s.progress).toBe(1);expect(s.pause).toBe(0);});
 it('decays after grace, resets outside eligible pad, and uses hysteresis',()=>{const p={x:0,z:0};expect(inDock(3.8,0,p)).toBe(false);expect(inDock(3.8,0,p,true)).toBe(true);expect(inDock(4.3,0,p,true)).toBe(false);expect(stableDock(6,.4)).toBe(true);expect(stableDock(9,.1)).toBe(false);expect(advanceDock({progress:.8,pause:.7},.2,true,false).progress).toBeLessThan(.8);expect(advanceDock({progress:.8,pause:0},.01,false,true).progress).toBe(0);});
 it('heals across the friendly HQ service area without a pad and mirrors sides',()=>{expect(hqRepairZone(-41,9)).toBe(true);expect(hqRepairZone(-50,-10)).toBe(true);expect(hqRepairZone(41,9,-1)).toBe(true);expect(hqRepairZone(41,9)).toBe(false);expect(hqRepairZone(-36,0)).toBe(false);});
 it('runs parallel paid jobs without completing queued jobs prematurely',()=>{const q=[{card:'inf',remaining:1},{card:'tank',remaining:2},{card:'art',remaining:3}];expect(tickProduction(q,1,2)).toEqual(['inf']);expect(q.map(j=>j.remaining)).toEqual([1,3]);expect(tickProduction(q,1,2)).toEqual(['tank']);expect(q[0].remaining).toBe(2);expect(incomeFor(0)).toBe(15);expect(incomeFor(3)).toBe(30);});
});

describe('automatic composition',()=>{
 it('prioritizes missing expensive roles rather than buying more cheap infantry',()=>{const counts={infantry:9,tank:0,artillery:3,aa:3,repair:2};expect(balancedChoice(deck,c=>counts[c.id])?.id).toBe('tank');});
 it('converges to relative enabled mix and excludes disabled roles',()=>{const counts={infantry:0,tank:0,artillery:0,aa:0,repair:0};for(let i=0;i<100;i++){const c=balancedChoice(deck,c=>counts[c.id])!;counts[c.id]++;}expect(counts).toEqual(ROLE_WEIGHT);const enabled=deck.filter(c=>c.id!=='infantry');expect(balancedChoice(enabled,()=>0)?.id).toBe('tank');});
 it('card toggles are independent of credits and stop both automatic paths without deleting stock',()=>{const a=new Army(new T.Scene(),new T.Group());a.credits=0;a.ready.push(deck[0]);a.toggleAuto(deck[0]);expect(a.auto.has('infantry')).toBe(false);expect(a.stock(deck[0])).toBe(1);a.toggleAuto(deck[0]);expect(a.auto.has('infantry')).toBe(true);});
});

describe('field airlift',()=>{it('recovers one living unit and preserves its identity and HP through drop without creating XP or extra units',()=>{const a=new Army(new T.Scene(),new T.Group());expect(a.spawnFormationUnit(deck[0],-30,0,0)).toBe(true);const u=a.units[0];u.hp=12;const total=a.total;expect(a.pickup(-30,0,false)).toBe(false);expect(a.pickup(-30,0,true)).toBe(true);expect(a.units.length).toBe(0);expect(a.cargo.length).toBe(1);expect(a.total).toBe(total);expect(a.pickup(-30,0,true)).toBe(false);expect(a.drop(-28,0,true,5,true)).toBe(true);expect(a.units[0]).toBe(u);expect(u.hp).toBe(12);expect(u.shield).toBe(0);expect(a.freshDeployed).toBe(0);expect(a.total).toBe(total);});});
