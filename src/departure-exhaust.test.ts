import {expect,it,describe} from 'vitest';
import {Group,Mesh,Scene,Vector3} from 'three';
import {launchExhaust,wakeSpan} from './departure-exhaust';
import {flyout} from './departure-time';

it('keeps the wakes out of the bore and caps their length in open air',()=>{
 expect(wakeSpan(1.5)).toBe(0);
 expect(wakeSpan(1.68)).toBeCloseTo(.12);
 expect(wakeSpan(3)).toBeCloseTo(.47);
});

describe.each([true,false])('exhaust vanguard=%s',vanguard=>{
 it('reconstructs the same curved pair on rewind and clears the bay on exit',()=>{
  const scene=new Scene(),root=new Group(),eye=new Vector3(0,4,125);
  const jets=[new Mesh(),new Mesh()];
  for(const jet of jets)root.add(new Group().add(jet));
  const fx=launchExhaust(scene);
  const group=scene.getObjectByName('departure-exhaust')!;
  const seek=(t:number)=>{
   const f=flyout(t);
   root.position.set(f.lateral,7+f.altitude,8.7+f.distance);
   root.rotation.set(-f.pitch,f.yaw,f.roll,'YXZ');
   fx.update(t,root,jets,vanguard,eye);
  };
  seek(-.01);expect(group.visible).toBe(false);
  seek(0);expect(group.visible).toBe(true);
  expect(group.children.filter(o=>o.visible)).toHaveLength(2);
  const wakes=()=>group.children.filter(o=>o.visible&&!o.frustumCulled)
   .map(o=>Array.from((o as Mesh).geometry.attributes.position.array));
  seek(2.61);const a=wakes();
  expect(a).toHaveLength(2);
  for(const ribbon of a){
   expect(ribbon.every(Number.isFinite)).toBe(true);
   expect(ribbon[8]-ribbon[ribbon.length-7]).toBeCloseTo(99*.47,0);
  }
  expect(a[0][6]).toBeLessThan(root.position.x);
  expect(a[1][6]).toBeGreaterThan(root.position.x);
  seek(3.83);seek(1.24);expect(wakes()).toHaveLength(0);
  seek(2.61);expect(wakes()).toEqual(a);
  fx.reset();expect(group.visible).toBe(false);
  fx.dispose();expect(scene.children).toHaveLength(0);
 });
});
