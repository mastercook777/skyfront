import {describe,it,expect} from 'vitest';
import {roomLighting,warmLampWeight,lampColor} from './hangar-lighting';
describe('P17 source-mask cabin lighting',()=>{
 it('does not affect transparent window or neutral painted metal',()=>{
  expect(warmLampWeight(255,180,80,0)).toBe(0);expect(warmLampWeight(100,120,145,255)).toBe(0);expect(warmLampWeight(239,239,239,255,0)).toBe(0);
  expect(warmLampWeight(255,195,100,255)).toBeGreaterThan(.7);expect(warmLampWeight(245,243,239,255,.9)).toBeGreaterThan(.6);
 });
 it('keeps operation dimmer and more teal than simulator',()=>{
  expect(roomLighting.operation.brightness).toBeLessThan(roomLighting.simulator.brightness);expect(roomLighting.simulator.brightness).toBeLessThan(roomLighting.hangar.brightness);
  const op=lampColor(255,195,100,'operation'),sim=lampColor(255,195,100,'simulator');expect(op[2]).toBeGreaterThan(op[0]);expect(sim[0]).toBeGreaterThan(op[0]);expect(sim[2]).toBeGreaterThan(op[2]);
 });
});
