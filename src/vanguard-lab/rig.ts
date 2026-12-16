import {T} from './surface'
import {ANKLE_HEIGHT} from '../gait'
import {thigh,shin} from '../astra/balance'
import {poseAircraft} from '../vehicle'
import {createVanguardAircraft,createVanguardMech,createVanguardBridge,poseVanguardMech} from '../vanguard-astra'
import {dressKit,poseSaber,type DisplayKit} from './kit'
import {helmet} from './helmet'
import {fuselage} from './torso'
import {arms,closedHand} from './arms'
import {legs} from './legs'
import {wing} from './wing'

export function createR43(closeup=false){
 const mech=createVanguardMech(true)
 helmet(mech);fuselage(mech);dressKit(mech)
 for(const i of [0,1]){arms(mech,i);legs(mech,i,closeup);wing(mech,i)}
 mech.root.userData.vanguardModel='vf01-r43'
 return mech
}

// A fresh private instance, with the production aircraft, joint hierarchy,
// pose solver, and transformation graph. Finish the shell before the bridge
// snapshots its rigid pieces. No global geometry or material is mutated.
export function createStudy(original=false){
 const root=new T.Group(), plane=createVanguardAircraft(false,true), mech=original?createVanguardMech(true):createR43()
 const fists=original?[]:mech.hands.map((hand,i)=>closedHand(hand,i?1:-1))
 root.add(plane,mech.root)
 const bridge=createVanguardBridge(plane,mech,root)
 // A neutral empty-handed inspection pose fades in at the end of the same
 // conversion. Hide the optional equipment in both the source and its copy.
 const accessories=[mech.gun,mech.blade,...bridge.parts.filter(p=>p.name==='rifle'||p.name==='saber').map(p=>p.right!.root)]
 const rest=new T.Quaternion()
 function update(form:number,kit:DisplayKit='empty'){
  const equipped=kit!=='empty'
  // Each frame is seekable in either direction. Use the existing studio
  // mounts and the equipped guard pose, without triggering any action.
  mech.equipment.held=kit==='saber'?'saber':'rifle'
  plane.position.y=mech.root.position.y=3.32*(1-T.MathUtils.smoothstep(form,0,1))
  poseAircraft(plane,form,18,0)
  poseVanguardMech(mech,0,0,form,null,-1,8,0,false,1/60,mech.equipment)
  if(!original&&kit==='saber')poseSaber(mech,form)
  if(form<.985)mech.beam.visible=false
  if(!equipped){
   const f=T.MathUtils.smoothstep(form,.64,.98)
   function relax(g:T.Object3D,x:number,y:number,z:number){
    g.quaternion.slerp(rest.setFromEuler(new T.Euler(x,y,z)),f)
   }
   relax(mech.body,0,0,0);relax(mech.pelvis,0,0,0);relax(mech.head,.022,0,0)
   mech.pelvis.position.x*=1-f
   const spread=.165
   mech.pelvis.position.y=T.MathUtils.lerp(mech.pelvis.position.y,ANKLE_HEIGHT+(thigh+shin)*Math.cos(spread),f)
   for(const i of [0,1]){
    const s=i?1:-1
    relax(mech.legs[i],0,0,spread*s)
    relax(mech.knees[i],0,0,0)
    mech.feet[i].quaternion.slerp(rest.setFromEuler(new T.Euler(0,.32*s,-spread*s,'ZYX')),f)
    relax(mech.arms[i],-.079,0,.287*s)
    relax(mech.elbows[i],-.427,0,-.292*s)
    relax(mech.hands[i],.051,s*.51,-.213*s)
   }
  }
  for(const setGrip of fists)setGrip(kit)
  bridge.update(form)
  if(!equipped)for(const part of accessories)part.visible=false
  else {mech.gun.visible=mech.blade.visible=true}
  root.updateMatrixWorld(true)
 }
 update(1)
 return {root,plane,mech,bridge,update}
}
