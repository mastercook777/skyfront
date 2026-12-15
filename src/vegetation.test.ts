import * as T from 'three';
import {describe,it,expect} from 'vitest';
import {BattlefieldVegetation,groundSurface,grassAllowed,surfaceY} from './vegetation';
import {FIELD_X,FIELD_Z} from './map';
import {citySites} from './city-layout';
describe('battlefield vegetation',()=>{
 it('keeps grass off roads, bridges, rivers and building footprints',()=>{expect(groundSurface(20,0)).toBe('road');expect(groundSurface(12,10)).toBe('water');expect(surfaceY(12,0)).toBeCloseTo(.46);expect(grassAllowed(12,0)).toBe(false);expect(grassAllowed(12,10)).toBe(false);expect(grassAllowed(citySites[0].x,citySites[0].z)).toBe(false);});
 it('uses deterministic instances and bounded local bending that recovers',()=>{const scene=new T.Scene(),v=new BattlefieldVegetation(scene),a=new T.Matrix4(),b=new T.Matrix4();expect(v.mesh.count).toBeGreaterThan(200);v.mesh.getMatrixAt(0,a);const p=new T.Vector3().setFromMatrixPosition(a);v.disturb(p.x+.2,p.z,4,1);expect(v.disturbed).toBeGreaterThan(0);v.update(.016);v.mesh.getMatrixAt(0,b);expect(b.equals(a)).toBe(false);v.disturb(0,0,100,1);expect(v.disturbed).toBeLessThanOrEqual(160);v.update(3);expect(v.disturbed).toBe(0);v.mesh.getMatrixAt(0,b);expect(b.elements).toEqual(a.elements);v.disturb(p.x,p.z,3,1);v.reset();expect(v.disturbed).toBe(0);});
});

import {peripheralColor,terrainTexture,terrainColor,terrainNoise,environmentStamps,vegetationClear,forestWeight,bankDistance,pavingDistance} from './terrain-art';
describe('Art 2.3 continuous environment',()=>{
 it('keeps field wear out of the opening palette and continuous across the perimeter',()=>{
  for(const [x,z] of [[1,14],[28,24],[16.8,1.15],[9,11]]){
   const c=terrainColor(x,z,undefined,true);
   expect(c).toEqual(terrainColor(x,z,undefined,true));
   // Both sides use the same collision masks, while wet shelves, crop
   // patterns and bank colors are authored independently.
   expect(bankDistance(x)).toEqual(bankDistance(-x));
   expect(pavingDistance(x,z)).toBeCloseTo(pavingDistance(-x,z),5);
   expect(c).not.toEqual(terrainColor(x,z));
  }
  for(const [x,z] of [[0,FIELD_Z],[25,-FIELD_Z],[-FIELD_X,-12],[FIELD_X,11]])expect(peripheralColor(x,z,true)).toEqual(terrainColor(x,z,undefined,true));
 });

 it('bakes deterministic world-space color, woodland and shoulder transitions without decals',()=>{const a=terrainTexture(48,32),b=terrainTexture(48,32);expect(a.image.data).toEqual(b.image.data);expect(a.image.width).toBe(48);expect(terrainColor(31,24)).toEqual(terrainColor(-31,24));expect(forestWeight(31,24)).toBeGreaterThan(forestWeight(31,-24));expect(terrainColor(31,24)).not.toEqual(terrainColor(31,-24));expect(new Set(new Uint8Array(a.image.data.buffer,a.image.data.byteOffset,a.image.data.byteLength)).size).toBeGreaterThan(30);});
 it('groups varied trees and reeds, preserves road and facility clearance, and stays within budget',()=>{const a=environmentStamps();expect(a).toEqual(environmentStamps());expect(a.length).toBeLessThan(650);for(const kind of ['broadleaf','conifer','scrub','reed'])expect(a.filter(p=>p.kind===kind).length).toBeGreaterThan(5);for(const p of a){expect(vegetationClear(p.x,p.z,p.kind==='reed'?.12:p.kind==='scrub'?.65:1.5)).toBe(true);expect(bankDistance(p.x)).toBeGreaterThan(3.05);expect(pavingDistance(p.x,p.z)).toBeGreaterThan(0);}});
});
