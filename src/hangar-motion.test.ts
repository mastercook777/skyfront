import {describe,it,expect} from 'vitest';
import {transitProfile,transitSample,trolleyYaw,hubTilt,continuousHubTilt,hubPointer} from './hangar-motion';
describe('hangar ground traffic',()=>{
 it('starts and stops at zero speed with monotone integrated distance',()=>{
  expect(transitProfile(0)).toEqual({progress:0,velocity:0});
  expect(transitProfile(1)).toEqual({progress:1,velocity:0});
  let last=0;
  for(let i=1;i<=1000;i++){const p=transitProfile(i/1000);expect(p.progress).toBeGreaterThanOrEqual(last);expect(p.velocity).toBeLessThanOrEqual(1);last=p.progress;}
  for(const x of [.25,.75])expect(Math.abs(transitProfile(x+1e-6).velocity-transitProfile(x-1e-6).velocity)).toBeLessThan(.0001);
 });
 it('holds and reverses continuously without translating during hold',()=>{
  const length=3,speed=1,hold=2,travel=4,half=6;
  for(const t of [travel,5,half-1e-6,half,half+1e-6])expect(transitSample(length,speed,hold,0,t).distance).toBeCloseTo(3,5);
  expect(transitSample(length,speed,hold,0,5).active).toBe(false);
  expect(transitSample(length,speed,hold,0,half+.5).reverse).toBe(true);
  expect(transitSample(length,speed,hold,0,half+2).distance).toBeCloseTo(1.5);
  expect(transitSample(length,speed,hold,0,12).distance).toBeCloseTo(0);
 });
 it('aligns the trolley local X axis with the route',()=>{
  for(const [x,z] of [[1,0],[0,1],[-2,3],[3,-2]]){
   const y=trolleyYaw(x,z),n=Math.hypot(x,z);
   expect(Math.cos(y)).toBeCloseTo(x/n);expect(-Math.sin(y)).toBeCloseTo(z/n);
  }
 });
});

describe('P27 relative device tilt',()=>{it('calibrates, dead zone, clamps and maps rotated UI',()=>{
 expect(hubTilt(25,7,25,7,0,false)).toEqual({x:0,y:0});expect(hubTilt(25.5,7.5,25,7,0,false)).toEqual({x:0,y:0});expect(hubTilt(80,60,0,0,0,false)).toEqual({x:5,y:3});expect(hubTilt(20,0,0,0,0,true).x).toBeGreaterThan(4);expect(hubTilt(0,20,0,0,0,true).y).toBe(-3);
});});
describe('P31 continuous orientation and saturation',()=>{
 it('holds the limit across beta wrap and returns only with actual reverse motion',()=>{
  const t=continuousHubTilt();expect(t.sample(150,0,0,false)).toEqual({x:0,y:0});
  for(const b of [165,175,179,-179,-165,-150])expect(t.sample(b,0,0,false).y).toBeGreaterThan(0);
  expect(t.sample(-140,0,0,false).y).toBe(3);
  expect(t.sample(-170,0,0,false).y).toBe(3);
  expect(t.sample(155,0,0,false).y).toBeCloseTo(.684);
  expect(t.sample(150,0,0,false)).toEqual({x:0,y:0});
 });
 it('tracks a gamma branch crossing without a sign flip',()=>{
  const t=continuousHubTilt();t.sample(20,60,0,false);
  for(const [b,g] of [[20,75],[20,89],[160,-89],[160,-70],[160,-50]])expect(t.sample(b,g,0,false).x).toBeGreaterThan(0);
  expect(t.sample(160,-40,0,false).x).toBe(5);
  expect(t.sample(160,-89,0,false).x).toBe(5);
  expect(t.sample(20,65,0,false).x).toBeCloseTo(.912);
  expect(t.sample(20,60,0,false)).toEqual({x:0,y:0});
 });
 it('holds the current pose when the screen axes change, with explicit reset only',()=>{
  const t=continuousHubTilt();t.sample(10,0,0,false);const p=t.sample(35,25,0,false);
  expect(p).toEqual({x:5,y:3});expect(t.sample(35,25,90,false)).toEqual(p);
  expect(t.sample(35,25,0,true)).toEqual(p);
  t.reset();expect(t.sample(35,25,0,true)).toEqual({x:0,y:0});
 });
});

describe('desktop Hub pointer parallax',()=>{
 const rect={left:100,top:50,width:1000,height:600};
 it('centers, ignores a tiny dead zone and scales with the viewport',()=>{
  expect(hubPointer(600,350,rect)).toEqual({x:0,y:0});
  expect(hubPointer(610,355,rect)).toEqual({x:0,y:0});
  expect(hubPointer(850,500,rect)).toEqual(hubPointer(1500,750,{left:0,top:0,width:2000,height:1000}));
 });
 it('clamps to the existing mobile limits and safely handles invalid dimensions',()=>{
  expect(hubPointer(1100,650,rect)).toEqual({x:5,y:3});
  expect(hubPointer(-500,-500,rect)).toEqual({x:-5,y:-3});
  expect(hubPointer(0,0,{...rect,width:0})).toEqual({x:0,y:0});
  expect(hubPointer(NaN,0,rect)).toEqual({x:0,y:0});
 });
});
