import {expect,it} from 'vitest';
import {Exchanges,type Moment} from './exchanges';
import {dialogue,type Line} from './dialogue';
import {radioCel} from '../battle-radio';

const base:Moment={beat:'convoy',elapsed:.75,delay:0,team:true,powered:false,
 rescued:0,seats:3,distance:65,empty:true,blocked:false};
it('matches D03 timings, closes the mouth after every line and keeps the approved takes',()=>{
 const rows=Object.values(dialogue);
 expect(new Set(rows.map(x=>x.file)).size).toBe(12);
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
 play(r.insert('wreck',.5),.5);
 r.resume('wreck',56);
 const crew={...base,beat:'wreck',powered:true,rescued:3} as const;
 play(r.field({...crew,elapsed:57}),57);
 play(r.field({...crew,elapsed:60}),60);
 play(r.field({...crew,elapsed:71,distance:12}),71);
 const stand={...base,elapsed:110,beat:'stand',powered:true,rescued:6,delay:3.72} as const;
 play(r.field(stand),110);
 expect(r.field({...stand,elapsed:180})).toBeUndefined();
 play(r.finale(2.8),2.8);play(r.finale(5.1),5.1);
 // If restoring power also reveals the crash, the distress call wins.
 expect(played).toEqual(['escort','cabs','stranded','call','lift','mayday',
  'answer','hear','sight','trucks','through','wave']);
});
it('does not answer cut-off calls or invent a previous squad on a restored checkpoint',()=>{
 const r=new Exchanges();
 r.insert('guns',2.4);r.resume('guns',10);
 const f={...base,elapsed:12,beat:'guns'} as const;
 expect(r.field(f)).toBe('call');
 expect(r.field({...f,elapsed:15})).toBeUndefined();
 const retry=new Exchanges();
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
