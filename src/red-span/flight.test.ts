import {describe,expect,it} from 'vitest';
import {Scene} from 'three';
import {advance,departure,type Control,type Ship} from './flight';
import {ground,reach,sites} from './land';
import {buildRoads} from './crossings';
import {Kit} from './kit';
import {freight,highwatch,industry} from './stations';

const scene=new Scene(),kit=new Kit(scene);
buildRoads(kit);freight(kit);industry(kit);highwatch(kit,scene);
function fly(p:Ship,seconds:number,input:Partial<Control>){
 const control={turn:0,forward:0,lift:0,boost:false,...input};
 for(let i=0;i<seconds*90;i++)advance(p,control,1/90);
}
describe('Red Span exploration',()=>{
 it('opens all seven approaches over clear ground and aimed at the requested site',()=>{
  expect(sites).toHaveLength(7);
  sites.forEach((s,i)=>{
   const p=departure(i),y=p.y;
   expect(Math.hypot(p.x,p.z)).toBeLessThan(reach);
   expect(p.y-ground(p.x,p.z)).toBeGreaterThan(14);
   expect(Math.atan2(s.x-p.x,p.z-s.z)).toBeCloseTo(p.yaw);
   fly(p,1,{});expect(p.y).toBe(y)
  })
 });
 it('flies the starting line under the deck with sustained descent, then arrests to hover',()=>{
  const p=departure();
  fly(p,8.85,{forward:1,lift:-1});
  expect(Math.abs(p.z)).toBeLessThan(10);expect(Math.abs(p.x)).toBeLessThan(10);
  expect(p.y).toBe(14);
  fly(p,1,{forward:1});expect(p.z).toBeLessThan(-40);
  fly(p,3,{});expect(p.speed).toBeLessThan(.2)
 });
 it('never ascends into the bridge from below or drops through the roadway',()=>{
  for(const y of [43,113]){
   const p={...departure(),x:0,y,z:0};
   fly(p,2,{lift:y<49?1:-1});
   expect(p.y).toBe(y<49?49:95)
  }
 });
 it('banks inward at the perimeter without crossing it, even under boost',()=>{
  const p=departure();let banked=false;
  for(let i=0;i<180;i++){
   fly(p,.1,{forward:1,boost:true});
   expect(Math.hypot(p.x,p.z)).toBeLessThanOrEqual(reach+.001);
   expect(p.y).toBeGreaterThanOrEqual(Math.max(0,ground(p.x,p.z))+13.99);
   banked ||= p.edge
  }
  expect(banked).toBe(true);
  expect(Math.hypot(p.x,p.z)).toBeLessThan(reach-55)
 });
});

import {Group,PerspectiveCamera,OrthographicCamera,Vector3} from 'three';
import {approach,crossingShot,crossingDuration} from './crossing-shot';

it('hands the last flight frame to the crossing without snapping the hero or view',()=>{
 const plane=new Group(),camera=new PerspectiveCamera(22,2,.1,360);
 plane.position.set(-55,6.4,-2);plane.rotation.set(-.07,1.32,.24);
 camera.position.set(-56,99,79);camera.lookAt(-56,4,-2);
 const start=approach(camera,plane,0,5,-2);
 expect(start).toBeDefined();
 const shot=crossingShot(0,2,start);
 expect(shot.eye).toEqual(camera.position.toArray());
 expect(shot.jet).toEqual(plane.position.toArray());
 expect([shot.pitch,shot.heading,shot.bank]).toEqual([-.07,1.32,.24]);
 expect(shot.fov).toBeCloseTo(22);
 const ray=new Vector3(...shot.target).sub(camera.position).normalize();
 expect(ray.dot(camera.getWorldDirection(new Vector3()))).toBeCloseTo(1);
 const a=crossingShot(.001,2,start);
 expect((a.jet[0]-shot.jet[0])/.001).toBeCloseTo(5,1);
 expect((a.jet[2]-shot.jet[2])/.001).toBeCloseTo(-2,1);
 expect(shot.fade).toBe(0);
 expect(crossingShot(8.1,2,start).fade).toBe(0);
 expect(crossingShot(crossingDuration,2,start)).toMatchObject({travel:50,lead:-8,fade:1});
});

it('cuts under a full matte for a grounded, off-axis or overhead finish',()=>{
 const camera=new PerspectiveCamera(),jet=new Group();
 jet.position.set(-51,5,0);
 expect(approach(camera,jet,1)).toBeUndefined();
 expect(approach(new OrthographicCamera(),jet,0)).toBeUndefined();
 jet.position.x=-37;
 expect(approach(camera,jet,0)).toBeUndefined();
 expect(crossingShot(.39,2)).toMatchObject({hold:true,fade:1});
 expect(crossingShot(.5,2)).toMatchObject({hold:false,fade:1});
 expect(crossingShot(1.2,2).fade).toBe(0);
 for(const aspect of [1.33,1.78,2.16]){
  for(let i=0;i<=88;i++){
   const shot=crossingShot(i/10,aspect);
   const c=new PerspectiveCamera(shot.fov,aspect,.1,360);
   c.position.set(...shot.eye);c.lookAt(...shot.target);c.updateMatrixWorld();
   const aim=new Vector3(shot.lead,.5,.74).project(c);
   expect(Math.max(Math.abs(aim.x),Math.abs(aim.y))).toBeLessThan(.62);
  }
 }
});
