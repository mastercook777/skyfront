import * as T from 'three';
import {expect,it} from 'vitest';
import {bayCamera,buildBay,escortParking,parkedEscortScale} from './hangar-stage';
import type {FlightRig} from './vehicle';
it('parks two serialled R7 escorts behind the production R4.3 on the registered floor',()=>{
 const bay=buildBay(),camera=bayCamera();
 expect(bay.escorts.map(p=>p.userData.escortSerial)).toEqual(['02','03']);
 bay.scene.updateMatrixWorld(true);
 const hero=new T.Vector3(0,0,0).project(camera);
 for(const [i,plane] of bay.escorts.entries()){
  const root=plane.parent!,slot=escortParking[i],p=root.getWorldPosition(new T.Vector3()).project(camera);
  expect((p.x+1)/2).toBeCloseTo(slot.x,5);expect((1-p.y)/2).toBeCloseTo(slot.y,5);
  expect(p.y).toBeGreaterThan(hero.y);
  expect(root.position.y).toBeCloseTo(0);expect(plane.scale.x).toBe(parkedEscortScale);
  expect(root.rotation.y).toBeCloseTo(1.24);
  // The parked nose follows the shallow diagonal of the painted service lane.
  const nose=root.localToWorld(new T.Vector3(0,0,2)).project(camera);
  expect(nose.x-p.x).toBeGreaterThan(.04);expect(nose.y-p.y).toBeGreaterThan(0);
  expect(Math.abs((nose.y-p.y)/(nose.x-p.x))).toBeLessThan(.65);
  const rig=plane.userData.flightRig as FlightRig;
  expect(rig.plumes.every(p=>!p.visible)).toBe(true);
  let hullCasters=0;plane.traverseVisible(o=>{if(o instanceof T.Mesh&&o.castShadow)hullCasters++;});
  expect(hullCasters).toBeGreaterThan(0);expect(rig.plumes.every(p=>!p.castShadow)).toBe(true);
  const initial=root.matrixWorld.clone();bay.update(9+i);bay.scene.updateMatrixWorld(true);
  expect(root.matrixWorld.elements).toEqual(initial.elements);
 }
 expect(escortParking[1].x-escortParking[0].x).toBeGreaterThan(.10);
 expect(escortParking[1].y).toBeLessThan(escortParking[0].y);
 expect(bay.mech.root.userData.vanguardModel).toBe('vf01-r43');
 expect(bay.mech.root.userData.vanguardLivery).toBe('a2-key');
});
