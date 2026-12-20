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
