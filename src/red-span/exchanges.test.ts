import {expect,it} from 'vitest';
import {Exchanges,type Moment} from './exchanges';
import {dialogue,type Line} from './dialogue';
import {ValleyBattle} from './operation';
import {touchdown} from './dispatch';
import {radioCel} from '../battle-radio';

const base:Moment={beat:'convoy',elapsed:.75,moving:false,remaining:46,team:true,powered:false,
 rescued:0,seats:3,distance:65,empty:true,blocked:false,wave:0};
it('matches D03 timings, closes the mouth after every line and keeps the approved takes',()=>{
 const rows=Object.values(dialogue);
 expect(new Set(rows.map(x=>x.file)).size).toBe(13);
 expect(dialogue.defense.id).toMatch(/06\.airlift$/);
 expect(.65+dialogue.defense.duration).toBeLessThan(touchdown);
 expect(dialogue.trucks.id).toMatch(/06\.trucks$/);
 for(const row of rows){
  expect(Math.abs(row.levels.length*.04-row.duration)).toBeLessThan(.041);
  expect(radioCel(row,row.duration)).toBe(0);
  if(row.speaker==='Highwatch'||row.speaker==='Lifter 06')continue;
  expect(new Set(row.keys.map(k=>k[1])).size).toBeGreaterThan(3);
  expect(row.keys.every(([t],i)=>i===0||t>row.keys[i-1][0])).toBeTruthy();
 }
});
it('lets the two rescue inserts own the channel and pays off both exchanges',()=>{
 const r=new Exchanges(),played:Line[]=[];
 function play(id:Line|undefined,t:number){
  if(!id)throw Error('missing call');
  played.push(id);r.finish(id,t+dialogue[id].duration);
 }
 play(r.field(base),.75);
 play(r.field({...base,elapsed:4}),4);
 expect(r.insert('guns',2.22)).toBeUndefined();
 play(r.insert('guns',2.29),2.29);
 expect(r.insert('guns',5.32)).toBeUndefined();
 r.resume('guns',22);
 const hill={...base,beat:'guns'} as const;
 play(r.field({...hill,elapsed:23}),23);
 expect(r.field({...hill,elapsed:25})).toBeUndefined();
 play(r.field({...hill,elapsed:25.5}),25.5);
 expect(r.field({...hill,elapsed:32})).toBeUndefined();
 expect(r.field({...hill,beat:'relay',elapsed:51,rescued:3})).toBeUndefined();
 const crew={...base,beat:'wreck',powered:true,rescued:3} as const;
 expect(r.holdWreck(56)).toBe(true);
 play(r.field({...crew,elapsed:56}),56);
 expect(r.holdWreck(58.6)).toBe(true);
 play(r.field({...crew,elapsed:59}),59);
 expect(r.holdWreck(62)).toBe(true);
 expect(r.holdWreck(62.25)).toBe(false);
 play(r.insert('wreck',.5),.5);
 r.resume('wreck',62.25);
 play(r.field({...crew,elapsed:71,distance:12}),71);
 const stand={...base,elapsed:110,beat:'stand',powered:true,rescued:6} as const;
 play(r.field({...stand,wave:1,bridgeAge:.32}),110);
 for(let wave=1;wave<=4;wave++)expect(r.field({...stand,wave,bridgeAge:.4,elapsed:110+wave*15})).toBeUndefined();
 const escort={...stand,elapsed:180,moving:true,remaining:20};
 for(const beat of ['column','intercept'] as const)expect(r.field({...escort,beat})).toBeUndefined();
 const exit={...escort,beat:'exit'} as const;
 for(const change of [{moving:false},{remaining:23},{remaining:13},{powered:false},{blocked:true}]){
  expect(r.field({...exit,...change})).toBeUndefined();
 }
 play(r.field(exit),180);
 expect(r.field({...exit,elapsed:185})).toBeUndefined();
 play(r.finale(2.8),2.8);play(r.finale(5.1),5.1);
 expect(played).toEqual(Object.keys(dialogue));
});
it('does not answer cut-off calls or invent a previous squad on a restored checkpoint',()=>{
 const r=new Exchanges();
 r.insert('guns',2.4);r.resume('guns',10);
 const f={...base,elapsed:12,beat:'guns'} as const;
 expect(r.field(f)).toBe('call');
 expect(r.field({...f,elapsed:15})).toBeUndefined();
 const retry=new Exchanges();
 expect(retry.holdWreck(0)).toBe(false);
 retry.insert('wreck',.6);retry.resume('wreck',0);
 const wreck={...base,elapsed:2,beat:'wreck',powered:true,rescued:3} as const;
 expect(retry.field(wreck)).toBeUndefined();
 expect(retry.field({...wreck,distance:8})).toBeUndefined();
 retry.finish('mayday',0);
 for(const change of [{team:false},{seats:2},{empty:false},{blocked:true}]){
  expect(retry.field({...wreck,distance:8,...change})).toBeUndefined();
 }
 expect(retry.finale(2.75)).toBeUndefined();
 expect(retry.finale(5.08)).toBe('wave');
});

it('uses a clear radio window before the crash, and drops a reply after loss of power',()=>{
 const r=new Exchanges();
 r.field(base);
 const relay={...base,beat:'relay',powered:true,rescued:3,elapsed:80} as const;
 expect(r.field(relay)).toBe('answer');
 r.finish('answer',82.48);
 expect(r.field({...relay,elapsed:83,powered:false})).toBeUndefined();
 expect(r.field({...relay,elapsed:83,blocked:true})).toBeUndefined();
 expect(r.field({...relay,elapsed:84})).toBe('hear');
 expect(r.insert('wreck',.49)).toBe('mayday');
 expect(r.insert('wreck',4)).toBeUndefined();
});

it('never backfills the yard after an urgent northern cut or answers a cut-off Duncan',()=>{
 const r=new Exchanges();
 r.field(base);
 const crew={...base,beat:'wreck',powered:true,rescued:3,elapsed:50} as const;
 expect(r.field(crew)).toBe('answer');
 r.insert('wreck',0);
 r.resume('wreck',51);
 expect(r.holdWreck(52)).toBe(false);
 expect(r.field({...crew,elapsed:52})).toBeUndefined();
 expect(r.field({...crew,beat:'exit',moving:true,remaining:17,elapsed:138})).toBe('trucks');
 expect(r.finale(2.76)).toBeUndefined();
 expect(r.finale(5.08)).toBe('wave');
});

it.each([[150,1.1],[50,5.1]])('syncs East Freight to the first flight at %i HP, including a restart',(hp,at)=>{
 const combat={hp,maxHp:150,enemies:[]};
 const d={phase:'hold',sendWave:(delay:number)=>{
  battle.dispatch.bridge(['infantry','tank'],-18.4,delay-touchdown);
 }};
 const battle:ValleyBattle=new ValleyBattle(d as any,combat as any,()=>{throw Error('early landing');},()=>{});
 const r=new Exchanges(),calls:number[]=[];
 battle.warn();
 combat.hp=0;
 battle.step(1,{x:0,z:0},0);
 combat.hp=hp;
 for(let tick=1;tick*.04<=at+.6;tick++){
  const elapsed=tick*.04;
  battle.step(.04,{x:0,z:0},0);
  const line=r.field({...base,elapsed,beat:battle.beat,wave:1,rescued:6,powered:true,
   bridgeAge:battle.dispatch.incoming?.age});
  if(line==='defense')calls.push(elapsed);
 }
 expect(calls).toHaveLength(1);
 expect(calls[0]).toBeGreaterThanOrEqual(at);
 expect(calls[0]).toBeLessThan(at+.05);
});

it('drops blocked or stale air alerts and never substitutes a later wave',()=>{
 const r=new Exchanges();
 const f={...base,beat:'stand',wave:1,bridgeAge:.4,powered:true,rescued:6} as const;
 for(const change of [{bridgeAge:undefined},{bridgeAge:-1},{bridgeAge:.2},{powered:false},
  {rescued:3},{blocked:true},{bridgeAge:.7},{wave:2},{beat:'column'}] as const){
  expect(r.field({...f,...change})).toBeUndefined();
 }
 expect(new Exchanges().field(f)).toBe('defense');
});
