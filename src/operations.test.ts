import {describe,it,expect} from 'vitest';
import {advanceDock,inDock,stableDock,hqRepairZone,incomeFor,tickProduction,LOAD_SECONDS,balancedChoice,AutoComposition,ROLE_WEIGHT} from './operations';
import {Army,deck,combinedAirDeck,airDeck,unitCatalog} from './army';
import {Rival} from './rival';
import {Combat} from './combat';
import {Territory} from './territory';
import {Match} from './match';
import {BattleReport} from './battle-report';
import * as T from 'three';
describe('warfront operations',()=>{
 it('retains partial loading during short movement, resumes and completes',()=>{let s=advanceDock({progress:0,pause:0},LOAD_SECONDS/2,true,true);expect(s.progress).toBeCloseTo(.5);s=advanceDock(s,.4,true,false);expect(s.progress).toBeCloseTo(.5);s=advanceDock(s,LOAD_SECONDS/2,true,true);expect(s.progress).toBe(1);expect(s.pause).toBe(0);});
 it('decays after grace, resets outside eligible pad, and uses hysteresis',()=>{const p={x:0,z:0};expect(inDock(3.8,0,p)).toBe(false);expect(inDock(3.8,0,p,true)).toBe(true);expect(inDock(4.3,0,p,true)).toBe(false);expect(stableDock(6,.4)).toBe(true);expect(stableDock(9,.1)).toBe(false);expect(advanceDock({progress:.8,pause:.7},.2,true,false).progress).toBeLessThan(.8);expect(advanceDock({progress:.8,pause:0},.01,false,true).progress).toBe(0);});
 it('heals across the friendly HQ service area without a pad and mirrors sides',()=>{expect(hqRepairZone(-41,9)).toBe(true);expect(hqRepairZone(-50,-10)).toBe(true);expect(hqRepairZone(41,9,-1)).toBe(true);expect(hqRepairZone(41,9)).toBe(false);expect(hqRepairZone(-36,0)).toBe(false);});
 it('runs parallel paid jobs without completing queued jobs prematurely',()=>{const q=[{card:'inf',remaining:1},{card:'tank',remaining:2},{card:'art',remaining:3}];expect(tickProduction(q,1,2)).toEqual(['inf']);expect(q.map(j=>j.remaining)).toEqual([1,3]);expect(tickProduction(q,1,2)).toEqual(['tank']);expect(q[0].remaining).toBe(2);expect(incomeFor(0)).toBe(15);expect([0,1,2,3].map(incomeFor)).toEqual([15,18,20,21]);});
});

describe('automatic composition',()=>{
 it('prioritizes missing expensive roles rather than buying more cheap infantry',()=>{const counts={infantry:9,tank:0,artillery:3,aa:3,repair:2};expect(balancedChoice(deck,c=>counts[c.id])?.id).toBe('tank');});
 it('converges to relative enabled mix and excludes disabled roles',()=>{const counts={infantry:0,tank:0,artillery:0,aa:0,repair:0};for(let i=0;i<100;i++){const c=balancedChoice(deck,c=>counts[c.id])!;counts[c.id]++;}expect(counts).toEqual(ROLE_WEIGHT);const enabled=deck.filter(c=>c.id!=='infantry');expect(balancedChoice(enabled,()=>0)?.id).toBe('tank');});
 it('card toggles affect new orders and preserve paid units',()=>{const a=new Army(new T.Scene(),new T.Group());a.credits=0;a.ready.push(deck[0]);a.toggleAuto(deck[0]);expect(a.auto.has('infantry')).toBe(false);expect(a.stock(deck[0])).toBe(1);a.toggleAuto(deck[0]);expect(a.auto.has('infantry')).toBe(true);});
});

describe('field airlift',()=>{it('recovers one living unit and preserves its identity and HP through drop without creating XP or extra units',()=>{const a=new Army(new T.Scene(),new T.Group());expect(a.spawnFormationUnit(deck[0],-30,0,0)).toBe(true);const u=a.units[0];u.hp=12;const total=a.total;expect(a.pickup(-30,0,false)).toBe(false);expect(a.pickup(-30,0,true)).toBe(true);expect(a.units.length).toBe(0);expect(a.cargo.length).toBe(1);expect(a.total).toBe(total);expect(a.pickup(-30,0,true)).toBe(false);expect(a.drop(-28,0,true,5,true)).toBe(true);expect(a.units[0]).toBe(u);expect(u.hp).toBe(12);expect(u.shield).toBe(0);expect(a.freshDeployed).toBe(0);expect(a.total).toBe(total);});});

describe('automatic reinforcement integration',()=>{
 it('dispatches the first paid infantry without waiting for a duplicate, for both teams',()=>{const scene=new T.Scene(),a=new Army(scene,new T.Group()),c=new Combat(scene),r=new Rival(scene),t=new Territory(scene);for(let i=0;i<23;i++){a.update(.1,-41,0,true,c,t);r['produce'](.1,t,c,i*.1,a.units);}expect(a.autoDeployed).toBe(1);expect(r.autoDeployed).toBe(1);expect(a.units[0].card.id).toBe('infantry');expect(c.enemies[0].card.id).toBe('infantry');expect(a.credits).toBeCloseTo(r.credits);});
 it('keeps paid output and stock accounting symmetric through the opening with no airlift',()=>{const scene=new T.Scene(),a=new Army(scene,new T.Group()),c=new Combat(scene),r=new Rival(scene),t=new Territory(scene);for(let i=0;i<100;i++){a.update(.1,-41,0,true,c,t);r['produce'](.1,t,c,i*.1,a.units);}expect(a.autoDeployed).toBeGreaterThan(2);expect(a.autoDeployed).toBe(r.autoDeployed);expect(a.credits).toBeCloseTo(r.credits);expect(a.ready.length).toBe(r.ready.length);expect(a.queue.map(j=>j.card.id)).toEqual(r.queue.map(j=>j.card.id));expect(a.total).toBe(c.enemies.length+r.ready.length+r.queue.length+r.cargo.length);});
});

it('credits retain a base floor and outpost income has diminishing returns',()=>{expect(incomeFor(-1)).toBe(15);expect(incomeFor(4)).toBe(21);expect(incomeFor(2)-incomeFor(1)).toBe(2);expect(incomeFor(3)/incomeFor(0)).toBe(1.4);});
it('counts every destroyed blue ground troop once for rival team XP',()=>{const scene=new T.Scene(),a=new Army(scene,new T.Group()),c=new Combat(scene),r=new Rival(scene),t=new Territory(scene);c.rival=r;a.spawnFormationUnit(deck[0],-30,0,0);a.units[0].hp=0;a.update(.1,-41,0,true,c,t);expect(r.kills).toBe(1);a.update(.1,-41,0,true,c,t);expect(r.kills).toBe(1);});

it('rival escorts its actual frontline rather than chasing a single stock unit',()=>{const scene=new T.Scene(),a=new Army(scene,new T.Group()),c=new Combat(scene),r=new Rival(scene),t=new Territory(scene),m=new Match();r.credits=0;r.ready.push(deck[0]);r.dispatchClock=100;c.spawnUnit(deck[1],22,28,28);r.update(.1,t,c,m,a.units,-41,0,false);expect(r.state).toBe('ESCORT');expect(r.escortLane).toBe(28);expect(r.dock).toBeNull();expect(r.root.position.z).toBeGreaterThan(0);});
it('rival commits to the counterattack lane instead of its previous escort lane',()=>{const scene=new T.Scene(),a=new Army(scene,new T.Group()),c=new Combat(scene),r=new Rival(scene),t=new Territory(scene),m=new Match();t.posts[0].owner='blue';t.posts[1].owner='blue';r.escortLane=28;r.escortTime=5;r.update(.1,t,c,m,a.units,-41,28,false);expect(r.state).toBe('COUNTERATTACK');expect(r.escortLane).toBe(r.counterLane);expect(r.escortLane).not.toBe(28);});

it('both tanks get their ready shot in the same exchange even when both shots are lethal',()=>{const scene=new T.Scene(),a=new Army(scene,new T.Group()),c=new Combat(scene),t=new Territory(scene);a.auto.clear();expect(a.spawnFormationUnit(deck[1],-5,0,0)).toBe(true);expect(c.spawnUnit(deck[1],5,0,0)).toBe(true);const u=a.units[0],e=c.enemies[0];u.hp=e.hp=15;u.cd=e.cd=0;c.beginExchange();a.update(.016,-41,20,true,c,t);expect(e.hp).toBe(15);c.update(.016,-41,20,false,10,14,a.units,false,undefined,t);expect(u.hp).toBe(15);c.resolveExchange();a.pruneLosses(c);expect(a.units).toHaveLength(0);expect(c.enemies).toHaveLength(0);expect(a.groundLosses).toBe(1);expect(c.kills).toBe(1);});
it('deferred damage consumes shields and counts casualties once, and reset cancels pending damage',()=>{const scene=new T.Scene(),a=new Army(scene,new T.Group()),c=new Combat(scene);a.spawnFormationUnit(deck[1],-5,0,0);const u=a.units[0];u.shield=10;c.beginExchange();c.damageFriend(u,16);expect(u.hp).toBe(100);c.resolveExchange();expect(u.hp).toBe(94);expect(u.shield).toBe(0);c.beginExchange();c.damagePlayer(30);c.reset();c.resolveExchange();expect(c.hp).toBe(150);});

it('only picks up real troops even at HQ',()=>{const scene=new T.Scene(),a=new Army(scene,new T.Group()),t=new Territory(scene);a.ready.push(deck[1]);expect(a.pickup(-41,9,true,t)).toBe(false);expect(a.stock(deck[1])).toBe(1);expect(a.spawnFormationUnit(deck[0],-41,9,0)).toBe(true);expect(a.pickup(-41,9,true,t)).toBe(true);expect(a.cargo[0]).toBe(deck[0]);expect(a.stock(deck[1])).toBe(1);expect(a.pickup(25,12,true,t)).toBe(false);});

it('a successful frontline airlift guides paid reinforcements without a manual order or extra stock',()=>{const scene=new T.Scene(),a=new Army(scene,new T.Group()),c=new Combat(scene),t=new Territory(scene);a.credits=0;a.auto=new Set(['infantry']);a.cargo.push(deck[0]);expect(a.drop(-4,28,true,5)).toBe(true);const u=a.units[0];u.fall=0;a.ready.push(deck[0],deck[0],deck[0]);for(let i=0;i<3;i++){a.dispatchClock=0;a['dispatch'](.5,t,c);}expect(a.tactics.plan?.reason).toBe('airlift');expect(a.autoDeployed).toBe(3);expect(a.ready).toHaveLength(0);expect(a.credits).toBe(0);expect(a.units.slice(1,3).map(v=>v.lane)).toEqual([28,28]);expect(a.units[3].lane).not.toBe(28);expect(a.tactics.airliftDispatches).toBe(2);expect(a.units[0]).toBe(u);a.reset();expect(a.tactics.plan).toBeNull();expect(a.tactics.airliftDispatches).toBe(0);});


describe('counteroffensive paid composition',()=>{
 it('reserves credits for missing paid armor instead of immediately replacing cheap casualties',()=>{
  const scene=new T.Scene(),r=new Rival(scene),c=new Combat(scene),t=new Territory(scene);t.posts.forEach(p=>p.owner='blue');r.cards=combinedAirDeck;r.credits=40;
  r['produce'](.1,t,c,0,[]);expect(r.queue).toHaveLength(0);expect(r.credits).toBeCloseTo(41.5);
  for(let i=0;i<29;i++)r['produce'](.1,t,c,(i+1)*.1,[]);
  expect(r.queue[0]?.card.id).toBe('tank');expect(r.credits).toBeCloseTo(5);
 });
 it('only selects enabled roles, retains capturers where available, and resets its recent orders',()=>{
  const policy=new AutoComposition(),single=deck.filter(c=>c.id==='infantry');
  for(let i=0;i<8;i++){expect(policy.choose(single,()=>0,true)?.id).toBe('infantry');policy.paid('infantry');}
  policy.reset();expect(policy.choose(combinedAirDeck,()=>0,true)?.id).toBe('tank');
  for(let i=0;i<8;i++)for(let j=i+1;j<8;j++)for(let k=j+1;k<8;k++){
   const cards=unitCatalog.filter((_,n)=>n!==i&&n!==j&&n!==k),p=new AutoComposition(),paid:string[]=[];
   for(let n=0;n<30;n++){const c=p.choose(cards,()=>0,true)!;expect(cards).toContain(c);p.paid(c.id);paid.push(c.id);}
   if(cards.some(c=>c.id==='infantry'||c.id==='rocket'))expect(paid.some(id=>id==='infantry'||id==='rocket')).toBe(true);
   expect(new Set(paid).size).toBeGreaterThanOrEqual(3);
   for(let n=3;n<paid.length;n++)expect(paid.slice(n-3,n+1).filter(id=>id==='infantry'||id==='rocket').length).toBeLessThanOrEqual(2);
  }
 });
 it.each(['blue','orange'] as const)('pays for a mixed force during 72 seconds of severe immediate field attrition (%s)',side=>{
  const scene=new T.Scene(),a=new Army(scene,new T.Group()),c=new Combat(scene),report=new BattleReport(),r=new Rival(scene,report),t=new Territory(scene),m=new Match();
  t.posts.forEach(p=>p.owner=side==='orange'?'blue':'orange');
  r.cards=combinedAirDeck;a.cards=airDeck;a.auto=new Set(a.cards.map(v=>v.id));a.income=15;
  // This purposely removes every dispatched unit to reproduce the observed
  // inventory feedback loop. It is a production stress test, not a match result.
  for(let i=0;i<720;i++){
   if(side==='orange'){r['produce'](.1,t,c,i*.1,[]);for(const u of c.enemies)scene.remove(u.root);c.enemies.splice(0);}
   else{a.update(.1,-41,20,true,c,t,0,0,false,m);for(const u of a.units)scene.remove(u.root);a.units.splice(0);}
  }
  const stats=side==='blue'?a.report.sides.blue:report.sides.orange,counts=Object.fromEntries(Object.entries(stats).map(([k,v])=>[k,v.built]));
  const total=Object.values(counts).reduce((n,v)=>n+v,0),capture=stats.infantry.built+stats.rocket.built;
  console.log('COUNTER_ATTRITION',side,JSON.stringify(counts));
  expect(total).toBeGreaterThan(10);expect(stats.tank.built).toBeGreaterThanOrEqual(5);expect(stats.aa.built).toBeGreaterThan(0);expect(stats.helicopter.built).toBeGreaterThan(0);expect(capture/total).toBeLessThan(.5);expect(side==='blue'?a.credits:r.credits).toBeGreaterThanOrEqual(0);
  if(side==='blue')expect(stats.repair.built).toBeGreaterThan(0);
 });
});

import {LastStand} from './last-stand';
import {airliftPad} from './simulator-courses';
describe('field dispatch and Last Stand',()=>{
 it('creates three real training infantry within reach of LOAD',()=>{
  const a=new Army(new T.Scene(),new T.Group());
  for(const z of [-1.8,0,1.8])expect(a.spawnFormationUnit(deck[0],airliftPad.x,z,0)).toBe(true);
  for(const u of a.units)u.trainingWait=true;
  for(let i=0;i<3;i++)expect(a.pickup(airliftPad.x,0,true)).toBe(true);
  expect(a.units.length).toBe(0);expect(a.cargo.length).toBe(3);
 });
 it('sends both simultaneous completions even when future orders are disabled',()=>{
  const scene=new T.Scene(),a=new Army(scene,new T.Group()),c=new Combat(scene),t=new Territory(scene);
  a.auto.clear();a.queue=deck.slice(0,2).map(card=>({card,remaining:.01}));
  a.update(.02,0,0,false,c,t);
  expect(a.autoDeployed).toBe(2);expect(a.ready).toHaveLength(0);
 });
 for(const home of [-1,1] as const){
  it('holds only under sustained superior fire, releases on three and resets '+home,()=>{
   const st=new LastStand(),force=[{card:deck[1],fall:0,hp:deck[1].hp,root:{position:{x:home*45,z:1}}}];
   const step=(hp:number,ready:number)=>st.update(.1,hp,home,[],force,ready);
   expect(step(785,1)).toBe(false);expect(st.holding).toBe(false);
   step(770,1);expect(st.holding).toBe(true);
   step(755,2);expect(st.holding).toBe(true);
   expect(step(740,3)).toBe(true);st.released(3);
   expect(st.holding).toBe(false);expect(st.report()).toEqual({deployed:3,batches:1});
   st.reset();expect(st.report().batches).toBe(0);expect(st.launch).toBe(0);
  });
  it('holds paid troops then sends a real HQ wave without squad buffs '+home,()=>{
   const scene=new T.Scene(),a=new Army(scene,new T.Group()),r=new Rival(scene),c=new Combat(scene),t=new Territory(scene),m=new Match();
   a.auto.clear();c.rival=r;r.credits=0;
   const blue=home<0,army=blue?a:r;
   if(blue)c.spawnUnit(deck[1],-41,0,0);else a.spawnFormationUnit(deck[1],41,0,0);
   const advance=()=>{
    if(blue){m.blue-=10;a.update(.05,-10,0,true,c,t,0,0,false,m);}
    else{m.orange-=10;r['produce'](.05,t,c,0,a.units,m);}
   };
   advance();army.ready.push(deck[0]);advance();
   expect(army.stand.holding).toBe(true);
   army.ready.push(deck[1],deck[3]);advance();
   const defenders=blue?a.units:c.enemies;
   expect(defenders).toHaveLength(3);expect(army.ready).toHaveLength(0);
   expect(defenders.every(u=>u.root.position.x*home>36&&!u.squad)).toBe(true);
   expect(army.stand.deployed).toBe(3);
  });
 }
 it.each(['timeout','critical','clear','parity'])('avoids waiting on %s',reason=>{
  const st=new LastStand(),force=[{card:deck[1],fall:0,hp:deck[1].hp,root:{position:{x:45,z:0}}}];
  st.update(.1,790,1,[],force,1);st.update(.1,780,1,[],force,1);expect(st.holding).toBe(true);
  if(reason==='timeout'){
   for(let i=1;i<=6;i++)expect(st.update(1,780-i*5,1,[],force,1)).toBe(i===6);
  }else expect(st.update(.1,reason==='critical'?70:770,1,reason==='parity'?force:[],reason==='clear'?[]:force,1)).toBe(reason==='critical');
  expect(st.holding).toBe(false);
 });
});
