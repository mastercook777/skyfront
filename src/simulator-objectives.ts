import type {CourseId} from './simulator-courses';
import {flightGates,flightLanding,airliftDrop,airliftPad} from './simulator-courses';
export const goals:Record<CourseId,readonly string[]>={
 free:[],flight:['Pass all 3 flight gates','Land on the marked pad','Transform back to flight'],ground:['Hit a target with the rifle','Destroy a target with the saber'],weapons:['Launch a salvo with 3+ locks','Hit an airborne target with a missile'],airlift:['Load an infantry squad','Reach the designated drop zone','Deploy infantry in the drop zone','Capture outpost B']
};
export type CourseEvent='rifleHit'|'saberKill'|'salvo3'|'airMissileHit'|'load'|'arrive'|'drop'|'capture'|'gate'|'land'|'takeoff';
const key='skyfront.sim.completed.v1';
export function readCompleted(storage?:Pick<Storage,'getItem'>):CourseId[]{
 try{const raw:unknown=JSON.parse((storage??localStorage).getItem(key)??'[]');return Array.isArray(raw)?(['flight','ground','weapons','airlift'] as const).filter(id=>raw.includes(id)):[];}catch{return [];}
}
export function recordCompleted(id:CourseId,storage?:Pick<Storage,'getItem'|'setItem'>){if(id==='free')return false;try{const s=storage??localStorage;s.setItem(key,JSON.stringify([...new Set([...readCompleted(s),id])]));return true;}catch{return false;}}
export function near(point:{x:number;z:number},target:{x:number;z:number},radius:number){return Math.hypot(point.x-target.x,point.z-target.z)<=radius;}
export const inLoadZone=(p:{x:number;z:number})=>near(p,airliftPad,7);
export const inDropZone=(p:{x:number;z:number})=>near(p,airliftDrop,2.8);
export const inLandingZone=(p:{x:number;z:number})=>near(p,flightLanding,3);
export class CourseObjectives{
 readonly done:boolean[];gates=0;
 constructor(readonly id:CourseId){this.done=goals[id].map(()=>false);}
 get count(){return this.done.filter(Boolean).length;}
 get complete(){return this.done.length>0&&this.done.every(Boolean);}
 get next(){return this.done.findIndex(v=>!v);}
 event(e:CourseEvent){
  const before=this.count;
  const mark=(i:number)=>{if(i===0||this.done[i-1])this.done[i]=true;};
  if(this.id==='flight'){if(e==='gate'&&!this.done[0]){this.gates=Math.min(flightGates.length,this.gates+1);if(this.gates===flightGates.length)mark(0);}if(e==='land')mark(1);if(e==='takeoff')mark(2);}
  if(this.id==='ground'){if(e==='rifleHit')mark(0);if(e==='saberKill')mark(1);}
  if(this.id==='weapons'){if(e==='salvo3')mark(0);if(e==='airMissileHit')mark(1);}
  if(this.id==='airlift'){if(e==='load')mark(0);if(e==='arrive')mark(1);if(e==='drop')mark(2);if(e==='capture')mark(3);}
  return this.count!==before;
 }
}
