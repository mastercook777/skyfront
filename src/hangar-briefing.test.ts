import {expect,it} from 'vitest';
import * as T from 'three';
import {lessonSample} from './hangar-briefing';
import {HullScan,scanHull} from './hangar-scan';

it('cycles all four programs in free training, but holds the applied course across loops',()=>{
 expect([0,7,14,21,28].map(t=>lessonSample('free',t).kind)).toEqual(['flight','ground','lock','airlift','flight']);
 for(const id of ['flight','ground','weapons','airlift'] as const){
  for(const t of [0,.4,13,18,25,69]){
   const lesson=lessonSample(id,t);
   expect(lesson.course.id).toBe(id);
   expect(lesson.u).toBeGreaterThanOrEqual(0);
   expect(lesson.u).toBeLessThan(1);
  }
 }
});

it('uses the front surface in either submission order, ignoring hidden geometry',()=>{
 const root=new T.Group(),plane=new T.PlaneGeometry();
 const front=new T.Mesh(plane,new T.MeshBasicMaterial({color:0xffffff}));front.position.z=.25;
 const back=new T.Mesh(plane,new T.MeshBasicMaterial({color:0x111111}));
 const hidden=back.clone();hidden.position.z=3;hidden.visible=false;
 const scanner=new HullScan(),pixels=new Uint8ClampedArray(360*360*4);
 const ctx={createImageData:()=>({data:pixels}),putImageData:()=>{}} as unknown as CanvasRenderingContext2D;
 const center=(180*360+180)*4;
 for(const objects of [[front,back],[back,front]]){
  root.clear();root.add(hidden,...objects);
  const hull=scanHull(root);
  expect(hull.data.length).toBe(40);
  scanner.draw(ctx,hull,0,0);
  expect(pixels[center]).toBeGreaterThan(100);
  expect(pixels[center+3]).toBe(255);
  expect(pixels[3]).toBe(0);
 }
});
