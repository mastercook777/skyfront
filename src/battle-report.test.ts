import {describe,it,expect} from 'vitest';
import {BattleReport,reportMarkup} from './battle-report';
import {deck} from './army';
describe('battle report',()=>{
 it('caps overkill, counts shields, separates air and hero kills, and mirrors teams',()=>{const r=new BattleReport();r.hit('blue','aa',8,-10,4,0,true);r.hit('blue','aa',0,-9,0,0,true);r.hit('orange','tank',5,0,0,0,false,false);expect(r.sides.blue.aa.damage).toBe(12);expect(r.sides.blue.aa.airDamage).toBe(12);expect(r.sides.blue.aa.kills).toBe(1);expect(r.sides.orange.tank.kills).toBe(0);expect(r.sides.orange.tank.damage).toBe(5);});
 it('keeps logistics distinct and snapshots immutable; resets all fields',()=>{const r=new BattleReport();r.add('blue','infantry','built');r.add('blue','infantry','freshDrop');r.add('blue','infantry','transfer',2);r.add('blue','infantry','support');r.ai.blue.crossLaneOrders=2;const snap=r.snapshot();r.reset();expect(snap.ai.blue.crossLaneOrders).toBe(2);expect(r.ai.blue.crossLaneOrders).toBe(0);expect(snap.sides.blue.infantry.transfer).toBe(2);expect(r.sides.blue.infantry.built).toBe(0);});
 it('samples at bounded cadence and always records final exact result',()=>{const r=new BattleReport();r.sample(0,800,800,['neutral','neutral','neutral']);for(let t=1;t<=31;t++)r.sample(t,800-t,800,['blue','neutral','orange']);r.sample(31.2,500,0,['blue','blue','orange'],true);expect(r.timeline.map(s=>s.t)).toEqual([0,15,30,31.2]);expect(r.timeline.at(-1)?.orange).toBe(0);expect(reportMarkup(r,deck,deck)).toContain('DROP F+T');expect(reportMarkup(r,deck,deck)).toContain('BATTLE FLOW');});
});
