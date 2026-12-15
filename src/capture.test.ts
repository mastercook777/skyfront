import {describe,it,expect} from 'vitest';
import * as T from 'three';
import {Army,deck,rocketInfantry} from './army';
import {Combat} from './combat';
import {Territory} from './territory';
import {Match} from './match';
import {CaptureNavigator,captureOpportunity,capturePower,OUTPOST_CAPTURE_RADIUS} from './capture';
import {walkable,findPath} from './map';
describe('capture intelligence',()=>{
 for(const side of [1,-1] as const){
  const team=side===1?'blue':'orange';
  for(const card of [deck[0],rocketInfantry])it('lone '+card.id+' captures an unobstructed post without escorts '+team,()=>{
   const scene=new T.Scene(),a=new Army(scene,new T.Group()),c=new Combat(scene),t=new Territory(scene),m=new Match();a.auto.clear();a.income=0;
   const z=t.posts[0].z;const start=[-side*8,-side*7,-side*6].find(x=>walkable(x,z+6))!;
   expect(start).toBeDefined();
   if(side===1)expect(a.spawnFormationUnit(card,start,z+6,z)).toBe(true);else expect(c.spawnUnit(card,start,z+6,z)).toBe(true);
   const u=(side===1?a.units:c.enemies)[0];
   for(let i=0;i<600&&t.posts[0].owner!==team;i++){if(side===1)a.update(.05,-41,20,true,c,t,0,0,false,m);else c.update(.05,-41,20,false,10,14,[],false,m,t);t.update(.05,a.units,c);}
   expect(t.posts[0].owner).toBe(team);expect(Math.hypot(u.root.position.x,u.root.position.z-z)).toBeLessThan(OUTPOST_CAPTURE_RADIUS);expect(c.report.sides[team][card.id].captures).toBe(1);
  });
  it('rocket captures repair site at half rate '+team,()=>{
   const t=new Territory(new T.Scene()),n=t.repairs,s=n.sites[0],r={hp:30,fall:0,lane:-28,card:{id:'rocket',hp:30},root:{position:{x:s.x,z:s.z}}};
   const tick=(dt:number)=>n.update(dt,side===1?[r]:[],side===-1?[r]:[]);
   tick(5);expect(s.owner).toBe('neutral');expect(Math.abs(s.progress)).toBeCloseTo(.5);tick(5);expect(s.owner).toBe(team);expect(n.captureRoles[team].rocket).toBe(1);
  });
 }
 it('safe nearby opportunity bypasses rally but contested rally remains intact',()=>{const u={card:{id:'infantry'},root:{position:{x:-8,z:0}}},p={x:0,z:0};expect(captureOpportunity(u,p,false,false,true,false)).toBe(true);expect(captureOpportunity(u,p,false,true,true,false)).toBe(false);expect(captureOpportunity(u,p,true,false,false,false)).toBe(false);});
 it('retry selects a different reachable in-ring anchor after no movement',()=>{const nav=new CaptureNavigator(),u={card:{id:'infantry'},root:{position:{x:-8,z:0}}},p={x:0,z:0},a=nav.goal(u,p,5.7,.05,1)!;expect(a).toBeDefined();expect(walkable(a.x,a.z)).toBe(true);expect(Math.hypot(a.x,a.z)).toBeLessThan(5.7);expect(findPath(-8,0,a.x,a.z).length).toBeGreaterThan(0);const b=nav.goal(u,p,5.7,1.6,1)!;expect(b).toBeDefined();expect(b).not.toEqual(a);expect(Math.hypot(b.x,b.z)).toBeLessThan(5.7);});
 it('combines ordinary and rocket capture power without awarding armor capture ability',()=>{const mk=(id:string)=>({card:{id},root:{position:{x:0,z:0}}});expect(capturePower([mk('infantry'),mk('rocket'),mk('tank')])).toBe(1.5);});
});
