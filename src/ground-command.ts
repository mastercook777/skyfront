import {HQ_X,nearestLane,walkable} from './map';
import type {Role} from './formation';
type Point={x:number;z:number};
type Side=1|-1;
type Owner='blue'|'orange'|'neutral';
type Unit={card:{id:Role;speed:number;range:number;hp:number};root:{position:Point};hp:number;fall:number;lane:number;carried?:boolean;assault?:boolean;repairDrop?:boolean};
type Post={z:number;owner:Owner;threatened?:boolean;orangeThreatened?:boolean};
export type GroundTask='capture'|'guard'|'advance'|'siege'|'reinforce'|'repair-site'|'hq-defense'|'escort'|'wait-escort'|'evade';
export type AIStats={taskChanges:number;crossLaneOrders:number;crossLaneArrivals:number;repairExposureSeconds:number;idleGuardSeconds:number;idleCaptureSeconds:number;idleSupportSeconds:number;idleOtherSeconds:number};
export const newAIStats=():AIStats=>({taskChanges:0,crossLaneOrders:0,crossLaneArrivals:0,repairExposureSeconds:0,idleGuardSeconds:0,idleCaptureSeconds:0,idleSupportSeconds:0,idleOtherSeconds:0});
type State={x:number;z:number;task?:GroundTask;idle:number;lock:number;transfer?:number;lastLane:number;exposed?:boolean};
const dist=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.z-b.z);
const live=(u:Unit)=>u.hp>0&&u.fall===0&&!u.carried&&u.card.id!=='helicopter';
const armor=(u:Unit)=>u.card.id==='tank'||u.card.id==='heavyTank';
const core=(u:Unit)=>armor(u)||u.card.id==='infantry';
const fighting=(u:Unit)=>live(u)&&u.card.id!=='repair';
const owner=(side:Side):Owner=>side===1?'blue':'orange';
const threatened=(p:Post,side:Side)=>side===1?p.threatened:p.orangeThreatened;
const nearLane=(u:Unit,z:number)=>Math.abs(u.root.position.z-z)<11;
const point=(u:Unit)=>u.root.position;
const legal=(p:Point,fallback:Point):Point=>{
 if(walkable(p.x,p.z))return p;
 for(const dx of [0,-1,1,-2,2,-4,4])for(const dz of [0,-1,1,-2,2,-4,4])if(walkable(p.x+dx,p.z+dz))return {x:p.x+dx,z:p.z+dz};
 return fallback;
};
// Shared planner: bounded cadence, actual arrival, one reassignment per
// decision, no interruption of local combat or recently airlifted squads.
export class GroundCommand{
 private states=new WeakMap<Unit,State>();private clock=0;private think=0;private nextTransfer=0;
 reset(){this.states=new WeakMap();this.clock=this.think=this.nextTransfer=0;}
 drop(u:Unit){this.states.set(u,{...point(u),idle:0,lock:this.clock+10,lastLane:u.lane});}
 private state(u:Unit){let s=this.states.get(u);if(!s){s={...point(u),idle:0,lock:0,lastLane:u.lane};this.states.set(u,s);}return s;}
 task(u:Unit,task:GroundTask,stats:AIStats,exposed=false){const s=this.state(u);if(s.task&&s.task!==task)stats.taskChanges++;s.task=task;s.exposed=exposed;}
 update(dt:number,own:readonly Unit[],enemy:readonly Unit[],posts:readonly Post[],side:Side,stats:AIStats,hero?:Point){
  this.clock+=dt;this.think+=dt;if(this.think<.5)return;const elapsed=this.think;this.think=0;
  const allies=own.filter(live),foes=enemy.filter(fighting),team=owner(side);
  const contact=(u:Unit)=>foes.some(v=>dist(point(u),point(v))<Math.max(9,u.card.range,v.card.range))||!!hero&&dist(point(u),hero)<12;
  for(const u of allies){const s=this.state(u),p=point(u),still=dist(s,p)<.18,engaged=contact(u);
   if(s.lastLane!==u.lane){s.lock=this.clock+10;s.transfer=undefined;s.lastLane=u.lane;}
   if(s.transfer!==undefined&&Math.abs(p.z-s.transfer)<8){stats.crossLaneArrivals++;s.transfer=undefined;}
   if(s.transfer!==undefined&&this.clock>s.lock+15){s.transfer=undefined;s.lock=this.clock+4;}
   s.idle=still&&!engaged?s.idle+elapsed:0;
   if(still&&!engaged&&s.idle>=2){
    if(s.task==='guard')stats.idleGuardSeconds+=elapsed;
    else if(s.task==='capture'||s.task==='repair-site')stats.idleCaptureSeconds+=elapsed;
    else if(s.task==='escort'||s.task==='wait-escort'||s.task==='evade')stats.idleSupportSeconds+=elapsed;
    else stats.idleOtherSeconds+=elapsed;
   }
   if(u.card.id==='repair'&&s.exposed)stats.repairExposureSeconds+=elapsed;
   s.x=p.x;s.z=p.z;
  }
  if(this.clock<this.nextTransfer)return;
  const local=(z:number)=>allies.filter(u=>nearestLane(u.lane)===z);
  const actual=(z:number)=>allies.filter(u=>nearLane(u,z)&&Math.abs(point(u).x)<31);
  const pressure=(z:number)=>foes.filter(u=>nearLane(u,z)&&Math.abs(point(u).x)<27).length+(hero&&Math.abs(hero.z-z)<10&&Math.abs(hero.x)<27?1:0);
  const candidates:{u:Unit;lane:number;score:number}[]=[];
  for(const u of allies){
   const s=this.state(u),p=point(u),source=posts.find(v=>v.z===nearestLane(u.lane));
   if(!source||!core(u)||u.repairDrop||u.assault||s.lock>this.clock||s.transfer!==undefined||side*p.x>12||contact(u)||!nearLane(u,source.z)||s.task==='repair-site'||s.task==='hq-defense')continue;
   const from=local(source.z),inf=from.filter(v=>v.card.id==='infantry').length,cores=from.filter(core).length;
   const safe=source.owner===team&&!threatened(source,side)&&pressure(source.z)===0;
   const stranded=source.owner!==team&&inf===0&&armor(u)&&s.idle>=5&&pressure(source.z)===0;
   if(!safe&&!stranded)continue;
   if(safe&&(cores<2||u.card.id==='infantry'&&inf<2))continue;
   for(const dest of posts){
    if(dest.z===source.z)continue;
    const assigned=local(dest.z),present=actual(dest.z),hostile=pressure(dest.z),held=dest.owner===team;
    const hasInf=assigned.some(v=>v.card.id==='infantry'),power=present.filter(core).length;
    const needsInf=!held&&!hasInf&&u.card.id==='infantry';
    const relief=held&&(threatened(dest,side)||hostile>0)&&power<hostile+1;
    const assist=!held&&hasInf&&armor(u)&&assigned.filter(armor).length<2&&hostile<=power+3;
    if(!needsInf&&!relief&&!assist||hostile>power+4)continue;
    const score=(needsInf?10:relief?8:5)+Math.min(3,hostile)-Math.abs(p.z-dest.z)*.085-assigned.filter(core).length*.7+(stranded?2:0);
    if(score>1)candidates.push({u,lane:dest.z,score});
   }
  }
  candidates.sort((a,b)=>b.score-a.score);const best=candidates[0];if(!best)return;
  const s=this.state(best.u);best.u.lane=best.lane;best.u.assault=false;s.lastLane=best.lane;s.lock=this.clock+12;s.transfer=best.lane;stats.crossLaneOrders++;this.nextTransfer=this.clock+2;
 }
 transferring(u:Unit){return this.state(u).transfer!==undefined;}
}
export type RepairDirective={x:number;z:number;guard:true;assault:false;task:'escort'|'wait-escort'|'evade';speed:number;exposed:boolean};
export function repairDirective(u:Unit,own:readonly Unit[],enemy:readonly Unit[],posts:readonly Post[],side:Side,hero?:Point):RepairDirective{
 const p=point(u),friends=own.filter(v=>v!==u&&live(v)&&core(v));
 const escort=friends.map(v=>({v,score:dist(p,point(v))+(v.lane===u.lane?0:9)+(armor(v)?-3:0)})).sort((a,b)=>a.score-b.score)[0]?.v;
 const hostiles=enemy.filter(fighting).map(v=>({p:point(v),range:v.card.range}));if(hero)hostiles.push({p:hero,range:10});
 const threat=hostiles.sort((a,b)=>dist(p,a.p)-dist(p,b.p))[0],danger=!!threat&&dist(p,threat.p)<Math.max(7,Math.min(12,threat.range+1));
 const ahead=!!escort&&side*(p.x-point(escort).x)>1;
 let goal:Point,task:RepairDirective['task'],speed=u.card.speed;
 if(danger&&(ahead||!escort||dist(p,threat!.p)<5)){
  const q=threat!.p,dx=p.x-q.x-side*3,dz=p.z-q.z,len=Math.max(1,Math.hypot(dx,dz));
  goal={x:p.x+(Math.abs(dx)+Math.abs(dz)<.01?-side:dx/len)*5,z:p.z+dz/len*5};task='evade';
 }else if(escort){
  const q=point(escort);goal={x:q.x-side*5,z:q.z+(p.z>=q.z?1.4:-1.4)};task='escort';
  if(dist(p,goal)<5||ahead)speed=Math.min(speed,escort.card.speed);
 }else{
  const safe=posts.filter(v=>v.owner===owner(side)&&!threatened(v,side)).sort((a,b)=>Math.abs(p.z-a.z)-Math.abs(p.z-b.z))[0];
  goal=side*p.x<=-18?{x:p.x,z:p.z}:{x:-side*(safe?12:HQ_X-15),z:safe?.z??Math.max(-8,Math.min(8,p.z))};task='wait-escort';
 }
 return {...legal(goal,p),guard:true,assault:false,task,speed,exposed:danger&&(ahead||!escort||dist(p,threat!.p)<5)};
}
