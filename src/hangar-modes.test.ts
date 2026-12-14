import {describe,it,expect} from 'vitest';
import {blendProjection,targetMix,hubBrief,glassAppearance} from './hangar-modes';
describe('three-state command hub',()=>{
 it('opens on clear glass, darkens before emitting and clears after dissolving',()=>{
  const h=targetMix('hangar'),op=targetMix('operation');
  expect(blendProjection(h,'operation',150).operation).toBe(0);
  expect(blendProjection(h,'operation',150).glass).toBeGreaterThan(0);
  expect(blendProjection(h,'operation',640)).toEqual(op);
  expect(blendProjection(op,'hangar',150).glass).toBe(1);
  expect(blendProjection(op,'hangar',620)).toEqual(h);
 });
 it('keeps glass dark during projection changes and converges after interrupted transitions',()=>{
  const op=targetMix('operation');
  const midway=blendProjection(op,'simulator',170);expect(midway.glass).toBe(1);
  expect(blendProjection(midway,'hangar',0)).toEqual(midway);
  expect(blendProjection(midway,'hangar',700)).toEqual(targetMix('hangar'));
  expect(blendProjection(midway,'simulator',700)).toEqual(targetMix('simulator'));
 });
 it('reduced motion snaps and routes distinguish preview from entry',()=>{
  expect(blendProjection(targetMix('hangar'),'simulator',0,true)).toEqual(targetMix('simulator'));
  expect(hubBrief.simulator.href).toBe('./game.html?sim=1');
  expect(hubBrief.hangar.href).toBe('./game.html?prepare=1');
  expect(hubBrief.operation.href).toBe(hubBrief.hangar.href);
 });
});

describe('P24 electrochromic appearance',()=>{
 it('eases optical density ahead of holograms, keeping settled states and continuous reversal',()=>{
  expect(glassAppearance(0)).toEqual({shade:0,reflection:1});
  expect(glassAppearance(1).shade).toBe(1);expect(glassAppearance(1).reflection).toBeCloseTo(.22);
  const middle=glassAppearance(.5);expect(middle.shade).toBeGreaterThan(.5);expect(middle.shade).toBeLessThan(.72);expect(middle.shade).toBeGreaterThan(.65);
  let last=glassAppearance(0);for(let i=1;i<=100;i++){const p=glassAppearance(i/100);expect(p.shade).toBeGreaterThan(last.shade);expect(p.reflection).toBeLessThan(last.reflection);last=p;}
 });
});
