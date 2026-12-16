import {trackStart} from './departure-deck';
import {describe,expect,it} from 'vitest';
import {PerspectiveCamera} from 'three';
import {bayCamera} from './hangar-stage';
import {conversionPose,formDuration} from './hangar-transfer';
import {departureAt,rise} from './departure-time';
import {frameDeparture} from './departure-camera';

describe.each([false,true])('departure from flight=%s',flight=>{
 const {lock,release,finish}=departureAt(0,flight);
 it('matches the still Hub lens at handoff',()=>{
  for(const aspect of [16/9,844/390,4/3]){
   const frame=bayCamera(aspect,true,conversionPose(flight?formDuration:0));
   const cam=new PerspectiveCamera(35,aspect,.1,100);
   frameDeparture(cam,flight,0);
   expect(cam.position.distanceTo(frame.position)).toBeLessThan(1e-8);
   expect(cam.quaternion.angleTo(frame.quaternion)).toBeLessThan(1e-6);
   expect(cam.projectionMatrix.elements).toEqual(frame.projectionMatrix.elements);
  }
 });
 it('aligns the sled before raising and completes conversion before release',()=>{
  for(let t=0;t<=finish;t+=.02){
   const {height,form,distance}=departureAt(t,flight);
   const {slide,deploy}=conversionPose(form);
   if(height>0)expect(slide).toBe(1);
   if(flight||distance>0)expect(deploy).toBe(1);
   if(!flight&&t<lock)expect(deploy).toBe(0);
   if(t<release)expect(distance).toBe(0);
  }
  expect(departureAt(lock,flight).height).toBeCloseTo(rise);
  expect(departureAt(finish,flight).distance).toBeGreaterThan(78);
 });
 it('keeps the camera inside the gantry during the orbit',()=>{
  const cam=new PerspectiveCamera(35,16/9);
  for(let t=lock-2.3;t<release;t+=.01){
   frameDeparture(cam,flight,t);
   expect(Math.abs(cam.position.x)).toBeLessThan(7);
   if(cam.position.z>trackStart-.1)expect(cam.position.y).toBeGreaterThan(rise);
  }
 });
});
