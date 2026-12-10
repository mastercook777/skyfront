import {LIMIT_X,LIMIT_Z,HQ_X} from './map';
import {describe,it,expect} from 'vitest';
import {defaults,start,step,PILOT_TICK,PilotPresentation} from './sim';
describe('flight simulation',()=>{
 it('moves in the commanded direction',()=>{const p=start();for(let i=0;i<60;i++)step(p,{x:1,z:0},defaults,1/60);expect(p.x).toBeGreaterThan(-HQ_X+26);expect(p.z).toBe(0)});
 it('normalizes diagonal input',()=>{const p=start();for(let i=0;i<60;i++)step(p,{x:1,z:1},defaults,1/60);expect(Math.hypot(p.vx,p.vz)).toBeLessThanOrEqual(defaults.speed)});
 it('stops within the battlefield',()=>{const p=start();for(let i=0;i<1000;i++)step(p,{x:1,z:-1},defaults,1/60);expect(p.x).toBe(LIMIT_X);expect(p.z).toBe(-LIMIT_Z)});
 it('decelerates when released',()=>{const p=start();p.vx=18;for(let i=0;i<60;i++)step(p,{x:0,z:0},defaults,1/60);expect(Math.abs(p.vx)).toBeLessThan(.1)});
});
describe('fixed step presentation',()=>{
 it('has monotonic constant displacement at 59, 75, 90 and 120 Hz',()=>{for(const hz of [90,120,59,75]){const p=start(),present=new PilotPresentation(p);p.vx=18;present.reset(p);let acc=0,previous=p.x;for(let i=0;i<hz;i++){acc+=1/hz;while(acc+1e-10>=PILOT_TICK){present.beforeStep(p);step(p,{x:1,z:0},defaults,PILOT_TICK);acc=Math.max(0,acc-PILOT_TICK);}const x=present.sample(p,acc).x;if(i>2)expect(x-previous).toBeCloseTo(18/hz,5);expect(x).toBeGreaterThanOrEqual(previous-1e-9);previous=x;}}});
 it('does not extrapolate beyond the current state or blend across respawn',()=>{const p=start(),present=new PilotPresentation(p);p.x+=.3;expect(present.sample(p,PILOT_TICK/2).x).toBeCloseTo(p.x-.15);expect(present.sample(p,1).x).toBe(p.x);p.x=-41;present.reset(p);expect(present.sample(p,0).x).toBe(-41);});
 it('interpolates heading over the short arc',()=>{const p=start();p.heading=Math.PI-.01;const present=new PilotPresentation(p);p.heading=-Math.PI+.01;expect(Math.abs(present.sample(p,PILOT_TICK/2).heading)).toBeCloseTo(Math.PI);});
});
