import * as T from 'three';
import {expect,it} from 'vitest';
import {createBastion} from './bastion/rig';
import {buildBay} from './hangar-stage';
import {antennaTips,createLift,cycleDuration,sampleLift,shaft} from './hangar-lift';

it('moves each frame with the deck and swaps only below the aperture',()=>{
 const bay=buildBay(true),v=bay.mech.root,b=createBastion(true).root;
 b.rotation.y=.05;
 const head=b.getObjectByName('head') as T.Group;
 antennaTips(head);
 const tip=head.getObjectByName('astra-antenna-tip-1')!.getWorldPosition(new T.Vector3());
 expect(tip.x).toBeGreaterThan(.5);expect(tip.y).toBeGreaterThan(5.5);
 const root=new T.Group();bay.scene.add(root);
 const lift=createLift(bay.scene,root,new T.Texture(),v);
 const platform=root.getObjectByName('frame-carriage')!;
 for(const rig of [v,b]){
  rig.updateMatrixWorld(true);
  const bounds=new T.Box3();
  rig.traverseVisible(o=>{if(o instanceof T.Mesh)bounds.union(new T.Box3().setFromObject(o,true));});
  expect(bounds.min.x).toBeGreaterThan(-shaft.halfWidth+.06);
  expect(bounds.max.x).toBeLessThan(shaft.halfWidth-.06);
  expect(bounds.min.z).toBeGreaterThan(shaft.back+.06);
  expect(bounds.max.z).toBeLessThan(shaft.front-.06);
  expect(bounds.max.y-shaft.travel).toBeLessThan(-2.8);
 }
 const y=v.position.y;
 lift.begin('bastion',0,b);
 for(let i=0;i<=110;i++){
  const time=i*.05;
  lift.update(time);
  expect(v.visible).not.toBe(b.visible);
  expect(v.position.y-platform.position.y).toBeCloseTo(y);
  expect(b.position.y-platform.position.y).toBeCloseTo(.015);
  if(sampleLift(time).phase==='exchange')expect(platform.position.y).toBeCloseTo(-shaft.travel);
 }
 expect(lift.frame).toBe('bastion');expect(lift.busy).toBe(false);
 lift.begin('vanguard',cycleDuration+1,b);
 lift.update(cycleDuration+1,true);
 expect(lift.frame).toBe('vanguard');expect(v.visible).toBe(true);
 expect(platform.position.y).toBeCloseTo(0);
 lift.dispose();
});