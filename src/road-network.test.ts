import {describe,it,expect} from 'vitest';
import {roads,onRoad,sampleRoad,roadDistance} from './road-network';
import {CHANNELS,LANES,walkable,findPath,HQ_X} from './map';
import {citySites} from './city-layout';
import {terrainSpeed} from './warfield-layout';
import {groundSurface,grassAllowed} from './vegetation';
describe('Art 2.3B shared road network',()=>{
 it('has four road types, curved branch geometry and no former full-height grid',()=>{
  expect(new Set(roads.map(r=>r.kind)).size).toBe(4);
  expect(roads.filter(r=>r.kind==='track').some(r=>r.points.length>15)).toBe(true);
  for(const x of [19.5,44.5,49,5])expect([ -24,-18,-12,-6,6,12,18,24].filter(z=>onRoad(x,z)).length).toBeLessThan(7);
  expect(onRoad(30,0)).toBe(true);expect(onRoad(30,33)).toBe(false);expect(onRoad(30,28)).toBe(true);
 });
 it('keeps all six bridge entrances straight and leaves river outside crossings free of road paint',()=>{
  for(const c of CHANNELS)for(const z of LANES)for(const x of [c-4,c,c+4]){expect(onRoad(x,z)).toBe(true);expect(walkable(x,z)).toBe(true);}
  for(const c of CHANNELS)for(const z of [-18,-10,10,18])expect(onRoad(c,z)).toBe(false);
 });
 it('keeps road classification, vegetation and vehicle rules consistent and mirrored',()=>{
  for(let x=0;x<61;x+=1.3)for(let z=-38;z<39;z+=1.7){expect(onRoad(x,z)).toBe(onRoad(-x,z));expect(terrainSpeed(x,z,'tank')).toBe(terrainSpeed(-x,z,'tank'));if(onRoad(x,z)){expect(grassAllowed(x,z)).toBe(false);if(!CHANNELS.some(c=>Math.abs(x-c)<3.75))expect(groundSurface(x,z)).toBe('road');}}
  for(const p of citySites)expect(onRoad(p.x,p.z)).toBe(false);
  for(const side of [-1,1])for(const z of LANES)expect(findPath(side*(HQ_X-7),0,-side*4,z).length).toBeGreaterThan(0);
 });
});
