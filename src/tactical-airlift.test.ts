import {describe,it,expect} from 'vitest';
import * as T from 'three';
import {Army,deck} from './army';
import {Combat} from './combat';
import {Territory} from './territory';
import {Rival} from './rival';
import {Match} from './match';
import {planAirlift,defenseGoal,airliftLanding,localHQRelief} from './tactical-airlift';
import {walkable} from './map';
function setup(){const scene=new T.Scene(),c=new Combat(scene),r=new Rival(scene),t=new Territory(scene),m=new Match(),a=new Army(scene,new T.Group());r.credits=0;r.dispatchClock=100;c.rival=r;return {scene,c,r,t,m,a};}
describe('tactical field transport',()=>{
 it('extracts and restores the same unit, respecting flight, distance, capacity and health',()=>{
  const {scene,c,r}=setup();c.spawnUnit(deck[1],24,0,0);const u=c.enemies[0];u.hp=61;u.cd=.7;u.shield=10;u.shieldTime=2;
  r.root.position.set(30,5,0);expect(r.pickupField(c,u)).toBe(false);
  r.root.position.set(24,5,0);r.ground=true;expect(r.pickupField(c,u)).toBe(false);r.ground=false;
  expect(r.pickupField(c,u)).toBe(true);expect(c.enemies).toHaveLength(0);expect(u.root.parent).toBeNull();expect(u.carried).toBe(true);expect(r.cargo).toEqual([deck[1]]);
  c.damageEnemy(u,99);expect(u.hp).toBe(61);expect(c.kills).toBe(0);
  r.root.position.set(12,5,14);expect(r.drop(c)).toBe(0);expect(r.cargo).toHaveLength(1);
  r.root.position.set(4.3,5,28);r.lane=28;expect(r.drop(c)).toBe(1);expect(c.enemies[0]).toBe(u);expect(u.root.parent).toBe(scene);expect(u.hp).toBe(61);expect(u.cd).toBe(.7);expect(u.shield).toBe(10);expect(u.lane).toBe(28);expect(u.fall).toBe(4);expect(r.fieldDeployed).toBe(1);expect(r.freshDeployed).toBe(0);
  expect(r.pickupField(c,u)).toBe(false);
 });
 it('preserves unit cap and cargo on failed drop; fresh stock and transfers have separate XP counters',()=>{
  const {c,r}=setup();c.spawnUnit(deck[0],24,0,0);const u=c.enemies[0];r.root.position.set(24,5,0);r.capacity=1;expect(r.pickupField(c,u)).toBe(true);c.spawnUnit(deck[1],25,0,0);expect(r.pickupField(c,c.enemies[0])).toBe(false);
  c.unitCap=1;expect(r.drop(c)).toBe(0);expect(r.cargo.length).toBe(1);c.unitCap=36;r.capacity=3;r.cargo.push(deck[1]);expect(r.drop(c)).toBe(2);expect(r.deployed).toBe(2);expect(r.fieldDeployed).toBe(1);expect(r.freshDeployed).toBe(1);
 });
 it('plans a useful paid infantry transfer instead of removing a front-line capturer',()=>{
  const {c,r,t}=setup();c.spawnUnit(deck[0],24,0,0);c.spawnUnit(deck[0],4,0,0);const rear=c.enemies[0],front=c.enemies[1];r.root.position.set(24,5,0);
  const plan=planAirlift(r.root.position,t,c.enemies,[],null,()=>true);expect(plan?.unit).toBe(rear);expect(['capture','repair']).toContain(plan?.goal.kind);expect(plan?.unit).not.toBe(front);
  expect(planAirlift(r.root.position,t,c.enemies,[],null,()=>false)).toBeNull();
 });
 it('actually picks up, flies and redeploys a paid squad with zero stock',()=>{
  const {c,r,t,m}=setup();c.spawnUnit(deck[0],24,0,0);c.spawnUnit(deck[0],4,0,0);const u=c.enemies[0];u.hp=30;r.root.position.set(24,5,0);
  for(let i=0;i<240&&r.fieldDeployed===0;i++){r.credits=0;r.update(.05,t,c,m,[],-41,20,false);}
  expect(r.fieldLoaded).toBe(1);expect(r.fieldDeployed).toBe(1);expect(r.freshDeployed).toBe(0);expect(r.ready).toHaveLength(0);expect(c.enemies).toContain(u);expect(u.hp).toBe(30);expect(u.fall).toBeGreaterThan(0);expect(walkable(u.root.position.x,u.root.position.z)).toBe(true);expect(c.enemies).toHaveLength(2);
 });
 it('prioritizes threatened HQ and lands on legal terrain',()=>{
  const {c,a,r,t}=setup();a.spawnFormationUnit(deck[1],43,0,0);c.spawnUnit(deck[1],22,0,0);r.root.position.set(22,5,0);
  const hq=defenseGoal(a.units,null)!;expect(hq.kind).toBe('defend');
  const plan=planAirlift(r.root.position,t,c.enemies,a.units,hq,()=>true);expect(plan?.goal.kind).toBe('defend');
  const pos=airliftLanding(hq,c.enemies,a.units)!;expect(walkable(pos.x,pos.z)).toBe(true);
 });
 it('clears cargo and mission on death/reset without respawning carried troops',()=>{
  const {c,r,t,m}=setup();c.spawnUnit(deck[0],24,0,0);r.root.position.set(24,5,0);expect(r.pickupField(c,c.enemies[0])).toBe(true);r.hp=0;r.update(.05,t,c,m,[],-41,20,false);expect(r.cargo).toHaveLength(0);expect(c.enemies).toHaveLength(0);r.reset();expect(r.fieldLoaded).toBe(0);expect(r.fieldDeployed).toBe(0);
 });
});

it('rival successful forward airlift creates the same automatic support opportunity as player',()=>{const {c,r,t}=setup();r.cargo.push(deck[0]);r.root.position.set(4.3,5,28);r.lane=28;expect(r.drop(c)).toBe(1);c.enemies[0].fall=0;r.ready.push(deck[1]);r.dispatchClock=0;r['produce'](.5,t,c,20,[]);expect(r.tactics.plan?.reason).toBe('airlift');expect(r.tactics.plan?.lane).toBe(28);expect(r.tactics.airliftDispatches).toBe(1);expect(r.autoDeployed).toBe(1);});

it('uses mirrored local HQ relief on both teams without recalling distant units',()=>{const {c,a}=setup();expect(a.spawnFormationUnit(deck[1],43,0,0)).toBe(true);expect(c.spawnUnit(deck[1],-43,0,0)).toBe(true);const red=defenseGoal(a.units,null,1),blue=defenseGoal(c.enemies,null,-1);expect(red).toMatchObject({x:44,z:5});expect(blue).toMatchObject({x:-44,z:5});expect(localHQRelief(a.units[0],blue,-1)).toBe(false);expect(localHQRelief(c.enemies[0],red,1)).toBe(false);a.units[0].root.position.x=-43;c.enemies[0].root.position.x=43;expect(localHQRelief(a.units[0],blue,-1)).toBe(true);expect(localHQRelief(c.enemies[0],red,1)).toBe(true);});
it('HQ ground turrets are mirrored, stop at the new perimeter and leave approaching armor time to engage',()=>{const {c,a,t,m}=setup();c.rival=null;expect(a.spawnFormationUnit(deck[1],43,0,0)).toBe(true);expect(c.spawnUnit(deck[1],-43,0,0)).toBe(true);const b=a.units[0],r=c.enemies[0];b.root.position.set(38,0,0);r.root.position.set(-38,0,0);c.update(.016,0,30,false,10,14,a.units,false,m,t);expect(b.hp).toBe(100);expect(r.hp).toBe(100);b.root.position.set(43,0,0);r.root.position.set(-43,0,0);c.update(.016,0,30,false,10,14,a.units,false,m,t);expect(b.hp).toBe(92);expect(r.hp).toBe(92);c.update(.016,0,30,false,10,14,a.units,false,m,t);expect(b.hp).toBe(92);expect(r.hp).toBe(92);});

it('screened tanks on both sides deal real HQ damage despite a distant defender when supply is secured',()=>{for(const side of [1,-1] as const){const {c,a,t,m}=setup();c.rival=null;a.auto.clear();a.income=0;const owner=side===1?'blue':'orange';for(const p of t.posts.slice(0,2)){p.owner=owner;p.supplyTime=12;}const spawn=(card:typeof deck[number],x:number,z:number)=>side===1?a.spawnFormationUnit(card,x,z,0):c.spawnUnit(card,x,z,0);expect(spawn(deck[1],side*43,0)).toBe(true);expect(spawn(deck[0],side*42,2)).toBe(true);expect(spawn(deck[3],side*41,-2)).toBe(true);expect(side===1?c.spawnUnit(deck[1],49,5,0):a.spawnFormationUnit(deck[1],-49,5,0)).toBe(true);const tank=side===1?a.units[0]:c.enemies[0];tank.cd=0;if(side===1)a.update(.016,-41,28,true,c,t,0,0,false,m);else c.update(.016,41,28,false,10,14,a.units,false,m,t);expect(m.hqDamage[side===1?'orange':'blue'].ground).toBeGreaterThan(0);}});
