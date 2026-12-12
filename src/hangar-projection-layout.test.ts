import {describe,it,expect} from 'vitest';
import {projectHolo,FIELD_WINDOW,EMITTER,drillSample,flightDemoPoint,FLIGHT_MODEL_RADIUS,DRILL_SAFE} from './hangar-projection-layout';
import {FIELD_X,FIELD_Z} from './map';
describe('P16 registered optical field',()=>{
 it('keeps the full battlefield on the central field and above the console',()=>{
  for(const x of [-(FIELD_X-4),FIELD_X-4])for(const z of [-(FIELD_Z-4),FIELD_Z-4])for(const h of [-3,0,8]){
   const p=projectHolo(x,z,h);expect(p[0]).toBeGreaterThan(FIELD_WINDOW.left);expect(p[0]).toBeLessThan(FIELD_WINDOW.right);expect(p[1]).toBeGreaterThan(FIELD_WINDOW.top);expect(p[1]).toBeLessThan(FIELD_WINDOW.bottom);
  }
  expect(EMITTER.y).toBeGreaterThan(FIELD_WINDOW.bottom);
 });
 it('fits the entire moving aircraft below the phase strip',()=>{
  for(let i=0;i<=100;i++){const [x,y]=flightDemoPoint(i/100),r=FLIGHT_MODEL_RADIUS;expect(x-r).toBeGreaterThan(DRILL_SAFE.left);expect(x+r).toBeLessThan(DRILL_SAFE.right);expect(y-r).toBeGreaterThan(DRILL_SAFE.top);expect(y+r).toBeLessThan(DRILL_SAFE.bottom);}
 });
 it('cycles the three genuine free-practice previews, without claiming game progression',()=>{
  expect(drillSample(1).kind).toBe('flight');expect(drillSample(7).kind).toBe('lock');expect(drillSample(13).kind).toBe('airlift');expect(drillSample(19)).toEqual(drillSample(1));
  expect(drillSample(6).fade).toBe(0);expect(drillSample(3).fade).toBe(1);
 });
});
