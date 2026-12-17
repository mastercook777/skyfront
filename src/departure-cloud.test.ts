import {describe,expect,it} from 'vitest';
import {Group,Mesh,PerspectiveCamera,Scene,Vector3} from 'three';
import {frameDeparture} from './departure-camera';
import {cloudView} from './departure-cloud';
import {launchExhaust} from './departure-exhaust';
import {cloudEntry,departureAt,flyout,rise} from './departure-time';
import {apronZ} from './hangar-transfer';

it('pushes into the painted cloud within the sky plate',()=>{
 expect(cloudView(1.5)).toEqual({x:0,y:0,size:1});
 let size=1;
 for(let run=1.5;run<4.18;run+=.01){
  const view=cloudView(run);
  expect(view.size).toBeLessThanOrEqual(size);
  expect(view.x+view.size).toBeLessThanOrEqual(1.00001);
  expect(view.y+view.size).toBeLessThanOrEqual(1);
  size=view.size;
 }
});
describe.each([false,true])('linked departure, fighter start %s',flight=>{
 it('keeps moving after the jet enters the cloud without adding time',()=>{
  const {finish,release}=departureAt(0,flight);
  const camera=new PerspectiveCamera(35,844/390,.1,100);
  const at=flyout(cloudEntry);
  const point=new Vector3(at.lateral,rise+1.45+at.altitude,apronZ+at.distance);
  expect(finish-release-cloudEntry).toBeCloseTo(.67);
  let last=-Infinity;
  for(let run=2.25;run<=4.17;run+=.01){
   frameDeparture(camera,flight,release+run,true);
   expect(camera.position.z).toBeGreaterThan(last);
   last=camera.position.z;
   if(run>=cloudEntry){
    const screen=point.clone().project(camera);
    expect(Math.abs(screen.x)).toBeLessThan(.4);
    expect(Math.abs(screen.y)).toBeLessThan(.8);
    expect(screen.z).toBeLessThan(1);
   }
  }
 });
});
it('leaves two wakes at the cloud plane when the jet has gone past',()=>{
 const scene=new Scene(),root=new Group(),jets=[new Mesh(),new Mesh()];
 for(const jet of jets)root.add(new Group().add(jet));
 const fx=launchExhaust(scene,true);
 const z=flyout(cloudEntry).distance+apronZ;
 for(const run of [cloudEntry,cloudEntry+.5,4.17]){
  const f=flyout(run);
  root.position.set(f.lateral,rise+1.45+f.altitude,apronZ+f.distance);
  fx.update(run,root,jets,true,new Vector3(6,44,z-35));
  const wakes=scene.getObjectByName('departure-exhaust')!.children.filter(o=>o.visible&&!o.frustumCulled);
  expect(wakes).toHaveLength(2);
  for(const mesh of wakes){
   const position=(mesh as Mesh).geometry.attributes.position;
   expect(Math.abs(position.getZ(2)-z)).toBeLessThan(4);
   expect(position.getZ(position.count-3)).toBeLessThan(z-25);
  }
 }
 fx.dispose();
});
