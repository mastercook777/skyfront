import {describe,it,expect} from 'vitest';
import {GroundCommand,newAIStats,repairDirective} from './ground-command';
import {formationSlot} from './formation';
import type {Role} from './formation';
const unit=(id:Role,x:number,z:number,lane=z,speed=4)=>({card:{id,speed,range:8,hp:100},root:{position:{x,z}},hp:100,fall:0,lane,assault:false,repairDrop:false});
describe('mirrored tactical ground command',()=>{
 for(const side of [1,-1] as const){
  const owner=side===1?'blue' as const:'orange' as const;
  it('reassigns surplus infantry to an open primary objective with commitment '+side,()=>{
   const c=new GroundCommand(),s=newAIStats(),a=unit('infantry',-4*side,-28),b=unit('infantry',-6*side,-28),t=unit('tank',-7*side,-28);
   const posts=[{z:-28,owner},{z:0,owner:'neutral' as const},{z:28,owner}];
   c.update(.5,[a,b,t],[],posts,side,s);
   expect([a,b].filter(u=>u.lane===0)).toHaveLength(1);expect(s.crossLaneOrders).toBe(1);
   const moved=[a,b].find(u=>u.lane===0)!;for(let i=0;i<3;i++)c.update(.5,[a,b,t],[],posts,side,s);
   expect(moved.lane).toBe(0);expect(s.crossLaneOrders).toBe(1);moved.root.position.z=0;c.update(.5,[a,b,t],[],posts,side,s);expect(s.crossLaneArrivals).toBe(1);
  });
  it('does not strip a protected capture infantry or intentional airlift '+side,()=>{
   const c=new GroundCommand(),s=newAIStats(),a=unit('infantry',-4*side,-28),b=unit('infantry',-6*side,-28);b.repairDrop=true;c.drop(a);
   c.update(.5,[a,b],[],[{z:-28,owner},{z:0,owner:'neutral'},{z:28,owner}],side,s);expect(s.crossLaneOrders).toBe(0);
  });
  it('waits without escort, follows heavy armor at safe depth and evades threats '+side,()=>{
   const r=unit('repair',-16*side,0,0,3.5),t=unit('heavyTank',-13*side,0,0,2.4);
   const posts=[{z:0,owner}];expect(repairDirective(r,[r],[],posts,side).task).toBe('wait-escort');
   const follow=repairDirective(r,[r,t],[],posts,side);expect(follow.task).toBe('escort');expect(follow.speed).toBe(2.4);expect(side*(follow.x-t.root.position.x)).toBeLessThan(-3);
   const e=unit('tank',-15*side,0);const evade=repairDirective(r,[r,t],[e],posts,side);expect(evade.task).toBe('evade');expect(evade.exposed).toBe(true);
   expect(side*formationSlot('artillery',0,side,30*side,0,0,true).x).toBeCloseTo(24.5);
  });
 }
 it('records idle reasons and task changes',()=>{const c=new GroundCommand(),s=newAIStats(),a=unit('tank',-12,0);c.task(a,'capture',s);for(let i=0;i<6;i++)c.update(.5,[a],[],[{z:0,owner:'neutral'}],1,s);expect(s.idleCaptureSeconds).toBeGreaterThan(0);c.task(a,'advance',s);expect(s.taskChanges).toBe(0);c.update(.8,[a],[],[{z:0,owner:'neutral'}],1,s);c.task(a,'advance',s);expect(s.taskChanges).toBe(1);expect(s.rawTaskChanges).toBe(1);});
});

for(const side of [1,-1] as const){it('assembles losing side on a weak objective and launches after a bounded wait '+side,()=>{
 const c=new GroundCommand(),s=newAIStats(),enemy=side===1?'orange' as const:'blue' as const;
 const a=unit('infantry',-35*side,-28),b=unit('tank',-34*side,0),d=unit('rocket',-36*side,28);
 const posts=[{z:-28,owner:enemy},{z:0,owner:enemy},{z:28,owner:enemy}];
 const foes=[unit('heavyTank',0,-28),unit('heavyTank',0,28)];
 c.update(.5,[a,b,d],foes,posts,side,s);expect(c.counterLane).toBe(0);expect(s.counterPlans).toBe(1);expect(a.lane).toBe(0);expect(c.counterOrder(a,side)).toBeDefined();
 for(let i=0;i<24;i++)c.update(.5,[a,b,d],foes,posts,side,s);expect(s.rallyLaunches).toBe(1);expect(c.counterOrder(a,side)).toBeUndefined();expect(s.counterReassignments).toBeGreaterThan(0);
});}
it('keeps a valid escort despite a small positional change',()=>{const r=unit('repair',-16,0),a=unit('tank',-13,0),b=unit('tank',-12,0);const c=new GroundCommand();expect(c.repair(r,[r,a,b],[],[],1).escort).toBe(a);b.root.position.x=-15;expect(c.repair(r,[r,a,b],[],[],1).escort).toBe(a);a.hp=0;expect(c.repair(r,[r,a,b],[],[],1).escort).toBe(b);});

for(const side of [1,-1] as const){
 it('holds unsupported capturers at a guarded objective, then screens them behind paid armor '+side,()=>{
  const c=new GroundCommand(),s=newAIStats(),enemy=side===1?'orange' as const:'blue' as const;
  const a=unit('infantry',-24*side,0),b=unit('infantry',-25*side,0),d=unit('rocket',-26*side,0);
  const posts=[{z:-28,owner:enemy},{z:0,owner:enemy},{z:28,owner:enemy}];
  const defender=unit('tank',0,0),foes=[unit('heavyTank',0,-28),defender,unit('heavyTank',0,28)];
  for(let i=0;i<27;i++)c.update(.5,[a,b,d],foes,posts,side,s,undefined,['infantry','rocket','tank']);
  expect(c.counterLane).toBe(0);expect(s.rallyLaunches).toBe(0);expect(s.counterCoverWaitSeconds).toBeGreaterThan(0);expect(c.counterOrder(a,side)).toBeDefined();
  const t=unit('tank',-23*side,0);
  c.update(.5,[a,b,d,t],foes,posts,side,s,undefined,['infantry','rocket','tank']);
  expect(s.rallyLaunches).toBe(1);expect(s.counterMixedLaunches).toBe(1);expect(c.counterOrder(t,side)).toBeUndefined();
  const order=c.counterOrder(a,side)!;expect(order).toBeDefined();expect(side*(order.x-t.root.position.x)).toBeLessThan(0);
  defender.hp=0;c.update(.5,[a,b,d,t],foes,posts,side,s,undefined,['infantry','rocket','tank']);
  expect(c.counterOrder(a,side)).toBeUndefined();
 });
 it('uses a bounded fallback even if promised armor never arrives '+side,()=>{
  const c=new GroundCommand(),s=newAIStats(),enemy=side===1?'orange' as const:'blue' as const;
  const a=unit('infantry',-24*side,0),b=unit('infantry',-25*side,0),d=unit('rocket',-26*side,0);
  const posts=[{z:-28,owner:enemy},{z:0,owner:enemy},{z:28,owner:enemy}];
  const foes=[unit('heavyTank',0,-28),unit('tank',0,0),unit('heavyTank',0,28)];
  for(let i=0;i<39;i++)c.update(.5,[a,b,d],foes,posts,side,s,undefined,['infantry','rocket','tank']);
  expect(s.rallyLaunches).toBe(1);expect(s.counterMixedLaunches).toBe(0);expect(c.counterOrder(a,side)).toBeUndefined();
 });
}
