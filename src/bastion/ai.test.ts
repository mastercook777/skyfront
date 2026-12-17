import {describe,it,expect} from 'vitest';
import * as T from 'three';
import {BastionAttackAI,BASTION_AI_AIM_SECONDS,chooseBastionSector} from './ai';
import {BASTION_TEST_RELOAD,FULL_SALVO_SECONDS,FULL_SALVO_WAVES,inSalvoSector} from './full-salvo';
import {Hero,bastionHeroDeck} from '../hero';
import {Combat} from '../combat';
import {Rival} from '../rival';
import {Territory} from '../territory';
import {Match} from '../match';
import {PILOT_TICK} from '../sim';
import {Army,deck,heavyTank} from '../army';
import {landingPoint} from '../map';

const contact=(x:number,z:number,hero=false,air=false)=>({x,z,hero,air});
const origin={x:0,z:0};

describe('BASTION opponent combat AI',()=>{
 it('prefers a clustered army sector, can punish a grounded hero, and ignores isolated minor targets',()=>{
  const army=[contact(0,11),contact(4,12),contact(-5,12),contact(0,-9,true)];
  const choice=chooseBastionSector(origin,Math.PI,army)!;
  expect(army.slice(0,3).every(t=>inSalvoSector(origin,choice.heading,t))).toBe(true);
  expect(inSalvoSector(origin,choice.heading,army[3])).toBe(false);
  expect(chooseBastionSector(origin,0,[contact(0,10,true)])).not.toBeNull();
  expect(chooseBastionSector(origin,0,[contact(0,10,true,true)])).toBeNull();
  expect(chooseBastionSector(origin,0,[contact(0,10)])).toBeNull();
  expect(chooseBastionSector(origin,0,[contact(0,27,true)])).toBeNull();
 });
 it('telegraphs, locks its heading before firing, uses player reload, and launches exactly 24 missiles',()=>{
  const hero=new Hero(()=>0,bastionHeroDeck),ai=new BastionAttackAI(hero);
  ai.plan(.01,origin,0,[contact(0,10,true)],false);expect(ai.phase).toBe('idle');
  ai.plan(.01,origin,0,[contact(0,10,true)],true);expect(ai.phase).toBe('aim');expect(ai.weapon.speedScale()).toBe(.5);
  ai.plan(BASTION_AI_AIM_SECONDS-.3,origin,0,[contact(0,10,true)],true);
  ai.plan(.07,origin,0,[contact(0,10,true)],true);expect(ai.phase).toBe('aim');
  const locked=ai.weapon.heading;
  ai.plan(.25,origin,0,[contact(0,-10,true)],true);
  expect(ai.phase).toBe('fire');expect(ai.weapon.heading).toBe(locked);expect(ai.weapon.speedScale()).toBe(0);
  expect(ai.casts).toBe(1);expect(hero.missileCooldown).toBe(BASTION_TEST_RELOAD);
  const events=ai.weapon.advance(FULL_SALVO_SECONDS);expect(events.waves.length).toBe(FULL_SALVO_WAVES);expect(ai.weapon.launched).toBe(24);
  expect(ai.phase).toBe('idle');ai.plan(1,origin,0,[contact(0,10,true)],true);expect(ai.phase).toBe('idle');
  hero.update(BASTION_TEST_RELOAD,0,0,[]);ai.plan(.1,origin,0,[contact(0,10,true)],true);expect(ai.phase).toBe('aim');
  ai.plan(.1,origin,0,[],false);expect(ai.phase).toBe('idle');expect(ai.casts).toBe(1);
 });
 it('actual rival damages a stationary Vanguard with the same full salvo, stays planted, and retains HP on respawn',()=>{
  const scene=new T.Scene(),r=new Rival(scene,undefined,'bastion'),c=new Combat(scene),t=new Territory(scene),m=new Match();
  c.rival=r;r.credits=0;r.dispatchClock=1000;
  expect(r.hp).toBe(175);expect(r.maxHp).toBe(175);
  expect(r.mech).toBeNull();expect(r.bastion!.rig.root.name).toBe('bastion-vf02');
  r.root.position.set(20,0,0);r.ground=true;r.form=1;
  const step=()=>{r.update(PILOT_TICK,t,c,m,[],10,0,true,false,0);c.fx.update(PILOT_TICK);};
  step();expect(r.state).toBe('SALVO AIM');
  let anchor:T.Vector3|undefined;
  let sawFire=false;
  for(let i=0;i<300;i++){
   step();
   if(r.bastion!.weapon.active){
    sawFire=true;anchor??=r.root.position.clone();
    expect(r.root.position.x).toBeCloseTo(anchor.x,6);expect(r.root.position.z).toBeCloseTo(anchor.z,6);expect(r.form).toBe(1);
   }else if(sawFire)break;
  }
  expect(sawFire).toBe(true);expect(r.bastion!.casts).toBe(1);
  // Last micro-missiles may still be resolving on the fixed-step FX clock.
  c.fx.update(.8);expect(c.hp).toBeCloseTo(85.36,2);
  expect(r.hero.missileCooldown).toBeGreaterThan(9);
  expect(m.blue).toBe(800);expect(c.enemies).toHaveLength(0);
  r.hero.grantDebug();step();expect(r.hero.has('armor')).toBe(true);expect(r.maxHp).toBe(200);
  r.hp=0;r.respawn=.01;step();expect(r.hp).toBe(200);expect(r.bastion!.casts).toBe(1);expect(r.bastion!.phase).toBe('idle');expect(r.ground).toBe(false);
  r.reset();expect(r.hp).toBe(175);expect(r.bastion!.casts).toBe(0);
 });
 it('uses paired Gatling normal fire instead of a saber or Vanguard missiles during reload',()=>{
  const scene=new T.Scene(),r=new Rival(scene,undefined,'bastion'),c=new Combat(scene),t=new Territory(scene),m=new Match();
  c.rival=r;r.credits=0;r.dispatchClock=1000;r.hero.missileCooldown=12;r.root.position.set(20,0,0);r.ground=true;r.form=1;r.formHold=10;
  for(let i=0;i<60;i++){r.update(PILOT_TICK,t,c,m,[],10,0,true,false,0);c.fx.update(PILOT_TICK);}
  expect(r.bastion!.casts).toBe(0);expect(r.melee.active).toBe(false);
  expect(c.hp).toBeCloseTo(112.6,3);expect(r.hero.missileCooldown).toBeCloseTo(11);
 });
 it('stops backing away and uses a weak single-target bash when Vanguard closes in',()=>{
  const scene=new T.Scene(),r=new Rival(scene,undefined,'bastion'),c=new Combat(scene),t=new Territory(scene),m=new Match();
  c.rival=r;r.credits=0;r.dispatchClock=1000;r.hero.missileCooldown=12;r.root.position.set(20,0,0);r.ground=true;r.form=1;r.formHold=10;
  r.bastion!.gatling.update(.16,true);
  let px=10;
  for(let i=0;i<90&&px<r.root.position.x-3.4;i++){
   px+=12*PILOT_TICK;
   r.update(PILOT_TICK,t,c,m,[],px,0,true,false,0);
  }
  expect(r.root.position.x-px).toBeLessThanOrEqual(3.8);
  expect(r.state).toBe('CLOSE COMBAT');expect(r.bastion!.melee.active).toBe(true);
  const anchor=r.root.position.clone(),hp=c.hp;
  for(let i=0;i<35;i++)r.update(PILOT_TICK,t,c,m,[],px,0,true,false,0);
  expect(r.root.position.distanceTo(anchor)).toBeLessThan(1e-6);
  expect(c.hp).toBe(hp-22);expect(r.bastion!.casts).toBe(0);
 });
 it('player Bastion uses the same bash, never fires both weapons, and can miss or cancel',()=>{
  const setup=()=>{
   const scene=new T.Scene(),c=new Combat(scene,undefined,'bastion'),r=new Rival(scene);
   c.rival=r;c.rangedOnly=true;c.heroGatling=true;r.root.position.set(0,0,4);r.ground=true;r.form=1;
   const step=(n:number)=>{for(let i=0;i<n;i++)c.update(.01,0,0,true,10,14,[],false,undefined,undefined,false,true);};
   return {c,r,step};
  };
  const {c,r,step}=setup();step(42);expect(r.hp).toBe(128);expect(c.melee.active).toBe(true);expect(c.heroShots).toHaveLength(0);
  r.root.position.z=6;step(120);expect(c.melee.active).toBe(false);expect(r.hp).toBeLessThan(128);
  const miss=setup();miss.step(12);miss.r.root.position.z=5.5;miss.step(30);expect(miss.r.hp).toBe(150);
  const air=setup();air.step(12);air.r.ground=false;air.r.form=0;air.step(40);expect(air.r.hp).toBe(150);
  const cancel=setup();cancel.step(12);cancel.c.bastionOverride=true;cancel.step(40);expect(cancel.c.melee.active).toBe(false);expect(cancel.r.hp).toBe(150);
 });
 it('takes the immediate grounded kill instead of flying away at critical health',()=>{
  const scene=new T.Scene(),r=new Rival(scene,undefined,'bastion'),c=new Combat(scene),t=new Territory(scene),m=new Match();
  c.rival=r;r.credits=0;r.dispatchClock=1000;r.hero.missileCooldown=12;r.root.position.set(20,0,0);r.ground=true;r.form=1;r.hp=22;c.hp=8;
  r.bastion!.gatling.update(.16,true);
  let ticks=0;while(c.hp>0&&ticks<20){r.update(PILOT_TICK,t,c,m,[],10,0,true,false,0);ticks++;}
  expect(c.hp).toBe(0);expect(r.ground).toBe(true);expect(r.bastionAI.takeoffs).toBe(0);
  // 8 HP now needs three reduced-damage pairs rather than two.
  expect(ticks*PILOT_TICK).toBeLessThanOrEqual(.32);expect(r.bastionAI.finishStarts).toBe(1);
  r.update(PILOT_TICK,t,c,m,[],10,0,true,false,0);expect(r.bastionAI.finishKills).toBe(1);
 });
 it('retreats on the ground under a tank and AA push, but uses flight for safe critical recovery',()=>{
  const scene=new T.Scene(),r=new Rival(scene,undefined,'bastion'),c=new Combat(scene),t=new Territory(scene),m=new Match(),a=new Army(scene,new T.Group());
  c.rival=r;r.credits=0;r.dispatchClock=1000;r.hero.missileCooldown=12;r.root.position.set(20,0,0);r.ground=true;r.form=1;r.hp=35;
  for(const [card,x,z] of [[deck[1],14,0],[deck[3],17,3],[heavyTank,14,-3]] as const){
   const q=landingPoint(x,z)!;expect(a.spawnFormationUnit(card,q.x,q.z,0)).toBe(true);
  }
  for(let i=0;i<60;i++)r.update(PILOT_TICK,t,c,m,a.units,-30,0,true,false,0);
  expect(r.ground).toBe(true);expect(r.bastionAI.takeoffs).toBe(0);expect(r.bastionAI.groundRecoverySeconds).toBeGreaterThan(.8);
  r.update(PILOT_TICK,t,c,m,[],-30,0,true,false,0);
  expect(r.ground).toBe(false);expect(r.bastionAI.takeoffs).toBe(1);
 });
 it('answers a massed ground attack with full salvo before retreating where viable',()=>{
  const scene=new T.Scene(),r=new Rival(scene,undefined,'bastion'),c=new Combat(scene),t=new Territory(scene),m=new Match(),a=new Army(scene,new T.Group());
  c.rival=r;r.credits=0;r.dispatchClock=1000;r.root.position.set(20,0,0);r.ground=true;r.form=1;r.hp=48;
  for(const z of [-2,0,2]){const q=landingPoint(10,z)!;expect(a.spawnFormationUnit(deck[1],q.x,q.z,0)).toBe(true);}
  for(let i=0;i<60;i++)r.update(PILOT_TICK,t,c,m,a.units,-30,0,true,false,0);
  expect(r.bastion!.casts).toBe(1);expect(r.bastionAI.defensiveSalvos).toBe(1);expect(r.ground).toBe(true);expect(r.bastionAI.takeoffs).toBe(0);
 });
 it('lands immediately on legal ground when facing local AA; Vanguard retains its existing escape behavior',()=>{
  const scene=new T.Scene(),r=new Rival(scene,undefined,'bastion'),v=new Rival(scene,undefined,'vanguard'),c=new Combat(scene),t=new Territory(scene),m=new Match(),a=new Army(scene,new T.Group());
  const q=landingPoint(20,0)!;r.root.position.set(q.x,5,q.z);r.form=0;r.ground=false;r.hp=30;r.credits=0;
  const aa=landingPoint(17,3)!;expect(a.spawnFormationUnit(deck[3],aa.x,aa.z,0)).toBe(true);
  r.update(PILOT_TICK,t,c,m,a.units,-30,0,true,false,0);
  expect(r.ground).toBe(true);expect(r.bastionAI.landings).toBe(1);
  v.root.position.set(q.x,0,q.z);v.ground=true;v.form=1;v.hp=30;v.credits=0;
  v.update(PILOT_TICK,t,c,m,a.units,-30,0,true,false,0);expect(v.ground).toBe(false);
 });
 it('walks through short contact loss instead of repeatedly transforming',()=>{
  const scene=new T.Scene(),r=new Rival(scene,undefined,'bastion'),c=new Combat(scene),t=new Territory(scene),m=new Match();
  r.root.position.set(20,0,0);r.ground=true;r.form=1;r.credits=0;r.escortLane=0;r.escortTime=20;r.hero.missileCooldown=12;
  for(let i=0;i<240;i++)r.update(PILOT_TICK,t,c,m,[],-40,0,true,false,0);
  expect(r.ground).toBe(true);expect(r.bastionAI.takeoffs).toBe(0);
 });

});

it('Bastion special AI honors upgraded reload and aim mobility without moving during release',()=>{
 const h=new Hero(()=>0,bastionHeroDeck);h.chosen=bastionHeroDeck.filter(c=>c.id==='salvoReload'||c.id==='salvoMobility');
 const ai=new BastionAttackAI(h);ai.plan(.01,origin,0,[contact(0,10,true)],true);
 expect(ai.phase).toBe('aim');expect(ai.weapon.speedScale()).toBe(.7);
 for(let i=0;i<120&&ai.phase==='aim';i++)ai.plan(1/60,origin,0,[contact(0,10,true)],true);
 expect(ai.phase).toBe('fire');expect(ai.weapon.speedScale()).toBe(0);expect(h.missileCooldown).toBe(10);
});
