import * as T from 'three'
import {LEG_LOWER,LEG_UPPER,ANKLE_HEIGHT} from '../gait'
import {poseMech} from '../mech'
import type {Rig} from './armor'

export const thigh=1.025, shin=LEG_UPPER+LEG_LOWER-thigh
const xAxis=new T.Vector3(1,0,0),q=new T.Quaternion(),inv=new T.Quaternion(),v=new T.Vector3()
const acos=(x:number)=>Math.acos(T.MathUtils.clamp(x,-1,1))

// Keep the original ankle target, including foot roll during push-off.
// Only the lengths and the two angles in the local knee plane change.
export function redistribute(m:Rig){
 for(let i=0;i<2;i++){
  const a=m.knees[i].rotation.x
  const depth=LEG_UPPER+LEG_LOWER*Math.cos(a),travel=LEG_LOWER*Math.sin(a)
  const d2=depth*depth+travel*travel
  const b=acos((d2-thigh*thigh-shin*shin)/(2*thigh*shin))
  const delta=Math.atan2(travel,depth)-Math.atan2(shin*Math.sin(b),thigh+shin*Math.cos(b))
  m.legs[i].quaternion.multiply(q.setFromAxisAngle(xAxis,delta))
  m.knees[i].rotation.x=b
  m.feet[i].quaternion.premultiply(q.setFromAxisAngle(xAxis,a-b-delta))
 }
}

// Run once after the standard pose, before the transformation bridge reads the rig.
export function poseStudy(...args:Parameters<typeof poseMech>){
 poseMech(...args)
 const m=args[0]
 redistribute(m)
 const hand=m.hands[1]
 const blade=(m.equipment.next&&m.equipment.progress>=.5?m.equipment.next:m.equipment.held)==='saber'
 for(const c of hand.children){
  if(c.name==='pod-hand')c.visible=!blade
  if(c.name==='blade-hand')c.visible=blade
 }
}

export function balance(m:Rig){
 // Katoki-style stance. Open at the hips, keep the chest high and bring
 // the fists back under the shoulder line. No camera-dependent corrections.
 m.pelvis.position.set(-.014,3.132,.065)
 m.pelvis.rotation.set(0,.038,0)
 m.body.rotation.set(-.123,-.096,-.014)
 m.head.rotation.set(.213,.06,.013)
 m.arms[0].rotation.set(.119,-.081,-.239)
 m.elbows[0].rotation.set(-.313,.035,.252)
 m.hands[0].rotation.set(.066,-.48,.098)
 m.arms[1].rotation.set(.055,.105,.209)
 m.elbows[1].rotation.set(-.352,.146,-.048)
 m.hands[1].rotation.set(-.057,0,-.037)
 for(let i=0;i<2;i++){
  const s=i?1:-1
  // Toe and knee use a common yaw. Roll splays the whole bending plane.
  const yaw=i?.354:-.401
  const roll=s*(i?.198:.191)
  const y=(m.pelvis.position.y-ANKLE_HEIGHT)/Math.cos(roll)
  const z=i?.036:.191,d=Math.hypot(y,z)
  const flex=acos((d*d-thigh*thigh-shin*shin)/(2*thigh*shin))
  const hip=-Math.atan2(z,y)-acos((thigh*thigh+d*d-shin*shin)/(2*thigh*d))
  m.legs[i].rotation.set(hip,yaw-m.pelvis.rotation.y,roll,'YZX').reorder('XYZ')
  m.knees[i].rotation.x=flex
  m.feet[i].rotation.set(-hip-flex,0,-roll)
  m.wings[i].rotation.set(.21,0,s*.55)
 }
 seatEquipment(m)
}

// A shared, reversible breathing cycle in the studio only.
export function idlePulse(m:Rig,t:number){
 const rise=Math.sin(1.93*t)
 m.body.rotation.x-=.012*rise
 m.head.rotation.x+=.017*rise
 m.head.rotation.y+=.057*Math.sin(.84*t)
 m.elbows[0].rotation.x-=.037*rise
 m.elbows[1].rotation.x-=.019*rise
 seatEquipment(m)
}
function seatEquipment(m:Rig){
 m.root.updateWorldMatrix(true,true)
 m.root.getWorldQuaternion(inv).invert()
 m.gun.position.copy(m.root.worldToLocal(m.rifleHand.getWorldPosition(v)))
 m.gun.quaternion.copy(m.rifleHand.getWorldQuaternion(q)).premultiply(inv)
 m.blade.position.copy(m.root.worldToLocal(m.saberRack.getWorldPosition(v)))
 m.blade.quaternion.copy(m.saberRack.getWorldQuaternion(q)).premultiply(inv)
}
