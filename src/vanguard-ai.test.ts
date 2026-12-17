import {describe,it,expect} from 'vitest';
import * as T from 'three';
import {Combat} from './combat';
import {Rival} from './rival';
import {Territory} from './territory';
import {Match} from './match';
import {landingPoint,canLand} from './map';
import {PILOT_TICK} from './sim';
import {Army,deck} from './army';

function fixture(ground=false){
 const scene=new T.Scene(),c=new Combat(scene,undefined,'bastion'),r=new Rival(scene),t=new Territory(scene),m=new Match();
 c.rival=r;r.cards=[];r.dispatchClock=1000;r.hero.missileCooldown=60;
 const start=landingPoint(20,0)!,target=landingPoint(9,0)!;
 r.root.position.set(start.x,ground?0:5,start.z);r.ground=ground;r.form=ground?1:0;
 const step=(x=target.x,z=target.z,playerGround=true)=>{
  r.update(PILOT_TICK,t,c,m,[],x,z,playerGround,!playerGround,playerGround?0:5);
  c.fx.update(PILOT_TICK);
 };
 return {c,r,t,m,target,step};
}
describe('Vanguard committed blade approach',()=>{
 it('lands near Bastion then draws and strikes using the actual saber, no damage or speed override',()=>{
  const {c,r,target,step}=fixture();let landingDistance=Infinity,firstHit=0;
  for(let i=0;i<240;i++){
   step();
   if(r.vanguardAI.diveLandings&&landingDistance===Infinity){
    landingDistance=Math.hypot(r.root.position.x-target.x,r.root.position.z-target.z);
    expect(canLand(r.root.position.x,r.root.position.z)).toBe(true);
   }
   if(r.vanguardAI.heroMeleeHits&&!firstHit)firstHit=(i+1)*PILOT_TICK;
   if(r.vanguardAI.heroMeleeHits>=2)break;
  }
  console.log('VANGUARD_DIVE',JSON.stringify({landingDistance,firstHit,hp:c.hp,...r.vanguardAI}));
  expect(r.vanguardAI.airApproaches).toBe(1);expect(r.vanguardAI.diveLandings).toBe(1);
  expect(landingDistance).toBeLessThanOrEqual(3.1);expect(firstHit).toBeGreaterThan(1);
  expect(firstHit).toBeLessThan(2.5);expect(r.vanguardAI.heroMeleeHits).toBeGreaterThanOrEqual(2);
  expect(c.hp).toBe(175-112);
 });
 it('closes from rifle distance on foot instead of hovering at 10m',()=>{
  const {r,step}=fixture(true);for(let i=0;i<150;i++)step();
  expect(r.vanguardAI.heroMeleeHits).toBeGreaterThan(0);expect(r.vanguardAI.airApproaches).toBe(0);
 });
 it('does not commit a new rush into the air or at critical HP',()=>{
  const {r,step}=fixture();for(let i=0;i<10;i++)step(undefined,undefined,false);
  expect(r.vanguardAI.rushStarts).toBe(0);
  r.hp=20;for(let i=0;i<30;i++)step();
  expect(r.vanguardAI.rushStarts).toBe(0);expect(r.state).toBe('RECOVER');
 });
});

describe('Vanguard objective pressure after a successful disengagement',()=>{
 it('holds a short ground commitment after Bastion takes off, then allows critical recovery',()=>{
  const {c,r,target,step}=fixture();
  const ally=landingPoint(8,0)!;expect(c.spawnUnit(deck[0],ally.x,ally.z,0)).toBe(true);
  for(let i=0;i<240&&!r.vanguardAI.heroMeleeHits;i++)step();
  expect(r.vanguardAI.heroMeleeHits).toBeGreaterThan(0);
  for(let i=0;i<240;i++)step(target.x-12,target.z,false);
  expect(r.vanguardAI.pressStarts).toBe(1);
  expect(r.vanguardAI.pressSeconds).toBeGreaterThan(3.5);
  expect(r.ground).toBe(true);
  r.hp=20;step(target.x-12,target.z,false);
  expect(r.state).toBe('RECOVER');
 });
 it('uses real saber damage to clear a vulnerable objective defender while a paid friendly squad approaches',()=>{
  const scene=new T.Scene(),c=new Combat(scene,undefined,'bastion'),r=new Rival(scene),t=new Territory(scene),m=new Match();
  c.rival=r;r.cards=[];r.credits=0;r.dispatchClock=1000;r.hero.missileCooldown=60;c.hp=175;
  const p=landingPoint(10,0)!,ally=landingPoint(4,0)!,enemy=landingPoint(2,0)!;
  r.root.position.set(p.x,0,p.z);r.ground=true;r.form=1;
  expect(c.spawnUnit(deck[0],ally.x,ally.z,0)).toBe(true);
  const a=new Army(scene,new T.Group());
  expect(a.spawnFormationUnit(deck[0],enemy.x,enemy.z,0)).toBe(true);
  const u=a.units[0];
  for(let i=0;i<300&&u.hp>0;i++){
   r.update(PILOT_TICK,t,c,m,a.units,-35,28,false,true,5);c.fx.update(PILOT_TICK);
  }
  expect(r.vanguardAI.objectiveStrikes).toBeGreaterThanOrEqual(1);
  expect(r.vanguardAI.objectiveHits).toBeGreaterThanOrEqual(1);
  expect(u.hp).toBe(0);
  expect(r.ground).toBe(true);
 });
});

import {heroDeck,type UpgradeId} from './hero';
import {chooseVanguardUpgrade,type VanguardUpgradeContext} from './vanguard-upgrades';
const cards=(...ids:UpgradeId[])=>ids.map(id=>heroDeck.find(c=>c.id===id)!);
const upgradeContext:VanguardUpgradeContext={opponent:'bastion',health:1,enemyArmor:0,enemyGround:0,nearbyAllies:0,damagedAllies:0,alliedCapturers:3,friendlyPosts:1,enemyPosts:1,diveLandings:0,flightShare:.5,freshDrops:0,fieldTransfers:0,cargoFull:false,stockWaiting:false};
describe('Vanguard contextual upgrade selection',()=>{
 const pick=(offers:UpgradeId[],chosen:UpgradeId[]=[],context:Partial<VanguardUpgradeContext>={})=>chooseVanguardUpgrade(cards(...offers),cards(...chosen),{...upgradeContext,...context})?.id;
 it('prioritizes armor over idle transport while under fire',()=>expect(pick(['armor','cargo','aura'],[],{health:.45})).toBe('armor'));
 it('uses repair for attrition and aura for a supported push',()=>{
  expect(pick(['pierce','engine','repair'],[],{health:.5,damagedAllies:3})).toBe('repair');
  expect(pick(['pierce','engine','aura'],[],{nearbyAllies:4})).toBe('aura');
 });
 it('recognizes armored opponents and missile synergy',()=>{
  expect(pick(['pierce','shield','shock'],[],{enemyArmor:4})).toBe('pierce');
  expect(pick(['missileCycle','takeoff','reinforce'],['missiles'])).toBe('missileCycle');
 });
 it('keeps logistics useful for real transport but discourages repeat logistics without demand',()=>{
  expect(pick(['pierce','cargo','shock'],[],{cargoFull:true,stockWaiting:true,fieldTransfers:5})).toBe('cargo');
  expect(pick(['twin','takeoff','shock'],['cargo','engine'],{diveLandings:3})).toBe('twin');
 });
 it('selects only an offered card and applies the original armor effect in live Rival',()=>{
  const {r,step}=fixture();r.hp=75;
  r.hero.offers=cards('armor','cargo','aura');step();
  expect(r.hero.chosen.map(c=>c.id)).toEqual(['armor']);
  expect(r.maxHp).toBe(175);expect(r.hp).toBe(100);expect(r.capacity).toBe(3);
  expect(chooseVanguardUpgrade([],[],upgradeContext)).toBeUndefined();
 });
});
