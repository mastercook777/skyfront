import * as T from 'three'
import {gaitProfile, LEG_UPPER, LEG_LOWER, strideRatio} from '../gait'
import type {Rig} from './armor'
import {poseStudy} from './balance'
import {defaultRunKeys,sampleRun,type RunKey} from './run-keys'

const {lerp:mix, smoothstep:smooth,clamp}=T.MathUtils
const tau=2*Math.PI
const reach=LEG_UPPER+LEG_LOWER-.017
const acos=(x:number)=>Math.acos(clamp(x,-1,1))

// The same distance clock as footContacts. Each half cycle begins at touchdown.
// Change time in support, not the speed of the planted foot.
export type MotionVariant='m12'|'m3'|'d4'

// M3: authored heel-fold, passing and reach poses. Normalized swing time,
// fore/aft ankle reach, lift and foot pitch. Contact remains distance-driven.
// Reference: producer's RX-78-2 side-view clips; original rig, not copied angles.
const swingKeys=[
 [0,-1,0,.36],
 [.16,-1.08,.39,.63],
 [.33,-.79,.77,.38],
 [.53,-.12,.68,.02],
 [.77,.70,.31,-.11],
 [1,1,0,0]
] as const
function swingPose(t:number){
 let i=1
 while(i<swingKeys.length-1&&t>swingKeys[i][0])i++
 const a=swingKeys[i-1],b=swingKeys[i],v=smooth(t,a[0],b[0])
 return {z:mix(a[1],b[1],v),lift:mix(a[2],b[2],v),pitch:mix(a[3],b[3],v)}
}
const d4Keys=defaultRunKeys('d4')
const rad=T.MathUtils.degToRad
// Each authored half-cycle is contact/compression/push/flight. Match the
// Codex support boundary to the authored push key, not an arbitrary phase offset.
export function d4Phase(p:number,support:number){
 const u=((p%1)+1)%1,half=u>=.5?.5:0,t=u-half
 const s=clamp(support,.01,.49)
 return half+(t<=s?.25*t/s:.25+.25*(t-s)/(.5-s))
}
const sole=(pitch:number)=>{
 const c=Math.cos(pitch),s=Math.sin(pitch)
 return Math.max(.22*c+.613*s,.177*c+.777*s,.22*c-.279*s,.188*c-.332*s)
}
// Sagittal FK of the accepted Studio keys, before the existing 06.1 link
// remap (which preserves the ankle target). Support remains an IK constraint.
function authoredAnkle(k:RunKey,right=false){
 const hip=rad((right?k.rHip:k.lHip)+k.hipPitch)
 const knee=rad(right?k.rKnee:k.lKnee)
 const pitch=rad(right?k.rFoot:k.lFoot)
 const z=-LEG_UPPER*Math.sin(hip)-LEG_LOWER*Math.sin(hip+knee)
 const y=-LEG_UPPER*Math.cos(hip)-LEG_LOWER*Math.cos(hip+knee)
 return {z,y,pitch,bottom:y-sole(pitch)}
}
function d4Body(p:number,support:number){
 const k=sampleRun(d4Keys,d4Phase(p,support))
 const a=authoredAnkle(k),b=authoredAnkle(k,true)
 return {k,height:k.air-Math.min(a.bottom,b.bottom)}
}
export function stepArc(p:number,stride:number,variant:MotionVariant='m12'){
 const g=gaitProfile(stride),run=g.run
 const support=g.stance-.074*run
 const span=g.reach*support/g.stance
 const contact=p<support
 const t=contact?p/support:(p-support)/(1-support)
 const a=smooth(t,0,1),arc=Math.sin(Math.PI*t)
 const drive=contact?1-2*t:2*a-1
 // Heel folds early behind the hip, then the knee leads through the passing pose.
 // Blend both ends into the ground tangent to avoid a skating foot before contact.
 let z=span*(drive-(contact?0:arc*(.36+.37*run)*Math.cos(Math.PI*t)))
 const toe=mix(.115,.36,run)*stride
 let pitch=contact?toe*smooth(t,.66,1):toe*(1-smooth(t,.26,.74))+
  run*(.485*arc*(1-smooth(t,.26,.68))-.17*Math.sin(Math.PI*smooth(t,.61,1)))
 let lift=contact?0:arc*(.135*stride+.605*run)*(1+.24*Math.cos(Math.PI*t))
 if(variant==='m3'&&!contact){
  const key=swingPose(t)
  z=mix(z,key.z*span,run)
  lift=mix(lift,key.lift,run)
  pitch=mix(pitch,key.pitch,run)
 }
 if(variant==='d4'&&!contact&&run>0){
  const k=sampleRun(d4Keys,d4Phase(p,support))
  const a=authoredAnkle(k),b=authoredAnkle(k,true)
  // Preserve exact takeoff/landing endpoints and the distance-driven
  // contact slope. Inside the swing, recover the authored FK silhouette.
  const w=run*smooth(t,0,.18)*(1-smooth(t,.80,1))
  z=mix(z,clamp(a.z*.76,-span*1.24,span*1.24),w)
  lift=mix(lift,clamp(a.bottom-Math.min(a.bottom,b.bottom)+k.air,0,1.0),w*.78)
  pitch=mix(pitch,a.pitch,w)
 }
 // Support under the forward tread or rear heel as it rolls. Keep the raised toe clear.
 const c=Math.cos(pitch),s=Math.sin(pitch)
 const y=Math.max(.22*c+.613*s,.177*c+.777*s,.22*c-.279*s,.188*c-.332*s)+lift
 return {z,y,pitch,contact,drive}
}

type Target={x:number,y:number,z:number,yaw:number,pitch:number}
const target=():Target=>({x:0,y:0,z:0,yaw:0,pitch:0})

// One controller per opt-in lab. The standard pose supplies combat layers and the
// equipment clock. Solve before attachment matrices and the 06.1 length remap.
export class GroundMotion{
 enabled=true
 variant:MotionVariant='m12'
 private time=0
 private brake=0
 private lead=1
 private turn=0
 private turnRate=0
 private feet=[target(),target()]
 private q=new T.Quaternion()
 private basis=new T.Quaternion()
 private v=new T.Vector3()
 private e=new T.Euler()
 private ankle=new T.Quaternion()
 private clear(){
  this.brake=this.turn=this.turnRate=this.time=0
 }
 pose:typeof poseStudy=(m,phase,speed,form,aim,melee=-1,max=8,cd,twin,dt=1/60,equipment,fired)=>{
  if(form<.91)this.clear()
  poseStudy(m,phase,speed,form,aim,melee,max,cd,twin,dt,equipment,fired,
   form>.91?this.apply:undefined)
 }
 private apply=(m:Rig,phase:number,speed:number,form:number,max:number,dt:number)=>{
  const s=strideRatio(speed,max),run=gaitProfile(s).run
  const moving=smooth(s,.015,.42),idle=1-moving
  // Large tracking angles already have an authored hip turn. Hand it back
  // gradually rather than twisting a planted leg against the torso.
  const aimTurn=Math.abs(m.pelvis.rotation.y)*m.aimBlend
  const weight=smooth(form,.91,1)*(1-smooth(aimTurn,.41,1.04))
  const {accel,turn}=m.motion
  const start=Math.max(0,accel)*moving
  this.time+=dt
  // Latch which foot catches the mass. Do not flip stance as the last few
  // centimeters of travel carry the distance clock over a phase boundary.
  const braking=Math.max(0,-accel)
  if(braking>.15&&this.brake<=.15)this.lead=Math.cos(phase+.35)>=0?1:-1
  this.brake=Math.max(braking,this.brake*Math.exp(-dt*(s>.35?11:6.8)))
  const stop=this.brake
  // A signed, damped bank settles independently of pilot yaw. Even a reversal
  // retains a short outside-foot brace as the input crosses through zero.
  this.turnRate=mix(this.turnRate,turn,1-Math.exp(-36*dt))
  this.turn=mix(this.turn,this.turnRate,1-Math.exp(-24*dt))
  // Keep the trial's timing warm while A is visible for a reversible comparison.
  if(!this.enabled)return
  const bank=this.turn*moving,corner=Math.abs(bank)
  const pivot=Math.abs(this.turnRate)*moving
  const breath=Math.sin(this.time*1.91)*idle
  const u=phase/tau
  const sway=Math.sin(phase+.27)*moving,twist=Math.cos(phase+.15)*moving
  const authored=this.variant==='m3'?run:0
  const free=1-m.aimBlend
  const neutral=m.equipment.ready('rifle')?free:0
  const pulse=Math.cos(2*phase+.75)
  const pelvis=m.pelvis
  const natural=this.variant==='d4'&&run>0?d4Body(u,gaitProfile(s).stance-.074*run):undefined
  const n=natural?run:0,k=natural?.k
  const shift=mix((.079-.031*run)*sway*(1-.60*authored),k?.shift??0,n)+.124*bank-.06*this.lead*stop
  const flex=.14*start+.235*stop+.112*corner+.049*pivot
  const base=mix(mix(3.117,3.04-.129*run+.065*authored,moving)+(.03+.075*run-.035*authored)*pulse*moving,natural?.height??3,n)-flex
  // Root translation and heading remain owned by the simulation.
  const x=mix(pelvis.position.x,shift,weight)
  const z=mix(pelvis.position.z,mix(.046*idle,k?.advance??0,n)+.093*start-.102*stop,weight)
  pelvis.rotation.y+=weight*free*(.03*idle+.06*twist+.088*bank+.09*this.lead*stop)
  pelvis.rotation.z+=weight*(.018*sway-.087*bank)
  // Narrow the cyclic hip twist, but keep the directional bracing.
  pelvis.rotation.y=mix(pelvis.rotation.y,weight*free*(.035*twist+.088*bank+.09*this.lead*stop),authored*weight*free)
  pelvis.rotation.z=mix(pelvis.rotation.z,.018*sway-.087*bank,authored*weight)
  if(k){
   pelvis.rotation.x=mix(pelvis.rotation.x,rad(k.hipPitch),n*weight*free)
   pelvis.rotation.y=mix(pelvis.rotation.y,rad(k.hipYaw)+.088*bank+.09*this.lead*stop,n*weight*free)
   pelvis.rotation.z=mix(pelvis.rotation.z,rad(k.hipRoll)-.087*bank,n*weight)
  }
  let h=base
  for(let i=0;i<2;i++){
   const side=i?1:-1,p=(u+i*.5)%1,f=stepArc(p,s,this.variant),t=this.feet[i]
   const brace=-side*this.lead
   const footX=side*(mix(.958,.545,moving)+.18*corner+.078*stop)
   const footZ=f.z-side*.105*idle+brace*stop*.43+side*bank*.23
   const toe=side*mix(.33,.055,moving)+.16*bank
   t.yaw=toe;t.pitch=f.pitch
   // Keep the requested ankle fixed as hip yaw and roll change.
   this.v.copy(m.legs[i].position).applyQuaternion(pelvis.quaternion)
   const dx=footX-this.v.x-x,dz=footZ-this.v.z-z
   t.x=dx*Math.cos(toe)-dz*Math.sin(toe)
   t.z=dz*Math.cos(toe)+dx*Math.sin(toe)
   t.y=f.y-this.v.y
   h=Math.min(h,t.y+Math.sqrt(Math.max(.01,reach*reach-dx*dx-dz*dz)))
  }
  pelvis.position.set(x,mix(pelvis.position.y,h,weight),z)
  for(let i=0;i<2;i++)this.solve(m,i,h,weight)
  // The chest pursues the acceleration, then counters the planted pelvis.
  // Let the upper body carry less motion during tracking, preserving aim.
  const w=weight*neutral
  const pitch=.16*run+.164*start-.124*stop+.034*corner+.031*moving*pulse-.016*breath
  m.body.rotation.x+=w*pitch
  m.body.rotation.y+=w*(-.11*twist+.143*bank-.115*idle-.19*this.turnRate*moving)
  m.body.rotation.z-=weight*(.198*bank+.047*sway)*(.45+.55*free)
  m.head.rotation.x+=w*(-pitch*.76+.089*idle)
  m.head.rotation.y+=w*(.126*twist+.204*bank+.08*idle+.05*Math.sin(this.time*.85)*idle)
  m.head.rotation.z+=weight*.21*bank
  for(let i=0;i<2;i++){
   const side=i?1:-1
   const wing=m.wings[i].rotation
   wing.x+=weight*(.073*run+.055*start-.09*stop)
   wing.z+=weight*(side*(.265*idle+.12*run+.2*stop)+.085*bank)
  }
  const pump=Math.cos(phase+.24)*run
  m.arms[0].rotation.x+=w*(.36*pump+.074*run+.23*idle-.115*stop)
  m.arms[0].rotation.z-=w*(.131*run+.23*stop+.20*Math.max(0,bank))
  m.elbows[0].rotation.x-=w*(.55*run+.19*start+.032*breath)
  m.arms[1].rotation.x+=w*(.205*idle-.109*pump-.041*run)
  m.arms[1].rotation.z+=w*(.051*idle+.159*run+.095*stop)
  m.elbows[1].rotation.x-=w*(.31*run-.06*idle+.012*breath)

  // M3 upper body is a composed fighting pose, not extra sine waves layered
  // on the original run. Blend by speed and free aim; real aim/recoil wins.
  const hero=w*authored
  const chest=m.body.rotation,head=m.head.rotation
  chest.x=mix(chest.x,.13+.11*start-.10*stop+.025*corner+.012*pulse,hero)
  chest.y=mix(chest.y,-.042*twist+.11*bank-.12*this.turnRate*moving,hero)
  chest.z=mix(chest.z,-.025*sway-.17*bank,hero)
  head.x=mix(head.x,-.105-.055*start+.06*stop,hero)
  head.y=mix(head.y,.035*twist+.13*bank,hero)
  head.z=mix(head.z,.12*bank,hero)
  // Lead the weapon up to a mobile combat carry; the opposite arm balances
  // with a bounded shoulder swing rather than an exaggerated elbow pump.
  const off=m.arms[0].rotation,gun=m.arms[1].rotation
  off.x=mix(off.x,.05+.28*pump-.09*stop,hero)
  off.z=mix(off.z,-.20-.13*stop,hero)
  m.elbows[0].rotation.x=mix(m.elbows[0].rotation.x,-.60-.13*Math.max(0,-pump),hero)
  gun.x=mix(gun.x,-.72-.055*pump+.16*stop,hero)
  gun.y=mix(gun.y,.06,hero)
  gun.z=mix(gun.z,.18+.045*stop,hero)
  m.elbows[1].rotation.x=mix(m.elbows[1].rotation.x,-.72+.10*stop,hero)
  for(let i=0;i<2;i++){
   const side=i?1:-1,wing=m.wings[i].rotation
   wing.x=mix(wing.x,.20+.04*start-.055*stop,authored*weight)
   wing.z=mix(wing.z,side*(.23+.10*stop)+.045*bank,authored*weight)
  }
  if(k){
   // Same whole-body keys as the approved Studio D4. Only the physical
   // acceleration/turn accents are additive. Aim/recoil/equipment swaps
   // remain authoritative through the existing rifle-ready/free blend.
   const a=n*w
   chest.x=mix(chest.x,rad(k.chestPitch-k.hipPitch)+.10*start-.09*stop+.025*corner,a)
   chest.y=mix(chest.y,rad(k.chestYaw)+.11*bank-.12*this.turnRate*moving,a)
   chest.z=mix(chest.z,rad(k.chestRoll)-.17*bank,a)
   head.x=mix(head.x,rad(k.headPitch)-.055*start+.055*stop,a)
   head.y=mix(head.y,rad(k.headYaw)+.13*bank,a)
   head.z=mix(head.z,rad(k.headRoll)+.12*bank,a)
   for(let i=0;i<2;i++){
    const side=i?1:-1,arm=m.arms[i].rotation,elbow=m.elbows[i].rotation,hand=m.hands[i].rotation
    arm.x=mix(arm.x,rad(i?k.rArm:k.lArm)+(i?.07:-.09)*stop,a)
    arm.y=mix(arm.y,i?.045:-.04,a)
    arm.z=mix(arm.z,rad(i?k.rOut:k.lOut),a)
    elbow.x=mix(elbow.x,rad(i?k.rElbow:k.lElbow),a)
    elbow.y=mix(elbow.y,0,a);elbow.z=mix(elbow.z,0,a)
    hand.x=mix(hand.x,i?-.075:.03,a);hand.y=mix(hand.y,i?0:-.40,a);hand.z=mix(hand.z,0,a)
    const wing=m.wings[i].rotation
    wing.x=mix(wing.x,.19,n*weight)
    wing.z=mix(wing.z,side*rad(k.wing),n*weight)
   }
  }
 }
 private solve(m:Rig,i:number,h:number,w:number){
  const t=this.feet[i],hip=m.legs[i],knee=m.knees[i],foot=m.feet[i]
  const down=h-t.y,drop=Math.hypot(t.x,down),d=Math.hypot(drop,t.z)
  const flex=acos((d*d-LEG_UPPER**2-LEG_LOWER**2)/(2*LEG_UPPER*LEG_LOWER))
  const a=-Math.atan2(t.z,drop)-acos((d*d+LEG_UPPER**2-LEG_LOWER**2)/(2*LEG_UPPER*d))
  this.basis.setFromEuler(this.e.set(a,t.yaw,Math.atan2(t.x,down),'YZX'))
  this.q.copy(m.pelvis.quaternion).invert().multiply(this.basis)
  hip.quaternion.slerp(this.q,w)
  knee.rotation.x=mix(knee.rotation.x,flex,w)
  this.q.setFromEuler(this.e.set(flex,0,0))
  this.ankle.copy(this.basis).multiply(this.q).invert()
  this.q.setFromEuler(this.e.set(t.pitch,t.yaw,0,'YXZ'))
  foot.quaternion.slerp(this.ankle.multiply(this.q),w)
 }
}
