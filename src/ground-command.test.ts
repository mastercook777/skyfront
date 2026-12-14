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
 it('records idle reasons and task changes',()=>{const c=new GroundCommand(),s=newAIStats(),a=unit('tank',-12,0);c.task(a,'capture',s);for(let i=0;i<6;i++)c.update(.5,[a],[],[{z:0,owner:'neutral'}],1,s);expect(s.idleCaptureSeconds).toBeGreaterThan(0);c.task(a,'advance',s);expect(s.taskChanges).toBe(1);});
});
