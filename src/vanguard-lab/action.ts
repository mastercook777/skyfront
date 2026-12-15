import {T,type Rig} from './surface'
import {syncWeapons,updateBladeTrail} from '../mech'
import {createVanguardGroundMotion} from '../vanguard-production'
import {strideRatio} from '../gait'
import type {PelvisOffset} from '../astra/ground-motion'
import {vanguardMelee} from '../melee'

const {lerp,smoothstep:ease}=T.MathUtils
const contact=vanguardMelee.windup/vanguardMelee.duration

// Load the outer leg, roll the hips just ahead of the chest, then let
// the other knee take the weight. Leave the moving stride room to flex.
function brace(hip:PelvisOffset,t:number,aim:number,stride:number){
 const drive=ease(t,contact-.163,contact+.023)
 const load=ease(t,0,.147)*(1-ease(t,.565,.985))
 const w=load*lerp(1,.115,ease(stride,.015,.78))
 const lateral=lerp(.205,-.275,drive)
 const advance=lerp(-.105,.225,drive)
 const c=Math.cos(aim),s=Math.sin(aim)
 hip.x=w*(lateral*c+advance*s)
 hip.z=w*(advance*c-lateral*s)
 hip.drop=w*(.147+.145*ease(t,.19,.342)-.081*ease(t,.38,.52))
 hip.yaw=w*(lerp(.225,-.285,drive)+.36*s)
 hip.roll=-.315*hip.x
}

// Layer the upper rig over the same gait and combat clocks.
function saber(m:Rig,t:number,aim:number){
 const turn=Math.atan2(Math.sin(aim),Math.cos(aim))
 const load=ease(t,0,.163),release=ease(t,.59,1)
 const weight=load-release
 // One uninterrupted arc. The chest leads, then the arm, then the light.
 // The hand crosses the target line at the live impact, without pausing.
 const sweep=(offset:number)=>ease(t,contact-.098+offset,contact+.098+offset)
 const chest=sweep(-.035),arm=sweep(-.014),edge=sweep(.002)
 const settle=ease(t,.478,.62)
 const set=(o:T.Group,x:number,y:number,z:number)=>{
  o.quaternion.slerp(new T.Quaternion().setFromEuler(new T.Euler(x,y,z,'YXZ')),weight)
 }
 const lean=lerp(-.065,.295,chest)-.094*settle
 set(m.body,lean,turn-m.pelvis.rotation.y+lerp(.715,-.755,chest)+.105*settle,lerp(-.145,.142,chest))
 set(m.head,.136-lean*.73,lerp(-.6,.655,chest)-.075*settle,lerp(.109,-.106,chest))
 set(m.arms[0],lerp(-.48,.34,chest),-.16,lerp(-.46,-.68,chest))
 set(m.elbows[0],lerp(-1.12,-.48,chest),0,.28)
 const reach=Math.sin(Math.PI*arm)
 set(m.arms[1],lerp(-.72,-.49,arm)-.2*reach,lerp(.42,-.88,arm),.32-.21*reach)
 set(m.elbows[1],-1.07+.76*reach+.23*arm,0,0)
 const yaw=turn+lerp(1.59,-1.68,edge)+.092*settle
 const axis=new T.Vector3(Math.sin(yaw),lerp(.235,-.64,edge)-.431*Math.sin(edge*Math.PI)+.072*ease(t,.39,.495),Math.cos(yaw)).normalize()
 const wrist=m.hands[1]
 axis.applyQuaternion(m.root.getWorldQuaternion(new T.Quaternion()))
 axis.applyQuaternion(wrist.parent!.getWorldQuaternion(new T.Quaternion()).invert())
 wrist.quaternion.slerp(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,-1,0),axis),weight)
}

// Both directions use the same hand-off. Bring the forearms together before
// opening out into the guard. The light grows from its emitter, never the palm.
function transfer(m:Rig,p:number){
 const back=ease(p,0,.31)-ease(p,.31,.61)
 const clasp=ease(p,.26,.62)-ease(p,.68,1)
 const guard=ease(p,.67,1)
 m.body.rotation.y=-.16-.21*back+.38*clasp+.06*guard
 m.body.rotation.x=.076*clasp
 m.head.rotation.y=-m.body.rotation.y*.8
 m.head.rotation.x=.08+.17*clasp
 m.arms[0].rotation.set(-.11-.67*clasp,.05,-.29+.73*clasp)
 m.elbows[0].rotation.set(-.38-.2*clasp,.35*clasp,.2+1.06*clasp)
 m.arms[1].rotation.set(-.19+.86*back-.69*clasp+.04*guard,-.42*clasp,.32+.19*back-.46*clasp-.1*guard)
 m.elbows[1].rotation.set(-.48-.35*back-.26*clasp+.18*guard,0,-1.18*clasp)
 m.hands[1].rotation.set(-.08-.13*guard,.31*guard,.23*clasp+.16*guard)
}

export function createActionMotion(){
 const hip={x:0,z:0,drop:0,yaw:0,roll:0}
 const base=createVanguardGroundMotion(hip)
 const pose:typeof base.pose=(m,phase,speed,form,aim,melee=-1,max,cd,twin,dt,equipment,fired)=>{
  const active=form>.95&&melee>=0
  brace(hip,active?melee:0,aim??0,strideRatio(speed,max))
  // Sample the moving guard under the action. This also ages previous
  // ribbon samples once. Append the final wrist position only after posing.
  base.pose(m,phase,speed,form,active?null:aim,-1,max,cd,twin,dt,equipment,fired)
  const eq=m.equipment
  m.beam.scale.y=1;m.beam.position.y=0
  if(form<.9)return
  if(eq.next){
   const p=eq.next==='saber'?eq.progress:1-eq.progress
   transfer(m,p)
   // Keep the prop in the palm until the elbow has swung back. Bind
   // the second grip during the clasp, before the forearms separate.
   const stow=ease(p,.25,.44),light=ease(p,.79,.99)
   syncWeapons(m,{rifleHand:1-stow,saberHand:ease(p,.59,.70),lit:light>0})
   const around=Math.sin(Math.PI*stow)
   m.gun.position.x+=.42*around
   m.gun.position.z-=.54*around
   m.beam.scale.y=light;m.beam.position.y=-.33*(1-light)
  }else if(eq.ready('saber')&&active){
   saber(m,melee,aim??0)
   syncWeapons(m)
   updateBladeTrail(m,melee,0)
  }else if(eq.ready('rifle')&&m.aimBlend>.065){
   // Delayed shoulder compression and a smaller settling beat. Leave the
   // final wrist orientation to the game's existing target solver.
   const w=m.aimBlend,age=m.shotAge
   const pulse=(at:number,width:number)=>Math.exp(-(((age-at)/width)**2))
   const kick=pulse(.049,.042)-.23*pulse(.143,.046)
   m.body.rotation.y+=w*(.09+.088*kick)
   m.body.rotation.x+=w*(.055-.04*kick)
   m.head.rotation.y-=w*(.09+.078*kick)
   m.head.rotation.x+=w*(.047+.035*kick)
   m.arms[1].rotation.x+=w*(.17+.21*kick)
   m.arms[1].rotation.z+=w*(.05+.046*kick)
   m.elbows[1].rotation.x-=w*(.045+.084*kick)
   m.arms[0].rotation.z-=.092*w
   m.elbows[0].rotation.x-=w*(.18+.13*kick)
   syncWeapons(m)
  }
 }
 return {...base,pose}
}
