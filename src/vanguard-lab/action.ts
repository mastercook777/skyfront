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
 // Finish the independent hip shift before the D4 keys begin blending
 // at 40% stride. Mixing two displaced skeletons moves the planted foot.
 const w=load*(1-ease(stride,.015,.4))
 const lateral=lerp(.205,-.275,drive)
 const advance=lerp(-.105,.225,drive)
 const c=Math.cos(aim),s=Math.sin(aim)
 hip.x=w*(lateral*c+advance*s)
 hip.z=w*(advance*c-lateral*s)
 hip.drop=w*(.147+.145*ease(t,.19,.342)-.081*ease(t,.38,.52))
 hip.yaw=w*(lerp(.225,-.285,drive)+.36*s)
 hip.roll=-.315*hip.x
}

// The opening has a baked trail and camera for the earlier low silhouette.
type Carry='forward'|'opening'
function carry(m:Rig,phase:number,stride:number,breath:number,style:Carry,blend=1){
 const moving=ease(stride,.02,.44),run=ease(stride,.25,.92)
 const swing=Math.cos(phase+.39)*moving,lag=Math.cos(phase-.22)*moving
 const idle=1-moving
 const turn=(o:T.Group,x:number,y:number,z:number,w=blend)=>{
  o.quaternion.slerp(new T.Quaternion().setFromEuler(new T.Euler(x,y,z)),w)
 }
 // Let the D4 chest, gaze and free-arm counter-swing come through at speed.
 if(style==='forward'){
  // Set the sword shoulder back. The forearm hangs outside the skirt
  // while the light projects ahead of the thigh throughout the stride.
  turn(m.body,.036-.014*breath,.238,-.055,blend*idle)
  turn(m.head,.095+.011*breath,-.234,.043,blend*idle)
  turn(m.arms[0],-.265-.018*breath,-.11,-.415,blend*idle)
  turn(m.elbows[0],-.728-.026*breath,0,.244,blend*idle)
  turn(m.hands[0],.06,-.46,.085,blend*idle)
  turn(m.arms[1],lerp(.252,.119,run)-.094*swing+.04*moving*(1-run)+.012*idle*breath,
   .095,.414-.065*run-.028*lag)
  turn(m.elbows[1],-.161-.051*run+.025*lag,.094,-.038)
  const yaw=lerp(.648,.362,run)-.043*lag
  const dip=lerp(.318,.274,run)+.014*idle*breath-.038*lag
  const roll=aimLight(m,yaw,dip,blend,'align')
  return {yaw,dip,roll,style}
 }
 turn(m.body,-.06-.014*breath,.194,-.034,blend*idle)
 turn(m.head,.15+.011*breath,-.214,.026,blend*idle)
 turn(m.arms[0],-.215-.018*breath,-.115,-.374,blend*idle)
 turn(m.elbows[0],-.59-.026*breath,.04,.266,blend*idle)
 turn(m.hands[0],.06,-.46,.085,blend*idle)
 turn(m.arms[1],lerp(-.095,.235,run)-.156*swing+.012*idle*breath,
  lerp(.115,-.085,run),.324+.047*run-.022*lag)
 turn(m.elbows[1],-.461+.121*run-.075*lag,.076,-.105+.07*run)
 const yaw=lerp(1.218,2.61,run)-.084*lag
 const dip=lerp(.692,.345,run)+.022*idle*breath+.065*lag
 aimLight(m,yaw,dip,blend)
 return {yaw,dip,roll:0,style}
}

function aimLight(m:Rig,yaw:number,dip:number,blend:number,twist:number|'align'=0){
 const axis=new T.Vector3(Math.sin(yaw)*Math.cos(dip),-Math.sin(dip),Math.cos(yaw)*Math.cos(dip))
 const wrist=m.hands[1]
 axis.applyQuaternion(m.root.getWorldQuaternion(new T.Quaternion()))
 axis.applyQuaternion(wrist.parent!.getWorldQuaternion(new T.Quaternion()).invert())
 // Local -Y follows the light. Use the remaining roll to line the knuckles
 // (+Z) up with the forearm, without changing the direction of the light.
 const down=new T.Vector3(0,-1,0)
 const target=new T.Quaternion().setFromUnitVectors(down,axis)
 let roll=twist
 if(roll==='align'){
  const arm=down.applyQuaternion(target.clone().invert())
  roll=Math.atan2(arm.x,arm.z)
  // Unwrap around -PI so the palm always turns back the same way.
  if(roll>0)roll-=2*Math.PI
 }
 if(roll)target.multiply(new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),roll))
 if(twist==='align'&&blend<1){
  // Guide the half-turn out of the clasp through a palm facing outward.
  // The same spherical curve runs in reverse when stowing.
  const outside=new T.Quaternion(-.5,-.5,.5,.5)
  wrist.quaternion.slerp(outside,blend).slerp(outside.slerp(target,blend),blend)
 }else wrist.quaternion.slerp(target,blend)
 return roll
}

// Layer the upper rig over the same gait and combat clocks.
function saber(m:Rig,t:number,aim:number,guard:ReturnType<typeof carry>){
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
 const dip=Math.atan(lerp(-.235,.64,edge)+.431*Math.sin(edge*Math.PI)-.072*ease(t,.39,.495))
 // Interpolate the light and palm roll separately. A shortest-path wrist
 // blend can switch sides at a half turn as the running elbow swings.
 if(guard.style==='forward'){
  aimLight(m,lerp(guard.yaw,yaw,weight),lerp(guard.dip,dip,weight),1,guard.roll*(1-weight))
 }else if(release>0)aimLight(m,lerp(yaw,guard.yaw,release),lerp(dip,guard.dip,release)+.36*Math.sin(Math.PI*release),1)
 else aimLight(m,yaw,dip,weight)
}

// Both directions use the same hand-off. Bring the forearms together before
// opening out into the guard. The light grows from its emitter, never the palm.
function transfer(m:Rig,p:number,stride:number){
 const back=ease(p,0,.31)-ease(p,.31,.61)
 const clasp=ease(p,.26,.62)-ease(p,.68,1)
 const guard=ease(p,.67,1)
 // Release the free arm and torso back to the current running frame.
 const strideWeight=ease(stride,.02,.44)*ease(p,.7,1)
 const yaw=-.16-.21*back+.38*clasp+.06*guard
 const blend=(o:T.Group,x:number,y:number,z:number)=>{
  o.quaternion.slerp(new T.Quaternion().setFromEuler(new T.Euler(x,y,z)),1-strideWeight)
 }
 blend(m.body,.076*clasp,yaw,m.body.rotation.z)
 blend(m.head,.08+.17*clasp,-yaw*.8,m.head.rotation.z)
 blend(m.arms[0],-.11-.67*clasp,.05,-.29+.73*clasp)
 blend(m.elbows[0],-.38-.2*clasp,.35*clasp,.2+1.06*clasp)
 m.arms[1].rotation.set(-.19+.86*back-.69*clasp+.04*guard,-.42*clasp,.32+.19*back-.46*clasp-.1*guard)
 m.elbows[1].rotation.set(-.48-.35*back-.26*clasp+.18*guard,0,-1.18*clasp)
 m.hands[1].rotation.set(-.08-.13*guard,.31*guard,.23*clasp+.16*guard)
}

export function createActionMotion(style:Carry='forward',beamLength:1|1.15|1.25=1){
 const hip={x:0,z:0,drop:0,yaw:0,roll:0}
 const base=createVanguardGroundMotion(hip,true)
 let time=0
 const pose:typeof base.pose=(m,phase,speed,form,aim,melee=-1,max,cd,twin,dt,equipment,fired)=>{
  const active=form>.95&&melee>=0
  const stride=strideRatio(speed,max)
  time=form>.91?time+(dt??1/60):0
  const breath=Math.sin(time*1.91)
  brace(hip,active?melee:0,aim??0,stride)
  // Sample the moving guard under the action. This also ages previous
  // ribbon samples once. Append the final wrist position only after posing.
  base.pose(m,phase,speed,form,active?null:aim,-1,max,cd,twin,dt,equipment,fired)
  const eq=m.equipment
  m.beam.scale.y=1;m.beam.position.y=0
  if(form<.9)return
  // Scale just the luminous part around the emitter, including during draw.
  const p=eq.next==='saber'?eq.progress:1-eq.progress
  const lightScale=eq.next?ease(p,.79,.99):1
  m.beam.scale.y=beamLength*lightScale
  m.beam.position.y=.33*(m.beam.scale.y-1)
  if(eq.next){
   transfer(m,p,stride)
   if(p>.7)carry(m,phase,stride,breath,style,ease(p,.7,1))
   // Keep the prop in the palm until the elbow has swung back. Bind
   // the second grip during the clasp, before the forearms separate.
   const stow=ease(p,.25,.44)
   syncWeapons(m,{rifleHand:1-stow,saberHand:ease(p,.59,.70),lit:lightScale>0})
   const around=Math.sin(Math.PI*stow)
   m.gun.position.x+=.42*around
   m.gun.position.z-=.54*around
  }else if(eq.ready('saber')){
   const guard=carry(m,phase,stride,breath,style)
   if(active)saber(m,melee,aim??0,guard)
   syncWeapons(m)
   if(active)updateBladeTrail(m,melee,0)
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
