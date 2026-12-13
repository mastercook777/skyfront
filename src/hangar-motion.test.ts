import {describe,it,expect} from 'vitest';
import {transitProfile,transitSample,trolleyYaw,hubTilt} from './hangar-motion';
describe('hangar ground traffic',()=>{
 it('starts and stops at zero speed with monotone integrated distance',()=>{
  expect(transitProfile(0)).toEqual({progress:0,velocity:0});
  expect(transitProfile(1)).toEqual({progress:1,velocity:0});
  let last=0;
  for(let i=1;i<=1000;i++){const p=transitProfile(i/1000);expect(p.progress).toBeGreaterThanOrEqual(last);expect(p.velocity).toBeLessThanOrEqual(1);last=p.progress;}
  for(const x of [.25,.75])expect(Math.abs(transitProfile(x+1e-6).velocity-transitProfile(x-1e-6).velocity)).toBeLessThan(.0001);
 });
 it('holds and reverses continuously without translating during hold',()=>{
  const length=3,speed=1,hold=2,travel=4,half=6;
  for(const t of [travel,5,half-1e-6,half,half+1e-6])expect(transitSample(length,speed,hold,0,t).distance).toBeCloseTo(3,5);
  expect(transitSample(length,speed,hold,0,5).active).toBe(false);
  expect(transitSample(length,speed,hold,0,half+.5).reverse).toBe(true);
  expect(transitSample(length,speed,hold,0,half+2).distance).toBeCloseTo(1.5);
  expect(transitSample(length,speed,hold,0,12).distance).toBeCloseTo(0);
 });
 it('aligns the trolley local X axis with the route',()=>{
  for(const [x,z] of [[1,0],[0,1],[-2,3],[3,-2]]){
   const y=trolleyYaw(x,z),n=Math.hypot(x,z);
   expect(Math.cos(y)).toBeCloseTo(x/n);expect(-Math.sin(y)).toBeCloseTo(z/n);
  }
 });
});

describe('P27 relative device tilt',()=>{it('calibrates, dead zone, clamps and maps rotated UI',()=>{
 expect(hubTilt(25,7,25,7,0,false)).toEqual({x:0,y:0});expect(hubTilt(25.5,7.5,25,7,0,false)).toEqual({x:0,y:0});expect(hubTilt(80,60,0,0,0,false)).toEqual({x:5,y:3});expect(hubTilt(20,0,0,0,0,true).x).toBeGreaterThan(4);expect(hubTilt(0,20,0,0,0,true).y).toBe(-3);
});});