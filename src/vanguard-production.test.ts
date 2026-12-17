import * as T from 'three';
import {describe,it,expect} from 'vitest';
import {createVanguardAircraft,createVanguardDisplayMech,createVanguardMech,createVanguardBridge,poseVanguardMech,vanguardVisual,createVanguardGroundMotion,createVanguardEscorts,vanguardLivery} from './vanguard-production';
import {flightStudy} from './astra/flight-07';
import {refine} from './astra/refine';
import {createMech} from './mech';
import {defaults,step,type Pilot} from './sim';
import {BACKSTEP_SPEED,backstepAdvance} from './astra/backstep';
import {MotionTrial} from './astra/motion-trial';
import {poseAircraft,type FlightRig} from './vehicle';
import {Equipment} from './equipment';
import {createActionMotion} from './vanguard-lab/action';
import {RaidPropulsion} from './sortie-entry-fx';
describe('production Vanguard R4.3',()=>{
 it('shares approved flight, paired mech and packed nose in the default adapter',()=>{
  const plane=vanguardVisual.aircraft(),mech=vanguardVisual.create(),scene=new T.Group();
  scene.add(plane,mech.root);const bridge=createVanguardBridge(plane,mech,scene);
  expect(mech.root.userData.vanguardModel).toBe('vf01-r43');
  expect(mech.knees.every(k=>!!k.getObjectByName('r43-calf-shell'))).toBe(true);
  expect(plane.userData.airframeStyle).toBe('astra-07');
  expect(bridge.stowedNose.scale.z).toBeCloseTo(.46*2.46/3.04);
  for(const form of [0,.25,.5,.75,1,.5,0]){
   poseAircraft(plane,form,20,500,true);poseVanguardMech(mech,0,0,form,null);bridge.update(form);
   expect(mech.root.visible).toBe(form>=.985);
  }
  expect(mech.missileRacks.every(r=>!!r.getObjectByName('astra-amber-vanes'))).toBe(true);
 });
 it('uses paired display geometry without replacing orange opponents',()=>{
  const m=createVanguardDisplayMech();
  expect(m.root.getObjectByName('stowed-nose-cockpit')).toBeDefined();
  for(const s of [-1,1]){const tip=m.head.getObjectByName('astra-antenna-tip-'+s)!;expect(tip.position.toArray()).toEqual([s*.422,.864,-.289]);}
  expect(m.missileRacks.every(r=>!!r.getObjectByName('astra-amber-vanes'))).toBe(true);
  expect(createVanguardAircraft(true).userData.airframeStyle).toBe('legacy');
  expect(createMech(true).root.userData.vanguardModel).not.toBe('vf01-r43');
 });
 it('keeps cinematic plume materials isolated and anchored through throttle and landing',()=>{
  const plane=createVanguardAircraft(),r=plane.userData.flightRig as FlightRig,other=createVanguardAircraft(),o=other.userData.flightRig as FlightRig;
  const fx=new RaidPropulsion(plane);
  fx.update(1,2,0);
  for(const p of r.plumes){expect(p.name).toBe('astra-afterglow');expect(p.visible).toBe(true);expect(p.position.z+.725*p.scale.y).toBeCloseTo(-2.15);expect(p.material).not.toBe(o.plumes[0].material);}
  fx.update(1,2,1);expect(r.plumes.every(p=>!p.visible)).toBe(true);
 });
});

it('uses the reviewed R4.3 action poses and full length light with live equipment',()=>{
 const live=vanguardVisual.createGroundMotion(),reference=createActionMotion('forward',1.25);
 const mech=vanguardVisual.create(),lab=vanguardVisual.create();
 expect('review' in vanguardVisual).toBe(false);
 const equipment=new Equipment(),other=new Equipment();
 for(let i=0;i<125;i++){
  const speed=i<30||i>103?0:12,cut=i>=55&&i<=95?(i-55)/40:-1;
  const weapon=i<14||i>96?'rifle':'saber';
  for(const [rig,motion,eq] of [[mech,live,equipment],[lab,reference,other]] as const){
   eq.update(1/60,true,weapon);
   motion.pose(rig,i*.19,speed,1,weapon==='rifle'?.4:0,cut,12,0,false,1/60,eq,i===5?'heavyAutocannon':null);
   rig.root.updateMatrixWorld(true);
  }
  expect(mech.equipment).toBe(equipment);
  for(const key of ['head','body','pelvis','gun','blade','beam'] as const){
   expect(mech[key].matrixWorld.equals(lab[key].matrixWorld)).toBe(true);
  }
  for(const hand of [0,1])expect(mech.hands[hand].matrixWorld.equals(lab.hands[hand].matrixWorld)).toBe(true);
  if(i===52){
   expect(mech.beam.visible).toBe(true);
   expect(mech.beam.scale.y).toBe(1.25);
   const tip=mech.beam.localToWorld(new T.Vector3(0,-2.68,0));
   expect(tip.z).toBeGreaterThan(2);
  }
  if(i===68)expect(mech.bladeTrail.ribbon.visible).toBe(true);
 }
 expect(mech.beam.visible).toBe(false);
 expect(mech.bladeTrail.ribbon.visible).toBe(false);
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

it('promotes the accepted A2 KEY wingman-lab model to both production detail levels',()=>{
 const data=(o:T.Object3D)=>{const out:unknown[]=[];o.traverse(n=>{if(n instanceof T.Mesh)out.push([n.name,Array.from(n.geometry.attributes.position.array),n.geometry.attributes.color?Array.from(n.geometry.attributes.color.array):null]);});return out;};
 for(const near of [false,true]){
  const p=createVanguardAircraft(false,near),r=p.userData.flightRig as FlightRig;
  expect(p.userData.vanguardLivery).toBe(vanguardLivery);
  expect(data(p)).toEqual(data(flightStudy(near,'edge-flow','key')));
  for(const w of r.wings)expect(w.getObjectByName('panel-seams-key-wing')?.userData.seamIds).toContain('main-panel');
  let calls=0,tris=0;p.traverseVisible(o=>{if(o instanceof T.Mesh){calls+=Array.isArray(o.material)?o.geometry.groups.length:1;tris+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;}});
  expect(calls).toBeLessThan(120);expect(tris).toBeLessThan(near?16000:12500);
  const m=createVanguardMech(),old=refine(createMech(),near);
  expect(m.root.userData.vanguardLivery).toBe(vanguardLivery);
  expect(data(m.body)).not.toEqual(data(old.body));
  for(const [i,wing] of m.wings.entries())expect(data(wing)).not.toEqual(data(old.wings[i]));
  expect(data(m.head)).not.toEqual(data(old.head));expect(data(m.gun)).not.toEqual(data(old.gun));
  const scene=new T.Group();scene.add(p,m.root);const bridge=createVanguardBridge(p,m,scene);
  expect(bridge.stowedNose.getObjectByName('panel-seams-key-radome')).toBeDefined();
  expect(bridge.root.getObjectByName('wing-0-flight')?.getObjectByName('panel-seams-key-wing')).toBeDefined();
 }
 expect(createVanguardAircraft(true).userData.vanguardLivery).toBeUndefined();
});
it('uses serial 02 and 03 R7 escorts rather than duplicate heroes in cinematic formations',()=>{
 const escorts=createVanguardEscorts();
 expect(escorts.map(o=>o.userData.escortSerial)).toEqual(['02','03']);
 for(const o of escorts){
  const r=o.userData.flightRig as FlightRig;
  expect(o.userData.vanguardLivery).toBeUndefined();
  expect(r.plumes.every(p=>p.name==='astra-afterglow')).toBe(true);
  expect(r.wings.every(w=>!!w.getObjectByName('r7-wing-serial-'+o.userData.escortSerial))).toBe(true);
  poseAircraft(o,0,28,500,true);
  expect(r.plumes.every(p=>p.visible&&p.position.z< -2.15)).toBe(true);
 }
});

it('production Vanguard provides the approved independent two-state retreat controller and matching gait',()=>{
 const controller=vanguardVisual.createRetreat(),other=vanguardVisual.createRetreat()
 const motion=vanguardVisual.createGroundMotion(),rig=vanguardVisual.create(),box=new T.Box3()
 const pilot:Pilot={x:0,z:0,vx:0,vz:0,heading:0}
 const target={x:0,z:7}
 expect(controller.select(pilot,{x:1,z:0},target,true)).toBeUndefined()
 expect(controller.select(pilot,{x:0,z:1},target,true)).toBeUndefined()
 const facing=controller.select(pilot,{x:0,z:-1},target,true)
 expect(facing).toBeDefined()
 expect(other.active).toBe(false)
 expect(controller.speed).toBe(8)
 for(let i=0;i<60;i++)step(pilot,{x:0,z:-1},{...defaults,speed:controller.speed},1/60,facing)
 expect(pilot.vz).toBeCloseTo(-8,2)
 expect(Math.cos(pilot.heading)).toBeGreaterThan(.999)
 motion.setBackstep(controller.update(pilot,.5))
 let phase=0
 for(let i=0;i<60;i++){
  rig.root.position.z=-i*BACKSTEP_SPEED/60
  motion.pose(rig,phase,BACKSTEP_SPEED,1,0,-1,defaults.mechSpeed)
  motion.plant(rig,phase,1/60)
  expect(Math.abs(Math.min(...rig.feet.map(f=>box.setFromObject(f,true).min.y)))).toBeLessThan(.008)
  expect(Math.abs(rig.pelvis.rotation.y)).toBeLessThan(.001)
  phase=backstepAdvance(phase,BACKSTEP_SPEED/60,1)
 }
 controller.reset();motion.resetContact()
 expect(controller.blend).toBe(0)
 expect(controller.select(pilot,{x:0,z:-1},null,true)).toBeUndefined()
 expect(other.active).toBe(false)
})

import {battleVisualForFrame,productionBattleVisual} from './battle-frames';
import {Hero,baseHeroHP,heroDeck,heroDeckForFrame,bastionHeroDeck} from './hero';
import {Combat} from './combat';
import {Rival} from './rival';
it('mounts the selected Bastion and retains the standard Vanguard rig by default',()=>{
 const normal=productionBattleVisual(new URLSearchParams('deploy=hub'));
 expect(normal.frame).toBe('vanguard');
 expect(normal.create).toBe(vanguardVisual.create);
 expect(normal.createPlayable).toBeUndefined();
 const selected=productionBattleVisual(new URLSearchParams('deploy=hub&frame=bastion'));
 expect(selected).toBe(battleVisualForFrame('bastion'));
 expect(selected.frame).toBe('bastion');
 const rig=selected.createPlayable!();
 expect(rig.muzzles).toHaveLength(2);
 expect(rig.salvoPorts).toHaveLength(2);
 expect(rig.salvoPorts!.every(ports=>ports.length===4)).toBe(true);
 rig.update(0);rig.update(1);
 expect(heroDeckForFrame('vanguard')).toBe(heroDeck);
 expect(heroDeckForFrame('bastion')).toBe(bastionHeroDeck);
 const scene=new T.Scene();
 for(const frame of ['vanguard','bastion'] as const){
  const combat=new Combat(scene,undefined,frame),rival=new Rival(scene,undefined,frame);
  expect(combat.maxHp).toBe(baseHeroHP(frame));
  expect(rival.maxHp).toBe(combat.maxHp);
  const h=new Hero(()=>0,heroDeckForFrame(frame));
  h.grantDebug();
  expect(h.offers.every(c=>heroDeckForFrame(frame).includes(c))).toBe(true);
  expect(h.offers).toHaveLength(3);
 }
 expect(baseHeroHP('vanguard')).toBe(150);
 expect(baseHeroHP('bastion')).toBe(175);
});
