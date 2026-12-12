import {describe,it,expect} from 'vitest';
import {roomLighting,warmLampWeight,lampColor,cabinDistance,glassCoating} from './hangar-lighting';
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

describe('P24 source-registered glass coating',()=>{
 it('keeps distance anchored to actual opaque structures and lamps',()=>{
  const seeds=new Uint8Array(25);seeds[12]=1;const d=cabinDistance(5,5,seeds);
  expect(d[12]).toBe(0);expect(d[13]).toBe(1);expect(d[18]).toBeCloseTo(Math.SQRT2);expect(d[0]).toBeCloseTo(2*Math.SQRT2);
 });
 it('keeps the central view clear, reflects nearby warm lamps, and excludes metal',()=>{
  const center=glassCoating(100,120,0),rim=glassCoating(3,100,0),warm=glassCoating(3,5,0);
  expect(center[3]).toBeLessThanOrEqual(6);expect(rim[3]).toBeGreaterThan(center[3]*2);
  expect(warm[0]).toBeGreaterThan(rim[0]);expect(warm[2]).toBeLessThan(rim[2]);
  expect(warm[3]).toBeGreaterThan(49);expect(warm[3]).toBeLessThanOrEqual(82);expect(glassCoating(8,38,0,2)[3]).toBeGreaterThan(glassCoating(8,38,0,38)[3]);expect(glassCoating(0,0,255)[3]).toBe(0);
  expect(glassCoating(3,5,128)[3]).toBeLessThan(warm[3]);
 });
});
