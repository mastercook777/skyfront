import {canCapture} from './capture';
import {isAir} from './air';
import {HQ_X,nearestLane,walkable,type Point} from './map';
import type {Enemy} from './combat';
import type {Soldier} from './army';
import type {Territory} from './territory';
import {openSpawn} from './frontline';
export type LiftGoal=Point&{lane:number;kind:'capture'|'repair'|'reinforce'|'defend';id:string};
export type LiftPlan={unit:Enemy;goal:LiftGoal;score:number};
export const FIELD_PICKUP_RADIUS=3.1;
const live=(u:Enemy|Soldier)=>u.hp>0&&u.fall===0&&!isAir(u.card.id);
const d=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.z-b.z);
const weight=(u:Enemy|Soldier)=>Math.max(.25,u.hp/u.card.hp)*(u.card.id==='heavyTank'?2.8:u.card.id==='tank'?2:u.card.id==='artillery'?1.6:u.card.id==='repair'?.5:1);
const strength=(units:readonly (Enemy|Soldier)[],p:Point,r:number)=>units.filter(u=>live(u)&&d(u.root.position,p)<r).reduce((s,u)=>s+weight(u),0);
export function defenseGoal(friends:readonly (Soldier|Enemy)[],hero:Point|null,home:1|-1=1):LiftGoal|null{
 const hq={x:home*HQ_X,z:0};
 const threats=friends.filter(u=>live(u)&&!u.carried&&u.card.damage>0&&d(u.root.position,hq)<20);
 if(!threats.length&&(!hero||d(hero,hq)>=16))return null;
 const p=threats.sort((a,b)=>d(a.root.position,hq)-d(b.root.position,hq))[0]?.root.position??hero!;
 return {x:home*44,z:p.z<0?-5:5,lane:nearestLane(p.z),kind:'defend',id:'HQ'};
}
// Shared local relief only; do not recall the field army or interrupt air operations.
export function localHQRelief(unit:Soldier|Enemy,goal:LiftGoal|null,home:1|-1){
 return !!goal&&live(unit)&&!unit.carried&&d(unit.root.position,{x:home*HQ_X,z:0})<20;
}
export function airliftGoals(t:Territory,own:readonly Enemy[],friends:readonly Soldier[],hq:LiftGoal|null):{goal:LiftGoal;value:number}[]{
 const goals:{goal:LiftGoal;value:number}[]=[];
 if(hq)goals.push({goal:hq,value:11});
 for(const p of t.posts){
  const at={x:4.3,z:p.z},enemy=strength(friends,at,12),ally=strength(own,at,12);
  const inf=own.some(u=>live(u)&&canCapture(u.card.id)&&d(u.root.position,at)<8);
  if(p.owner!=='orange'&&enemy<=2.8&&!inf)goals.push({goal:{...at,lane:p.z,kind:'capture',id:p.name},value:8+(p.owner==='blue'?1:0)-enemy*1.4});
  else if(enemy>ally+.5&&enemy<ally+5)goals.push({goal:{x:7,z:p.z,lane:p.z,kind:'reinforce',id:p.name},value:5.5+Math.min(3,enemy-ally)});
 }
 for(const s of t.repairs.sites){
  const at={x:2.4,z:s.z},enemy=strength(friends,at,9);
  if(s.owner!=='orange'&&enemy<1.8&&!own.some(u=>live(u)&&canCapture(u.card.id)&&d(u.root.position,at)<5))
   goals.push({goal:{...at,lane:nearestLane(s.z),kind:'repair',id:s.id},value:7.5-enemy*2});
 }
 return goals;
}
export function planAirlift(p:Point,t:Territory,own:readonly Enemy[],friends:readonly Soldier[],hq:LiftGoal|null,eligible:(u:Enemy)=>boolean,focus?:number):LiftPlan|null{
 let best:LiftPlan|null=null;
 const goals=airliftGoals(t,own,friends,hq);
 for(const u of own){
  const q=u.root.position,pickup=d(p,q);
  if(!live(u)||!eligible(u)||pickup>26||u.hp/u.card.hp<.45||q.x<3||strength(friends,q,9)>0)continue;
  // Do not remove a unit currently securing a production or repair objective.
  if(t.posts.some(s=>d(q,{x:0,z:s.z})<6)||t.repairs.sites.some(s=>d(q,s)<6))continue;
  for(const {goal,value} of goals){
   if(!hq&&focus!==undefined&&(goal.lane!==focus||goal.kind==='repair'))continue;
   if((goal.kind==='capture'||goal.kind==='repair')&&!canCapture(u.card.id))continue;
   if(goal.kind==='defend'&&d(q,goal)<10)continue;
   const travel=d(q,goal);
   if(travel<12)continue;
   // Cross-lane transfers should not strip a lone infantry from an unsecured lane.
   if(canCapture(u.card.id)&&goal.lane!==u.lane&&t.owner(u.lane)!=='orange'&&!own.some(v=>v!==u&&live(v)&&canCapture(v.card.id)&&v.lane===u.lane)&&goal.kind!=='defend')continue;
   const walking=travel/u.card.speed,flight=(pickup+travel)/18+1.2;
   if(walking-flight<1.5&&goal.kind!=='defend')continue;
   const score=value+Math.min(7,(walking-flight)*.45)-pickup*.12+((u.card.id==='tank'||u.card.id==='heavyTank')&&goal.kind==='defend'?2:0);
   if(score>5&&(!best||score>best.score))best={unit:u,goal,score};
  }
 }
 return best;
}
// Try a few nearby legal deployment sites; keep the intended capture point
// within its capture radius, and never drop on water, buildings or troops.
export function airliftLanding(goal:LiftGoal,own:readonly Enemy[],friends:readonly Soldier[]):Point|null{
 const offsets=[[0,0],[1.5,0],[0,1.5],[0,-1.5],[-1.5,0],[2.5,2],[2.5,-2],[4,0]];
 for(const [dx,dz] of offsets){
  const p={x:goal.x+dx,z:goal.z+dz};
  if(goal.kind==='repair'&&d(p,{x:0,z:goal.z})>=4.5)continue;
  if(goal.kind==='capture'&&d(p,{x:0,z:goal.z})>=5.6)continue;
  if(walkable(p.x,p.z)&&openSpawn(p,[...own,...friends],walkable))return p;
 }
 return null;
}
