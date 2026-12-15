// Experimental target-facing tactical movement. World-relative player input
// is authoritative; only facing, gait and a bounded speed cap change.
import type {Pilot,Vec} from '../sim'
const tau=Math.PI*2
const clamp=(v:number,a=0,b=1)=>Math.max(a,Math.min(b,v))
const smooth=(v:number)=>{const t=clamp(v);return t*t*(3-2*t)}
export const BACKSTEP_SPEED=8
export const STRAFE_SPEED=8
export const BACKSTEP_SUPPORT=.60
export function backstepCycle(stride:number,lateral=0){
 // 3.6 units at speed 8 keeps almost the same lateral cadence as 3.2 at 7.
 return (5.6-2.0*clamp(Math.abs(lateral)))*Math.max(.18,clamp(stride))
}
export function tacticalSpeed(lateral:number){return BACKSTEP_SPEED-(BACKSTEP_SPEED-STRAFE_SPEED)*clamp(Math.abs(lateral))}
export function backstepAdvance(phase:number,distance:number,stride:number,lateral=0){
 if(stride<.025||distance<=0)return phase
 return (phase+tau*distance/backstepCycle(stride,lateral))%tau
}
// During support the sole travels opposite the actual local root velocity.
// Side steps have a shorter cycle and a wider base to avoid crossed feet.
export function backstepFoot(phase:number,stride:number,index:number,lateral=0,forward=-1){
 const u=((phase/tau+index*.5)%1+1)%1
 const span=backstepCycle(stride,lateral)*BACKSTEP_SUPPORT*.5
 const contact=u<BACKSTEP_SUPPORT
 const t=contact?u/BACKSTEP_SUPPORT:(u-BACKSTEP_SUPPORT)/(1-BACKSTEP_SUPPORT)
 const motion=smooth(stride/.22)
 const travel=span*(contact?2*t-1:1-2*smooth(t))*motion
 const side=index?1:-1
 return {x:side*(.63+.45*Math.abs(lateral))-lateral*travel,z:-forward*travel,
  lift:contact?0:(.28-.07*Math.abs(lateral))*motion*Math.sin(Math.PI*t)**2,contact}
}
export class RetreatController{
 active=false
 blend=0
 lateral=0
 forward=-1
 private desiredLateral=0
 private desiredForward=-1
 get speed(){return tacticalSpeed(this.desiredLateral)}
 get mode(){return Math.abs(this.desiredLateral)>.72?'STRAFE':'BACKSTEP'}
 reset(){this.active=false;this.blend=0;this.lateral=this.desiredLateral=0;this.forward=this.desiredForward=-1}
 select(p:Pilot,input:Vec,target:Vec|null,eligible:boolean):number|undefined{
  if(!eligible||!target){this.active=false;return}
  const tx=target.x-p.x,tz=target.z-p.z,d=Math.hypot(tx,tz),n=Math.hypot(input.x,input.z)
  if(d<.1){this.active=false;return}
  const fx=Math.sin(p.heading),fz=Math.cos(p.heading),front=(fx*tx+fz*tz)/d
  if(front<(this.active?-.12:0)){this.active=false;return}
  const face=Math.atan2(tx,tz)
  if(n<.08){if(this.active&&Math.hypot(p.vx,p.vz)>.12)return face;this.active=false;return}
  const radial=(input.x*tx+input.z*tz)/(n*d)
  // Target-relative sector with hysteresis. Side and rear sectors share
  // one continuous gait; forward intent releases the tactical state.
  if(radial>(this.active?.45:.25)){this.active=false;return}
  this.active=true
  this.desiredLateral=(input.x*tz-input.z*tx)/(n*d)
  this.desiredForward=radial
  return face
 }
 update(p:Pilot,dt:number){
  const n=Math.hypot(p.vx,p.vz),fx=Math.sin(p.heading),fz=Math.cos(p.heading)
  const forward=(p.vx*fx+p.vz*fz)/Math.max(.001,n)
  const side=(p.vx*fz-p.vz*fx)/Math.max(.001,n)
  const goal=this.active?smooth(n/.75)*(1-smooth((forward-.35)/.50)):0
  const a=1-Math.exp(-Math.max(0,dt)*22)
  this.blend+=(goal-this.blend)*a
  if(this.blend<.005)this.blend=0
  else if(this.blend>.995)this.blend=1
  // Track real movement, not stick direction, while acceleration reverses.
  if(n>.12&&this.active&&forward<.65){
   const prev=Math.atan2(this.lateral,this.forward),next=Math.atan2(side,forward)
   const delta=Math.atan2(Math.sin(next-prev),Math.cos(next-prev))
   const angle=(!this.blend||Math.abs(delta)<.005)?next:prev+delta*a
   this.lateral=Math.sin(angle);this.forward=Math.cos(angle)
  }
  return this.blend
 }
}
