import {unitFootprint} from './unit-scale';
// Shared mirrored formation geometry; does not change unit costs, range or damage.
export type Role='infantry'|'tank'|'artillery'|'aa'|'repair'|'helicopter'|'rocket'|'heavyTank';
type Member={card:{id:Role;speed:number};lane:number;hp:number;fall:number;root:{position:{x:number;z:number}}};
const rear:Record<Role,number>={tank:0,infantry:0,aa:2.3,repair:3.8,artillery:5.5,helicopter:0,rocket:2.0,heavyTank:0};
export function formationSlot(role:Role,ordinal:number,side:1|-1,x:number,z:number,lane:number,assault:boolean){
 const row=Math.floor(ordinal/3),col=ordinal%3,offset=[0,-1,1][col]*(role==='infantry'?1.65:Math.max(2.5,unitFootprint[role]*2+.24));
 // Keep infantry inside the capture ring, even for larger formations.
 const depth=(assault?Math.min(rear[role],2):rear[role])+(role==='infantry'?Math.min(row,2)*.4:Math.min(row,2)*Math.max(1.2,unitFootprint[role]));
 const roleOffset=(role==='tank'||role==='heavyTank')?-1.35:role==='infantry'?1.35:role==='aa'?1.4:role==='repair'?-1.4:0;
 return {x:x-side*depth,z:z+offset+roleOffset};
}
export function groupGoal<T extends Member>(unit:T,units:readonly T[],side:1|-1,x:number,z:number,assault:boolean,valid:(x:number,z:number)=>boolean){
 let ordinal=0;for(const mate of units){if(mate===unit)break;if(mate.hp>0&&mate.lane===unit.lane&&mate.card.id===unit.card.id)ordinal++;}
 const goal=formationSlot(unit.card.id,ordinal,side,x,z,unit.lane,assault);
 if(valid(goal.x,goal.z))return goal;
 // Bridge approaches and city obstacles: keep useful separation where legal.
 for(const dz of [0,-1,1,-2,2])for(const dx of [0,-1,1,-2,2])if(valid(goal.x+dx,goal.z+dz))return {x:goal.x+dx,z:goal.z+dz};
 return {x,z};
}
export function groupSpeed<T extends Member>(unit:T,units:readonly T[],side:1|-1){
 let speed=unit.card.speed;const p=unit.root.position;
 // A nearby trailing tank keeps infantry in a coherent column; no waiting for
 // distant reinforcements, artillery, or a unit stuck on the other bank.
 if(unit.card.id!=='infantry'&&unit.card.id!=='aa'&&unit.card.id!=='rocket')return speed;
 for(const mate of units){if(mate===unit||mate.hp<=0||mate.fall>0||mate.lane!==unit.lane||(mate.card.id!=='tank'&&mate.card.id!=='heavyTank'))continue;
  const q=mate.root.position,lead=(p.x-q.x)*side,d=Math.hypot(p.x-q.x,p.z-q.z);
  if(lead>1.5&&d<8&&Math.abs(p.z-q.z)<3.5)speed=Math.min(speed,Math.max(unit.card.speed*.76,mate.card.speed));
 }return speed;
}
export function openingDelay(index:number){return .28+(index%5)*.085;}
