export type TacticalPoint={x:number;z:number};
export type TacticalSide='blue'|'orange';
export type TacticalObjective={id:number;owner:TacticalSide|'neutral';position:TacticalPoint;assembly:TacticalPoint;radius:number;routeCost:number};
export type TacticalForce={position:TacticalPoint;strength:number};
export const tacticalDistance=(a:TacticalPoint,b:TacticalPoint)=>Math.hypot(a.x-b.x,a.z-b.z);
export function chooseCounterObjective(objectives:readonly TacticalObjective[],side:TacticalSide,allies:readonly TacticalForce[],enemies:readonly TacticalForce[]){
 const enemy=side==='blue'?'orange':'blue',owned=objectives.filter(o=>o.owner===side).length,lost=objectives.filter(o=>o.owner===enemy).length;
 if(!objectives.length||lost<=owned||lost<Math.ceil(objectives.length/2))return undefined;
 const strength=(forces:readonly TacticalForce[],o:TacticalObjective)=>forces.reduce((n,u)=>n+(tacticalDistance(u.position,o.position)<=o.radius?u.strength:0),0);
 return objectives.filter(o=>o.owner!==side).map(o=>({o,score:strength(enemies,o)*1.3-strength(allies,o)*.65+o.routeCost*.045+(o.owner==='neutral'?-.8:0)})).sort((a,b)=>a.score-b.score)[0]?.o;
}
