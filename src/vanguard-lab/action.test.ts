import {it,expect} from 'vitest'
import * as T from 'three'
import {SWAP_SECONDS} from '../equipment'
import {createVanguardGroundMotion,createVanguardMech} from '../vanguard-production'
import {createActionMotion} from './action'
import {createR43} from './rig'
import {vanguardMelee} from '../melee'
import {aimRifle} from '../mech'

const position=(o:T.Object3D)=>o.getWorldPosition(new T.Vector3())
const dt=1/60
it('keeps the Astra stance and E3 running joints before any combat input',()=>{
 const a=createVanguardMech(),b=createR43(),old=createVanguardGroundMotion(),lab=createActionMotion()
 let phase=0
 for(const speed of [0,0,3,7,12,12,12,12,12,9,3,0]){
  phase=lab.advance(phase,speed*dt,speed/12)
  for(const [rig,driver] of [[a,old],[b,lab]] as const)driver.pose(rig,phase,speed,1,null,-1,12,0,false,dt,rig.equipment,null)
  for(const key of ['legs','knees','feet','arms','elbows','hands'] as const){
   for(const i of [0,1])expect(a[key][i].quaternion.angleTo(b[key][i].quaternion)).toBeLessThan(1e-6)
  }
 }
})

it('brings both arms together at transfer, extends from the emitter and stows without residual light',()=>{
 const m=createR43(),lab=createActionMotion(),eq=m.equipment
 for(const weapon of ['saber','rifle'] as const){
  eq.update(0,true,weapon)
  for(let i=0;i<=40;i++){
   eq.age=i/40*SWAP_SECONDS
   lab.pose(m,0,0,1,null,-1,12,0,false,dt,eq,null)
   const p=weapon==='saber'?i/40:1-i/40
   if(p<=.25)expect(position(m.gun).distanceTo(position(m.rifleHand))).toBeLessThan(1e-6)
   if(p>=.7)expect(position(m.blade).distanceTo(position(m.saberHand))).toBeLessThan(1e-6)
   if(Math.abs(p-.65)<.001)expect(position(m.saberHand).distanceTo(position(m.saberRack))).toBeLessThan(.38)
   expect(m.beam.visible).toBe(p>.79)
   expect(m.beam.position.y-.33*m.beam.scale.y).toBeCloseTo(-.33)
  }
  eq.update(dt,true,weapon)
 }
 lab.pose(m,0,0,0,null,-1,12,0,false,dt,eq,null)
 expect(m.beam.visible).toBe(false)
 expect(m.beam.scale.y).toBe(1)
})

it('passes the actual tip across the target at contact, keeping the grip and trail attached',()=>{
 const m=createR43(),lab=createActionMotion()
 m.equipment.held='saber'
 const hit=vanguardMelee.windup/vanguardMelee.duration
 for(const yaw of [-1.4,0,1.25]){
  let previous=Infinity
  for(const t of [.19,.22,.25,.28,hit,.36,.39,.43,.47]){
   lab.pose(m,0,0,1,yaw,t,12,0,false,dt,m.equipment,null)
   const tip=m.blade.localToWorld(new T.Vector3(0,-2.68,0))
   const projected=tip.clone().applyAxisAngle(new T.Vector3(0,1,0),-yaw)
   expect(projected.x).toBeLessThan(previous)
   previous=projected.x
   expect(position(m.blade).distanceTo(position(m.saberHand))).toBeLessThan(1e-6)
   if(t===hit){
    expect(Math.abs(projected.x)).toBeLessThan(.32)
    expect(projected.z).toBeGreaterThan(3.5)
    expect(projected.y).toBeLessThan(2)
    expect(m.bladeTrail.samples[m.bladeTrail.samples.length-1].tip.distanceTo(tip)).toBeLessThan(1e-6)
   }
  }
  lab.pose(m,0,0,1,null,-1,12,0,false,.2,m.equipment,null)
  expect(m.bladeTrail.ribbon.visible).toBe(false)
 }
})

it('keeps preview lengths anchored to the emitter and tracks the visible tip',()=>{
 for(const length of [1.15,1.25] as const){
  const m=createR43(),lab=createActionMotion('forward',length)
  m.equipment.held='saber'
  for(let i=0;i<=48;i++){
   const t=i/48
   lab.pose(m,0,0,1,0,t,12,0,false,dt,m.equipment,null)
   const tip=m.beam.localToWorld(new T.Vector3(0,-2.68,0))
   const base=m.blade.localToWorld(new T.Vector3(0,-.33,0))
   expect(tip.distanceTo(base)).toBeCloseTo(2.35*length)
   expect(tip.y).toBeGreaterThan(.5)
   if(t>.24&&t<.42){
    const samples=m.bladeTrail.samples
    expect(samples[samples.length-1].tip.distanceTo(tip)).toBeLessThan(.081)
   }
  }
 }
})

it('settles the shoulder after a shot and keeps the moving prop mounted',()=>{
 const m=createR43(),lab=createActionMotion(),angles:number[]=[]
 for(let i=0;i<=13;i++){
  lab.pose(m,0,0,1,0,-1,12,0,false,dt,m.equipment,i?null:'heavyAutocannon')
  aimRifle(m,new T.Vector3(0,1,9))
  angles.push(m.arms[1].rotation.x)
  expect(position(m.rifleHand).distanceTo(position(m.gun))).toBeCloseTo(m.recoil)
 }
 expect(angles[3]-angles[13]).toBeGreaterThan(.08)
})

it('shifts support between flexed knees without drifting either boot',()=>{
 const m=createR43(),lab=createActionMotion()
 m.equipment.held='saber'
 const sample=(t:number)=>{
  lab.pose(m,0,0,1,0,t,12,0,false,dt,m.equipment,null)
  m.root.updateMatrixWorld(true)
  return {hip:m.pelvis.position.clone(),yaw:m.pelvis.rotation.y,knees:m.knees.map(k=>k.rotation.x),
   soles:m.feet.flatMap(f=>[-.48,.85].map(z=>f.localToWorld(new T.Vector3(0,-.22,z))))}
 }
 const rest=sample(-1)
 for(let i=0;i<=48;i++){
  const a=sample(i/48)
  a.soles.forEach((v,j)=>expect(v.distanceTo(rest.soles[j])).toBeLessThan(1e-5))
  for(const angle of a.knees){
   expect(angle).toBeGreaterThan(.1)
   expect(angle).toBeLessThan(1.15)
  }
 }
 const load=sample(.13),hit=sample(vanguardMelee.windup/vanguardMelee.duration),follow=sample(.42)
 expect(load.hip.x).toBeGreaterThan(.12)
 expect(follow.hip.x).toBeLessThan(-.15)
 expect(load.yaw-follow.yaw).toBeGreaterThan(.32)
 expect(hit.hip.y).toBeLessThan(rest.hip.y-.16)
 expect(load.knees[1]).toBeGreaterThan(load.knees[0])
 expect(follow.knees[0]).toBeGreaterThan(follow.knees[1])
 expect(sample(1).hip.distanceTo(rest.hip)).toBeLessThan(1e-5)
})

it('retains the same feet through moving cuts and releases the offset on interruption',()=>{
 const a=createR43(),b=createR43(),guard=createVanguardGroundMotion(undefined,true),lab=createActionMotion()
 a.equipment.held=b.equipment.held='saber'
 for(const speed of [0,2.4,6,12]){
  for(let i=0;i<=24;i++){
   const phase=i*.25,aim=Math.sin(phase)*1.3
   guard.pose(a,phase,speed,1,null,-1,12,0,false,dt,a.equipment,null)
   lab.pose(b,phase,speed,1,aim,i/24,12,0,false,dt,b.equipment,null)
   for(const j of [0,1]){
    expect(position(a.feet[j]).distanceTo(position(b.feet[j]))).toBeLessThan(1e-5)
    expect(a.feet[j].getWorldQuaternion(new T.Quaternion()).angleTo(b.feet[j].getWorldQuaternion(new T.Quaternion()))).toBeLessThan(1e-5)
   }
   if(speed===12)expect(b.pelvis.position.distanceTo(a.pelvis.position)).toBeLessThan(.07)
  }
 }
 for(const [driver,rig] of [[guard,a],[lab,b]] as const){
  driver.pose(rig,0,0,1,0,driver===guard?-1:.31,12,0,false,dt,rig.equipment,null)
  rig.equipment.reset()
  driver.pose(rig,0,0,.6,null,-1,12,0,false,dt,rig.equipment,null)
 }
 expect(b.pelvis.position.distanceTo(a.pelvis.position)).toBeLessThan(1e-5)
})

it('keeps the planted D4 run with the light forward outside the right thigh',()=>{
 const rifle=createR43(),blade=createR43(),a=createActionMotion(),b=createActionMotion()
 blade.equipment.held='saber'
 let phase=0
 for(let i=0;i<104;i++){
  phase=a.advance(phase,12*dt,1)
  for(const [rig,driver] of [[rifle,a],[blade,b]] as const){
   rig.root.position.z+=12*dt
   driver.pose(rig,phase,12,1,null,-1,12,0,false,dt,rig.equipment,null)
   driver.plant(rig,phase,dt)
  }
  if(i<48)continue
  for(const j of [0,1]){
   expect(position(blade.feet[j]).distanceTo(position(rifle.feet[j]))).toBeLessThan(1e-5)
   expect(position(blade.knees[j]).distanceTo(position(rifle.knees[j]))).toBeLessThan(1e-5)
  }
  expect(blade.body.quaternion.angleTo(rifle.body.quaternion)).toBeLessThan(1e-5)
  const tip=blade.root.worldToLocal(blade.blade.localToWorld(new T.Vector3(0,-2.68,0)))
  expect(tip.x).toBeGreaterThan(2)
  expect(tip.z).toBeGreaterThan(2)
  expect(tip.y).toBeGreaterThan(1.4)
  expect(tip.y).toBeLessThan(2.4)
  expect(position(blade.saberHand).distanceTo(position(blade.blade))).toBeLessThan(1e-5)
 }
})

it('keeps the knuckles in line with the cuff from idle through the full stride',()=>{
 const m=createR43(),lab=createActionMotion()
 m.equipment.held='saber'
 m.root.rotation.y=1.3
 const down=new T.Vector3(0,-1,0)
 for(const speed of [0,3,6,9,12,9,6,3,0]){
  for(let i=0;i<36;i++){
   lab.pose(m,i*Math.PI/18,speed,1,null,-1,12,0,false,dt,m.equipment,null)
   const knuckles=new T.Vector3(0,0,1).applyQuaternion(m.hands[1].quaternion)
   expect(knuckles.dot(down)).toBeGreaterThan(.9)
   const edge=m.blade.localToWorld(new T.Vector3(0,-2.68,0)).sub(position(m.saberHand))
   edge.applyQuaternion(m.root.quaternion.clone().invert())
   expect(edge.x).toBeGreaterThan(.7)
   expect(edge.y).toBeLessThan(-.5)
   expect(edge.y).toBeGreaterThan(-1.05)
   expect(edge.z).toBeGreaterThan(1.9)
   const hand=m.root.worldToLocal(position(m.saberHand))
   expect(hand.x).toBeGreaterThan(1.3)
   expect(hand.y).toBeLessThan(3)
  }
 }
})

it('turns the wrist continuously through the running hand-off and windup',()=>{
 const m=createR43(),lab=createActionMotion(),eq=m.equipment
 for(const speed of [0,12]){
  for(const start of [0,Math.PI,1.5*Math.PI]){
   eq.reset()
   eq.update(0,true,'saber')
   const prev=new T.Quaternion()
   for(let i=0;i<=102;i++){
    if(i<=86)eq.age=i/86*SWAP_SECONDS
    else if(i===87)eq.update(dt,true,'saber')
    lab.pose(m,start+i*.098,speed,1,0,i<=86?-1:(i-86)/86,12,0,false,1/120,eq,null)
    if(i>60)expect(prev.angleTo(m.hands[1].quaternion)).toBeLessThan(.45)
    prev.copy(m.hands[1].quaternion)
   }
  }
 }
})

it('opens the chest at rest and recovers clear of the floor and bent knee at speed',()=>{
 const m=createR43(),lab=createActionMotion()
 m.equipment.held='saber'
 const tip=()=>m.blade.localToWorld(new T.Vector3(0,-2.68,0))
 lab.pose(m,0,0,1,null,-1,12,0,false,dt,m.equipment,null)
 expect(tip().x).toBeGreaterThan(3)
 expect(tip().z).toBeGreaterThan(.5)
 expect(tip().y).toBeGreaterThan(1.5)
 expect(tip().y).toBeLessThan(2.1)
 for(const start of [0,Math.PI]){
  for(let i=-25;i<=86;i++){
   lab.pose(m,start+i*.072,12,1,0,i/86,12,0,false,1/120,m.equipment,null)
   if(i<51)continue
   const edge=new T.Line3(m.blade.localToWorld(new T.Vector3(0,-.33,0)),tip())
   expect(edge.end.y).toBeGreaterThan(.25)
   for(const joint of [...m.knees,...m.feet]){
    const point=position(joint)
    expect(edge.closestPointToPoint(point,true,new T.Vector3()).distanceTo(point)).toBeGreaterThan(.55)
   }
  }
 }
})
