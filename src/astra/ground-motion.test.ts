import * as T from 'three'
import {expect,it} from 'vitest'
import {createMech} from '../mech'
import {advanceGait} from '../gait'
import {poseStudy} from './balance'
import {refine} from './refine'
import {GroundMotion,stepArc,d4Phase} from './ground-motion'
import {MotionTrial} from './motion-trial'
import {defaultRunKeys,sampleRun} from './run-keys'

const make=()=>refine(createMech(),false)
const at=(o:T.Object3D)=>o.getWorldPosition(new T.Vector3())
it('returns to the unmodified Astra pose when disabled, airborne or in melee',()=>{
 const a=make(),b=make(),motion=new GroundMotion()
 for(const [enabled,form,melee] of [[false,1,-1],[true,.79,-1],[true,1,.31]] as const){
  motion.enabled=enabled
  motion.pose(a,1.5,6,form,null,melee)
  poseStudy(b,1.5,6,form,null,melee)
  for(const key of ['pelvis','body','head','rifleHand','saberHand'] as const)
   expect(at(a[key]).distanceTo(at(b[key]))).toBeLessThan(1e-6)
  for(const i of [0,1])expect(at(a.feet[i]).distanceTo(at(b.feet[i]))).toBeLessThan(1e-6)
 }
})
it('keeps idle soles still through the breathing cycle',()=>{
 const m=make(),motion=new GroundMotion()
 motion.pose(m,0,0,1,null)
 const start=m.feet.map(at),head=at(m.head)
 for(let i=0;i<90;i++)motion.pose(m,0,0,1,null)
 m.feet.forEach((f,i)=>expect(at(f).distanceTo(start[i])).toBeLessThan(1e-6))
 expect(at(m.head).distanceTo(head)).toBeGreaterThan(.001)
})
it.each([.28,.59,1])('grounds the support tread and preserves hand seating at stride %s',s=>{
 const m=make(),motion=new GroundMotion(),box=new T.Box3()
 let airborne=0
 for(let n=-45;n<64;n++){
  const f=(n+64)%64/64
  motion.pose(m,f*Math.PI*2,s*8,1,null)
  if(n<0)continue
  m.root.updateMatrixWorld(true)
  let above=true
  for(let i=0;i<2;i++){
   const low=box.setFromObject(m.feet[i],true).min.y
   expect(low).toBeGreaterThan(-.008)
   if(stepArc((f+.5*i)%1,s).contact)expect(Math.abs(low)).toBeLessThan(.008)
   if(low<.05)above=false
  }
  if(above)airborne++
  expect(at(m.gun).distanceTo(at(m.rifleHand))).toBeLessThan(1e-5)
 }
 if(s===1)expect(airborne).toBeGreaterThan(6)
 if(s<.4)expect(airborne).toBe(0)
})
it('keeps the support ankle over the same spot at constant speed',()=>{
 const motion=new GroundMotion(),m=make()
 for(let n=0;n<60;n++)motion.pose(m,0,8,1,null)
 const point=at(m.feet[0])
 const phase=advanceGait(0,.87,1)
 m.root.position.z=.87
 motion.pose(m,phase,8,1,null)
 expect(at(m.feet[0]).distanceTo(point)).toBeLessThan(.001)
})
it('braces on a reversal without rotating the pilot or emitting thrust',()=>{
 const motion=new GroundMotion(),m=make()
 for(let i=0;i<60;i++)motion.pose(m,0,8,1,null)
 const start=m.pelvis.position.y
 for(let i=1;i<=12;i++){
  const heading=Math.PI*i/12
  m.root.rotation.y=heading
  motion.pose(m,0,Math.abs(6-i),1,null)
  expect(m.root.rotation.y).toBe(heading)
  expect([...m.runJets,...m.legJets].every(j=>!j.visible)).toBe(true)
  if(i===5)expect(m.pelvis.position.y).toBeLessThan(start)
 }
 expect(m.body.rotation.z).toBeLessThan(-.1)
})
it('resamples a frozen turn B/A/B without advancing motion or replaying the frame',()=>{
 const trial=new MotionTrial(),m=make()
 for(let i=0;i<18;i++){
  m.root.rotation.y=i*.06
  trial.pose(m,i*.22,7,1,null)
 }
 const motion={...m.motion},b=at(m.feet[0])
 trial.rate=0
 trial.motion.enabled=false
 expect(trial.redraw()).toBe(true)
 expect(at(m.feet[0]).distanceTo(b)).toBeGreaterThan(.05)
 expect(trial.redraw()).toBe(false)
 trial.motion.enabled=true
 expect(trial.redraw()).toBe(true)
 expect(at(m.feet[0]).distanceTo(b)).toBeLessThan(1e-6)
 expect(m.motion).toEqual(motion)
})
it('integrates one closed demonstration and yields instantly to the stick',()=>{
 const trial=new MotionTrial()
 trial.playing=true
 const sum=new T.Vector2()
 for(let i=0;i<6084;i++){
  const d=trial.input(.001,false,true,true)!
  sum.add(new T.Vector2(d.x,d.z))
 }
 expect(sum.length()).toBeLessThan(.001)
 expect(trial.input(.016,true,true,true)).toBeUndefined()
 expect(trial.playing).toBe(false)
})

it('M3 preserves support timing and distance, but authors a distinct swing',()=>{
 for(let i=0;i<100;i++){
  const t=i/100,a=stepArc(t,1),b=stepArc(t,1,'m3')
  expect(a.contact).toBe(b.contact)
  if(a.contact)expect(b).toEqual(a)
 }
 expect(stepArc(.57,1,'m3').z).not.toBe(stepArc(.57,1).z)
})
it.each([.28,.59,1])('M3 keeps soles clear and weapon seated at stride %s',s=>{
 const m=make(),motion=new GroundMotion(),box=new T.Box3()
 motion.variant='m3'
 let airborne=0
 for(let n=-45;n<64;n++){
  const f=(n+64)%64/64
  motion.pose(m,f*Math.PI*2,s*8,1,null)
  if(n<0)continue
  m.root.updateMatrixWorld(true)
  let above=true
  for(let i=0;i<2;i++){
   const low=box.setFromObject(m.feet[i],true).min.y
   expect(low).toBeGreaterThan(-.008)
   if(stepArc((f+.5*i)%1,s,'m3').contact)expect(Math.abs(low)).toBeLessThan(.008)
   if(low<.05)above=false
  }
  if(above)airborne++
  expect(at(m.gun).distanceTo(at(m.rifleHand))).toBeLessThan(1e-5)
 }
 if(s===1)expect(airborne).toBeGreaterThan(6)
 if(s<.4)expect(airborne).toBe(0)
})
it('M3 trial compares C/A/B/C without advancing the frozen simulation',()=>{
 const trial=new MotionTrial(true),m=make()
 for(let i=0;i<18;i++)trial.pose(m,i*.22,8,1,null)
 const c=at(m.feet[0]),pose=m.body.rotation.x,state={...m.motion}
 trial.rate=0
 for(const mode of ['original','m12','m3']){
  trial.cycle()
  expect(trial.mode).toBe(mode)
  expect(trial.redraw()).toBe(true)
 }
 expect(at(m.feet[0]).distanceTo(c)).toBeLessThan(1e-6)
 expect(m.body.rotation.x).toBeCloseTo(pose,6)
 expect(m.motion).toEqual(state)
})

it('D4 aligns authored push and contact keys to the distance clock',()=>{
 expect(d4Phase(0,.366)).toBe(0)
 expect(d4Phase(.366,.366)).toBeCloseTo(.25,9)
 expect(d4Phase(.5,.366)).toBeCloseTo(.5,9)
 expect(d4Phase(.866,.366)).toBeCloseTo(.75,9)
 for(let i=0;i<100;i++){
  const p=i/100,a=stepArc(p,1),b=stepArc(p,1,'d4')
  expect(a.contact).toBe(b.contact)
  if(a.contact)expect(b).toEqual(a)
 }
 expect(stepArc(.65,1,'d4').z).not.toBe(stepArc(.65,1).z)
})
it.each([.28,.59,1])('D4 keeps contact, real flight and grip at stride %s',s=>{
 const m=make(),motion=new GroundMotion(),box=new T.Box3()
 motion.variant='d4'
 let airborne=0
 for(let n=-45;n<64;n++){
  const f=(n+64)%64/64
  motion.pose(m,f*Math.PI*2,s*8,1,null)
  if(n<0)continue
  m.root.updateMatrixWorld(true)
  let above=true
  for(let i=0;i<2;i++){
   const low=box.setFromObject(m.feet[i],true).min.y
   expect(low).toBeGreaterThan(-.008)
   if(stepArc((f+.5*i)%1,s,'d4').contact)expect(Math.abs(low)).toBeLessThan(.008)
   if(low<.05)above=false
  }
  if(above)airborne++
  expect(at(m.gun).distanceTo(at(m.rifleHand))).toBeLessThan(1e-5)
  expect([...m.runJets,...m.legJets].every(j=>!j.visible)).toBe(true)
 }
 if(s===1)expect(airborne).toBeGreaterThan(6)
 if(s<.4)expect(airborne).toBe(0)
})
it('D4 steady running transfers the actual authored torso and low rifle pose',()=>{
 const m=make(),motion=new GroundMotion(),keys=defaultRunKeys('d4')
 motion.variant='d4'
 for(let i=0;i<60;i++)motion.pose(m,0,8,1,null)
 for(const p of [0,.125,.25,.366,.45,.5,.75,.866]){
  motion.pose(m,p*Math.PI*2,8,1,null)
  const k=sampleRun(keys,d4Phase(p,.366))
  expect(m.body.rotation.x+m.pelvis.rotation.x).toBeCloseTo(T.MathUtils.degToRad(k.chestPitch),5)
  expect(m.arms[1].rotation.x).toBeCloseTo(T.MathUtils.degToRad(k.rArm),5)
  expect(m.elbows[1].rotation.x).toBeCloseTo(T.MathUtils.degToRad(k.rElbow),5)
 }
})
it('D4 preserves planted ankle travel and does not displace the simulation root',()=>{
 const m=make(),motion=new GroundMotion()
 motion.variant='d4'
 for(let i=0;i<60;i++)motion.pose(m,0,8,1,null)
 const point=at(m.feet[0])
 m.root.position.z=.87
 motion.pose(m,advanceGait(0,.87,1),8,1,null)
 expect(at(m.feet[0]).distanceTo(point)).toBeLessThan(.001)
 expect(m.root.position.z).toBe(.87)
 expect(m.root.position.y).toBe(0)
})
it('D4 route cycles D4/A/B/C/D4 without stepping the frozen simulation',()=>{
 const trial=new MotionTrial(true,true),m=make()
 for(let i=0;i<60;i++)trial.pose(m,0,8,1,null)
 trial.rate=0
 const d=at(m.feet[0]),chest=m.body.rotation.x,control={...m.motion}
 for(const mode of ['original','m12','m3','d4']){
  trial.cycle();expect(trial.mode).toBe(mode);expect(trial.redraw()).toBe(true)
 }
 expect(at(m.feet[0]).distanceTo(d)).toBeLessThan(1e-6)
 expect(m.body.rotation.x).toBeCloseTo(chest,6)
 expect(m.motion).toEqual(control)
})
