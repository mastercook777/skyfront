import {describe,it,expect} from 'vitest';
import * as T from 'three';
import {Army,deck,heavyTank,rocketInfantry,helicopter,type Card} from './army';
import {Rival} from './rival';
import {Combat} from './combat';
import {Territory} from './territory';
import {planSquad,SquadBay,SQUAD_SECONDS,type SquadState} from './squad';

const [inf,tank,art,aa,rep]=deck;
const trio=[tank,heavyTank,rep];
const plan=(cards:Card[])=>planSquad(cards,new Map());
const member=(card:Card)=>({card,hp:Number(card.hp),fall:0,carried:false} as SquadState&{card:Card;hp:number;fall:number;carried:boolean});
const group=(cards:Card[]=trio)=>new Map(cards.map((card,i)=>[i,member(card)]));
function field(){
 const scene=new T.Scene(),army=new Army(scene,new T.Group()),combat=new Combat(scene),rival=new Rival(scene),territory=new Territory(scene);
 army.auto.clear();army.dispatchClock=100;combat.rival=rival;
 return {army,combat,rival,territory};
}

describe('automatic squad selection',()=>{
 it('groups variants without requiring a particular loading order',()=>{
  expect(plan([heavyTank,rep,tank])).toMatchObject({core:'armor',aux:'repair',damageTaken:.8,repairRate:1.4});
  expect(plan([inf,aa,rocketInfantry])).toMatchObject({core:'assault',aux:'fire',speed:1.2,rate:1.12});
  expect(plan([art,inf,aa])).toMatchObject({core:'fire',aux:'assault',rate:1.25,speed:1.15});
  expect(plan([aa,rep,tank])).toMatchObject({core:'combined',rate:1.1,damageTaken:.9});
  expect(plan([inf,inf,inf])).toMatchObject({core:'assault',aux:null});
 });
 it('keeps short, non-transportable and unmatched loads normal',()=>{
  for(const cards of [[tank,tank],[tank,rep,rep],[rep,rep,rep],[tank,inf,aa],[tank,tank,helicopter]])
   expect(plan(cards)).toBeNull();
 });
 it('keeps a valid original trio and fills a missing role from slot four',()=>{
  expect(plan([...trio,inf])?.slots).toEqual([0,1,2]);
  expect(plan([inf,aa,tank,tank])).toMatchObject({slots:[0,2,3],core:'armor',aux:'assault'});
  const cargo=[inf,tank,tank,rep],units=group(cargo);
  units.get(0)!.squadUsed=true;
  expect(planSquad(cargo,units)).toMatchObject({slots:[1,2,3],aux:'repair'});
 });
 it('does not silently form another trio after a partial deployment',()=>{
  const bay=new SquadBay(),cargo=[...trio,inf],units=group(cargo);
  units.delete(2);
  bay.unload(plan(cargo),units);bay.tick(.5);
  expect(bay.active).toBeNull();
  expect([...units.values()].some(u=>u.squadUsed)).toBe(false);
 });
});

describe('one active squad per pilot',()=>{
 it('starts on touchdown and never silently queues a second drop',()=>{
  const bay=new SquadBay(),units=group(),next=group();
  units.get(2)!.fall=1;
  bay.unload(plan(trio),units);bay.tick(2);
  expect(bay.report()).toHaveLength(0);
  units.get(2)!.fall=0;bay.tick(.1);
  expect(bay.seconds).toBe(SQUAD_SECONDS);
  bay.tick(3);
  bay.unload(plan(trio),next);
  expect(bay.seconds).toBe(SQUAD_SECONDS-3);
  bay.tick(SQUAD_SECONDS-3);
  expect(bay.active).toBeNull();
  expect([...units.values()].every(u=>u.squadUsed&&!u.squad)).toBe(true);
  expect(planSquad(trio,units)).toBeNull();
  expect([...next.values()].some(u=>u.squadUsed)).toBe(false);
  expect(bay.report()).toHaveLength(1);
  bay.unload(plan(trio),next);bay.tick(.1);
  expect(bay.report()).toHaveLength(2);
 });
 it('ends on loss of the final member and clears on reset',()=>{
  const bay=new SquadBay(),units=group();
  bay.unload(plan(trio),units);bay.tick(.1);
  for(const u of units.values())u.hp=0;
  bay.tick(.1);expect(bay.active).toBeNull();
  bay.reset();expect(bay.report()).toHaveLength(0);
 });
 it('protects only the indicated three units and rejects blocked drops',()=>{
  const {army,combat,territory}=field();
  army.capacity=4;army.cargo=[inf,aa,tank,tank];
  expect(army.drop(12,14,true,5)).toBe(false);
  expect(army.cargo).toHaveLength(4);
  expect(army.drop(-20,0,true,5)).toBe(true);
  for(let i=0;i<30;i++)army.update(1/60,-41,0,true,combat,territory);
  expect(army.units.map(u=>!!u.squad)).toEqual([true,false,true,true]);
  for(const u of army.units)combat.damageFriend(u,10);
  expect(army.units.map(u=>u.card.hp-u.hp)).toEqual([8,10,8,8]);
  const u=army.units[0],p=u.root.position;
  expect(army.pickup(p.x,p.z,true)).toBe(true);
  expect(u.squad).toBeUndefined();
  expect(u.squadUsed).toBe(true);
  expect(army.squad.active).toBeTruthy();
  expect(army.drop(4.3,28,true,5)).toBe(true);
  expect(u.squad).toBeUndefined();
  expect(army.squad.report()).toHaveLength(1);
 });
 it('keeps both pilots independent and applies the same protection and expiry',()=>{
  const {army,combat,rival}=field();
  army.cargo=[...trio];rival.cargo=[...trio];
  rival.root.position.set(20,5,0);
  expect(army.drop(-20,0,true,5)).toBe(true);
  expect(rival.drop(combat)).toBe(3);
  for(const u of [...army.units,...combat.enemies])u.fall=0;
  const blue=army.units[0],orange=combat.enemies[0];
  for(const bay of [army.squad,rival.squad])bay.tick(.1);
  combat.damageEnemy(orange,20);combat.damageFriend(blue,20);
  expect([blue.hp,orange.hp]).toEqual([84,84]);
  rival.squad.tick(SQUAD_SECONDS);
  combat.damageEnemy(orange,20);combat.damageFriend(blue,20);
  expect([blue.hp,orange.hp]).toEqual([68,64]);
  army.reset();expect(blue.squad).toBeUndefined();expect(army.squad.active).toBeNull();
 });
 it('accelerates capture after the usual cap but never through contest',()=>{
  const {army,combat,territory}=field();
  army.cargo=[inf,inf,tank];army.drop(-20,0,true,5);
  for(const [i,u] of army.units.entries()){u.fall=0;u.root.position.set(-4,0,(i-1)*2);}
  army.squad.tick(.1);territory.update(.5,army.units,combat);
  const post=territory.posts.find(p=>p.z===0)!;
  expect(post.progress).toBeCloseTo(.25);
  expect(combat.spawnUnit(tank,4.3,0,0)).toBe(true);territory.update(.5,army.units,combat);
  expect(post.progress).toBeCloseTo(.25);
 });
});
