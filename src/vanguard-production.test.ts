import * as T from 'three';
import {describe,it,expect} from 'vitest';
import {createVanguardAircraft,createVanguardDisplayMech,createVanguardMech,createVanguardBridge,poseVanguardMech,vanguardVisual,createVanguardGroundMotion} from './vanguard-production';
import {defaults} from './sim';
import {MotionTrial} from './astra/motion-trial';
import {poseAircraft,type FlightRig} from './vehicle';
import {RaidPropulsion} from './sortie-entry-fx';
describe('production Vanguard 07',()=>{
 it('shares approved flight, paired mech and packed nose in the default adapter',()=>{
  const plane=vanguardVisual.aircraft(),mech=vanguardVisual.create(),scene=new T.Group();
  scene.add(plane,mech.root);const bridge=createVanguardBridge(plane,mech,scene);
  expect(plane.userData.airframeStyle).toBe('astra-07');
  expect(bridge.stowedNose.scale.z).toBeCloseTo(.46*2.46/3.04);
  for(const form of [0,.25,.5,.75,1,.5,0]){
   poseAircraft(plane,form,20,500,true);poseVanguardMech(mech,0,0,form,null);bridge.update(form);
   expect(mech.root.visible).toBe(form>=.985);
  }
  expect(mech.missileRacks.every(r=>!!r.getObjectByName('astra-amber-vanes'))).toBe(true);
 });
 it('uses paired display geometry without replacing orange opponents',()=>{
  const m=createVanguardDisplayMech(true);
  expect(m.root.getObjectByName('stowed-nose-cockpit')).toBeDefined();
  for(const s of [-1,1]){const tip=m.head.getObjectByName('astra-antenna-tip-'+s)!;expect(tip.position.toArray()).toEqual([s*.651,.997,-.553]);}
  expect(m.missileRacks.every(r=>!!r.getObjectByName('astra-amber-vanes'))).toBe(true);
  expect(createVanguardAircraft(true).userData.airframeStyle).toBe('legacy');
  expect(createVanguardMech().missileRacks.every(r=>!r.getObjectByName('astra-amber-vanes'))).toBe(true);
 });
 it('keeps cinematic plume materials isolated and anchored through throttle and landing',()=>{
  const plane=createVanguardAircraft(),r=plane.userData.flightRig as FlightRig,other=createVanguardAircraft(),o=other.userData.flightRig as FlightRig;
  const fx=new RaidPropulsion(plane);
  fx.update(1,2,0);
  for(const p of r.plumes){expect(p.name).toBe('astra-afterglow');expect(p.visible).toBe(true);expect(p.position.z+.725*p.scale.y).toBeCloseTo(-2.15);expect(p.material).not.toBe(o.plumes[0].material);}
  fx.update(1,2,1);expect(r.plumes.every(p=>!p.visible)).toBe(true);
 });
});

it('production ground motion uses the accepted E3 clock and pose/contact implementation',()=>{
 expect(defaults.mechSpeed).toBe(12);
 expect(defaults.speed).toBe(18);
 const live=vanguardVisual.createGroundMotion(),lab=new MotionTrial(true,true),m=vanguardVisual.create(),n=vanguardVisual.create();
 lab.setPace('e3');
 expect(lab.groundSpeed(8)).toBe(defaults.mechSpeed);
 expect(live.advance(0,2.4,1)).toBeCloseTo(Math.PI/2,9);
 let phase=0;
 for(let i=0;i<150;i++){
  m.root.position.z=n.root.position.z=i*.2;
  live.pose(m,phase,12,1,null,-1,12);
  lab.pose(n,phase,12,1,null,-1,12);
  live.plant(m,phase,1/60);lab.plant(n,phase,1/60);
  for(let j=0;j<2;j++){
   expect(m.feet[j].getWorldPosition(new T.Vector3()).distanceTo(n.feet[j].getWorldPosition(new T.Vector3()))).toBeLessThan(1e-6);
   expect(m.knees[j].quaternion.angleTo(n.knees[j].quaternion)).toBeLessThan(1e-6);
  }
  expect(live.advance(phase,.2,1)).toBeCloseTo(lab.advance(phase,.2,1),9);
  phase=live.advance(phase,.2,1);
 }
 live.resetContact();
 const separate=createVanguardGroundMotion();
 expect(separate).not.toBe(live);
});
