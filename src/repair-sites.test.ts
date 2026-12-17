import {describe,it,expect} from 'vitest';
import * as T from 'three';
import {RepairNetwork,repairActive,type RepairUnit} from './repair-sites';
import {Territory} from './territory';
import {Army,deck} from './army';
import {Combat} from './combat';
import {Rival} from './rival';
import {Match} from './match';
import {walkable,navigator,waypoint,routeStep} from './map';
import {repairStructures} from './warfield-layout';
const unit=(id:string,x:number,z:number,lane=-28,hp=50,fall=0):RepairUnit=>({hp,fall,lane,card:{id,hp:100},root:{position:{x,z}}});
describe('independent tactical repair sites',()=>{
 it('requires infantry, heals armor and heroes on either side, and never adds production posts',()=>{
  for(const side of ['blue','orange'] as const){
   const t=new Territory(new T.Scene()),n=t.repairs,s=n.sites[0],tank=unit('tank',0,s.z),inf=unit('infantry',-2,s.z),h={x:0,z:s.z,hp:30,maxHp:100,ground:false};
   const step=(dt:number,units:RepairUnit[])=>n.update(dt,side==='blue'?units:[],side==='orange'?units:[],side==='blue'?h:undefined,side==='orange'?h:undefined);
   step(5,[tank]);expect(s.owner).toBe('neutral');expect(h.hp).toBe(30);expect(tank.hp).toBe(50);
   for(let i=0;i<4;i++)step(1,[inf,tank]);expect(s.owner).toBe('neutral');step(1,[inf,tank]);expect(s.owner).toBe(side);
   const before=h.hp,armor=tank.hp;step(1,[inf,tank]);expect(h.hp-before).toBeCloseTo(12);expect(tank.hp-armor).toBeCloseTo(3);expect(inf.hp).toBe(50);
   expect(t.blue+t.orange).toBe(0);expect(t.posts.length).toBe(3);expect(t.supplyReady('A',side)).toBe(false);expect(n.captures[side]).toBe(1);
  }
 });
 it('stops service for hostile ground presence, not airborne aircraft, and never resurrects or repairs falling troops',()=>{
  const n=new RepairNetwork(new T.Scene()),s=n.sites[0];s.owner='blue';s.progress=1;
  const tank=unit('tank',0,s.z),dead=unit('tank',0,s.z,-28,0),fall=unit('tank',0,s.z,-28,20,2),hero={x:0,z:s.z,hp:50,maxHp:100,ground:false},enemy={x:0,z:s.z,hp:100,maxHp:100,ground:true};
  n.update(1,[tank,dead,fall],[],hero,enemy);expect(repairActive(s,'blue')).toBe(false);expect(hero.hp).toBe(50);expect(tank.hp).toBe(50);
  enemy.ground=false;n.update(1,[tank,dead,fall],[],hero,enemy);expect(hero.hp).toBe(62);expect(tank.hp).toBe(53);expect(dead.hp).toBe(0);expect(fall.hp).toBe(20);
  const raider=unit('tank',6,s.z);n.update(1,[tank],[raider],hero);expect(hero.hp).toBe(62);expect(s.owner).toBe('blue');
  hero.hp=99;tank.hp=99;n.update(1,[tank],[],hero);expect(hero.hp).toBe(100);expect(tank.hp).toBe(100);expect(n.healed.blue).toBeCloseTo(17);
  n.reset();expect(s.owner).toBe('neutral');expect(n.healed.blue).toBe(0);
 });
 it('does not progress capture against a defender and allows neutralization and recapture',()=>{
  const n=new RepairNetwork(new T.Scene()),s=n.sites[0],b=unit('infantry',-2,s.z),o=unit('infantry',2,s.z);
  n.update(5,[b],[o]);expect(s.contested).toBe(true);expect(s.progress).toBe(0);
  n.update(5,[b],[]);expect(s.owner).toBe('blue');
  n.update(5,[],[o]);expect(s.owner).toBe('neutral');n.update(5,[],[o]);expect(s.owner).toBe('orange');
 });
 it('keeps all opening infantry on the unsecured primary lane and accepts explicit airlift',()=>{
  const n=new RepairNetwork(new T.Scene()),s=n.sites[0],a=unit('infantry',-6,-21),b=unit('infantry',-8,-22);
  const posts:{z:number;owner:'neutral'|'blue'|'orange'}[]=[{z:-28,owner:'neutral'}];
  expect(n.orders([a],'blue',posts).size).toBe(0);expect(n.orders([a,b],'blue',posts).size).toBe(0);posts[0].owner='blue';const first=n.orders([a,b],'blue',posts);expect(first.size).toBe(1);expect(first.has(a)).toBe(true);b.root.position.x=-2;expect(n.orders([a,b],'blue',posts).has(a)).toBe(true);
  s.owner='blue';expect(n.orders([a,b],'blue',posts).size).toBe(0);n.reset();
  const landed={...unit('infantry',0,s.z,28),repairDrop:true};posts[0].owner='neutral';expect(n.orders([landed],'blue',posts).has(landed)).toBe(true);
 });
 it('keeps workshop collision accurate and routes through the open service apron',()=>{
  for(const s of repairStructures){expect(walkable(s.x,s.z)).toBe(false);const z=s.z-Math.sign(s.z)*3.1;expect(walkable(0,z)).toBe(true);let p={x:-6,z:s.z},nav=navigator();for(let i=0;i<300&&Math.hypot(p.x-6,p.z-s.z)>.4;i++){const wp=waypoint(nav,p.x,p.z,6,s.z,.05);if(wp)p=routeStep(nav,p.x,p.z,wp,.2);expect(walkable(p.x,p.z)).toBe(true);}expect(Math.hypot(p.x-6,p.z-s.z)).toBeLessThan(.45);}
 });
 it('real blue and orange infantry move to capture stations with shared orders',()=>{
  for(const side of ['blue','orange'] as const){
   const scene=new T.Scene(),t=new Territory(scene),a=new Army(scene,new T.Group()),c=new Combat(scene),m=new Match(),s=t.repairs.sites[0];a.auto.clear();a.credits=0;t.posts[0].owner=side;
   if(side==='blue')expect(a.spawnFormationUnit(deck[0],-6,-21,-28)).toBe(true);else expect(c.spawnUnit(deck[0],6,-21,-28)).toBe(true);
   for(let i=0;i<240&&s.owner!==side;i++){if(side==='blue')a.update(.05,-41,20,true,c,t,0,0,false,m);else c.update(.05,-41,20,false,10,14,[],false,m,t);t.repairs.update(.05,a.units,c.enemies);}
   expect(s.owner).toBe(side);
  }
 });
 it('prefers the faster friendly station over HQ and ignores neutral or threatened sites',()=>{
  const n=new RepairNetwork(new T.Scene()),[a,b]=n.sites;a.owner='orange';a.progress=-1;b.owner='orange';b.progress=-1;
  const p={x:0,z:2};expect(n.recoverySite(p,90,175,'orange')).toBe(b);
  b.orangeThreatened=true;expect(n.recoverySite(p,90,175,'orange')).toBe(a);
  a.owner='neutral';expect(n.recoverySite(p,90,175,'orange')).toBeUndefined();
  expect(n.recoverySite({x:44,z:0},90,175,'orange')).toBeUndefined();
 });
 it.each(['vanguard','bastion'] as const)('%s flies to a safe field site, heals to 85%%, and resumes its normal orders',frame=>{
  const scene=new T.Scene(),t=new Territory(scene),c=new Combat(scene),r=new Rival(scene,undefined,frame),m=new Match(),s=t.repairs.sites[1];
  s.owner='orange';s.progress=-1;r.root.position.set(17,5,s.z);r.hp=r.maxHp*.68;r.cards=[];r.credits=0;r.dispatchClock=1000;
  const before=r.hp,step=()=>{
   r.update(.05,t,c,m,[],-41,-20,false);
   const h={x:r.root.position.x,z:r.root.position.z,hp:r.hp,maxHp:r.maxHp,ground:r.ground&&r.form>.95};
   t.repairs.update(.05,[],[],undefined,h);r.hp=h.hp;
  };
  step();expect(r.state).toBe('RECOVER');expect(r.recoverySite).toBe(s.id);
  for(let i=0;i<160&&r.hp<r.maxHp*.85;i++)step();
  expect(r.hp).toBeGreaterThanOrEqual(r.maxHp*.85);expect(t.repairs.healed.orange).toBeCloseTo(r.hp-before);
  expect(Math.hypot(r.root.position.x-s.x,r.root.position.z-s.z)).toBeLessThan(7);
  step();expect(r.state).not.toBe('RECOVER');expect(r.recoverySite).toBeNull();
 });
 it('Bastion takes the safe field-repair route rather than aborting flight for nearby ground-only contact',()=>{
  const scene=new T.Scene(),t=new Territory(scene),c=new Combat(scene),r=new Rival(scene,undefined,'bastion'),m=new Match(),s=t.repairs.sites[1];
  s.owner='orange';s.progress=-1;r.root.position.set(17,5,s.z);r.hp=r.maxHp*.68;r.cards=[];
  r.update(.05,t,c,m,[],29,s.z,true);
  expect(r.state).toBe('RECOVER');expect(r.recoverySite).toBe(s.id);expect(r.ground).toBe(false);expect(r.root.position.x).toBeLessThan(17);
 });
 it.each(['vanguard','bastion'] as const)('%s keeps ground form while recovering inside the safe service zone',frame=>{
  const scene=new T.Scene(),t=new Territory(scene),c=new Combat(scene),r=new Rival(scene,undefined,frame),m=new Match(),s=t.repairs.sites[0];
  s.owner='orange';s.progress=-1;r.root.position.set(0,0,s.z);r.ground=true;r.form=1;r.hp=r.maxHp*.6;r.cards=[];
  r.update(.05,t,c,m,[],-41,20,false);expect(r.state).toBe('RECOVER');expect(r.recoverySite).toBe(s.id);expect(r.ground).toBe(true);
 });
 it.each(['vanguard','bastion'] as const)('%s chooses a useful safe station and falls back to HQ when it becomes threatened',frame=>{
  const scene=new T.Scene(),t=new Territory(scene),c=new Combat(scene),r=new Rival(scene,undefined,frame),m=new Match(),s=t.repairs.sites[0];s.owner='orange';s.progress=-1;r.root.position.set(0,5,s.z);r.hp=r.maxHp*.63;r.credits=0;r.dispatchClock=100;
  r.update(.05,t,c,m,[],-41,20,false);expect(r.state).toBe('RECOVER');expect(r.recoverySite).toBe(s.id);expect(r.root.position.x).toBe(0);
  s.orangeThreatened=true;r.update(.05,t,c,m,[],-41,20,false);expect(r.recoverySite).toBeNull();expect(r.root.position.x).toBeGreaterThan(0);
 });
});

it('keeps facility range graphics hidden by default and preserves capture and service rules',()=>{const scene=new T.Scene(),t=new Territory(scene);for(const p of t.posts)expect(p.ring.visible).toBe(false);for(const s of t.repairs.sites){expect(s.ring.visible).toBe(false);expect(s.captureRing.visible).toBe(false);}const site=t.repairs.sites[0];site.owner='blue';site.progress=1;expect(t.repairs.serviceAt(site,'blue')).toBe(site);t.repairs.update(.2,[],[]);expect(site.ring.visible).toBe(false);expect(site.captureRing.visible).toBe(false);});
