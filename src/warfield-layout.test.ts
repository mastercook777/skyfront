import {describe,it,expect} from 'vitest';
import {defenseWalls,defenseBlocked,connectorRoads,repairSites,terrainSpeed,hqFireFactor,HQ_ASSAULT_RADIUS} from './warfield-layout';
import {walkable,findPath,safeStep,LANES,HQ_X,homePads,frontPads} from './map';
import {citySites} from './city-layout';
import {formationSlot} from './formation';
describe('Warfield 2.0 spatial rules',()=>{
 it('mirrors both sides and leaves every production anchor and future repair site usable',()=>{
  for(const w of defenseWalls){expect(defenseBlocked(w.x,w.z)).toBe(true);expect(walkable(w.x,w.z)).toBe(false);}
  for(let x=0;x<=60;x+=2)for(let z=-39;z<=39;z+=2)expect(walkable(x,z)).toBe(walkable(-x,z));
  for(const p of [...homePads,...frontPads,...repairSites])expect(walkable(p.x,p.z)).toBe(true);
  for(const p of repairSites)expect(walkable(p.x+3,p.z)).toBe(true);
 });
 it('routes around the real inner barricade, rejects direct crossing, and reaches all three lanes from either HQ',()=>{
  for(const side of [-1,1]){
   const path=findPath(side*30,0,side*47,0);expect(path.length).toBeGreaterThan(1);expect(path.at(-1)).toEqual({x:side*47,z:0});
   expect(Math.abs(safeStep(side*36,0,side*6,0).x)).toBeLessThan(39);
   for(const lane of LANES){const route=findPath(side*47,0,-side*4,lane);expect(route.length).toBeGreaterThan(0);expect(route.at(-1)).toEqual({x:-side*4,z:lane});}
  }
 });
 it('keeps forest off-road penalties mirrored and infantry/roads fast',()=>{
  for(const side of [-1,1]){expect(terrainSpeed(side*30,23,'tank')).toBe(.76);expect(terrainSpeed(side*30,23,'infantry')).toBe(1);expect(terrainSpeed(side*30,28,'tank')).toBe(1);expect(terrainSpeed(side*19.5,23,'tank')).toBe(1);expect(terrainSpeed(side*30,-23,'tank')).toBe(1);}
  expect(citySites.filter(s=>s.z<0).length).toBeGreaterThan(citySites.filter(s=>s.z>0).length);
 });
 it('preserves weapon range while rewarding penetration of the HQ perimeter',()=>{
  expect(hqFireFactor(14,14)).toBe(0);expect(hqFireFactor(14,18,true)).toBe(.35);expect(hqFireFactor(22,18,true)).toBe(0);
  expect(hqFireFactor(HQ_ASSAULT_RADIUS,14)).toBe(1);expect(hqFireFactor(11,7)).toBe(0);
  for(const side of [-1,1] as const){const g=formationSlot('aa',0,side,side*(HQ_X-6),0,28,true);expect(hqFireFactor(Math.hypot(g.x-side*HQ_X,g.z),10)).toBe(1);}
 });
});
