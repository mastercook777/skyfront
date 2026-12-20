import {expect,it} from 'vitest';
import {Mission,retakeWindow,showRepair,type Facts} from './lifeline-director';
import {fresh,checkpoint,victory,decode,Journal,LIFE_KEY} from './lifeline-save';
import {equip,research} from './campaign-progress';
import {corridor} from './lifeline-map';
import {findPath,walkable,canLand,useScenario,lineClear} from './map';

it('keeps reload and drop controls visible on the 70 HP final reinforcement run',()=>{
 expect(showRepair(true,true,true,70)).toBe(false);
 expect(showRepair(true,true,false,70)).toBe(true);
 expect(showRepair(true,true,false,0)).toBe(false);
});
const good:Facts={near:true,remaining:0,garrison:true,linked:true,secured:true,alive:true};
it('requires actual arrival, accepts early clearance and will not accept a remote capture',()=>{
 const m=new Mission('arrival');
 m.advance({...good,near:false},1);expect(m.phase).toBe('arrival');
 m.advance(good,.05);expect(m.phase).toBe('intervention');
 m.advance({...good,remaining:1},99);expect(m.phase).toBe('intervention');
 m.advance(good,.05);expect(m.phase).toBe('airlift');
 for(const f of [{garrison:false},{linked:false},{secured:false}])m.advance({...good,...f},17);
 expect(m.phase).toBe('airlift');m.advance(good,.02);expect(m.wave).toBe(1);
});
it('last kill while disconnected, killed garrison or downed pilot cannot finish',()=>{
 const m=new Mission('hold');
 for(let i=0;i<20;i++)m.advance({...good,linked:false},.01);
 m.advance({...good,garrison:false},1);m.advance({...good,alive:false},1);
 expect(m.outcome).toBe('playing');m.advance(good,.016);expect(m.outcome).toBe('won');
 m.advance({...good,secured:false},60);expect(m.outcome).toBe('won');
});
it('retaking the hub resets the warning, a sustained loss locks defeat',()=>{
 const m=new Mission('hold'),cut={...good,secured:false,remaining:2,linked:false};
 m.advance(cut,retakeWindow-.1);m.advance({...good,remaining:1},.02);
 expect(m.lost).toBe(0);
 for(let i=0;i<retakeWindow*60+1;i++)m.advance(cut,1/60);
 m.advance(good,.01);expect(m.outcome).toBe('lost');
});
it('recognizes an armored blockade after all delivered infantry die, even before ownership changes',()=>{
 const m=new Mission('hold');
 const cut={...good,garrison:false,linked:false,remaining:2};
 m.advance(cut,1);expect(m.lost).toBe(1);
 m.advance({...cut,linked:true},.1);expect(m.lost).toBe(0);
 m.advance(cut,42);expect(m.outcome).toBe('lost');
});
it('keeps one legal crossing, rally, heavy approach, roofs and boundaries consistent, then restores Frontline',()=>{
 const before=walkable(-15,12),restore=useScenario(corridor);
 try{
  expect(canLand(-15,0)).toBe(true);expect(canLand(-15,6)).toBe(false);
  expect(corridor.altitude(-19,-3.25,5)).toBeGreaterThan(6.4);
  expect(walkable(0,-6.6)).toBe(false);expect(walkable(-61,0)).toBe(false);
  expect(lineClear({x:-44,z:1.56},{x:17,z:1.56})).toBe(true);
  for(const [x,z] of [[-34,0],[-28,-1.7],[49,4],[49,-12.1],[49,-17.5],[16,-32],[28,-32],[2,-11],[60,39]]){
   expect(walkable(x,z)).toBe(true);
   const path=findPath(x,z,0,0);expect(path.length).toBeGreaterThan(0);
   for(const [i,p] of path.entries())expect(lineClear(path[i-1]??{x,z},p)).toBe(true);
  }
 }finally{restore();}
 expect(walkable(-15,12)).toBe(before);
});
const stats={delivered:3,kills:20,seconds:181,losses:1};
const ready={...fresh(),step:'field' as const,safe:checkpoint('hold',stats)};
it('commits result and grants once with replay and later refit protected',()=>{
 const finished=victory(ready,stats);expect(finished.profile.rp).toBe(1);
 expect(finished.profile.roster).toContain('aa');expect(finished.step).toBe('report');
 expect(victory(finished,stats)).toBe(finished);
 const profile=equip(research(finished.profile,'armor'),'protection','armor');
 const home={...finished,profile,step:'home' as const};
 expect(victory(home,stats)).toBe(home);expect(decode(JSON.stringify(home))?.profile).toEqual(profile);
 expect(victory(fresh(),stats).profile.rp).toBe(0);
});
it('rejects damaged or newer profiles and restarts stale checkpoints with the original kit',()=>{
 for(const raw of ['{','{}','{"version":0}',JSON.stringify({...ready,version:3}),JSON.stringify({...ready,step:'home'})])expect(decode(raw)).toBeNull();
 const invalid={...ready,safe:{...ready.safe,map:100}};
 expect(decode(JSON.stringify(invalid))?.safe).toEqual(checkpoint());
});
it('retains the unsaved result and never clobbers another tab or an unknown save',()=>{
 let raw:string|null=null,fail=true;
 const store={getItem:()=>raw,setItem:(k:string,v:string)=>{expect(k).toBe(LIFE_KEY);if(fail)throw Error('quota');raw=v;}};
 const db=new Journal(()=>store);db.read();
 expect(db.write(victory(ready,stats))).toBe(false);
 expect(db.read()?.profile.rp).toBe(1);fail=false;expect(db.retry()).toBe(true);
 expect(decode(raw)?.step).toBe('report');
 raw='invalid';expect(db.write(ready)).toBe(false);expect(raw).toBe('invalid');
 const next=new Journal(()=>store);expect(next.read()).toBeNull();expect(next.write(ready)).toBe(false);
});

import * as T from 'three';
import {vi} from 'vitest';
import {Army} from './army';
import {Combat} from './combat';
import {Territory} from './territory';
import {Director} from './lifeline-director';
import * as valley from './lifeline-valley';
import {groundY,landingPoint} from './map';

it('runs both lifts with live squads, restores each front and releases the enlarged navigation grid',()=>{
 const scene=new T.Scene(),army=new Army(scene,new T.Group()),combat=new Combat(scene),post=new Territory(scene,'TRANSIT HUB');
 // Only the smoke sprite texture needs a browser canvas.
 vi.stubGlobal('document',{createElement:()=>({getContext:()=>({
  createRadialGradient:()=>({addColorStop(){}}),fillRect(){}
 })})});
 const map=(()=>{try{return valley.build(scene);}finally{vi.unstubAllGlobals();}})();
 const release=useScenario(map.field);
 const [first,second]=valley.pickups;
 try{
  for(const pad of valley.pickups)expect(landingPoint(pad.x,pad.z)).toEqual(pad);
  expect(groundY(first.x,first.z)).toBeGreaterThan(10);
  expect(groundY(second.x,second.z)).toBeLessThan(-3);
  expect(findPath(first.x,first.z,0,0)).toEqual([]);
  expect(findPath(second.x,second.z,0,0)).toEqual([]);
  const points:ReturnType<typeof checkpoint>[]=[];
  const d=new Director(army,combat,post,checkpoint(),p=>points.push(p),valley);
  const tick=()=>d.tick(.1,valley.contact,0);
  tick();expect(d.phase).toBe('intervention');
  combat.clear();tick();
  const crews:Army['units']=[];
  for(const [i,pad] of valley.pickups.entries()){
   expect(d.pad).toEqual(pad);
   expect(d.waiting).toHaveLength(3);
   crews.push(...d.waiting);
   for(let j=0;j<3;j++){
    expect(army.pickup(pad.x,pad.z,true,post)).toBe(true);d.pickup();
   }
   tick();expect(d.waiting).toHaveLength(0);
   expect(army.drop(0,0,true,5)).toBe(true);d.drop({x:0,z:0});
   tick();expect(d.rescued).toBe(i*3);
   for(const u of army.units)u.fall=0;
   Object.assign(d.post,{owner:'blue',progress:1,supplyTime:12});
   tick();expect(d.rescued).toBe(3+i*3);
   if(i===0){
    expect(d.phase).toBe('airlift');expect(d.threats).toHaveLength(3);
    expect(points.at(-1)?.stats.delivered).toBe(3);
    combat.clear();tick();
   }
  }
  expect(army.units.filter(u=>u.card.id==="infantry").every(u=>crews.includes(u))).toBe(true);
  expect(d.phase).toBe('hold');
  for(let wave=1;wave<=4;wave++){
   expect(d.wave).toBe(wave);
   for(const e of d.threats){
    const {x,z}=e.root.position;
    expect(findPath(x,z,0,0).length).toBeGreaterThan(0);
   }
   combat.clear();tick();
  }
  expect(d.outcome).toBe('won');
  for(const point of points.slice(-2)){
   const a=new Army(scene,new T.Group()),c=new Combat(scene);
   const restored=new Director(a,c,new Territory(scene,'TRANSIT HUB'),point,()=>{},valley);
   expect(restored.rescued).toBe(point.stats.delivered);
   expect(a.units).toHaveLength(point.stats.delivered);
   expect(restored.threats.length).toBeGreaterThan(0);
   const guard=a.units[0];
   expect(a.fieldRange?.(guard)).toBe(12);
   guard.root.position.set(0,0,0);
   expect(a.fieldRange?.(guard)).toBe(guard.card.range);
  }
 }finally{release();}
 expect(groundY(first.x,first.z)).toBe(0);
 expect(walkable(first.x,first.z)).toBe(false);
 expect(landingPoint(first.x,first.z)).toBeNull();
},30000);
