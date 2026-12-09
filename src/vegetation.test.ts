import * as T from 'three';
import {describe,it,expect} from 'vitest';
import {BattlefieldVegetation,groundSurface,grassAllowed,surfaceY} from './vegetation';
import {citySites} from './city-layout';
describe('battlefield vegetation',()=>{
 it('keeps grass off roads, bridges, rivers and building footprints',()=>{expect(groundSurface(20,0)).toBe('road');expect(groundSurface(12,10)).toBe('water');expect(surfaceY(12,0)).toBeCloseTo(.46);expect(grassAllowed(12,0)).toBe(false);expect(grassAllowed(12,10)).toBe(false);expect(grassAllowed(citySites[0].x,citySites[0].z)).toBe(false);});
 it('uses deterministic instances and bounded local bending that recovers',()=>{const scene=new T.Scene(),v=new BattlefieldVegetation(scene),a=new T.Matrix4(),b=new T.Matrix4();expect(v.mesh.count).toBeGreaterThan(200);v.mesh.getMatrixAt(0,a);const p=new T.Vector3().setFromMatrixPosition(a);v.disturb(p.x+.2,p.z,4,1);expect(v.disturbed).toBeGreaterThan(0);v.update(.016);v.mesh.getMatrixAt(0,b);expect(b.equals(a)).toBe(false);v.disturb(0,0,100,1);expect(v.disturbed).toBeLessThanOrEqual(160);v.update(3);expect(v.disturbed).toBe(0);v.mesh.getMatrixAt(0,b);expect(b.elements).toEqual(a.elements);v.disturb(p.x,p.z,3,1);v.reset();expect(v.disturbed).toBe(0);});
});
