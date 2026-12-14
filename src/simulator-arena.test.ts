import {describe,it,expect} from 'vitest';
import {simulatorObstacles,simulatorChannelSegments} from './simulator-arena';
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
