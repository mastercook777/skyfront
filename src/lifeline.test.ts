import {expect,it} from 'vitest';
import {groups} from './red-span/chart';
import {dial} from './red-span/signals';
import {symbols,toneFor,frameFor} from './red-span/insignia';
import {flightReport} from './campaign-report';
import {bearing} from './red-span/bearing';

it('keeps both fronts legible without editing live unit positions',()=>{
 const lead={x:-18,z:.5};
 expect(groups([lead,{x:-20,z:-.5},{x:2,z:23}])).toEqual([{x:-19,z:0,count:2},{x:2,z:23,count:1}]);
 expect(lead).toEqual({x:-18,z:.5});
});

it('distinguishes the orders on the flight display and on the tactical map',()=>{
 const paths=['inbound','column','attack','escort','convoy','rescue','home','defend'] as const;
 expect(new Set(paths.map(key=>symbols[key])).size).toBe(paths.length);
});

it('reuses the landing geometry and never shrinks the damage boundary with the fuse',()=>{
 const scene=new T.Scene(),signal=dial(scene);
 const field=scene.children[0] as T.Mesh<T.RingGeometry,T.ShaderMaterial>;
 expect(field.visible).toBe(false);
 signal.show(-8,0,3.8,0xff491c,3,0,2);
 const pos=field.geometry.attributes.position,verts=pos.array.slice();
 signal.show(-8,0,3.8,0xff491c,4,.75,2);
 expect(field.material.uniforms.phase.value).toBe(.75);
 expect(pos.array).toEqual(verts);
 expect(field.visible).toBe(true);
 signal.hide();expect(field.visible).toBe(false);
 signal.show(0,0,4.4,0x47deff,5,.5);
 expect(scene.children).toHaveLength(1);
 expect(field.position.x).toBe(0);
 expect(pos.getX(pos.count-1)).toBeCloseTo(4.4*1.12);
 field.geometry.dispose();field.material.dispose();
});

it('preserves diagonal bearings at the safe edge and clears the radio and thumbs',()=>{
 for(const [w,h] of [[667,375],[844,390],[1180,820]]){
  for(const [x,y] of [[1000,300],[-1000,650],[300,-1200],[-20,600]]){
   const v=bearing(x,y,w,h,true);
   expect(v.edge).toBe(true);
   expect((v.x-w/2)/(v.y-h/2)).toBeCloseTo(x/y);
   expect(v.y).toBeGreaterThanOrEqual(94);
   expect(v.y).toBeLessThanOrEqual(.72*h);
  }
  expect(bearing(25,-10,w,h,false)).toEqual({x:w/2+25,y:h/2-10,edge:false});
 }
});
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
it('resets only the selected journal and keeps the fresh state across reloads',()=>{
 const items=new Map([[LIFE_KEY,JSON.stringify(victory(ready,stats))],['music','off']]);
 const store={getItem:(k:string)=>items.get(k)??null,setItem:(k:string,v:string)=>{items.set(k,v)}};
 const journal=new Journal(()=>store);
 const reset=journal.requestReset();
 expect(typeof reset==='function'&&reset()).toBe('done');
 expect(journal.read()).toEqual(fresh());
 expect(new Journal(()=>store).read()).toEqual(fresh());
 expect(items.get('music')).toBe('off');
 expect(journal.requestReset()).toBe('empty');
 expect(journal.write(ready)).toBe(true);
});
it('rejects stale confirmations and failed writes without queuing a destructive retry',()=>{
 let raw:string|null=JSON.stringify(ready),blocked=false;
 const store={getItem:()=>raw,setItem:(_k:string,v:string)=>{if(blocked)throw Error('quota');raw=v}};
 const db=new Journal(()=>store);
 const stale=db.requestReset();
 const next=JSON.stringify(victory(ready,stats));raw=next;
 expect(typeof stale==='function'&&stale()).toBe('changed');
 blocked=true;
 const denied=db.requestReset();
 expect(typeof denied==='function'&&denied()).toBe('unavailable');
 blocked=false;expect(db.retry()).toBe(true);expect(raw).toBe(next);
 raw='{"version":88}';expect(db.requestReset()).toBe('incompatible');
 expect(raw).toBe('{"version":88}');
 raw=null;expect(db.requestReset()).toBe('empty');
});
it('discards the unsaved result only after a successful explicit reset',()=>{
 let raw:string|null=null,blocked=true;
 const store={getItem:()=>raw,setItem:(_k:string,v:string)=>{if(blocked)throw Error('quota');raw=v}};
 const db=new Journal(()=>store);db.read();expect(db.write(ready)).toBe(false);
 const reset=db.requestReset();
 expect(typeof reset==='function'&&reset()).toBe('unavailable');
 expect(db.read()).toEqual(ready);
 blocked=false;
 const retry=db.requestReset();
 expect(typeof retry==='function'&&retry()).toBe('done');
 expect(db.read()).toEqual(fresh());expect(db.retry()).toBe(true);
 expect(decode(raw)).toEqual(fresh());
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
  // Cross the cables, tower, deck, cut and ridge at full speed in both
  // directions. Compare perspective projection with the real follow pitch.
  const camera=new T.PerspectiveCamera(22,844/390,.1,360),pitch=50*Math.PI/180;
  const radius=24/Math.tan(11*Math.PI/180);
  for(const [x,z,dx,dz] of [[-77.67,-26,0,1],[-57.67,-26,0,1],[-104,0,1,0],[-132,0,0,-1],[-106,0,-.47,-.88]]){
   for(const hz of [30,60,120]){
    const focus=new valley.FlightFocus();
    let last=0,eye=0,jump=0,change=0;
    const count=4*hz;
    for(let i=0;i<=2*count;i++){
     const m=18*(count-Math.abs(count-i))/hz,a=x+dx*m,b=z+dz*m;
     const altitude=map.field.altitude(a,b,5),y=focus.update(altitude,0,1/hz);
     camera.position.set(a,y+radius*Math.sin(pitch),b+radius*Math.cos(pitch));
     camera.lookAt(a,y,b);camera.updateMatrixWorld();
     const screen=new T.Vector3(a,altitude,b).project(camera).y*195;
     if(i){jump=Math.max(jump,Math.abs(y-eye)*hz);change=Math.max(change,Math.abs(screen-last)*hz);}
     eye=y;last=screen;
    }
    expect(jump).toBeLessThan(15);
    expect(change).toBeLessThan(150);
   }
  }
  const points:ReturnType<typeof checkpoint>[]=[];
  const d=new Director(army,combat,post,checkpoint(),p=>points.push(p),valley);
  const b=d.battle!;
  const tick=(dt=.1,p=valley.contact)=>d.tick(dt,p,0);
  const clearActive=()=>{for(const e of d.threats)e.hp=0;combat.enemies=combat.enemies.filter(e=>e.hp>0);};
  const order=(p=valley.contact)=>valley.orders(d,p,0,army.cargo.length,['WASD','Space','F','C','E'],false);
  expect(order().mark).toBe('convoy');
  tick();expect(d.phase).toBe('intervention');
  expect(order().mark).toBe('attack');
  clearActive();tick();expect(b.beat).toBe('counter');
  expect(b.dispatch.traffic).toHaveLength(3);
  expect(order().mark).toBe('inbound');
  tick(3);expect(d.threats).toHaveLength(0);map.update(.1,0,d);
  tick(3);expect(d.threats).toHaveLength(3);
  clearActive();tick();expect(b.beat).toBe('guns');
  tick();expect(b.round).toBeDefined();
  clearActive();tick();expect(b.beat).toBe('ridge');
  expect(order(b.round!.to).hint).toContain('Incoming!');
  const crews:Army['units']=[];
  for(const [i,pad] of valley.pickups.entries()){
   expect(d.pad).toEqual(pad);
   expect(d.waiting).toHaveLength(3);
   crews.push(...d.waiting);
   if(i){
    tick(.1,pad);tick(.1,pad);expect(b.beat).toBe('evac');
    expect(d.threats.length).toBeGreaterThan(0);
   }
   expect(order(pad)).toMatchObject({mark:'rescue',goal:pad});
   for(let j=0;j<3;j++){
    expect(army.pickup(pad.x,pad.z,true,post)).toBe(true);d.pickup();
   }
   tick();expect(d.waiting).toHaveLength(0);
   expect(order(pad)).toMatchObject({mark:'home',goal:{x:0,z:0}});
   if(i){
    expect(b.beat).toBe('pursuit');
    expect(b.dispatch.incoming?.via).toBe('north');tick(6);
    expect(d.threats.length).toBeLessThan(combat.enemies.length);
    for(const e of d.threats)expect(findPath(e.root.position.x,e.root.position.z,0,0).length).toBeGreaterThan(0);
   }
   expect(army.drop(0,0,true,5)).toBe(true);d.drop({x:0,z:0});
   tick();expect(d.rescued).toBe(i*3);
   for(const u of army.units)u.fall=0;
   Object.assign(d.post,{owner:'blue',progress:1,supplyTime:12});
   tick();expect(d.rescued).toBe(3+i*3);
   if(i===0){
    expect(b.beat).toBe('relay');
    combat.hp=50;
    tick(2,{x:0,z:0});expect(combat.hp).toBeGreaterThan(50);
    expect(d.threats).toHaveLength(0);
    tick(4);expect(d.threats).toHaveLength(3);
    clearActive();tick();
    expect(d.phase).toBe('airlift');expect(b.beat).toBe('wreck');
    expect(points.at(-1)?.stats.delivered).toBe(3);
   }else{
    expect(d.phase).toBe('airlift');
    clearActive();tick();
   }
  }
  expect(army.units.filter(u=>u.card.id==='infantry')).toHaveLength(6);
  expect(crews.every(u=>army.units.includes(u))).toBe(true);
  expect(d.phase).toBe('hold');
  for(let wave=1;wave<=4;wave++){
   expect(d.wave).toBe(wave);expect(b.delay).toBeGreaterThan(0);
   tick(10);expect(d.threats.length).toBeGreaterThan(0);
   if(wave>=3){
    const active=order();
    expect(active.mark).toBe('attack');
    expect(active.title).toMatch(/^Hostiles +· +West \d+ +\/ +South \d+$/);
    expect(active.title.match(/\d+/g)!.map(Number).reduce((a,b)=>a+b)).toBe(b.live.length);
   }
   for(const e of d.threats){
    const {x,z}=e.root.position;
    expect(findPath(x,z,0,0).length).toBeGreaterThan(0);
   }
   clearActive();tick();
  }
  expect(b.beat).toBe('column');expect(d.outcome).toBe('playing');
  expect(order()).toMatchObject({mark:'escort',goal:b.leader});
  const parked=b.lead;
  tick(4,{x:0,z:0});expect(b.lead).toBe(parked);
  for(let i=0;i<6;i++)tick(1,b.leader);
  expect(b.beat).toBe('intercept');
  const stop=b.lead;tick(1,b.leader);expect(b.lead).toBe(stop);
  expect(b.dispatch.incoming?.via).toBe('bridge');tick(6,b.leader);expect(d.threats).toHaveLength(3);
  combat.clear();
  for(let i=0;i<14;i++)tick(1,b.leader);
  expect(d.outcome).toBe('won');
  for(const point of points.slice(-2)){
   const a=new Army(scene,new T.Group()),c=new Combat(scene);
   const restored=new Director(a,c,new Territory(scene,'TRANSIT HUB'),point,()=>{},valley);
   expect(restored.rescued).toBe(point.stats.delivered);
   expect(a.units.filter(u=>!u.trainingWait&&u.card.id==='infantry')).toHaveLength(point.stats.delivered);
   if(point.phase==='hold')restored.tick(10,valley.contact,0);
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

it('holds individual sentry positions at 30, 60 and 120 Hz after moving in, firing and standing down',()=>{
 const scene=new T.Scene(),army=new Army(scene,new T.Group()),combat=new Combat(scene),post=new Territory(scene,'TRANSIT HUB');
 // Only the smoke sprite texture needs a browser canvas.
 vi.stubGlobal('document',{createElement:()=>({getContext:()=>({
  createRadialGradient:()=>({addColorStop(){}}),fillRect(){}
 })})});
 const map=(()=>{try{return valley.build(scene);}finally{vi.unstubAllGlobals();}})();
 const release=useScenario(map.field);
 try{
  const d=new Director(army,combat,post,checkpoint('hold',{delivered:6,seconds:180,kills:16,losses:0}),()=>{},valley);
  const launch=()=>{
   d.battle!.dispatch.traffic=[];d.sendWave(5);d.battle!.dispatch.advance(11);
  };
  for(const rate of [30,60,120]){
   const step=()=>army.update(1/rate,0,0,true,combat,post);
   for(const [i,u] of army.units.entries()){
    u.root.position.set(i%3-1,0,i<3?-1:1);
   }
   for(let i=0;i<rate*3;i++)step();
   const atRest=army.units.map(u=>u.root.position.clone());
   for(const [i,p] of atRest.entries()){
    const s=valley.slots.flat()[i];
    expect(Math.hypot(p.x-s.x,p.z-s.z)).toBeLessThan(.07);
   }
   const drift=army.units.map(()=>0);
   for(let i=0;i<rate*8;i++){
    if(i===2*rate)launch();
    if(i===4*rate)combat.clear();
    step();
    for(const [k,u] of army.units.entries())drift[k]+=atRest[k].distanceTo(u.root.position);
   }
   expect(drift).toEqual([0,0,0,0,0,0]);
   expect(Math.sin(army.units[0].heading)).toBeCloseTo(-1);
   expect(Math.cos(army.units[3].heading)).toBeGreaterThan(.85);
  }
  launch();
  const u=army.units[1],[a,b]=combat.enemies;
  a.root.position.set(-13,0,0);b.root.position.set(-14,0,0);
  expect(army.fieldGuard!(u)?.target).toBe(a);
  b.root.position.x=-12.9;
  expect(army.fieldGuard!(u)?.target).toBe(a);
  b.root.position.x=4.8;
  expect(army.fieldGuard!(u)?.target).toBe(b);
  // The second wave used to stall on the shoulder at (10,26) at 18 and 67 Hz.
  combat.clear();d.wave=2;
  for(const rate of [18,30,60,67,120]){
   launch();
   for(let i=0;i<rate*23;i++)combat.update(1/rate,-100,0,false,0,0,[]);
   for(const e of combat.enemies)expect(Math.hypot(e.root.position.x,e.root.position.z)).toBeLessThan(5);
   combat.clear();
  }
  // The relief section covers both roads without inflating the rescue count.
  for(const unit of army.units)unit.hp=0;
  army.pruneLosses(combat);combat.clear();d.tick(.05,{x:0,z:0},0);
  expect(d.waiting).toHaveLength(3);
  for(let i=0;i<3;i++){expect(army.pickup(d.pad.x,d.pad.z,true,post)).toBe(true);d.pickup();}
  expect(army.drop(0,0,true,5)).toBe(true);d.drop({x:0,z:0});
  for(let i=0;i<180;i++)army.update(1/60,0,0,true,combat,post);
  d.tick(.1,{x:0,z:0},0);
  expect(valley.slots.map(row=>row.filter(slot=>d.defender(slot)).length)).toEqual([2,1]);
  expect(d.rescued).toBe(6);map.update(.1,0,d);
 }finally{release();}
},30000);

it('stops the tank bay without power or crew and only replaces losses at a clear exit',()=>{
 const scene=new T.Scene(),army=new Army(scene,new T.Group()),combat=new Combat(scene),post=new Territory(scene,'TRANSIT HUB');
 // Only the smoke sprite texture needs a browser canvas.
 vi.stubGlobal('document',{createElement:()=>({getContext:()=>({
  createRadialGradient:()=>({addColorStop(){}}),fillRect(){}
 })})});
 const map=(()=>{try{return valley.build(scene);}finally{vi.unstubAllGlobals();}})();
 const release=useScenario(map.field);
 try{
  const d=new Director(army,combat,post,checkpoint('hold',{delivered:6,seconds:60,kills:15,losses:0}),()=>{},valley);
  const tick=(t:number)=>d.tick(t,{x:0,z:0},0);
  const drive=()=>{for(let i=0;i<360;i++)army.update(1/60,0,0,true,combat,post);};
  d.post.threatened=true;
  tick(30);expect(d.service).toBe(0);
  d.post.threatened=false;
  tick(25);expect(d.armor).toHaveLength(0);
  tick(1);expect(d.armor).toHaveLength(1);
  expect(d.armor[0].root.position.x).toBe(valley.garage.x);
  tick(27);expect(d.armor).toHaveLength(1);
  drive();tick(.1);expect(d.armor).toHaveLength(2);
  drive();tick(35);expect(d.armor).toHaveLength(2);
  d.armor[0].hp=0;tick(24);expect(d.armor).toHaveLength(1);
  tick(2);expect(d.armor).toHaveLength(2);
  for(const u of army.units)if(u.card.id==='infantry')u.hp=0;
  d.armor[0].hp=0;tick(30);expect(d.armor).toHaveLength(1);
  expect(d.powered).toBe(false);
 }finally{release();}
},30000);

it('shows the actual tally and reserves field command and RP for a first clear',()=>{
 const stats={delivered:5,kills:8,seconds:185.76,losses:1};
 const first=flightReport(stats,false,false);
 expect(first).toContain('3:05');
 expect(first).toContain('<dd>5</dd>');
 expect(first).toContain('<dd>8</dd>');
 expect(first).toContain('+1 RP');
 expect(first.match(/ui\/clite\//g)).toHaveLength(4);
 for(const zh of [true,false]){
  const replay=flightReport(stats,true,zh);
  expect(replay).toContain('3:05');
  expect(replay).not.toContain('+1 RP');
  expect(replay).not.toContain('<li>');
  expect(replay).toContain('data-back');
 }
});

it('distinguishes danger and rescue by both color and outline',()=>{
 const markers=[['defend',false],['rescue',false],['attack',true]] as const;
 for(const select of [toneFor,frameFor]){
  expect(new Set(markers.map(([m,d])=>select(m,d))).size).toBe(3);
 }
});
