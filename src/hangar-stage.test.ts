import * as T from 'three';
import {expect,it} from 'vitest';
import {bayCamera,buildBay,escortParking,parkedEscortScale} from './hangar-stage';
import {dryDock} from './hangar-service';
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

it('separates the flight line, service walk and shuttle with a grounded frame and one shadow pass',()=>{
 const bay=buildBay(true),camera=bayCamera(undefined,true);
 bay.scene.updateMatrixWorld(true);
 expect(bay.mech.root.scale.x).toBeCloseTo(1.04);
 expect(camera.rotation.x).toBeLessThan(0);
 for(const [i,plane] of bay.escorts.entries()){
  expect(plane.parent!.position.x).toBeCloseTo(dryDock.lane);
  expect(plane.parent!.position.z).toBeCloseTo(dryDock.parking[i].z);
 }
 expect(bay.escorts[0].parent!.position.z-bay.escorts[1].parent!.position.z).toBeGreaterThan(6);
 const soles=bay.mech.feet.map(foot=>new T.Box3().setFromObject(foot).min.y);
 expect(Math.min(...soles)).toBeCloseTo(.015);
 expect(bay.scene.children.filter(c=>c instanceof T.Light&&c.castShadow)).toHaveLength(1);
 const tips=[-1,1].map(i=>bay.mech.head.getObjectByName('astra-antenna-tip-'+i)!.getWorldPosition(new T.Vector3()).project(camera).x);
 const rightEdges=bay.escorts.map(plane=>{
  let right=-Infinity;
  plane.traverseVisible(o=>{
   if(!(o instanceof T.Mesh))return;
   const pts=o.geometry.getAttribute('position'),v=new T.Vector3();
   for(let i=0;i<pts.count;i++)right=Math.max(right,v.fromBufferAttribute(pts,i).applyMatrix4(o.matrixWorld).project(camera).x);
  });
  return right;
 });
 expect(Math.max(...rightEdges)).toBeLessThan(Math.min(...tips));
 const frame=bay.mech.root.matrixWorld.clone();
 const [port,starboard,inspector,cart]=['ground-crew-0','ground-crew-1','ground-crew-2','inspection-shuttle'].map(name=>bay.scene.getObjectByName(name)!);
 for(let t=0;t<32;t+=.25){
  bay.update(t);
  expect(port.position.x).toBeLessThan(-3);
  expect(port.position.x).toBeGreaterThan(-3.8);
  expect(inspector.position.y).toBeCloseTo(2.18);
  expect(inspector.position.x).toBeCloseTo(dryDock.towers[0]);
  expect(inspector.position.z).toBeLessThan(-.7);
  expect(starboard.position.x).toBeGreaterThan(2.63);
  expect(cart.position.x).toBeGreaterThan(3.78);
  expect(cart.position.x).toBeLessThan(5.02);
  expect(cart.position.distanceTo(starboard.position)).toBeGreaterThan(1);
 }
 bay.scene.updateMatrixWorld(true);
 expect(bay.mech.root.matrixWorld.elements).toEqual(frame.elements);
});
