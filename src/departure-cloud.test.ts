import {describe,expect,it} from 'vitest';
import {Euler,Group,Mesh,PerspectiveCamera,Scene,Vector3} from 'three';
import {frameDeparture} from './departure-camera';
import {cloudView} from './departure-cloud';
import {launchExhaust} from './departure-exhaust';
import {cloudEntry,diveAt,skyCut} from './departure-dive';
import {departureAt,rise} from './departure-time';
import {apronZ} from './hangar-transfer';

function at(t:number){
 const f=diveAt(t);
 return new Vector3(f.lateral,rise+1.45+f.altitude,apronZ+f.distance);
}
it('banks first and points the nose along the actual dive path',()=>{
 expect(diveAt(2.59).roll).toBeGreaterThan(.2);
 expect(diveAt(2.59).pitch).toBeCloseTo(0);
 expect(diveAt(cloudEntry).pitch).toBeLessThan(-1);
 for(let t=skyCut+.01;t<4.17;t+=.012){
  const {pitch,yaw,roll}=diveAt(t);
  const nose=new Vector3(0,0,1).applyEuler(new Euler(-pitch,yaw,roll,'YXZ'));
  expect(at(t+.005).sub(at(t-.005)).angleTo(nose)).toBeLessThan(.012);
 }
});
describe.each([false,true])('linked departure, fighter start %s',flight=>{
 it('holds above the dive, keeping the bank and the crossing in frame',()=>{
  const {finish,release}=departureAt(0,flight);
  expect(finish-release-cloudEntry).toBeCloseTo(.5);
  for(const aspect of [4/3,16/9,844/390,2.4]){
   const camera=new PerspectiveCamera(35,aspect,.1,100);
   for(let t=skyCut+.001;t<4.17;t+=.035){
    frameDeparture(camera,flight,release+t,true);
    const target=at(Math.min(t,cloudEntry));
    const screen=target.clone().project(camera);
    expect(Math.abs(screen.x)).toBeLessThan(.6);
    expect(Math.abs(screen.y)).toBeLessThan(.85);
    expect(screen.z).toBeLessThan(1);
    if(t>3.6)expect(camera.position.y-target.y).toBeGreaterThan(10);
    const view=cloudView(t,aspect);
    expect(view.x+view.width).toBeLessThanOrEqual(1);
    expect(view.y+view.size).toBeLessThanOrEqual(1);
   }
  }
 });
});
it('leaves both trailing ribbons above the cloud entry as the jet descends',()=>{
 const scene=new Scene(),root=new Group(),jets=[new Mesh(),new Mesh()];
 for(const jet of jets)root.add(new Group().add(jet));
 const fx=launchExhaust(scene,true),entry=at(cloudEntry);
 for(const run of [cloudEntry,cloudEntry+.26,4.17]){
  root.position.copy(at(run));
  fx.update(run,root,jets,true,entry.clone().add(new Vector3(-12,30,-18)));
  const wakes=scene.getObjectByName('departure-exhaust')!.children.filter(o=>o.visible&&!o.frustumCulled);
  expect(wakes).toHaveLength(2);
  for(const mesh of wakes){
   const position=(mesh as Mesh).geometry.attributes.position;
   expect(Math.abs(position.getY(2)-entry.y)).toBeLessThan(4);
   expect(position.getY(position.count-3)).toBeGreaterThan(entry.y+10);
  }
 }
 fx.dispose();
});
