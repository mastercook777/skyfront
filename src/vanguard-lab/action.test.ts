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
