import {describe,it,expect} from 'vitest';
import * as T from 'three';
import {walkable,LANES,navigator,waypoint,routeStep,landingPoint,canLand,setCitySolid} from './map';
import {citySites} from './city-layout';
import {Army,deck} from './army';
import {Combat} from './combat';
import {Rival} from './rival';
import {Territory} from './territory';
import {Match} from './match';
describe('navigation recovery',()=>{
 it('actually walks around each outpost from both directions despite crowd steering',()=>{
  for(const lane of LANES)for(const side of [-1,1]){
   let p={x:side*5,z:lane+.22};const goal={x:-side*5,z:lane+.22},nav=navigator();
   for(let i=0;i<420&&Math.hypot(p.x-goal.x,p.z-goal.z)>.4;i++){
    const wp=waypoint(nav,p.x,p.z,goal.x,goal.z,.05);
    if(wp)p=routeStep(nav,p.x,p.z,wp,.17,side*.75,-.85);
    expect(walkable(p.x,p.z)).toBe(true);
   }
   expect(Math.hypot(p.x-goal.x,p.z-goal.z)).toBeLessThan(.45);
  }
 });
 it('travels through both mirrored HQ approaches with repeated movement steps',()=>{
  for(const side of [-1,1]){
   let p={x:side*30,z:0};const goal={x:side*47,z:0},nav=navigator();
   for(let i=0;i<500&&Math.hypot(p.x-goal.x,p.z-goal.z)>.4;i++){
    const wp=waypoint(nav,p.x,p.z,goal.x,goal.z,.05);if(wp)p=routeStep(nav,p.x,p.z,wp,.2,0,.6);
    expect(walkable(p.x,p.z)).toBe(true);
   }
   expect(Math.hypot(p.x-goal.x,p.z-goal.z)).toBeLessThan(.45);
  }
 });
 it('recovers from an invalid position and resolves a blocked landing anchor',()=>{
  const nav=navigator(),wp=waypoint(nav,0,0,5,0,.05)!;const p=routeStep(nav,0,0,wp,.2);expect(walkable(p.x,p.z)).toBe(true);
  const land=landingPoint(0,0)!;expect(Math.hypot(land.x,land.z)).toBeGreaterThan(0);expect(walkable(land.x,land.z+.55)).toBe(true);expect(walkable(land.x,land.z-.55)).toBe(true);expect(walkable(land.x+.55,land.z)).toBe(true);expect(walkable(land.x-.55,land.z)).toBe(true);
 });
});
function setup(){const scene=new T.Scene(),a=new Army(scene,new T.Group()),c=new Combat(scene),r=new Rival(scene),t=new Territory(scene),m=new Match();r.root.position.set(5,5,0);r.credits=0;r.dispatchClock=100;r.escortLane=0;r.escortTime=100;a.spawnFormationUnit(deck[1],-5,0,0);const u=a.units[0];const step=()=>{u.hp=u.card.hp;r.update(.05,t,c,m,a.units,-41,25,false);};return {r,u,step};}
describe('rival transformation commitment',()=>{
 it('finishes landing, tolerates intermittent contact, then takes off after sustained contact loss',()=>{
  const {r,u,step}=setup();step();expect(r.ground).toBe(true);expect(r.form).toBeGreaterThan(0);
  u.root.position.x=-35;for(let i=0;i<5;i++)step();expect(r.ground).toBe(true);
  u.root.position.x=-5;for(let i=0;i<15;i++)step();expect(r.form).toBe(1);
  for(let i=0;i<70;i++){u.root.position.x=i%8<3?-35:-5;step();expect(r.form).toBe(1);}
  u.root.position.x=-35;for(let i=0;i<65;i++)step();expect(r.ground).toBe(false);expect(r.form).toBe(0);
 });
 it('urgent recovery completes the current transition before takeoff',()=>{
  const {r,step}=setup();step();r.hp=10;step();expect(r.ground).toBe(true);expect(r.form).toBeGreaterThan(.05);
  for(let i=0;i<35;i++)step();expect(r.state).toBe('RECOVER');expect(r.ground).toBe(false);expect(r.form).toBe(0);
 });
});

 describe('landing footprint cache',()=>{
 it('matches the original nearest-footprint search as a moving anchor crosses blocked terrain and city geometry changes',()=>{
  function reference(x:number,z:number){if(canLand(x,z))return {x,z};let best:{x:number;z:number}|null=null,d=Infinity;for(let i=-6;i<=6;i++)for(let j=-6;j<=6;j++){const a=Math.round(x)+i,b=Math.round(z)+j,dd=(a-x)**2+(b-z)**2;if(dd<d&&canLand(a,b)){best={x:a,z:b};d=dd;}}return best;}
  const site=citySites[3];const check=()=>{for(const [x,z] of [[0,0],[12,5],[60,39],[site.x,site.z],[site.x+site.w/2,site.z]])for(let i=0;i<8;i++){const a=x+i*.11,b=z-i*.08;expect(landingPoint(a,b)).toEqual(reference(a,b));}};
  try{check();setCitySolid(site,false);check();}finally{setCitySolid(site,true);}check();
 });
});
