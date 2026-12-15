// Two-state ground movement: normal forward running, or rifle backstep.
// World-relative input remains authoritative. No dedicated lateral gait.
import type {Pilot,Vec} from '../sim'
const tau=Math.PI*2
const clamp=(v:number,a=0,b=1)=>Math.max(a,Math.min(b,v))
const smooth=(v:number)=>{const t=clamp(v);return t*t*(3-2*t)}
export const BACKSTEP_SPEED=8
export const BACKSTEP_SUPPORT=.60
export function backstepCycle(stride:number){return 5.6*Math.max(.18,clamp(stride))}
export function backstepAdvance(phase:number,distance:number,stride:number){
 if(stride<.025||distance<=0)return phase
 return (phase+tau*distance/backstepCycle(stride))%tau
}
// Dedicated reverse walk: support travel cancels rearward root displacement.
export function backstepFoot(phase:number,stride:number,index:number){
 const u=((phase/tau+index*.5)%1+1)%1
 const span=backstepCycle(stride)*BACKSTEP_SUPPORT*.5
 const contact=u<BACKSTEP_SUPPORT
 const t=contact?u/BACKSTEP_SUPPORT:(u-BACKSTEP_SUPPORT)/(1-BACKSTEP_SUPPORT)
 const motion=smooth(stride/.22)
 const travel=span*(contact?2*t-1:1-2*smooth(t))*motion
 return {x:(index?1:-1)*.63,z:travel,lift:contact?0:.28*motion*Math.sin(Math.PI*t)**2,contact}
}
export class RetreatController{
 active=false
 blend=0
 get speed(){return BACKSTEP_SPEED}
 reset(){this.active=false;this.blend=0}
 select(p:Pilot,input:Vec,target:Vec|null,eligible:boolean):number|undefined{
  if(!eligible||!target){this.active=false;return}
  const tx=target.x-p.x,tz=target.z-p.z,d=Math.hypot(tx,tz),n=Math.hypot(input.x,input.z)
  if(d<.1){this.active=false;return}
  const fx=Math.sin(p.heading),fz=Math.cos(p.heading),front=(fx*tx+fz*tz)/d
  // A target already behind the chassis should not steal movement control.
  if(front<(this.active?-.12:-1e-6)){this.active=false;return}
  if(n<.08){if(this.active&&Math.hypot(p.vx,p.vz)>.12)return p.heading;this.active=false;return}
  const radial=(input.x*tx+input.z*tz)/(n*d)
  // Sideways and forward use the normal running state. A clear rearward
  // input enters at ~105 degrees; exit at ~95 to avoid boundary chatter.
  if(radial>-(this.active?.087:.259)){this.active=false;return}
  this.active=true
  // Lower body faces opposite travel; the existing rifle aim tracks the
  // remaining front-facing angular offset. No crab walk or crossing IK.
  return Math.atan2(-input.x,-input.z)
 }
 update(p:Pilot,dt:number){
  const backward=-(p.vx*Math.sin(p.heading)+p.vz*Math.cos(p.heading))
  const goal=this.active?smooth(backward/.75):0
  this.blend+=(goal-this.blend)*(1-Math.exp(-Math.max(0,dt)*22))
  if(this.blend<.005)this.blend=0
  else if(this.blend>.995)this.blend=1
  return this.blend
 }
}
