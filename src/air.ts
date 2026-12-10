// Simulation-only air/ground rules, shared by both teams.
export const HELICOPTER_ALTITUDE=4.6;
export const AIR_GUN={range:14,damage:4,interval:.3,halfAngle:Math.PI*75/180,holdRange:16,holdHalfAngle:Math.PI*88/180} as const;
export const isAir=(id:string)=>id==='helicopter';
export const canTransport=(id:string)=>!isAir(id);
export const canTarget=(attacker:string,airborne:boolean)=>!airborne||attacker==='aa';
export const aaDamage=(damage:number,attacker:string,airborne:boolean)=>damage*(attacker==='aa'&&airborne?2:1);
export const helicopterDamage=(role:string)=>role==='tank'?30:20;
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
