import * as T from 'three'
import {LEG_LOWER as shin, LEG_UPPER as thigh, ANKLE_HEIGHT} from '../gait'
import type {Rig} from './armor'

// Static low-ready study only. The rig has already evaluated its normal pose.
// Solve sagittal reach after removing the lateral ankle offset in the pelvis frame.
const v=new T.Vector3(),q=new T.Quaternion(),inv=new T.Quaternion()
export function ready(m:Rig){
 m.pelvis.position.set(-.062,3.097,0)
 m.pelvis.rotation.set(0,.13,0)
 m.body.rotation.set(-.078,-.267,-.045)
 m.head.rotation.set(.105,.185,.041)
 m.arms[0].rotation.set(.065,-.235,-.35)
 m.elbows[0].rotation.set(-.546,.21,.564)
 m.hands[0].rotation.set(.09,-.46,-.105)
 m.arms[1].rotation.set(-.092,.027,.258)
 m.elbows[1].rotation.set(-.505,.249,-.041)
 m.hands[1].rotation.set(-.106,0,-.085)
 for(const i of [0,1]){
  m.wings[i].rotation.set(.24,0,i===0?-.425:.425)
  const side=i===0?-1:1
  const y=m.pelvis.position.y-ANKLE_HEIGHT,x=side*(i===0?.475:.552),z=i===0?.369:-.27
  const down=Math.hypot(x,y),d=Math.hypot(down,z)
  const flex=Math.acos((d*d-thigh*thigh-shin*shin)/(2*thigh*shin))
  const hip=-Math.atan2(z,down)-Math.acos((thigh*thigh+d*d-shin*shin)/(2*thigh*d))
  m.legs[i].rotation.set(hip,0,Math.atan2(x,y),'ZXY').reorder('XYZ')
  m.knees[i].rotation.x=flex
  q.copy(m.pelvis.quaternion).multiply(m.legs[i].quaternion).multiply(m.knees[i].quaternion)
  m.feet[i].rotation.set(0,i===0?-.145:.37,0)
  m.feet[i].quaternion.premultiply(q.invert())
 }
 // Both authored hardpoints still drive the equipment at rest.
 m.root.updateWorldMatrix(true,true)
 m.root.getWorldQuaternion(inv).invert()
 m.gun.position.copy(m.root.worldToLocal(m.rifleHand.getWorldPosition(v)))
 m.gun.quaternion.copy(m.rifleHand.getWorldQuaternion(q)).premultiply(inv)
 m.blade.position.copy(m.root.worldToLocal(m.saberRack.getWorldPosition(v)))
 m.blade.quaternion.copy(m.saberRack.getWorldQuaternion(q)).premultiply(inv)
}
