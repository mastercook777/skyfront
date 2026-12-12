import {describe,it,expect} from 'vitest';
import {projectHolo,FIELD_WINDOW,EMITTER,drillSample} from './hangar-projection-layout';
import {FIELD_X,FIELD_Z} from './map';
describe('P16 registered optical field',()=>{
 it('keeps the full battlefield on the central field and above the console',()=>{
  for(const x of [-(FIELD_X-4),FIELD_X-4])for(const z of [-(FIELD_Z-4),FIELD_Z-4])for(const h of [-3,0,8]){
   const p=projectHolo(x,z,h);expect(p[0]).toBeGreaterThan(FIELD_WINDOW.left);expect(p[0]).toBeLessThan(FIELD_WINDOW.right);expect(p[1]).toBeGreaterThan(FIELD_WINDOW.top);expect(p[1]).toBeLessThan(FIELD_WINDOW.bottom);
  }
  expect(EMITTER.y).toBeGreaterThan(FIELD_WINDOW.bottom);
 });
 it('cycles the three genuine free-practice previews, without claiming game progression',()=>{
  expect(drillSample(1).kind).toBe('flight');expect(drillSample(7).kind).toBe('lock');expect(drillSample(13).kind).toBe('airlift');expect(drillSample(19)).toEqual(drillSample(1));
  expect(drillSample(6).fade).toBe(0);expect(drillSample(3).fade).toBe(1);
 });
});
