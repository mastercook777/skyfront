import * as T from 'three';
import {expect,it} from 'vitest';
import {buildBay} from './hangar-stage';
import {createBastion} from './bastion/rig';
import {apronZ,createTransfer,formDuration} from './hangar-transfer';

it('clears the crew lanes before opening either full-size flight rig and returns it to the lift',()=>{
 const bay=buildBay(true),v=bay.conversion!,rig=createBastion(true);
 const transfer=createTransfer(bay.scene,v);
 rig.root.rotation.y=.05;bay.scene.add(rig.root);transfer.register(rig);
 for(const frame of ['vanguard','bastion'] as const){
  rig.root.visible=frame==='bastion';v.mech.root.visible=frame==='vanguard';
  const parked=frame==='vanguard'?v.mech.root:rig.root;
  const start=parked.position.clone();
  transfer.begin(0);
  for(let i=0;i<=60;i++){
   const t=formDuration*i/60;
   transfer.update(frame,t,false);
   if(transfer.pose.deploy>0)expect(transfer.pose.z).toBeGreaterThan(8.6);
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
  expect(transfer.flight).toBe(false);expect(parked.visible).toBe(true);
  expect(parked.position.distanceTo(start)).toBeLessThan(.02);
 }
 transfer.dispose();
});