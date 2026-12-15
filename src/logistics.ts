import {canCapture} from './capture';
import {isAir,canTransport,isFrontArmor} from './air';
import {homePads,frontPads,HQ_X,nearestLane,walkable} from './map';
import {hqRepairZone} from './operations';
import type {Card} from './army';
import type {Territory,Post} from './territory';
export type Side='blue'|'orange';
export type Supply={card:Card['id'];x:number;z:number;post:string|null};
export function supplies(side:Side,territory:Territory):Supply[]{
 const pads:Supply[]=[...homePads.map(p=>({...p,x:side==='blue'?p.x:-p.x,post:null})),...frontPads.filter(p=>territory.supplyReady(p.post,side))];
 return [...pads,...pads.filter(p=>p.card==='infantry').map(p=>({...p,card:'rocket' as const}))];
}
export function selectPost(posts:Post[],side:Side,forces:{lane:number;card?:Card;hp?:number}[],card:Card,opponents:readonly {hp:number;fall:number;card?:Card;root:{position:{x:number;z:number}}}[]=[]){
 const score=(p:Post)=>{const local=forces.filter(u=>nearestLane(u.lane)===p.z&&(u.hp??1)>0);const same=local.filter(u=>u.card?.id===card.id).length;const front=local.filter(u=>canCapture(u.card?.id??'')||isFrontArmor(u.card?.id??'')).length;const support=card.id==='artillery'||card.id==='aa'||card.id==='repair'||card.id==='rocket';const complement=isFrontArmor(card.id)?local.some(u=>canCapture(u.card?.id??'')):canCapture(card.id)?local.some(u=>isFrontArmor(u.card?.id??'')):front>0;const pressure=opponents.filter(u=>u.hp>0&&u.fall===0&&!isAir(u.card?.id??'')&&Math.abs(u.root.position.z-p.z)<10&&Math.abs(u.root.position.x)<20).length;const threatened=p.owner===side&&(side==='blue'?p.threatened:p.orangeThreatened);const relief=(threatened||pressure>0)&&local.length<pressure+2?Math.min(3.8,pressure*.7+(threatened?1.8:0)):0;return (p.owner===side?(canCapture(card.id)?7:2):p.owner==='neutral'?0:1)+local.length*(support?.6:1.1)+same*1.35-(complement?(support?3.4:2.3):0)-relief;};
 return [...posts].sort((a,b)=>score(a)-score(b))[0];
}
// An autonomous focus is a priority, not a new source of troops. Reserve every third
// successful dispatch for the remaining lanes; fall back to ordinary routing
// if a preferred lane has no usable exit.
export function dispatchPriority(posts:Post[],focus:number|null,sequence:number,choose:(posts:Post[])=>Post):Post[]{
 const selected=posts.find(p=>p.z===focus);
 if(!selected)return posts.length?[choose(posts)]:[];
 const others=posts.filter(p=>p!==selected);
 if(!others.length)return [selected];
 const alternate=choose(others);
 return sequence%3===2?[alternate,selected]:[selected,alternate];
}
type TacticalUnit={card:Card;hp:number;fall:number;lane:number;carried?:boolean;root:{position:{x:number;z:number}}};
export type TacticalReason='airlift'|'breakthrough'|'relief'|'counterattack';
type Plan={lane:number;reason:TacticalReason;score:number};
const core=(u:TacticalUnit)=>canCapture(u.card.id)||isFrontArmor(u.card.id);
const weight=(u:TacticalUnit)=>Math.max(0,Math.min(1,u.hp/u.card.hp))*(u.card.id==='heavyTank'?2.8:u.card.id==='tank'?2:u.card.id==='artillery'?1.5:u.card.id==='repair'?.5:1);
const active=(u:TacticalUnit)=>u.hp>0&&!u.carried&&u.fall===0&&!isAir(u.card.id);
const direction=(side:Side)=>side==='blue'?1:-1;
const atFront=(u:TacticalUnit,lane:number,side:Side)=>Math.abs(u.root.position.z-lane)<=12&&direction(side)*u.root.position.x>=-22&&direction(side)*u.root.position.x<=37;
export const FOOTHOLD_SECONDS=16;
// The actual dropped object is the signal, not a button or a fixed map marker.
// A transferred unit must move meaningfully; a pending/failing/remote drop
// never commands new troops. Signals expire and cannot outlive their units.
export class TacticalDispatch{
 private signals=new Map<TacticalUnit,{lane:number;expires:number}>();
 private clock=0;private think=0;private holdUntil=0;
 plan:Plan|null=null;airliftDispatches=0;
 reset(){this.signals.clear();this.clock=this.think=this.holdUntil=this.airliftDispatches=0;this.plan=null;}
 noteDrop(unit:TacticalUnit,side:Side,origin?:{x:number;z:number}){
  const p=unit.root.position;
  if(!atFront(unit,nearestLane(unit.lane),side)||!walkable(p.x,p.z))return;
  if(origin&&Math.hypot(origin.x-p.x,origin.z-p.z)<10)return;
  this.signals.set(unit,{lane:nearestLane(unit.lane),expires:this.clock+FOOTHOLD_SECONDS});this.think=0;
 }
 update(dt:number,posts:Post[],side:Side,own:readonly TacticalUnit[],opponents:readonly TacticalUnit[]){
  this.clock+=dt;
  for(const [u,s] of this.signals){if(s.expires<=this.clock||u.hp<=0||u.carried||!own.includes(u)||!atFront(u,s.lane,side)){this.signals.delete(u);this.think=0;}}
  this.think-=dt;if(this.think>0)return;this.think=.5;
  const candidates:Plan[]=[];
  const dir=direction(side);
  for(const p of posts){
   const local=own.filter(u=>active(u)&&atFront(u,p.z,side)&&nearestLane(u.lane)===p.z);
   const enemy=opponents.filter(u=>active(u)&&atFront(u,p.z,side));
   const allies=local.reduce((s,u)=>s+weight(u),0),hostile=enemy.reduce((s,u)=>s+weight(u),0),cores=local.filter(core);
   const hostileOwned=p.owner!=='neutral'&&p.owner!==side,owned=p.owner===side;
   const threatened=owned&&(side==='blue'?p.threatened:p.orangeThreatened);
   const lifted=local.filter(u=>this.signals.get(u)?.lane===p.z);
   const liftWeight=lifted.reduce((s,u)=>s+weight(u),0);
   // Infantry or armor can establish a point; support alone needs an existing
   // fighting core. Do not send reinforcements after a doomed isolated drop.
   if(liftWeight>=.45&&cores.length&&hostile<=allies+3.5&&(!owned||hostile>.35||local.some(u=>dir*u.root.position.x>4))){
    candidates.push({lane:p.z,reason:'airlift',score:8+Math.min(3,liftWeight)+Math.min(2,hostile*.4)+(!owned?1:0)});
   }
   // Defend a threatened held post when a feasible local fight exists.
   if(threatened&&hostile>0&&hostile<=allies+4.5)candidates.push({lane:p.z,reason:'relief',score:5.4+Math.min(3,hostile)-Math.max(0,allies-hostile)*.25});
   // Two real fighting units near the line can form a breakthrough. Do not
   // flood an empty home lane, a hopeless meat grinder, or a vastly saturated front.
   if(cores.length>=2&&allies>=2.2&&hostile<=allies+1.5&&(hostile>.25||!owned||cores.some(u=>dir*u.root.position.x>7))){
    const margin=allies-hostile;
    candidates.push({lane:p.z,reason:'breakthrough',score:4.6+Math.min(2,Math.max(-1,margin)*.6)+(hostileOwned?1:0)+(owned?.4:0)-Math.max(0,margin-6)*.45});
   }
  }
  // Existing weak-lane counterattack, now shared by both sides.
  const counter=counterattackPost(posts,side,own,opponents);
  if(counter)candidates.push({lane:counter.z,reason:'counterattack',score:4.5});
  candidates.sort((a,b)=>b.score-a.score);
  const best=candidates[0]??null;
  const current=this.plan&&candidates.find(p=>p.lane===this.plan!.lane&&p.reason===this.plan!.reason);
  if(current&&best&&this.clock<this.holdUntil&&best.score-current.score<2){this.plan=current;return;}
  if(best?.lane!==this.plan?.lane||best?.reason!==this.plan?.reason||this.clock>=this.holdUntil)this.holdUntil=this.clock+8;
  this.plan=best;
 }
 choices(posts:Post[],sequence:number,choose:(posts:Post[])=>Post,counterLane:number|null=null){const focus=counterLane!==null&&this.plan?.reason!=='airlift'?counterLane:this.plan?.lane??null;return dispatchPriority(posts,focus,sequence,choose);}
 dispatched(lane:number){if(this.plan?.reason==='airlift'&&this.plan.lane===lane)this.airliftDispatches++;}
}
export function dispatchPoints(card:Card,side:Side,territory:Territory,lane:number){
 const dir=side==='blue'?1:-1;
 if(isAir(card.id))return [{x:-dir*(HQ_X-12),z:lane*.28},{x:-dir*(HQ_X-12),z:0}].filter(q=>walkable(q.x,q.z));
 const candidates=supplies(side,territory).filter(p=>p.card===card.id||p.card==='tank'&&card.id==='heavyTank');
 const ordered=candidates.sort((a,b)=>Math.hypot(a.x+dir*3.8,a.z-lane)-Math.hypot(b.x+dir*3.8,b.z-lane));
 return ordered.flatMap(p=>[{x:p.x+dir*3,z:p.z},{x:p.x,z:p.z+3},{x:p.x,z:p.z-3},{x:p.x,z:p.z}]).concat([{x:-dir*(HQ_X-12),z:0}]).filter(q=>walkable(q.x,q.z));
}
export function dispatchPoint(card:Card,side:Side,territory:Territory,lane:number){return dispatchPoints(card,side,territory,lane)[0]??null;}
export function dispatchSpawn(card:Card,side:Side,territory:Territory,lane:number,find:(p:{x:number;z:number})=>{x:number;z:number}|null){for(const p of dispatchPoints(card,side,territory,lane)){const open=find(p);if(open)return open;}return null;}
export function dispatchable(stock:number,reserve:boolean){return stock>(reserve?1:0);}

// Counterattack the least costly enemy-held lane. Count local fighting strength,
// not distant units assigned to a lane. No extra resources or free spawns.
export function counterattackPost(posts:readonly Post[],side:Side,own:readonly {hp:number;fall:number;root:{position:{x:number;z:number}};card:Card}[],opponents:readonly {hp:number;fall:number;root:{position:{x:number;z:number}};card:Card}[]){
 const hostile=posts.filter(p=>p.owner!=='neutral'&&p.owner!==side);if(hostile.length<2)return null;
 const strength=(units:typeof own,z:number)=>units.filter(u=>u.hp>0&&u.fall===0&&Math.abs(u.root.position.z-z)<10&&Math.abs(u.root.position.x)<23).reduce((sum,u)=>sum+Math.max(.2,u.hp/u.card.hp)*(u.card.id==='heavyTank'?2.8:u.card.id==='tank'?2:u.card.id==='artillery'?1.6:u.card.id==='repair'?.65:1),0);
 return [...hostile].sort((a,b)=>(strength(opponents,a.z)-.7*strength(own,a.z))-(strength(opponents,b.z)-.7*strength(own,b.z)))[0];
}

// Stock service is facility-wide; supplies() retains original dispatch anchors.
export function stockServiceAt(x:number,z:number,side:Side,territory:Territory|undefined,stock:readonly Card[]):Card|undefined{
 if(hqRepairZone(x,z,side==='blue'?1:-1))return stock.find(c=>canTransport(c.id));
 const post=territory?.posts.find(p=>Math.hypot(x,p.z-z)<5.7&&territory.supplyReady(p.name,side));
 if(!post)return undefined;
 const roles=frontPads.filter(p=>p.post===post.name).map(p=>p.card);
 return stock.find(c=>canTransport(c.id)&&roles.some(role=>role===c.id||role==='infantry'&&c.id==='rocket'||role==='tank'&&c.id==='heavyTank'));
}
export function stockServicePoints(side:Side,territory:Territory):Supply[]{
 const dir=side==='blue'?1:-1;
 return supplies(side,territory).map(p=>({...p,x:p.post?-dir*3.8:-dir*(HQ_X-7.5),z:p.post?territory.posts.find(q=>q.name===p.post)!.z:0}));
}
