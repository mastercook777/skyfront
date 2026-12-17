import {describe,it,expect} from 'vitest';
import * as T from 'three';
import {Combat,type Enemy} from './combat';
import {Rival} from './rival';
import {Territory} from './territory';
import {Match,applyArmorUpgrade,RESPAWN_SECONDS} from './match';
import {baseHeroHP,HERO_BASE_HP,heroDeckForFrame,type HeroFrame} from './hero';
import {heavyTank,deck,type Card} from './army';
import {navigator,nearestLane} from './map';
import {PILOT_TICK} from './sim';

describe('chassis base durability and recovery',()=>{
 it('applies distinct full starting HP in both aircraft and ground combat, and resets to base',()=>{
  for(const frame of ['vanguard','bastion'] as const){
   const c=new Combat(new T.Scene(),undefined,frame),base=baseHeroHP(frame);
   expect([c.hp,c.maxHp]).toEqual([base,base]);
   for(const ground of [false,true]){
    c.update(PILOT_TICK,0,0,ground,10,14,[],false,undefined,undefined,false,true);
    expect(c.hp).toBe(base);
   }
   c.damagePlayer(40);expect(c.hp).toBe(base-40);
   const upgraded=applyArmorUpgrade(c.hp,c.maxHp);c.hp=upgraded.hp;c.maxHp=upgraded.maxHp;
   expect(c.maxHp).toBe(base+25);expect(c.hp).toBe(base-15);
   c.damagePlayer(1000);expect(c.hp).toBe(0);
   const match=new Match();expect(match.tickRespawn(.01,false)).toBe(false);expect(match.tickRespawn(RESPAWN_SECONDS,false)).toBe(true);
   c.restoreFullHealth();expect(c.hp).toBe(base+25);
   c.reset();expect([c.hp,c.maxHp]).toEqual([base,base]);
  }
  expect(HERO_BASE_HP).toEqual({vanguard:150,bastion:175});
 });
 it('enemy Vanguard starts and resets at 150, respawns with armor upgrade still applied',()=>{
  const scene=new T.Scene(),r=new Rival(scene),c=new Combat(scene),territory=new Territory(scene),match=new Match();
  expect([r.hp,r.maxHp]).toEqual([150,150]);
  const upgraded=applyArmorUpgrade(r.hp,r.maxHp);r.hp=upgraded.hp;r.maxHp=upgraded.maxHp;
  r.credits=0;r.dispatchClock=100;r.hp=0;r.respawn=.05;
  r.update(.05,territory,c,match,[],-41,20,false);
  expect([r.hp,r.maxHp]).toEqual([175,175]);
  r.reset();expect([r.hp,r.maxHp]).toEqual([150,150]);
 });
 it.each(['vanguard','bastion'] as const)('uses the same latched level timer for both teams on %s',frame=>{
  const scene=new T.Scene(),r=new Rival(scene,undefined,frame),c=new Combat(scene),t=new Territory(scene),m=new Match();
  r.cards=[];
  for(const [index,seconds] of [7,9,11,13,15,17].entries()){
   r.hero.chosen=heroDeckForFrame(frame).slice(0,index);
   r.hp=0;
   const tick=()=>r.update(PILOT_TICK,t,c,m,[],-41,20,false);
   tick();
   expect(m.tickRespawn(PILOT_TICK,false,index+1)).toBe(false);
   expect([m.respawnDuration,m.respawn,r.respawn]).toEqual([seconds,seconds,seconds]);
   // Changing level during a countdown must not change this deployment.
   r.hero.chosen=[];
   for(let i=1;i<seconds*60;i++){tick();m.tickRespawn(PILOT_TICK,false,1);}
   expect(r.hp).toBe(0);
   expect(r.respawn).toBeCloseTo(PILOT_TICK);
   expect(m.respawn).toBeCloseTo(PILOT_TICK);
   expect(m.respawnDuration).toBe(seconds);
   tick();
   expect(m.tickRespawn(PILOT_TICK,false,1)).toBe(true);
   expect(r.hp).toBe(r.maxHp);
  }
  expect(m.deaths).toBe(6);
  m.tickRespawn(PILOT_TICK,false,6);m.reset();
  expect([m.respawn,m.respawnDuration,m.deaths]).toEqual([0,7,0]);
 });
 it('ordinary army focus fire uses the raised chassis HP, without decreasing unit damage',()=>{
  function timeToDefeat(frame:HeroFrame,card:Card){
   const c=new Combat(new T.Scene(),undefined,frame);
   const positions=Array.from({length:3},(_,i)=>new T.Vector3(Math.cos(i*2*Math.PI/3)*5,0,Math.sin(i*2*Math.PI/3)*5));
   c.enemies=positions.map(p=>{const root=new T.Group();root.position.copy(p);return {root,card,hp:card.hp,shield:0,shieldTime:0,fall:0,homeX:p.x,homeZ:p.z,phase:0,cd:0,lane:nearestLane(p.z),assault:false,bar:new T.Mesh(),heading:0,nav:navigator()} satisfies Enemy});
   let t=0;try{for(let i=1;i<=600;i++){
    c.enemies.forEach((e,j)=>e.root.position.copy(positions[j]));c.beginExchange();c.update(PILOT_TICK,0,0,true,0,0);c.resolveExchange();t=i*PILOT_TICK;
    if(i===1)expect(c.hp).toBe(baseHeroHP(frame)-3*card.damage);
    if(c.hp<=0)break;
   }return t;}finally{c.clear()}
  }
  expect(timeToDefeat('vanguard',deck[1])).toBeCloseTo(3.3167);
  expect(timeToDefeat('bastion',deck[1])).toBeCloseTo(3.3167);
  expect(timeToDefeat('vanguard',heavyTank)).toBeCloseTo(2.95);
  expect(timeToDefeat('bastion',heavyTank)).toBeCloseTo(2.95);
 });
});
