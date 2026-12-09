import {describe,it,expect} from 'vitest';import {legPose,hipHeight,LEG_UPPER,LEG_LOWER,ANKLE_HEIGHT,gaitProfile,advanceGait,strideRatio} from './gait';
describe('distance driven mech gait',()=>{
 it('stands near full extension, not a permanent squat',()=>{for(const side of [-1,1]){const p=legPose(0,0,hipHeight(0,0),side);expect(p.knee).toBeLessThan(.45);expect(Math.abs(p.hip)).toBeLessThan(.3);}});
 it('keeps requested ankle positions reachable across gait speeds',()=>{for(const stride of [0,.1,.25,.5,.75,1])for(let i=0;i<100;i++){const phase=i*.17,y=hipHeight(stride,phase),p=legPose(phase,stride,y,-1);expect(Number.isFinite(p.hip+p.knee+p.ankle)).toBe(true);const footY=y-LEG_UPPER*Math.cos(p.hip)-LEG_LOWER*Math.cos(p.hip+p.knee);expect(Math.abs(footY-ANKLE_HEIGHT-p.lift)).toBeLessThan(.025);}});
 it('full speed takes longer strides and substantially fewer steps per second',()=>{const g=gaitProfile(1);expect(g.reach).toBeGreaterThan(1.2);expect(g.run).toBe(1);expect(8*g.stance/g.reach).toBeLessThan(3);expect(gaitProfile(.25).run).toBe(0);expect(strideRatio(8)).toBe(1);});
 it('matches support travel to real displacement and stops phase at obstacles',()=>{const g=gaitProfile(1),distance=1;expect(advanceGait(0,distance,1)/(Math.PI*g.stance)*g.reach).toBeCloseTo(distance);expect(advanceGait(2,0,1)).toBe(2);expect(advanceGait(2,1,0)).toBe(2);});
 it('has a visible swing and support at mid stride, neutral idle',()=>{const a=legPose(Math.PI*.4,1,hipHeight(1,Math.PI*.4),-1),b=legPose(Math.PI*.4,1,hipHeight(1,Math.PI*.4),1);expect(a.lift).toBe(0);expect(b.lift).toBeGreaterThan(0);expect(legPose(4,0,hipHeight(0,0),1).lift).toBe(0);});
});

it('uses longer legs without lowering the standing pose',()=>{expect(LEG_UPPER+LEG_LOWER).toBeGreaterThan(2.65);expect(hipHeight(0,0)).toBeGreaterThan(2.8);});

it('keeps the lower leg visibly longer without increasing total chassis height',()=>{expect(LEG_LOWER/LEG_UPPER).toBeGreaterThan(1.60);expect(LEG_UPPER+LEG_LOWER).toBeCloseTo(2.99);});

import {footContacts} from './gait';
it('emits alternating contact only for actual displacement and handles phase wrap',()=>{expect(footContacts(3,3.3,.15,.6)).toEqual([1]);expect(footContacts(6.1,.2,.15,.6)).toEqual([0]);expect(footContacts(1,1.3,0,.6)).toEqual([]);expect(footContacts(3,3.3,.15,0)).toEqual([]);expect(footContacts(1,1.2,.15,.6)).toEqual([]);});
