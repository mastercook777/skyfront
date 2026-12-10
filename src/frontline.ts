import {LANES,HQ_X,nearestLane} from './map';
import type {Role} from './formation';
type Point={x:number;z:number};
type Unit={card:{id:Role;speed:number;range:number;hp:number};root:{position:Point};lane:number;hp:number;fall:number;assault?:boolean;carried?:boolean};
type Side=1|-1;
type Post={z:number;owner:'blue'|'orange'|'neutral'};
export type FrontMode='capture'|'hold'|'advance'|'siege';
export type Front<T extends Unit=Unit>={lane:number;owned:boolean;guard:T|undefined;line:number;pressure:number;friendly:number;enemy:number;mode:FrontMode;lead:Point|undefined};
const live=(u:Unit)=>u.hp>0&&u.fall===0&&!u.carried&&u.card.id!=='helicopter';
const supportDepth:Record<Role,number>={infantry:0,tank:0,aa:2.3,repair:3.8,artillery:5.5,helicopter:0};
const core=(u:Unit)=>u.card.id==='infantry'||u.card.id==='tank';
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
  // Keep one local infantry guard with a second core unit, or when the post is threatened.
  // Never recall a distant drop or a committed assault.
  const guard=owned&&(local.filter(core).length>=2||near.some(u=>Math.abs(u.root.position.x)<12))?local.filter(u=>u.card.id==='infantry'&&!u.assault&&Math.hypot(u.root.position.x,u.root.position.z-lane)<11).sort((a,b)=>Math.hypot(a.root.position.x,a.root.position.z-lane)-Math.hypot(b.root.position.x,b.root.position.z-lane))[0]:undefined;
  const contact=hostile.length?hostile[0]:Infinity;
  const pressure=near.filter(u=>side*u.root.position.x<10).length;
  const line=clamp(contact-5,-23,24);
  const mode:FrontMode=!owned?'capture':pressure?'hold':lead&&side*lead.x>22?'siege':'advance';
  return {lane,owned,guard,line,pressure,friendly:local.length,enemy:near.length,mode,lead};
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
 }else if(role!=='infantry'&&signed>21){x=HQ_X-6;z=lane/7;assault=true;}else if(role==='tank'){x=Math.min(-3.8,Math.max(-16,front.line+3));}
 if(role==='aa'||role==='repair'||role==='artillery'){
  const lead=front.lead;
  if(lead&&Math.abs(lead.z-lane)<10&&Math.abs(lead.x-p.x)<24&&!assault){
   // groupGoal adds actual role depth. Keep the support anchor moving with
   // the column, but do not pull it into the opposite side of the contact.
   x=Math.min(x,side*lead.x+4);x=Math.max(x,signed-8);
  }
 }
 return {x:x*side,z,assault,guard:false};
}
// Infantry can finish a capture approach while firing at a distant target.
// Close threats or arrival inside the capture circle retain stationary combat.
export function captureAdvance(unit:Unit,front:Front,enemyDistance:number){
 const p=unit.root.position,d=Math.hypot(p.x,p.z-front.lane);
 return unit.card.id==='infantry'&&(!front.owned||unit===front.guard)&&d>5.1&&d<12&&enemyDistance>3.8;
}
// Choose a nearby legal offset for reinforcement so repeated dispatch from
// the same pad doesn't spawn identical overlapping roots.
export function openSpawn(point:Point,units:readonly Unit[],valid:(x:number,z:number)=>boolean):Point|null{
 for(const [dx,dz] of [[0,0],[0,1.8],[0,-1.8],[1.8,0],[-1.8,0],[1.8,1.8],[-1.8,-1.8],[0,3.2],[0,-3.2]]){
  const x=point.x+dx,z=point.z+dz;
  if(valid(x,z)&&!units.some(u=>u.hp>0&&Math.hypot(u.root.position.x-x,u.root.position.z-z)<1.35))return {x,z};
 }return null;
}
export function frontStatus(blue:readonly Unit[],orange:readonly Unit[],posts:readonly Post[]){
 const a=fronts(blue,orange,posts,1),b=fronts(orange,blue,posts,-1);
 return a.map((f,i)=>{const enemy=b[i];let contact:number|null=null,best=Infinity;for(const u of blue){if(!live(u)||Math.abs(u.root.position.z-f.lane)>10)continue;for(const v of orange){if(!live(v)||Math.abs(v.root.position.z-f.lane)>10)continue;const p=u.root.position,q=v.root.position,d=Math.hypot(p.x-q.x,p.z-q.z);if(d<Math.max(u.card.id==='repair'?0:u.card.range,v.card.id==='repair'?0:v.card.range)&&d<best){best=d;contact=(p.x+q.x)/2;}}}return {z:f.lane,blue:f.friendly,orange:enemy.friendly,contact,mode:f.mode};});
}

 // Coordinated siege: screened armor can focus HQ instead of wasting every
 // shot on freshly spawned defenders. Requires real local superiority and
 // two uninterrupted supply links; close threats always take priority.
export function coordinatedSiege(unit:Unit,own:readonly Unit[],opponents:readonly Unit[],linkedPosts:number,nearestThreat:number){
 if(unit.card.id!=='tank'||!live(unit)||linkedPosts<2||nearestThreat<=4.5)return false;
 const p=unit.root.position;
 const nearby=(u:Unit)=>live(u)&&u.card.id!=='repair'&&Math.hypot(u.root.position.x-p.x,u.root.position.z-p.z)<10;
 const allies=own.filter(nearby),enemies=opponents.filter(nearby);
 return allies.length>=3&&allies.filter(core).length>=2&&allies.length>enemies.length+1;
}
