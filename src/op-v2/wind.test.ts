import {TITLE_ANCHOR} from '../sortie-timeline';
import {exposure} from './portrait-cast';

import {it,expect} from 'vitest';
import {back,bend,cycle,wind,idle} from './wind';

it('keeps the hinge, arc length and width of every section over a whole loop',()=>{
 for(const lock of back){
  const rest=bend(lock,0,true);
  expect(bend(lock,5,true)).toEqual(rest);
  let worst=0,step=0;
  let prev=bend(lock,0);
  for(let frame=1;frame<=30*cycle;frame++){
   const pose=bend(lock,frame/30);
   const last=pose.length-1;
   expect(pose[0]).toEqual(rest[0]);
   for(let j=1;j<=last;j++){
    const span=(p:typeof rest)=>Math.hypot(p[j].x-p[j-1].x,p[j].y-p[j-1].y);
    worst=Math.max(worst,Math.abs(span(pose)-span(rest)),Math.abs(pose[j].w-rest[j].w));
    step=Math.max(step,Math.hypot(pose[j].x-prev[j].x,pose[j].y-prev[j].y));
   }
   prev=pose;
  }
  expect(worst).toBeLessThan(1e-9);
  expect(step).toBeLessThan(18);
  const initial=bend(lock,0);
  prev.forEach((p,i)=>{
   expect(p.x).toBeCloseTo(initial[i].x,8);expect(p.y).toBeCloseTo(initial[i].y,8);
  });
 }
});

it('keeps the temple close, gives the upper fold clearance and lifts the long hair',()=>{
 const tip=(name:string,t:number)=>bend(back.find(l=>l.name===name)!,t).at(-1)!;
 let minX=Infinity,maxX=0,clearance=Infinity;
 for(let j=0;j<cycle*30;j++){
  const x=tip('temple',j/30).x;
  minX=Math.min(x,minX);maxX=Math.max(x,maxX);
  clearance=Math.min(clearance,tip('silk',j/30).x);
 }
 expect(maxX-minX).toBeLessThan(30);
 expect(clearance).toBeGreaterThan(195);
 expect(tip('outer',0).y-tip('outer',2.8).y).toBeGreaterThan(90);
 expect(wind(2.16)).toBeGreaterThan(wind(3.1));
});

it('keeps breathing subtle, independent and stable with absolute time',()=>{
 const all=[false,true].map(rose=>Array.from({length:900},(_,i)=>idle(i/60,rose)));
 for(const poses of all){
  const y=poses.map(p=>p.y);
  expect(Math.max(...y)-Math.min(...y)).toBeGreaterThan(.35);
  expect(poses.every(p=>Math.abs(p.y)<.26&&Math.abs(p.zoom-1)<.003&&Math.abs(p.roll)<.16)).toBe(true);
  expect(poses.slice(1).every((p,i)=>Math.abs(p.y-poses[i].y)<.011)).toBe(true);
 }
 expect(all[0][0]).not.toEqual(all[1][0]);
 expect(idle(3,true)).toEqual(all[1][180]);
});

it('selects the same frame across loops, backward seeks and reduced motion',()=>{
 const start=TITLE_ANCHOR;
 expect(exposure(start-1,false)).toBe(0);
 for(let i=359;i>=0;i--){
  expect(exposure(start+i/30,false)).toBe(i);
  expect(exposure(start+12+i/30,false)).toBe(i);
  expect(exposure(start+i/30,true)).toBe(0);
 }
});

it('holds the seated belt still and keeps breathing below one pixel at 720p',()=>{
 const samples=Array.from({length:900},(_,i)=>idle(i/60,true,true));
 expect(samples.every(p=>p.y===0&&p.roll===0)).toBe(true);
 const offsets=samples.map(p=>(p.zoom-1)*414*.95);
 const travel=Math.max(...offsets)-Math.min(...offsets);
 expect(travel).toBeGreaterThan(.65);
 expect(travel).toBeLessThan(1);
});
