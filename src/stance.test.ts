import {describe,it,expect} from 'vitest';
import {stancePose,armPose} from './stance';
describe('hero ready posture',()=>{
 it('opens both arms outward and spreads legs at rest without symmetric parade stance',()=>{const p=stancePose(0,0,0);const l=armPose(0,0,0,-1),r=armPose(0,0,0,1);expect(l.roll).toBeLessThan(-.15);expect(r.roll).toBeGreaterThan(.15);expect(p.legSpread).toBeGreaterThan(.1);expect(l.pitch).not.toBe(r.pitch);expect(p.chestPitch).toBeLessThan(0);});
 it('gives opposed weight transfer and counter-rotation',()=>{const a=stancePose(Math.PI/2,.7,.6),b=stancePose(Math.PI*1.5,.7,.6);expect(a.hipX*b.hipX).toBeLessThan(0);expect(a.hipRoll*a.chestRoll).toBeLessThan(0);expect(a.hipYaw*a.chestYaw).toBeLessThan(0);});
 it('blends continuously from idle and avoids excessive arm swing',()=>{for(const s of [0,.01,.1,.5,1])for(let i=0;i<40;i++){const a=armPose(i*.2,s,s,1);expect(Math.abs(a.pitch)).toBeLessThan(.65);expect(a.elbow).toBeLessThan(0);expect(Object.values(a).every(Number.isFinite)).toBe(true);}expect(armPose(1,0,0,1).pitch).toBeCloseTo(armPose(1,.001,0,1).pitch,3);});
});
