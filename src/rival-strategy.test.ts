import {expect,it} from 'vitest';
import * as T from 'three';
import {RivalStrategy,strategyOptions} from './rival-strategy';
import {Rival} from './rival';
import {Combat} from './combat';
import {Territory} from './territory';
import {Match} from './match';
import {deck,rocketDeck,heavyDeck,helicopter,type Card} from './army';
import {chooseSquad} from './rival-squad';
import {START_CREDITS,incomeFor,LOAD_SECONDS,hqRepairZone} from './operations';

const posts=[-28,0,28].map(z=>({z,owner:'neutral'}));
const unit=(id:string,z:number,x=0)=>({card:{id},root:{position:{x,z}},hp:1,fall:0});
const seed=20261218;

it('reproduces choices from review parameters and bounds invalid inputs',()=>{
 const config=strategyOptions(new URLSearchParams('aiSeed=0&aiStyle=intercept&aiDifficulty=veteran'));
 expect(config).toEqual({seed:0,style:'intercept',difficulty:'veteran'});
 expect(new RivalStrategy(config).report()).toEqual(new RivalStrategy(config).report());
 const fallback=strategyOptions(new URLSearchParams('aiSeed=-1&aiStyle=x&aiDifficulty=constructor'));
 expect(fallback).toMatchObject({style:undefined,difficulty:'standard'});
 expect(fallback.seed).toBeGreaterThanOrEqual(0);
 const sample=Array.from({length:50},(_,i)=>new RivalStrategy({seed:i*3001}));
 expect(new Set(sample.map(s=>s.style)).size).toBe(3);
 expect(new Set(sample.map(s=>s.lane)).size).toBe(3);
});

it('tracks a visible pilot before dispatch and commits once the wave leaves',()=>{
 const plan=new RivalStrategy({seed,style:'intercept'});
 plan.update(.01,posts,[],[],null);
 plan.update(1.6,posts,[],[],{x:-18,z:26});
 expect(plan.lane).toBe(28);
 plan.update(2,posts,[],[],{x:-2,z:-28});
 expect(plan.lane).toBe(28);
});

it('switches away from a supported heavy column, then favors a threatened friendly point',()=>{
 const plan=new RivalStrategy({seed,style:'escort'});
 const front=plan.lane;
 plan.update(12,posts,[],[unit('heavyTank',front),unit('repair',front,4)],null);
 expect(plan.order).toMatchObject({response:'armor',task:'flank'});
 expect(plan.lane).not.toBe(front);
 expect(plan.demand('rocket')).toBeGreaterThan(plan.demand('tank'));
 plan.update(2,posts.map(p=>p.z===front?{...p,owner:'orange',orangeThreatened:true}:p),[],[unit('infantry',front)],null);
 expect(plan.order).toMatchObject({lane:front,response:'balanced',task:'relief'});
});

it('ignores dead, falling and loaded units, and varies reaction time without stat modifiers',()=>{
 for(const difficulty of ['veteran','relaxed'] as const){
  const plan=new RivalStrategy({seed,difficulty});
  const aircraft=unit('helicopter',0);
  plan.update(.01,posts,[],[aircraft,{...aircraft,fall:1},{...aircraft,carried:true},{...aircraft,hp:0}],null);
  expect(plan.order.response).toBe('balanced');
  plan.update(1,posts,[],[aircraft,aircraft],null);
  expect(plan.order.response).toBe(difficulty==='veteran'?'air':'balanced');
  plan.update(3,posts,[],[aircraft,aircraft],null);
  expect(plan.demand('aa')).toBeGreaterThan(plan.demand('infantry'));
 }
});

for(const frame of ['vanguard','bastion'] as const){
 it.each(['escort','intercept','airlift'] as const)(frame+' coordinates paid units and pilot for %s',style=>{
  const scene=new T.Scene(),r=new Rival(scene,undefined,frame),c=new Combat(scene),t=new Territory(scene),m=new Match();
  c.rival=r;r.cards=[...deck].reverse();r.reset({seed,style});
  const lanes:number[]=[];
  for(let i=0;i<7*60;i++){
   m.elapsed=i/60;
   r.update(1/60,t,c,m,[],-41,0,false);
   if(i===0){
    expect(r.queue[0].card.id).toBe('infantry');
    expect(r.credits).toBeCloseTo(START_CREDITS+incomeFor(0)/60-r.queue.reduce((sum,q)=>sum+q.card.cost,0));
   }
   if(r.autoDeployed>lanes.length)lanes.push(c.enemies.at(-1)!.lane);
  }
  expect(lanes.slice(0,2)).toEqual([r.strategy.lane,r.strategy.lane]);
  expect(r.lane).toBe(r.strategy.lane);
  expect(r.strategy.report().wave.map(u=>u.lane)).toEqual(lanes.slice(0,3));
  expect(r.strategy.report().firstLanding).not.toBeNull();
  expect(r.fieldDeployed).toBe(style==='airlift'?1:0);
  expect(r.ground).toBe(true);
  expect(r.cargo).toHaveLength(0);
  r.reset({seed,style});
  expect(r.strategy.report().orders).toHaveLength(1);
  expect(r.strategy.report()).toMatchObject({wave:[],firstLanding:null});
  expect(r.fieldLoaded).toBe(0);
 });
}

it('fits the current task and threats to the deck, including missing roles',()=>{
 const plan=new RivalStrategy({seed,style:'escort'});
 const roles=(cards:readonly Card[])=>chooseSquad(cards,plan)?.map(c=>c.id);
 expect(roles(deck)).toEqual(['tank','tank','repair']);
 expect(chooseSquad(heavyDeck,plan,220)?.map(c=>c.id)).toEqual(['infantry','rocket','repair']);
 expect(chooseSquad(heavyDeck,plan,240,[heavyDeck[1]])?.map(c=>c.id)).toEqual(['heavyTank','heavyTank','repair']);
 expect(roles([deck[4],helicopter])).toBeUndefined();
 plan.update(12,posts,[],[unit('heavyTank',plan.lane),unit('repair',plan.lane)],null);
 expect(roles(rocketDeck)).toEqual(['infantry','rocket','tank']);
 plan.update(2,posts.map(p=>({...p,owner:'orange',orangeThreatened:true})),[],[],null);
 expect(roles(deck)).toEqual(['tank','artillery','repair']);
 plan.update(2,posts,[],[unit('helicopter',0),unit('helicopter',0)],null);
 expect(roles(deck)).toEqual(['aa','aa','tank']);
 expect(roles(rocketDeck)).toEqual(['rocket','rocket','tank']);
 plan.update(2,posts,[],[unit('tank',0),unit('tank',0)],null);
 expect(roles(deck)).toEqual(['artillery','artillery','tank']);
});

it.each([
 ['airlift',['infantry','rocket','tank']],
 ['escort',['tank','tank','repair']],
 ['intercept',['rocket','rocket','tank']]
] as const)('pays, loads, delivers and activates the %s trio without scripted cargo',(style,roles)=>{
 const scene=new T.Scene(),r=new Rival(scene),c=new Combat(scene),t=new Territory(scene),m=new Match();
 r.cards=rocketDeck;r.reset({seed:464446245,style});c.rival=r;
 const dt=1/30,loads:number[]=[];
 for(let i=0;i<40/dt&&!r.squad.active;i++){
  const n=r.cargo.length;
  r.update(dt,t,c,m,[],-41,0,false);
  if(r.cargo.length>n&&r.state==='SUPPLY'){
   expect(r.ground).toBe(false);
   expect(hqRepairZone(r.root.position.x,r.root.position.z,-1)).toBe(true);
   loads.push(m.elapsed);
  }
  c.update(dt,-41,0,false,10,14,[],false,m,t);
  t.update(dt,[],c);m.update(dt,t.blue,t.orange);
 }
 expect(loads).toHaveLength(3);
 expect(loads[2]-loads[0]).toBeGreaterThanOrEqual(2*LOAD_SECONDS);
 expect(r.squad.active).toBeTruthy();
 expect(r.squad.report()).toHaveLength(0);
 for(let i=0;i<60&&!r.squad.seconds;i++){
  r.update(dt,t,c,m,[],-41,0,false);
  c.update(dt,-41,0,false,10,14,[],false,m,t);
 }
 expect(r.squad.report()[0]?.roles).toEqual(roles);
 expect(c.enemies.filter(u=>u.squad)).toHaveLength(3);
 for(const card of rocketDeck){
  const ledger=r.report.sides.orange[card.id];
  expect(ledger.built).toBe(ledger.dispatch+ledger.freshDrop+r.stock(card));
 }
 r.reset({seed,style});
 expect(r.squad.report()).toHaveLength(0);
 expect(r['request']).toBeNull();
});

it('releases exact stock on HQ danger and never holds surplus copies',()=>{
 const scene=new T.Scene(),r=new Rival(scene),c=new Combat(scene),t=new Territory(scene),m=new Match();
 c.rival=r;r.reset({seed,style:'escort'});r.autoDeployed=3;r.credits=0;r.dispatchClock=0;
 r.ready=[deck[1],deck[1],deck[1]];
 r.update(.05,t,c,m,[],-41,0,false);
 expect(r.stock(deck[1])).toBe(2);
 expect(r['request']).not.toBeNull();
 r.dispatchClock=0;
 r.update(.05,t,c,m,[],43,0,true);
 expect(r['request']).toBeNull();
 expect(r.stock(deck[1])).toBe(1);
});
