import {LANES,HQ_X,nearestLane} from './map';
import {canCapture} from './capture';
import {unitSpacing} from './unit-scale';
import type {Role} from './formation';
type Point={x:number;z:number};
type Unit={card:{id:Role;speed:number;range:number;hp:number};root:{position:Point};lane:number;hp:number;fall:number;assault?:boolean;carried?:boolean;frontGuard?:boolean};
type Side=1|-1;
type Post={z:number;owner:'blue'|'orange'|'neutral'};
export type FrontMode='capture'|'hold'|'advance'|'siege';
export type Front<T extends Unit=Unit>={lane:number;owned:boolean;guard:T|undefined;line:number;pressure:number;friendly:number;enemy:number;mode:FrontMode;lead:Point|undefined;rocketCover?:Point};
const live=(u:Unit)=>u.hp>0&&u.fall===0&&!u.carried&&u.card.id!=='helicopter';
const supportDepth:Record<Role,number>={infantry:0,tank:0,aa:2.3,repair:3.8,artillery:5.5,helicopter:0,rocket:2.0,heavyTank:0};
const core=(u:Unit)=>canCapture(u.card.id)||u.card.id==='tank'||u.card.id==='heavyTank';
const clamp=(n:number,a:number,b:number)=>Math.max(a,Math.min(b,n));
// Snapshot per side per update. Real enemy positions, not assigned enemy lanes,
// define contact. Each side uses the same rules in signed coordinates.
export function fronts<T extends Unit>(own:readonly T[],opponents:readonly Unit[],posts:readonly Post[],side:Side):Front<T>[]{
 return LANES.map(lane=>{
  const local=own.filter(u=>live(u)&&nearestLane(u.lane)===lane);
  const forward=local.filter(u=>core(u)&&Math.abs(u.root.position.z-lane)<10).sort((a,b)=>side*(b.root.position.x-a.root.position.x));
  const near=opponents.filter(u=>live(u)&&Math.abs(u.root.position.z-lane)<10&&Math.abs(u.root.position.x)<27);
  const hostile=near.map(u=>side*u.root.position.x).sort((a,b)=>a-b);
  const leader=forward[Math.min(1,forward.length-1)]?.root.position;const lead=leader?{x:leader.x,z:leader.z}:undefined;
  const owned=posts.find(p=>p.z===lane)?.owner===(side===1?'blue':'orange');
  // Keep at most one infantry close to a secured post, and only while
  // enough other frontline units remain to attack. Never recall a distant drop.
  const eligible=local.filter(u=>canCapture(u.card.id)&&Math.hypot(u.root.position.x,u.root.position.z-lane)<11);const guard=owned&&local.filter(core).length>=3?(eligible.find(u=>u.frontGuard)??eligible.sort((a,b)=>Math.hypot(a.root.position.x,a.root.position.z-lane)-Math.hypot(b.root.position.x,b.root.position.z-lane))[0]):undefined;
  // Rockets count as capturers in the front estimate. They cannot trail that
  // estimate: a lone launcher (or a pair) would keep retreating behind itself.
  const cover=forward.find(u=>u!==guard&&u.card.id!=='rocket')?.root.position;
  const rocketCover=cover?{x:cover.x,z:cover.z}:undefined;
  const contact=hostile.length?hostile[0]:Infinity;
  const pressure=near.filter(u=>side*u.root.position.x<10).length;
  const line=clamp(contact-5,-23,24);
  const mode:FrontMode=!owned?'capture':pressure?'hold':lead&&side*lead.x>22?'siege':'advance';
  return {lane,owned,guard,line,pressure,friendly:local.length,enemy:near.length,mode,lead,rocketCover};
 });
}
export function frontGoal<T extends Unit>(unit:T,front:Front<T>,side:Side):{x:number;z:number;assault:boolean;guard:boolean}{
 const p=unit.root.position,signed=p.x*side,lane=front.lane,role=unit.card.id;
 if(unit.assault&&signed>16)return {x:side*(HQ_X-6),z:lane/7,assault:true,guard:false};
 if(unit===front.guard)return {x:-3.25*side,z:lane,assault:false,guard:true};
 // Capture must be possible even without escorts; support may not hold back
 // the only available infantry. Secure lanes advance via the opposing bank.
 let x=-3.8,z=lane,assault=false;
 if(front.owned){
  if(front.pressure&&signed<19){x=clamp(front.line+4,-6,16);}
  else if(signed<21-supportDepth[role]){x=24;}
  else{x=HQ_X-6;z=lane/7;assault=true;}
 }else if(!canCapture(role)&&signed>21){x=HQ_X-6;z=lane/7;assault=true;}else if(role==='tank'||role==='heavyTank'){x=Math.min(-3.8,Math.max(-16,front.line+3));}
 if(role==='aa'||role==='repair'||role==='artillery'||role==='rocket'&&front.owned){
  const lead=role==='rocket'?front.rocketCover:front.lead;
  if(lead&&(role!=='rocket'||side*lead.x>signed)&&Math.abs(lead.z-lane)<10&&Math.abs(lead.x-p.x)<24&&!assault){
   // groupGoal adds actual role depth. Keep the support anchor moving with
   // the column, but do not pull it into the opposite side of the contact.
   x=Math.min(x,side*lead.x+1);x=Math.max(x,signed-8);
  }
 }
 return {x:x*side,z,assault,guard:false};
}
// Infantry can finish a capture approach while firing at a distant target.
// Close threats or arrival inside the capture circle retain stationary combat.
export function captureAdvance(unit:Unit,front:Front,enemyDistance:number){
 const p=unit.root.position,d=Math.hypot(p.x,p.z-front.lane);
 return canCapture(unit.card.id)&&!front.owned&&d>5.1&&d<12&&enemyDistance>3.8;
}
// Choose a nearby legal offset for reinforcement so repeated dispatch from
// the same pad doesn't spawn identical overlapping roots.
export function openSpawn(point:Point,units:readonly Unit[],valid:(x:number,z:number)=>boolean,kind?:Role):Point|null{
 for(const [dx,dz] of [[0,0],[0,1.8],[0,-1.8],[1.8,0],[-1.8,0],[1.8,1.8],[-1.8,-1.8],[0,3.2],[0,-3.2],[3.2,0],[-3.2,0],[2.6,2.6],[-2.6,-2.6]]){
  const x=point.x+dx,z=point.z+dz;
  if(valid(x,z)&&!units.some(u=>u.hp>0&&Math.hypot(u.root.position.x-x,u.root.position.z-z)<(kind?unitSpacing(kind,u.card.id):1.35)))return {x,z};
 }return null;
}
export function frontStatus(blue:readonly Unit[],orange:readonly Unit[],posts:readonly Post[]){
 const a=fronts(blue,orange,posts,1),b=fronts(orange,blue,posts,-1);
 return a.map((f,i)=>{const enemy=b[i];let contact:number|null=null,best=Infinity;for(const u of blue){if(!live(u)||Math.abs(u.root.position.z-f.lane)>10)continue;for(const v of orange){if(!live(v)||Math.abs(v.root.position.z-f.lane)>10)continue;const p=u.root.position,q=v.root.position,d=Math.hypot(p.x-q.x,p.z-q.z);if(d<Math.max(u.card.id==='repair'?0:u.card.range,v.card.id==='repair'?0:v.card.range)&&d<best){best=d;contact=(p.x+q.x)/2;}}}return {z:f.lane,blue:f.friendly,orange:enemy.friendly,contact,mode:f.mode};});
}
