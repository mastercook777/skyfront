import {describe,it,expect} from 'vitest';import {legPose,hipHeight,LEG_UPPER,LEG_LOWER,ANKLE_HEIGHT,STEP_RATE,STANCE_FRACTION} from './gait';
describe('upright mech gait',()=>{
 it('stands near full extension, not a permanent squat',()=>{for(const side of [-1,1]){const p=legPose(0,0,hipHeight(0,0),side);expect(p.knee).toBeLessThan(.45);expect(Math.abs(p.hip)).toBeLessThan(.3);}});
 it('maintains near-ground ankle position and finite angles at all speeds',()=>{for(const stride of [0,.25,.5,.75,1])for(let i=0;i<100;i++){const phase=i*.17,y=hipHeight(stride,phase),p=legPose(phase,stride,y,-1);expect(Number.isFinite(p.hip+p.knee+p.ankle)).toBe(true);const footY=y-LEG_UPPER*Math.cos(p.hip)-LEG_LOWER*Math.cos(p.hip+p.knee);expect(Math.abs(footY-ANKLE_HEIGHT-p.lift)).toBeLessThan(.04);}});
 it('alternates swing and support, with stride speed close to translation speed',()=>{const a=legPose(Math.PI*.8,1,hipHeight(1,0),-1),b=legPose(Math.PI*.8,1,hipHeight(1,0),1);expect(a.lift).toBe(0);expect(b.lift).toBeGreaterThan(0);expect(legPose(4,0,hipHeight(0,0),1).lift).toBe(0);expect(1.76*STEP_RATE/(Math.PI*2*STANCE_FRACTION)).toBeCloseTo(1,1);});
});
