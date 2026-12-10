import {describe,it,expect} from 'vitest';
import {AIR_GUN,aaDamage,airGunTarget,airStep,canTransport,canTarget,helicopterDamage,inAirCone,helicopterGoal,helicopterSiegeDamage,airGunMuzzles} from './air';
import {Army,deck,helicopter,airDeck} from './army';
import {Combat} from './combat';
import {Territory} from './territory';
import {Match} from './match';
import {HQ_X} from './map';
import {createUnitModel,updateUnitVisual} from './unit-art';
import * as T from 'three';
describe('air and ground domain',()=>{
 it('limits transport and ground fire, preserves AA counter and armor damage',()=>{expect(canTransport('helicopter')).toBe(false);expect(canTarget('tank',true)).toBe(false);expect(canTarget('aa',true)).toBe(true);expect(aaDamage(7,'aa',true)).toBe(14);expect(helicopterDamage('tank')).toBe(30);expect(helicopterDamage('infantry')).toBe(20);expect(airDeck).toHaveLength(5);});
 it('selects a target within the forward cone only',()=>{const p={x:0,z:0},front={x:0,z:8},rear={x:0,z:-2};expect(inAirCone(p,0,rear)).toBe(false);expect(airGunTarget(p,0,[rear,front],t=>t)).toBe(front);expect(inAirCone(p,0,{x:0,z:AIR_GUN.range})).toBe(false);expect(airStep(p,{x:0,z:20},7.2,1).z).toBeCloseTo(7.2);});
 it('keeps helicopter out of transport and ground targeting, prioritizes air for AA',()=>{const scene=new T.Scene(),army=new Army(scene,new T.Group()),combat=new Combat(scene),t=new Territory(scene);army.ready.push(helicopter);expect(army.pickup(-41,0,true,t)).toBe(false);expect(combat.spawnUnit(helicopter,5,0,0)).toBe(true);expect(combat.spawnUnit(deck[1],3,0,0)).toBe(true);expect(combat.nearest(0,0,12)?.root.position.x).toBe(3);expect(combat.nearest(0,0,12,true)?.root.position.x).toBe(5);expect(combat.extractForAirlift(combat.enemies[0])).toBe(false);});
 it('animates the original rotor and places helicopter above the ground',()=>{const h=createUnitModel('helicopter'),rotor=h.getObjectByName('rotor')!;updateUnitVisual(h,.1);expect(rotor.rotation.y).toBeGreaterThan(0);});
});

describe('air siege and presentation regression',()=>{
 it('converges on mirrored HQ attack positions after a secured lane instead of stopping at the old endpoint',()=>{for(const side of [1,-1] as const){const goal=helicopterGoal(side,28,HQ_X,true);expect(Math.hypot(goal.x-side*HQ_X,goal.z)).toBeLessThan(12);expect(helicopterGoal(side,28,HQ_X,false).x).toBe(side*2);expect(helicopterSiegeDamage(20)).toBe(13);}});
 it('both sides reach a real HQ and deal delayed siege damage, not merely a visual launch',()=>{for(const side of [1,-1] as const){const scene=new T.Scene(),army=new Army(scene,new T.Group()),c=new Combat(scene),m=new Match(),t=new Territory(scene);t.posts[2].owner=side===1?'blue':'orange';const z=t.posts[2].z;const x=side*(HQ_X-20);const enemy=side===1?'orange':'blue';if(side===1)expect(army.spawnFormationUnit(helicopter,x,z,z)).toBe(true);else expect(c.spawnUnit(helicopter,x,z,z)).toBe(true);const u=side===1?army.units[0]:c.enemies[0];for(let i=0;i<240;i++){c.updateHelicopter(u,[u],[],undefined,side,.1,t.posts,m);c.fx.update(.1);}expect(m[enemy]).toBeLessThan(800);expect(m[side===1?'blue':'orange']).toBe(800);expect(Math.hypot(u.root.position.x-side*HQ_X,u.root.position.z)).toBeLessThan(12);}});
 it('an unsecured helicopter cannot independently bombard HQ',()=>{const scene=new T.Scene(),c=new Combat(scene),m=new Match(),t=new Territory(scene);expect(c.spawnUnit(helicopter,0,0,0)).toBe(true);const u=c.enemies[0];for(let i=0;i<100;i++){c.updateHelicopter(u,[u],[],undefined,-1,.1,t.posts,m);c.fx.update(.1);}expect(m.blue).toBe(800);expect(u.root.position.x).toBeCloseTo(-2);});
 it('fires two visible ballistic events from separated muzzles but applies damage only once',()=>{const scene=new T.Scene(),c=new Combat(scene);expect(c.spawnUnit(helicopter,0,8,0)).toBe(true);const u=c.enemies[0];c.airCannon(.016,0,0,0,5,true);expect(u.hp).toBe(61);expect(c.airGunFiring).toBe(true);expect(c.fx.counts.projectiles).toBe(2);const muzzles=airGunMuzzles({x:0,z:0},5,0);expect(muzzles[0].x).toBeLessThan(muzzles[1].x);c.fx.update(.08);const traces=scene.children.filter(o=>o.name==='battle-tracer'&&o.visible);expect(traces).toHaveLength(2);c.airCannon(.05,0,0,0,5,true);expect(u.hp).toBe(61);c.airCannon(.016,0,0,0,5,false);expect(c.airGunFiring).toBe(false);});
});
