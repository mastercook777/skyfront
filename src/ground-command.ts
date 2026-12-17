import {HQ_X,nearestLane,walkable} from './map';
import {canCapture,captureWeight,CaptureNavigator,OUTPOST_CAPTURE_RADIUS} from './capture';
import {chooseCounterObjective,type TacticalObjective} from './tactical-objectives';
import type {Role} from './formation';
import {counterGroundCover} from './operations';
type Point={x:number;z:number};
type Side=1|-1;
type Owner='blue'|'orange'|'neutral';
type Unit={card:{id:Role;speed:number;range:number;hp:number};root:{position:Point};hp:number;fall:number;lane:number;carried?:boolean;assault?:boolean;repairDrop?:boolean};
type Post={z:number;owner:Owner;threatened?:boolean;orangeThreatened?:boolean};
export type GroundTask='capture'|'guard'|'advance'|'siege'|'reinforce'|'repair-site'|'hq-defense'|'escort'|'wait-escort'|'evade'|'rally';
export type AIStats={taskChanges:number;rawTaskChanges:number;finishingStarts:number;finishingSeconds:number;finishingAborts:number;finishingHQDamage:number;counterPlans:number;rallyLaunches:number;counterMixedLaunches:number;counterCoverWaitSeconds:number;counterReassignments:number;counterRallySeconds:number;crossLaneOrders:number;crossLaneArrivals:number;repairExposureSeconds:number;captureWorkingSeconds:number;idleGuardSeconds:number;idleCaptureSeconds:number;idleSupportSeconds:number;idleOtherSeconds:number};
export const newAIStats=():AIStats=>({taskChanges:0,rawTaskChanges:0,finishingStarts:0,finishingSeconds:0,finishingAborts:0,finishingHQDamage:0,counterPlans:0,rallyLaunches:0,counterMixedLaunches:0,counterCoverWaitSeconds:0,counterReassignments:0,counterRallySeconds:0,crossLaneOrders:0,crossLaneArrivals:0,repairExposureSeconds:0,captureWorkingSeconds:0,idleGuardSeconds:0,idleCaptureSeconds:0,idleSupportSeconds:0,idleOtherSeconds:0});
type State={x:number;z:number;task?:GroundTask;rawTask?:GroundTask;pendingSince?:number;escort?:Unit;idle:number;lock:number;transfer?:number;lastLane:number;exposed?:boolean};
const dist=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.z-b.z);
const live=(u:Unit)=>u.hp>0&&u.fall===0&&!u.carried&&u.card.id!=='helicopter';
const armor=(u:Unit)=>u.card.id==='tank'||u.card.id==='heavyTank';
const core=(u:Unit)=>armor(u)||canCapture(u.card.id);
const fighting=(u:Unit)=>live(u)&&u.card.id!=='repair';
const owner=(side:Side):Exclude<Owner,'neutral'>=>side===1?'blue':'orange';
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
 readonly captureNav=new CaptureNavigator();private states=new WeakMap<Unit,State>();private clock=0;private think=0;private nextTransfer=0;
 private counter:{objective:TacticalObjective;since:number;launch:boolean;holdUntil:number;guarded:boolean;cover?:Unit}|undefined;private members=new Set<Unit>();private nextCounter=0;
 get counterLane(){return this.counter?.objective.id??null;}
 reset(){this.captureNav.reset();this.states=new WeakMap();this.clock=this.think=this.nextTransfer=this.nextCounter=0;this.counter=undefined;this.members.clear();}
 drop(u:Unit){this.captureNav.drop(u);this.members.delete(u);this.states.set(u,{...point(u),idle:0,lock:this.clock+10,lastLane:u.lane});}
 private state(u:Unit){let s=this.states.get(u);if(!s){s={...point(u),idle:0,lock:0,lastLane:u.lane};this.states.set(u,s);}return s;}
 task(u:Unit,task:GroundTask,stats:AIStats,exposed=false){const s=this.state(u);if(s.rawTask!==task){if(s.rawTask)stats.rawTaskChanges++;s.rawTask=task;s.pendingSince=this.clock;}if(!s.task)s.task=task;else if(s.task!==task&&(task==='evade'||task==='hq-defense'||task==='rally'||this.clock-(s.pendingSince??this.clock)>=.75)){stats.taskChanges++;s.task=task;}s.exposed=exposed;}
 repair(u:Unit,own:readonly Unit[],enemy:readonly Unit[],posts:readonly Post[],side:Side,hero?:Point){const s=this.state(u);const result=repairDirective(u,own,enemy,posts,side,hero,s.escort);s.escort=result.escort;return result;}
 counterOrder(u:Unit,side:Side){
  const c=this.counter;if(!c||!this.members.has(u)||u.repairDrop||u.card.id==='repair'||u.lane!==c.objective.id)return undefined;
  const a=c.objective.assembly;
  if(!c.launch)return {x:a.x-side*(canCapture(u.card.id)?3:0),z:a.z,guard:false,assault:false};
  // Against actual defenders, let the assembled firepower take the front
  // while capturers follow at safe depth. Clear/open posts are not delayed.
  const v=c.cover;
  if(c.guarded&&canCapture(u.card.id)&&v&&live(v)&&v.lane===u.lane){
   const q=point(v),p=point(u),depth=armor(v)?4:2;
   const goal=legal({x:q.x-side*depth,z:a.z},p);
   return {...goal,guard:false,assault:false};
  }
  return undefined;
 }
 update(dt:number,own:readonly Unit[],enemy:readonly Unit[],posts:readonly Post[],side:Side,stats:AIStats,hero?:Point,enabledRoles?:readonly Role[]){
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
    else if(s.task==='capture'||s.task==='repair-site'){if(s.task==='capture'&&canCapture(u.card.id)&&posts.some(q=>q.owner!==team&&dist(p,{x:0,z:q.z})<OUTPOST_CAPTURE_RADIUS))stats.captureWorkingSeconds+=elapsed;else stats.idleCaptureSeconds+=elapsed;}
    else if(s.task==='escort'||s.task==='wait-escort'||s.task==='evade')stats.idleSupportSeconds+=elapsed;
    else stats.idleOtherSeconds+=elapsed;
   }
   if(u.card.id==='repair'&&s.exposed)stats.repairExposureSeconds+=elapsed;
   s.x=p.x;s.z=p.z;
  }
  // Strategic selection accepts objective metadata. This adapter still uses the river map.
  const objectives:TacticalObjective[]=posts.map(p=>({id:p.z,owner:p.owner,position:{x:0,z:p.z},assembly:legal({x:-side*23,z:p.z},{x:-side*(HQ_X-15),z:0}),radius:18,routeCost:Math.abs(p.z)*.35+23}));
  const force=(units:readonly Unit[])=>units.filter(fighting).map(u=>({position:point(u),strength:Math.max(.2,u.hp/u.card.hp)*(u.card.id==='heavyTank'?2.8:u.card.id==='tank'?2:1)}));
  const selected=chooseCounterObjective(objectives,team,force(allies),force(foes));
  for(const u of this.members)if(!allies.includes(u)||u.repairDrop||u.carried)this.members.delete(u);
  const c=this.counter;
  if(c&&(!selected||posts.find(p=>p.z===c.objective.id)?.owner===team||this.clock>=c.holdUntil||c.launch&&!this.members.size)){
   this.counter=undefined;this.members.clear();this.nextCounter=this.clock+3;
  }
  if(!this.counter&&selected&&this.clock>=this.nextCounter){this.counter={objective:selected,since:this.clock,launch:false,holdUntil:this.clock+38,guarded:false};stats.counterPlans++;}
  const counter=this.counter;
  if(counter){
   const target=counter.objective.id,assembly=counter.objective.assembly;
   const available=allies.filter(u=>u.card.id!=='repair'&&!u.repairDrop&&!u.assault&&side*point(u).x< -15&&!contact(u)&&this.state(u).lock<=this.clock&&this.state(u).task!=='hq-defense'&&this.state(u).task!=='repair-site');
   for(const u of available)if(u.lane===target)this.members.add(u);
   counter.guarded=foes.some(v=>dist(point(v),counter.objective.position)<14)||!!hero&&dist(hero,counter.objective.position)<14;
   const forwardCover=allies.filter(u=>counterGroundCover(u.card.id)&&u.lane===target&&nearLane(u,target)&&this.state(u).task!=='hq-defense');
   counter.cover=forwardCover.sort((a,b)=>Number(armor(b))-Number(armor(a))||side*(point(b).x-point(a).x))[0];
   if(this.clock>=this.nextTransfer){
    const needCover=!forwardCover.length,needCapture=![...this.members].some(u=>canCapture(u.card.id));
    const priority=(u:Unit)=>(needCover&&counterGroundCover(u.card.id)?(armor(u)?6:5):0)+(needCapture&&canCapture(u.card.id)?4+captureWeight(u.card.id):0);
    const recruit=available.filter(u=>u.lane!==target&&!this.members.has(u)).sort((a,b)=>priority(b)-priority(a)||dist(point(a),assembly)-dist(point(b),assembly))[0];
    if(recruit){const s=this.state(recruit);recruit.lane=target;recruit.assault=false;s.lastLane=target;s.lock=this.clock+12;s.transfer=target;this.members.add(recruit);stats.crossLaneOrders++;stats.counterReassignments++;this.nextTransfer=this.clock+2;}
   }
   if(!counter.launch){
    const ready=[...this.members].filter(u=>dist(point(u),assembly)<8);
    const infantry=ready.filter(u=>canCapture(u.card.id)).length,combatants=ready.filter(fighting).length;
    const coverAvailable=(enabledRoles??allies.map(u=>u.card.id)).some(counterGroundCover);
    const readyCover=ready.some(u=>counterGroundCover(u.card.id));
    // Give paid heavy roles time to arrive. An unguarded objective, a deck
    // without ground cover, or the bounded timeout still permits a capture.
    const wait=counter.guarded&&coverAvailable&&!readyCover?18:11;
    const assembled=infantry>=1&&combatants>=3&&(readyCover||infantry>=2&&(!counter.guarded||!coverAvailable));
    if(assembled||this.clock-counter.since>=wait){counter.launch=true;stats.rallyLaunches++;if(infantry&&readyCover)stats.counterMixedLaunches++;}
    else{stats.counterRallySeconds+=elapsed;if(wait>11&&this.clock-counter.since>=11)stats.counterCoverWaitSeconds+=elapsed;}
   }
  }
  if(this.clock<this.nextTransfer)return;
  const local=(z:number)=>allies.filter(u=>nearestLane(u.lane)===z);
  const actual=(z:number)=>allies.filter(u=>nearLane(u,z)&&Math.abs(point(u).x)<31);
  const pressure=(z:number)=>foes.filter(u=>nearLane(u,z)&&Math.abs(point(u).x)<27).length+(hero&&Math.abs(hero.z-z)<10&&Math.abs(hero.x)<27?1:0);
  const candidates:{u:Unit;lane:number;score:number}[]=[];
  for(const u of allies){
   const s=this.state(u),p=point(u),source=posts.find(v=>v.z===nearestLane(u.lane));
   if(!source||this.members.has(u)||!core(u)||u.repairDrop||u.assault||s.lock>this.clock||s.transfer!==undefined||side*p.x>12||contact(u)||!nearLane(u,source.z)||s.task==='repair-site'||s.task==='hq-defense')continue;
   const from=local(source.z),inf=from.filter(v=>canCapture(v.card.id)).length,cores=from.filter(core).length;
   const safe=source.owner===team&&!threatened(source,side)&&pressure(source.z)===0;
   const stranded=source.owner!==team&&inf===0&&armor(u)&&s.idle>=5&&pressure(source.z)===0;
   if(!safe&&!stranded)continue;
   if(safe&&(cores<2||canCapture(u.card.id)&&inf<2))continue;
   for(const dest of posts){
    if(dest.z===source.z)continue;
    const assigned=local(dest.z),present=actual(dest.z),hostile=pressure(dest.z),held=dest.owner===team;
    const hasInf=assigned.some(v=>canCapture(v.card.id)),power=present.filter(core).length;
    const needsInf=!held&&!hasInf&&canCapture(u.card.id);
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
export type RepairDirective={x:number;z:number;guard:true;assault:false;task:'escort'|'wait-escort'|'evade';speed:number;exposed:boolean;escort?:Unit};
export function repairDirective(u:Unit,own:readonly Unit[],enemy:readonly Unit[],posts:readonly Post[],side:Side,hero?:Point,preferred?:Unit):RepairDirective{
 const p=point(u),friends=own.filter(v=>v!==u&&live(v)&&core(v));
 const score=(v:Unit)=>dist(p,point(v))+(v.lane===u.lane?0:9)+(armor(v)?-3:0);const best=friends.slice().sort((a,b)=>score(a)-score(b))[0];const escort=preferred&&friends.includes(preferred)&&dist(p,point(preferred))<26&&(!best||score(preferred)<=score(best)+5)?preferred:best;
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
 return {...legal(goal,p),guard:true,assault:false,task,speed,escort,exposed:danger&&(ahead||!escort||dist(p,threat!.p)<5)};
}
