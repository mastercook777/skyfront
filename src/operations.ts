import {HQ_X} from './map';
export const START_CREDITS=280,STOCK_LIMIT=14,ROLE_STOCK_LIMIT=4;
// Field pickup makes permanent stock reservations unnecessary for normal matches.
export const DEFAULT_AIRLIFT_RESERVE=false;
export const LOAD_SECONDS=.38,LOAD_ACQUIRE=3.35,LOAD_RETAIN=4.2,LOAD_SPEED=6.5,LOAD_GRACE=.7;
// Diminishing returns keep territory valuable without doubling the economy.
export const POST_INCOME=[0,3,5,6] as const;
export function incomeFor(posts:number){return 15+POST_INCOME[Math.max(0,Math.min(3,Math.floor(posts)))];}
export function hqRepairZone(x:number,z:number,side:1|-1=1){return side*x<=-HQ_X+16&&side*x>=-HQ_X-6&&Math.abs(z)<=12;}
export type DockState={progress:number;pause:number};
export function advanceDock(state:DockState,dt:number,eligible:boolean,stable:boolean):DockState{
 if(!eligible)return {progress:0,pause:0};
 if(stable)return {progress:Math.min(1,state.progress+dt/LOAD_SECONDS),pause:0};
 const pause=state.pause+dt;
 return {progress:pause<=LOAD_GRACE?state.progress:Math.max(0,state.progress-dt*.8),pause};
}
export function inDock(x:number,z:number,p:{x:number;z:number},retained=false){return Math.hypot(x-p.x,z-p.z)<=(retained?LOAD_RETAIN:LOAD_ACQUIRE);}
export function stableDock(speed:number,input:number){return speed<=LOAD_SPEED&&input<=.45;}
export function tickProduction<C>(queue:{card:C;remaining:number}[],dt:number,bays:number){const finished:C[]=[];for(const job of queue.slice(0,bays)){job.remaining-=dt;if(job.remaining<=0){finished.push(job.card);queue.splice(queue.indexOf(job),1);}}return finished;}

// Relative target inventory mix; disabled roles are excluded rather than replaced by free units.
export const ROLE_WEIGHT={infantry:30,tank:30,artillery:15,aa:15,repair:10} as const;
export type ArmyRole=keyof typeof ROLE_WEIGHT|'helicopter'|'rocket'|'heavyTank';
export function roleWeight(role:ArmyRole){return role==='heavyTank'?20:role==='helicopter'||role==='rocket'?15:ROLE_WEIGHT[role];}
export function balancedChoice<C extends {id:ArmyRole}>(candidates:readonly C[],count:(c:C)=>number):C|undefined{
 return [...candidates].sort((a,b)=>count(a)/roleWeight(a.id)-count(b)/roleWeight(b.id)||(Number(a.id==='helicopter')-Number(b.id==='helicopter')))[0];
}
const capturer=(id:ArmyRole)=>id==='infantry'||id==='rocket';
export const counterGroundCover=(id:ArmyRole)=>id==='tank'||id==='heavyTank'||id==='artillery'||id==='aa';
const counterFirepower=(id:ArmyRole)=>counterGroundCover(id)||id==='helicopter';
// Recent *paid* orders survive field losses. The previous low-inventory-only
// counter priority could buy infantry every time the previous squad died.
export class AutoComposition{
 private recent:ArmyRole[]=[];
 reset(){this.recent=[];}
 paid(id:ArmyRole){this.recent.push(id);if(this.recent.length>6)this.recent.shift();}
 choose<C extends {id:ArmyRole}>(candidates:readonly C[],count:(c:C)=>number,counter:boolean):C|undefined{
  if(!counter)return balancedChoice(candidates,count);
  const fire=candidates.filter(c=>counterFirepower(c.id)),capture=candidates.filter(c=>capturer(c.id));
  // Prefer actual frontline armor when enabled; artillery/air/AA are legal
  // alternatives if the deck or current stock excludes tanks.
  const tanks=fire.filter(c=>c.id==='tank'||c.id==='heavyTank'),core=tanks.length?tanks:fire;
  const last3=this.recent.slice(-3),allowedCapture=!fire.length||last3.filter(capturer).length<2;
  const effective=(c:C)=>count(c)+1.25*this.recent.filter(id=>id===c.id).length;
  // A real missing frontline role must get its budget. Never select by
  // affordability here; the caller waits for this paid order if necessary.
  if(core.length&&core.every(c=>count(c)===0)&&!this.recent.slice(-2).some(id=>core.some(c=>c.id===id)))return balancedChoice(core,effective);
  if(allowedCapture&&capture.length&&capture.every(c=>count(c)===0)&&!last3.some(capturer))return balancedChoice(capture,effective);
  const pool=allowedCapture?candidates:candidates.filter(c=>!capturer(c.id));
  return balancedChoice(pool.length?pool:candidates,effective);
 }
}
