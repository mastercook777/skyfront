import {describe,it,expect} from 'vitest';
import {roll,outside,RUN} from './catapult';
import {LAUNCH_END,layeredLaunchPose,sortieShot,VOCAL_ENTRY} from '../sortie-timeline';

describe('Director cut catapult',()=>{
 it('keeps the pickup and vocal on the published audio clock',()=>{
  const start=sortieShot(12.67612);
  expect(start.shot.id).toBe('launch');
  expect(start.shot.at+RUN).toBeCloseTo(13.838,6);
  expect(roll(.14).travel).toBe(0);
  expect(roll(.14).thrust).toBeGreaterThan(roll(0).thrust);
  expect(roll(RUN).travel).toBeCloseTo(1);
 });
 it('accelerates toward the door, contacts the runway until rotation, and clears the aperture',()=>{
  let prev=roll(0),speed=0;
  for(let i=1;i<=120;i++){
   const a=roll(RUN*i/120);
   expect(a.travel-prev.travel).toBeGreaterThanOrEqual(speed-1e-8);
   expect(a.width).toBeLessThanOrEqual(prev.width);
   expect((a.floor-350)/a.width).toBeCloseTo(154/766);
   if(i<90)expect(a.lift).toBe(0);
   speed=a.travel-prev.travel;prev=a;
  }
  expect(prev.width).toBeLessThan(86*prev.zoom);
  expect(prev.lift).toBeGreaterThan(0);
 });
 it('never backs up or descends as the exterior camera picks up the 3D formation',()=>{
  let prev=outside(0);
  for(let i=1;i<=240;i++){
   const a=outside((LAUNCH_END-VOCAL_ENTRY)*i/240);
   expect(a.x).toBeGreaterThan(prev.x);
   expect(a.y).toBeLessThan(prev.y);
   expect(a.width).toBeLessThanOrEqual(prev.width);
   prev=a;
  }
  const match=layeredLaunchPose(1);
  for(const key of ['x','y','width'] as const)expect(prev[key]/1.5).toBeCloseTo(match[key],4);
 });
});
