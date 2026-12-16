import {expect,it} from 'vitest';
import {gaze,reflectionPose} from './visor';
import {salvoLockEnd,salvoCue,SALVO_FIRE} from '../sortie-salvo';

it('glances once then holds, including on a return seek',()=>{
 expect(gaze(27.90)).toBe(0);
 expect(gaze(28.033)).toBeCloseTo(1.09);
 expect(gaze(28.15)).toBeCloseTo(1);
 expect(gaze(SALVO_FIRE)).toBeCloseTo(1);
 expect(gaze(27.90)).toBe(0);
});

it('turns the four diamonds into squares one by one inside the visor exposure',()=>{
 for(let i=0;i<4;i++){
  const t=salvoLockEnd(i);
  expect(salvoCue(t).locked).toBe(i+1);
  expect(reflectionPose(-.01).angle).toBeCloseTo(Math.PI/4);
  expect(reflectionPose(.075).angle).toBeCloseTo(Math.PI/8);
  expect(reflectionPose(.15).angle).toBe(0);
  expect(reflectionPose(.15).pulse).toBeGreaterThan(.99);
  expect(reflectionPose(SALVO_FIRE-t).pulse).toBe(0);
  expect(t+.15).toBeLessThan(i<3?salvoLockEnd(i+1):SALVO_FIRE);
 }
});
