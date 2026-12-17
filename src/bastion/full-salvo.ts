import type {SpecialWeapon} from '../special-weapon'
import type {Vec} from '../sim'
import {GATLING_PAIR_DAMAGE_SCALE} from './gatling'

// Lab tuning, intentionally independent of Vanguard's target lock and upgrades.
// Provisional live-match reload from release; free training remains unrestricted.
export const BASTION_TEST_RELOAD=12
export const FULL_SALVO_SECONDS=2.4,FULL_SALVO_RANGE=26,FULL_SALVO_HALF_ANGLE=Math.PI*50/180
export const FULL_SALVO_PAIR_INTERVAL=.05,FULL_SALVO_WAVE_INTERVAL=.145,FULL_SALVO_WAVES=12
export const FULL_SALVO_MISSILE_DAMAGE=3,FULL_SALVO_SPLASH=2.7,FULL_SALVO_DAMAGE_TICK=.1
// Large-area suppression must not multiply full single-target DPS over every unit.
// Hero-only resistance keeps an isolated opposing frame from being deleted by 24 converging rockets.
export const FULL_SALVO_GROUND_DAMAGE_SCALE=.35,FULL_SALVO_HERO_DAMAGE_SCALE=.4
export const fullSalvoGroundDamage=(damage:number,hero:boolean)=>damage*GATLING_PAIR_DAMAGE_SCALE/FULL_SALVO_PAIR_INTERVAL*FULL_SALVO_DAMAGE_TICK*FULL_SALVO_GROUND_DAMAGE_SCALE*(hero?FULL_SALVO_HERO_DAMAGE_SCALE:1)
export const fullSalvoMissileDamage=(hero:boolean,base=FULL_SALVO_MISSILE_DAMAGE)=>base*(hero?FULL_SALVO_HERO_DAMAGE_SCALE:1)
export function salvoPoint(p:Vec,heading:number,offset:number,range=FULL_SALVO_RANGE):Vec{
 return {x:p.x+Math.sin(heading+offset)*range,z:p.z+Math.cos(heading+offset)*range}
}
export function salvoAngle(p:Vec,heading:number,q:Vec){
 return Math.atan2(Math.sin(Math.atan2(q.x-p.x,q.z-p.z)-heading),Math.cos(Math.atan2(q.x-p.x,q.z-p.z)-heading))
}
// Independent right-thumb drag, expressed in logical screen axes. Returning
// inside the deadzone retains the previous aim instead of snapping to movement.
export function salvoDragHeading(dx:number,dy:number,previous:number,dead=9){
 return Math.hypot(dx,dy)>=dead?Math.atan2(dx,dy):previous
}
export function salvoBackstepBlend(previous:number,velocity:Vec,heading:number,dt:number){
 const speed=Math.hypot(velocity.x,velocity.z);
 const rear=-(velocity.x*Math.sin(heading)+velocity.z*Math.cos(heading));
 const u=Math.max(0,Math.min(1,(rear/Math.max(.001,speed)-.08)/.35));
 const v=Math.max(0,Math.min(1,rear/.65));
 const goal=speed>.12?u*u*(3-2*u)*v*v*(3-2*v):0;
 const next=previous+(goal-previous)*(1-Math.exp(-Math.max(0,dt)*24));
 return next<.005?0:next>.995?1:next
}
export function inSalvoSector(p:Vec,heading:number,q:Vec){
 return Math.hypot(q.x-p.x,q.z-p.z)<=FULL_SALVO_RANGE&&Math.abs(salvoAngle(p,heading,q))<=FULL_SALVO_HALF_ANGLE+1e-9
}
// Heavy traverse: center opening, ease to one edge, then one sustained
// broad pass and hold. No repeated sinusoidal oscillation.
export function sweepAngle(t:number){
 const edge=FULL_SALVO_HALF_ANGLE*.86,u=Math.max(0,Math.min(1,t/FULL_SALVO_SECONDS));
 const ease=(v:number)=>{const q=Math.max(0,Math.min(1,v));return q*q*(3-2*q)};
 if(u===0)return 0;
 if(u<.23)return -edge*ease(u/.23);
 if(u<.91)return edge*(2*ease((u-.23)/.68)-1);
 return edge
}
// Continuous mechanical kick envelope, sampled by time rather than by
// whether a rendered frame happened to contain a firing event.
export function salvoRecoil(t:number){
 const phase=((Math.max(0,t)%FULL_SALVO_PAIR_INTERVAL)/FULL_SALVO_PAIR_INTERVAL);
 return .42+.58*Math.exp(-phase*2.8)
}
// Stable round-robin among currently eligible targets, weighted by prior
// allocation. New arrivals get a fair share; no shot is reserved for a dead unit.
export class SalvoAllocation<T extends object>{
 private counts=new Map<T,number>()
 reset(){this.counts.clear()}
 take(candidates:readonly T[]):T|undefined{
  let best:T|undefined,count=Infinity
  for(const candidate of candidates){const n=this.counts.get(candidate)??0;if(n<count){best=candidate;count=n}}
  if(best)this.counts.set(best,count+1)
  return best
 }
}
export class FullSalvoWeapon implements SpecialWeapon{
 preparing=false;active=false;charge=0;elapsed=0;heading=0
 get launched(){return this.nextWave*2}
 aim(heading:number){if(this.preparing&&Number.isFinite(heading))this.heading=heading}
 speedScale(){return this.active?0:this.preparing?this.aimScale():1}
 private nextPair=0;private nextWave=0;private nextDamage=1
 constructor(private ready:()=>boolean,private cue:(kind:'prepare'|'release')=>void,private aimScale:()=>number=()=>.5){}
 press(){if(this.active||!this.ready())return false;this.preparing=true;this.charge=0;this.cue('prepare');return true}
 hold(dt:number){if(!this.preparing)return;this.charge=Math.min(1,this.charge+Math.max(0,dt)/.28)}
 release(){if(!this.preparing)return;this.preparing=false;if(!this.ready()){this.cancel();return}this.active=true;this.elapsed=0;this.nextPair=0;this.nextWave=0;this.nextDamage=1;this.charge=1;this.cue('release')}
 cancel(){this.preparing=false;this.charge=0}
 reset(){this.cancel();this.active=false;this.elapsed=0;this.nextPair=0;this.nextWave=0;this.nextDamage=1}
 advance(dt:number){
  const pairs:number[]=[],waves:number[]=[];let damageTicks=0
  if(!this.active)return {pairs,waves,damageTicks}
  this.elapsed=Math.min(FULL_SALVO_SECONDS,this.elapsed+Math.max(0,dt))
  while(this.nextPair*FULL_SALVO_PAIR_INTERVAL<FULL_SALVO_SECONDS-1e-8&&this.nextPair*FULL_SALVO_PAIR_INTERVAL<=this.elapsed+1e-8)pairs.push(sweepAngle(this.nextPair++*FULL_SALVO_PAIR_INTERVAL))
  while(this.nextWave<FULL_SALVO_WAVES&&this.nextWave*FULL_SALVO_WAVE_INTERVAL<=this.elapsed+1e-8)waves.push(this.nextWave++)
  while(this.nextDamage*FULL_SALVO_DAMAGE_TICK<=this.elapsed+1e-8){this.nextDamage++;damageTicks++}
  if(this.elapsed>=FULL_SALVO_SECONDS){this.active=false;this.charge=0}
  return {pairs,waves,damageTicks}
 }
}
