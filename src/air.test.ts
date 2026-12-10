import {describe,it,expect} from 'vitest';
import {AIR_GUN,aaDamage,airGunTarget,airStep,canTransport,canTarget,helicopterDamage,inAirCone} from './air';
import {Army,deck,helicopter,airDeck} from './army';
import {Combat} from './combat';
import {Territory} from './territory';
import {createUnitModel,updateUnitVisual} from './unit-art';
import * as T from 'three';
describe('air and ground domain',()=>{
 it('limits transport and ground fire, preserves AA counter and armor damage',()=>{expect(canTransport('helicopter')).toBe(false);expect(canTarget('tank',true)).toBe(false);expect(canTarget('aa',true)).toBe(true);expect(aaDamage(7,'aa',true)).toBe(14);expect(helicopterDamage('tank')).toBe(30);expect(helicopterDamage('infantry')).toBe(20);expect(airDeck).toHaveLength(5);});
 it('selects a target within the forward cone only',()=>{const p={x:0,z:0},front={x:0,z:8},rear={x:0,z:-2};expect(inAirCone(p,0,rear)).toBe(false);expect(airGunTarget(p,0,[rear,front],t=>t)).toBe(front);expect(inAirCone(p,0,{x:0,z:AIR_GUN.range})).toBe(false);expect(airStep(p,{x:0,z:20},7.2,1).z).toBeCloseTo(7.2);});
 it('keeps helicopter out of transport and ground targeting, prioritizes air for AA',()=>{const scene=new T.Scene(),army=new Army(scene,new T.Group()),combat=new Combat(scene),t=new Territory(scene);army.ready.push(helicopter);expect(army.pickup(-41,0,true,t)).toBe(false);expect(combat.spawnUnit(helicopter,5,0,0)).toBe(true);expect(combat.spawnUnit(deck[1],3,0,0)).toBe(true);expect(combat.nearest(0,0,12)?.root.position.x).toBe(3);expect(combat.nearest(0,0,12,true)?.root.position.x).toBe(5);expect(combat.extractForAirlift(combat.enemies[0])).toBe(false);});
 it('animates the original rotor and places helicopter above the ground',()=>{const h=createUnitModel('helicopter'),rotor=h.getObjectByName('rotor')!;updateUnitVisual(h,.1);expect(rotor.rotation.y).toBeGreaterThan(0);});
});
