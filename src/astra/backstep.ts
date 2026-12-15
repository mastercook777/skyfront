// Experimental rifle-retreat controller. Input stays world-relative, and
// the facing override never moves the pilot or chooses a new attack target.
import type {Pilot,Vec} from '../sim'
const tau=Math.PI*2
const clamp=(v:number,a=0,b=1)=>Math.max(a,Math.min(b,v))
const smooth=(v:number)=>{const t=clamp(v);return t*t*(3-2*t)}
export const BACKSTEP_SPEED=9.5
export const BACKSTEP_SUPPORT=.60
export function backstepCycle(stride:number){return 5.0*Math.max(.18,clamp(stride))}
export function backstepAdvance(phase:number,distance:number,stride:number){
 if(stride<.025||distance<=0)return phase
 return (phase+tau*distance/backstepCycle(stride))%tau
}
// In a reverse step, a foot lands behind the pelvis and travels forward
// relative to it during support. Constant support slope matches root travel.
export function backstepFoot(phase:number,stride:number,index:number){
 const u=((phase/tau+index*.5)%1+1)%1
 const span=backstepCycle(stride)*BACKSTEP_SUPPORT*.5
 const contact=u<BACKSTEP_SUPPORT
 const t=contact?u/BACKSTEP_SUPPORT:(u-BACKSTEP_SUPPORT)/(1-BACKSTEP_SUPPORT)
 const motion=smooth(stride/.22)
 return {z:span*(contact?2*t-1:1-2*smooth(t))*motion,
  lift:contact?0:.32*motion*Math.sin(Math.PI*t)**2,contact}
}
export class RetreatController{
 active=false
 blend=0
 reset(){this.active=false;this.blend=0}
 select(p:Pilot,input:Vec,target:Vec|null,eligible:boolean):number|undefined{
  if(!eligible||!target){this.active=false;return}
  const tx=target.x-p.x,tz=target.z-p.z,d=Math.hypot(tx,tz),n=Math.hypot(input.x,input.z)
  if(d<.1){this.active=false;return}
  const fx=Math.sin(p.heading),fz=Math.cos(p.heading),front=(fx*tx+fz*tz)/d
  if(front<(this.active?-.12:0)){this.active=false;return}
  // Releasing the stick brakes normally without an unwanted 180-degree turn.
  if(n<.08){if(this.active&&Math.hypot(p.vx,p.vz)>.12)return p.heading;this.active=false;return}
  const away=(input.x*tx+input.z*tz)/(n*d),back=(input.x*fx+input.z*fz)/n
  if(away>(this.active?-.46:-.70)||back>(this.active?-.10:-.35)){this.active=false;return}
  this.active=true
  // Align the foot plane with the reverse input, leaving the modest target
  // offset to the existing rifle aim instead of skating diagonally.
  return Math.atan2(-input.x,-input.z)
 }
 update(p:Pilot,dt:number){
  const backwards=-(p.vx*Math.sin(p.heading)+p.vz*Math.cos(p.heading))
  const goal=this.active?smooth(backwards/.75):0
  this.blend+=(goal-this.blend)*(1-Math.exp(-Math.max(0,dt)*22))
  if(this.blend<.005)this.blend=0
  else if(this.blend>.995)this.blend=1
  return this.blend
 }
}
