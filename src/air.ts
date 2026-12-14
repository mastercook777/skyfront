// Simulation-only air/ground rules, shared by both teams.
import {finishingStrike} from './finishing-strike';
export const HELICOPTER_ALTITUDE=4.6;
export const AIR_GUN={range:14,damage:4,interval:.3,halfAngle:Math.PI*75/180,holdRange:16,holdHalfAngle:Math.PI*88/180} as const;
export const isAir=(id:string)=>id==='helicopter';
export const canTransport=(id:string)=>!isAir(id);
export const canTarget=(attacker:string,airborne:boolean)=>!airborne||attacker==='aa'||attacker==='rocket';
export const aaDamage=(damage:number,attacker:string,airborne:boolean)=>damage*(attacker==='aa'&&airborne?2:1);
export const isArmor=(id:string)=>['tank','artillery','aa','repair','heavyTank','heavy-tank'].includes(id);
export function unitDamage(damage:number,attacker:string,airborne:boolean,role:string){return attacker==='rocket'?damage*(airborne?1.6:isArmor(role)?1.65:1):aaDamage(damage,attacker,airborne);}
export function targetRank(distance:number,range:number,attacker:string,airborne:boolean,role:string){return distance+(attacker==='aa'&&!airborne?range:attacker==='rocket'&&!airborne?(isArmor(role)?range:2*range):0);}
export const isFrontArmor=(id:string)=>id==='tank'||id==='heavyTank';
export const HEAVY_AA={range:10,damage:10,interval:2.2} as const;
export const helicopterDamage=(role:string)=>isFrontArmor(role)?30:20;
type Point={x:number;z:number};
export function inAirCone(origin:Point,heading:number,target:Point,tracking=false){
 const dx=target.x-origin.x,dz=target.z-origin.z,d=Math.hypot(dx,dz);
 return d>1e-5&&d<(tracking?AIR_GUN.holdRange:AIR_GUN.range)&&(Math.sin(heading)*dx+Math.cos(heading)*dz)/d>=Math.cos(tracking?AIR_GUN.holdHalfAngle:AIR_GUN.halfAngle)-1e-8;
}
export function airGunTarget<T>(origin:Point,heading:number,targets:readonly T[],point:(t:T)=>Point,tracked?:T):T|undefined{
 if(tracked!==undefined&&targets.includes(tracked)&&inAirCone(origin,heading,point(tracked),true))return tracked;
 return targets.filter(t=>inAirCone(origin,heading,point(t))).sort((a,b)=>Math.hypot(point(a).x-origin.x,point(a).z-origin.z)-Math.hypot(point(b).x-origin.x,point(b).z-origin.z))[0];
}
export function airStep(p:Point,target:Point,speed:number,dt:number){
 const dx=target.x-p.x,dz=target.z-p.z,d=Math.hypot(dx,dz),v=Math.min(d,speed*dt);
 return d>0?{x:p.x+dx/d*v,z:p.z+dz/d*v}:{x:p.x,z:p.z};
}

// Helicopters push through secured lanes, converge on HQ from separated approach
// points, and never use the ground road endpoint as their final destination.
export const HELICOPTER_SIEGE={factor:.65,standoff:8.5,hqDefenseRange:12,hqDefenseDamage:5,hqDefenseInterval:1.2} as const;
export function helicopterGoal(side:1|-1,lane:number,hqX:number,secured:boolean){
 return secured?{x:side*(hqX-HELICOPTER_SIEGE.standoff),z:lane*.13}:{x:side*2,z:lane};
}
export function helicopterSiegeDamage(damage:number){return damage*HELICOPTER_SIEGE.factor;}
export function airGunMuzzles(origin:Point,altitude:number,heading:number){
 const sx=Math.sin(heading),cz=Math.cos(heading);
 return [-1,1].map(side=>({x:origin.x+sx*1.70+cz*side*.50,y:altitude-.25,z:origin.z+cz*1.70-sx*side*.50}));
}

export const HELICOPTER_SUPPORT={minRange:10.7,preferredRange:11.1,maxRange:11.5,postRadius:15,allyRadius:12,frontLimit:35,retargetMargin:5} as const;
type SupportUnit={card:{id:string;damage:number};hp:number;fall:number;carried?:boolean;root:{position:Point}};
type SupportPost={z:number;owner:'blue'|'orange'|'neutral'};
const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.z-b.z);
const groundLive=(u:SupportUnit)=>u.hp>0&&!u.carried&&!u.fall&&!isAir(u.card.id);
// No vision/fog system exists yet. Strategic response can see battlefield threats,
// but actual missile launches still require the original range of 12.
export function helicopterTarget<T extends SupportUnit>(p:Point,opponents:readonly T[],own:readonly SupportUnit[],posts:readonly SupportPost[],side:1|-1,range:number,previous?:T,siege=false):T|undefined{
 const owner=side===1?'blue':'orange';
 const allies=own.filter(groundLive);
 let best:T|undefined,bestScore=-Infinity;
 for(const u of opponents){
  if(!groundLive(u))continue;
  const q=u.root.position,d=distance(p,q),id=u.card.id;
  const nearPost=posts.some(post=>distance(q,{x:0,z:post.z})<HELICOPTER_SUPPORT.postRadius);
  const threatenedPost=posts.some(post=>post.owner===owner&&distance(q,{x:0,z:post.z})<HELICOPTER_SUPPORT.postRadius);
  const allyNear=allies.some(a=>distance(a.root.position,q)<HELICOPTER_SUPPORT.allyRadius);
  const armor=id==='tank'||id==='artillery'||id==='aa'||id==='heavyTank'||id==='heavy-tank';
  // Do not hunt idle units in the enemy HQ before a real breakthrough.
  if(side*q.x>HELICOPTER_SUPPORT.frontLimit&&!siege&&!allyNear&&d>=range)continue;
  if(!armor&&!nearPost&&!allyNear&&d>=range)continue;
  const role=id==='tank'||id==='heavyTank'||id==='heavy-tank'?35:id==='aa'?22:id==='artillery'?24:id==='repair'?12:0;
  const emergency=(id==='aa'||id==='rocket'||id==='heavyTank')&&d<range+2?24:0;
  const score=role+emergency+(nearPost?12:0)+(threatenedPost?7:0)+(allyNear?10:0)+(d<range?8:0)-d*.42+(u===previous?HELICOPTER_SUPPORT.retargetMargin:0);
  if(score>bestScore){best=u;bestScore=score;}
 }
 return best;
}
// Prefer a band just inside the weapon envelope, pull back when rushed.
// The caller retains normal map limits, separation and flight speed.
export function helicopterStandoff(p:Point,target:Point,range:number,side:1|-1):Point{
 const d=distance(p,target),preferred=Math.min(HELICOPTER_SUPPORT.preferredRange,range-.5);
 if(d>=Math.min(HELICOPTER_SUPPORT.minRange,range-.8)&&d<=Math.min(HELICOPTER_SUPPORT.maxRange,range-.2))return {x:p.x,z:p.z};
 const dx=d>1e-5?(p.x-target.x)/d:-side,dz=d>1e-5?(p.z-target.z)/d:0;
 return {x:target.x+dx*preferred,z:target.z+dz*preferred};
}
export function helicopterMaySiege(own:readonly SupportUnit[],posts:readonly SupportPost[],side:1|-1,hqX:number){
 const owner=side===1?'blue':'orange',held=posts.filter(p=>p.owner===owner).length;
 const push=own.some(u=>groundLive(u)&&u.card.damage>0&&side*u.root.position.x>hqX-25);
 return (held>0&&push)||held>=3;
}

type SiegeUnit=SupportUnit&{card:{id:string;damage:number;hp:number;range:number;interval:number;speed:number}};
const siegeLive=(u:SiegeUnit)=>u.hp>0&&!u.carried&&!u.fall;
const antiAirDps=(u:SiegeUnit)=>u.card.id==='heavyTank'?HEAVY_AA.damage/HEAVY_AA.interval:canTarget(u.card.id,true)?unitDamage(u.card.damage,u.card.id,true,'helicopter')/u.card.interval:0;
export function helicopterFinish<T extends SiegeUnit>(u:T,own:readonly SiegeUnit[],opponents:readonly T[],posts:readonly SupportPost[],side:1|-1,hqX:number,enemyHp:number,homeHp:number,maxHp:number,active:boolean,enemyHero?:Point){
 const base={x:side*hqX,z:0},home={x:-side*hqX,z:0},p=u.root.position;
 const held=posts.some(post=>post.owner===(side===1?'blue':'orange'));
 const exposed=helicopterMaySiege(own,posts,side,hqX)||distance(p,base)<u.card.range+2&&(held||active);
 const flight=own.filter(a=>siegeLive(a)&&isAir(a.card.id)&&distance(a.root.position,base)<26);
 const forces=flight.map(a=>({hp:a.hp,dps:helicopterSiegeDamage(a.card.damage)/a.card.interval,travel:Math.max(0,distance(a.root.position,base)-a.card.range+.5)/a.card.speed}));
 const threats=opponents.filter(a=>groundLive(a)&&antiAirDps(a)>0&&(distance(a.root.position,base)<17||flight.some(v=>distance(v.root.position,a.root.position)<a.card.range+2)));
 const defenseDps=HELICOPTER_SIEGE.hqDefenseDamage/HELICOPTER_SIEGE.hqDefenseInterval+threats.reduce((s,a)=>s+antiAirDps(a),0);
 const homeThreats=opponents.filter(a=>siegeLive(a)&&a.card.damage>0&&distance(a.root.position,home)<a.card.range+2);
 const incomingHomeDps=homeThreats.reduce((s,a)=>s+(isAir(a.card.id)?helicopterSiegeDamage(a.card.damage):a.card.damage)/a.card.interval,0)+(enemyHero&&distance(enemyHero,home)<14?8:0);
 const decision=finishingStrike({enemyHp,enemyMaxHp:maxHp,homeHp,incomingHomeDps,defenseDps,forces,active,exposed});
 // Only actual local AA may interrupt a committed strike. Never chase a far target.
 const threat=threats.filter(a=>distance(p,a.root.position)<u.card.range).sort((a,b)=>antiAirDps(b)-antiAirDps(a)||distance(p,a.root.position)-distance(p,b.root.position))[0];
 const homeTarget=homeThreats.filter(groundLive).sort((a,b)=>distance(a.root.position,home)-distance(b.root.position,home))[0];
 return {...decision,commit:decision.commit&&flight.includes(u),threat,homeTarget};
}
