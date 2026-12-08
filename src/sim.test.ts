import {LIMIT_X,LIMIT_Z,HQ_X} from './map';
import {describe,it,expect} from 'vitest';
import {defaults,start,step} from './sim';
describe('flight simulation',()=>{
 it('moves in the commanded direction',()=>{const p=start();for(let i=0;i<60;i++)step(p,{x:1,z:0},defaults,1/60);expect(p.x).toBeGreaterThan(-HQ_X+26);expect(p.z).toBe(0)});
 it('normalizes diagonal input',()=>{const p=start();for(let i=0;i<60;i++)step(p,{x:1,z:1},defaults,1/60);expect(Math.hypot(p.vx,p.vz)).toBeLessThanOrEqual(defaults.speed)});
 it('stops within the battlefield',()=>{const p=start();for(let i=0;i<1000;i++)step(p,{x:1,z:-1},defaults,1/60);expect(p.x).toBe(LIMIT_X);expect(p.z).toBe(-LIMIT_Z)});
 it('decelerates when released',()=>{const p=start();p.vx=18;for(let i=0;i<60;i++)step(p,{x:0,z:0},defaults,1/60);expect(Math.abs(p.vx)).toBeLessThan(.1)});
});