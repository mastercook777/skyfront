import {describe,it,expect} from 'vitest';
import {simulatorObstacles,simulatorChannelSegments,simulatorBuild,trainingCameraHalf,SIM_BUILD_SECONDS} from './simulator-arena';
import {citySites} from './city-layout';
import {LIMIT_Z,walkable} from './map';
import {outlineContains} from './facility-layout';
describe('VR training collision registration',()=>{
 it('expresses original facility and city footprints',()=>{
  const obstacles=simulatorObstacles();for(const p of citySites){expect(obstacles.some(o=>outlineContains(o.outline,p.x,p.z))).toBe(true);expect(walkable(p.x,p.z)).toBe(false);}
  expect(obstacles.some(o=>outlineContains(o.outline,-54,0))).toBe(true);expect(obstacles.some(o=>outlineContains(o.outline,-41,0))).toBe(false);
 });
 it('marks the existing channel ground restrictions and leaves the crossing slots open',()=>{
  const strips=simulatorChannelSegments();expect(strips).toHaveLength(8);
  for(const s of strips){expect(s.z-s.d/2).toBeGreaterThanOrEqual(-LIMIT_Z);expect(s.z+s.d/2).toBeLessThanOrEqual(LIMIT_Z);expect(walkable(s.x,s.z)).toBe(false);}
  for(const z of [-28,0,28])expect(strips.some(s=>Math.abs(z-s.z)<s.d/2)).toBe(false);
 });
});

describe('VR construction and combat camera',()=>{
 it('orders the scan, structure, frame and HUD without moving the battle camera',()=>{
  expect(simulatorBuild(0)).toMatchObject({scan:0,wire:0,solid:0,frame:false,targets:false,hud:0,phase:'link'});
  expect(simulatorBuild(.9).scan).toBeGreaterThan(.9);expect(simulatorBuild(.9).solid).toBe(0);
  expect(simulatorBuild(1.4).wire).toBeGreaterThan(simulatorBuild(1.4).solid);
  expect(simulatorBuild(1.7)).toMatchObject({frame:true,targets:false,hud:0});
  expect(simulatorBuild(SIM_BUILD_SECONDS)).toMatchObject({scan:1,wire:1,solid:1,wall:1,frame:true,targets:true,hud:1,phase:'ready'});
  expect([0,.5,1].map(f=>trainingCameraHalf(f,false))).toEqual([25,21.5,18]);expect([0,1].map(f=>trainingCameraHalf(f,true))).toEqual([15,11]);
 });
});
