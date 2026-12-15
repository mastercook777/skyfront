import * as T from 'three';
import {expect,it} from 'vitest';
import {bayCamera,buildBay,escortParking} from './hangar-stage';
import type {FlightRig} from './vehicle';
it('parks two serialled R7 escorts behind the original Vanguard on the registered floor',()=>{
 const bay=buildBay(),camera=bayCamera();
 expect(bay.escorts.map(p=>p.userData.escortSerial)).toEqual(['02','03']);
 bay.scene.updateMatrixWorld(true);
 const hero=bay.mech.root.getWorldPosition(new T.Vector3()).project(camera);
 for(const [i,plane] of bay.escorts.entries()){
  const root=plane.parent!,slot=escortParking[i],p=root.getWorldPosition(new T.Vector3()).project(camera);
  expect((p.x+1)/2).toBeCloseTo(slot.x,5);expect((1-p.y)/2).toBeCloseTo(slot.y,5);
  expect(p.y).toBeGreaterThan(hero.y);
  expect(root.position.y).toBeCloseTo(0);expect(plane.scale.x).toBe(.72);
  const rig=plane.userData.flightRig as FlightRig;
  expect(rig.plumes.every(p=>!p.visible)).toBe(true);
  plane.traverse(o=>{if(o instanceof T.Mesh)expect(o.castShadow).toBe(false);});
  const initial=root.matrixWorld.clone();bay.update(9+i);bay.scene.updateMatrixWorld(true);
  expect(root.matrixWorld.elements).toEqual(initial.elements);
 }
 expect(bay.mech.root.userData.vanguardLivery).toBe('a2-key');
});
