import * as T from 'three';
import {expect,it} from 'vitest';
import {buildBay} from './hangar-stage';
import {createBastion} from './bastion/rig';
import {createLift} from './hangar-lift';
import {pocket} from './hangar-cradle';
import {apronZ,createTransfer,formDuration} from './hangar-transfer';

it('clears the crew lanes before opening either full-size flight rig and returns it to the lift',()=>{
 const bay=buildBay(true),v=bay.conversion!,rig=createBastion(true);
 const base=new T.Group();bay.scene.add(base);
 const lift=createLift(bay.scene,base,new T.Texture(),v.mech.root);
 const transfer=createTransfer(v,lift);
 rig.root.rotation.y=.05;bay.scene.add(rig.root);transfer.register(rig);
 for(const frame of ['vanguard','bastion'] as const){
  rig.root.visible=frame==='bastion';v.mech.root.visible=frame==='vanguard';
  const parked=frame==='vanguard'?v.mech.root:rig.root;
  const start=parked.position.clone();
  transfer.begin(0);
  for(let i=0;i<=60;i++){
   const t=formDuration*i/60;
   transfer.update(frame,t,false);
   const {sled,follower}=lift;
   expect(sled.position.y-follower.position.y).toBeCloseTo(pocket.stroke);
   if(transfer.pose.z>0)expect(follower.position.y).toBeCloseTo(0);
   if(transfer.pose.deploy>0)expect(transfer.pose.z).toBe(apronZ);
   if(!transfer.pose.deploy){
    expect(parked.position.y-start.y).toBeCloseTo(sled.position.y,1);
    expect(parked.position.z).toBeCloseTo(sled.position.z);
   }
   const box=new T.Box3();
   for(const root of frame==='vanguard'?[v.bridge.root,v.plane,v.mech.root]:[rig.root]){
    root.updateMatrixWorld(true);
    root.traverseVisible(o=>{if(o instanceof T.Mesh)box.union(new T.Box3().setFromObject(o,true));});
   }
   expect(box.min.y).toBeGreaterThan(-.001);
   expect(box.max.x).toBeLessThan(5.95);
   expect(box.min.x).toBeGreaterThan(-5.95);
   if(i===60){
    expect(box.min.z).toBeGreaterThan(4.6);
    expect(box.max.z).toBeLessThan(14);
   }
  }
  expect(transfer.flight).toBe(true);expect(transfer.pose.z).toBe(apronZ);
  transfer.begin(8);transfer.update(frame,8,true);
  expect(lift.sled.position.length()).toBe(0);
  expect(lift.follower.position.y).toBeCloseTo(-pocket.stroke);
  expect(transfer.flight).toBe(false);expect(parked.visible).toBe(true);
  expect(parked.position.distanceTo(start)).toBeLessThan(.02);
 }
 transfer.dispose();
 expect(lift.sled.getObjectByName('rail-trucks')).toBeUndefined();
 expect(lift.sled.getObjectByName('belly-saddles')).toBeUndefined();
 lift.dispose();
});
it('keeps the retracted rail trucks inside the moving elevator pocket during frame exchange',()=>{
 const bay=buildBay(true),base=new T.Group();bay.scene.add(base);
 const lift=createLift(bay.scene,base,new T.Texture(),bay.mech.root);
 const transfer=createTransfer(bay.conversion!,lift);
 const chassis=lift.sled.getObjectByName('rail-trucks')!;
 const bounds=new T.Box3().setFromObject(chassis,true);
 expect(bounds.min.x).toBeGreaterThan(-pocket.halfWidth);
 expect(bounds.max.x).toBeLessThan(pocket.halfWidth);
 expect(bounds.min.z).toBeGreaterThan(pocket.back);
 expect(bounds.max.z).toBeLessThan(pocket.front);
 expect(bounds.min.y).toBeGreaterThanOrEqual(-pocket.stroke);
 expect(bounds.max.y).toBeLessThan(.01);
 lift.begin('bastion',0,new T.Group());
 for(const t of [0,1,2.3,3,4.6]){
  lift.update(t);
  expect(chassis.getWorldPosition(new T.Vector3()).y).toBeCloseTo(lift.carriage.position.y);
 }
 transfer.dispose();lift.dispose();
});
