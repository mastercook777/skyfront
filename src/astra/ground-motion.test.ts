import * as T from 'three'
import {expect,it} from 'vitest'
import {createMech} from '../mech'
import {advanceGait} from '../gait'
import {poseStudy} from './balance'
import {refine} from './refine'
import {GroundMotion,stepArc} from './ground-motion'
import {MotionTrial,advanceRunPace,runPaces,type RunPace} from './motion-trial'
import {defaultRunKeys,sampleRun,poseRunKey} from './run-keys'
import {BACKSTEP_SPEED,STRAFE_SPEED,BACKSTEP_SUPPORT,tacticalSpeed,backstepAdvance,backstepCycle,backstepFoot,RetreatController} from './backstep'
import {defaults,step,type Pilot} from '../sim'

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

it('D4 full speed matches the approved Studio rig at identical phase, including all leg poses and height',()=>{
 const live=make(),studio=make(),motion=new GroundMotion(),keys=defaultRunKeys('d4')
 motion.variant='d4'
 for(let i=0;i<90;i++)motion.pose(live,0,8,1,null)
 const nodes=(m:ReturnType<typeof make>)=>[m.pelvis,m.body,m.head,...m.legs,...m.knees,...m.feet,...m.arms,...m.elbows,...m.hands,...m.wings,m.gun,m.blade]
 for(let i=0;i<64;i++){
  const p=i/64
  poseRunKey(studio,sampleRun(keys,p),p)
  motion.pose(live,p*Math.PI*2,8,1,null)
  const a=nodes(live),b=nodes(studio)
  for(let j=0;j<a.length;j++){
   expect(at(a[j]).distanceTo(at(b[j]))).toBeLessThan(.0001)
   expect(a[j].getWorldQuaternion(new T.Quaternion()).angleTo(b[j].getWorldQuaternion(new T.Quaternion()))).toBeLessThan(.0001)
  }
  expect(live.root.position.y).toBe(0)
 }
})
it.each([.28,.59,1])('D4 keeps nonpenetration, grip, real flight and no thrust at stride %s',s=>{
 const m=make(),motion=new GroundMotion(),box=new T.Box3()
 motion.variant='d4'
 let airborne=0
 for(let n=-90;n<64;n++){
  const phase=((n%64+64)%64)/64
  motion.pose(m,phase*Math.PI*2,s*8,1,null)
  if(n<0)continue
  const low=Math.min(...m.feet.map(f=>box.setFromObject(f,true).min.y))
  expect(low).toBeGreaterThan(-.008)
  if(low>.05)airborne++
  expect(at(m.gun).distanceTo(at(m.rifleHand))).toBeLessThan(1e-5)
  expect([...m.runJets,...m.legJets].every(j=>!j.visible)).toBe(true)
 }
 if(s===1)expect(airborne).toBeGreaterThan(6)
 if(s<.4)expect(airborne).toBe(0)
})
it('D4 uses the original slow movement and combat layers instead of forcing the run pose',()=>{
 const m=make(),b=make(),motion=new GroundMotion(),base=new GroundMotion()
 motion.variant='d4'
 for(let i=0;i<90;i++){motion.pose(m,0,2,1,null);base.pose(b,0,2,1,null)}
 // The sole clamp may translate the whole pose vertically, but the
 // low-speed joint geometry must remain that of M2.
 expect(at(m.feet[0]).sub(at(m.pelvis)).distanceTo(at(b.feet[0]).sub(at(b.pelvis)))).toBeLessThan(1e-6)
 for(let i=0;i<90;i++){motion.pose(m,1,8,1,.4);base.pose(b,1,8,1,.4)}
 expect(at(m.rifleHand).distanceTo(at(b.rifleHand))).toBeLessThan(1e-6)
})
it('D4 preserves simulation root and heading across starts, stops and turns',()=>{
 const m=make(),motion=new GroundMotion()
 motion.variant='d4'
 for(let i=0;i<40;i++){
  m.root.position.set(i*.15,.1,i*.2);m.root.rotation.y=i*.06
  motion.pose(m,i*.22,8*Math.sin(i/40*Math.PI),1,null)
  expect(m.root.position.toArray()).toEqual([i*.15,.1,i*.2])
  expect(m.root.rotation.y).toBe(i*.06)
  expect(at(m.gun).distanceTo(at(m.rifleHand))).toBeLessThan(1e-5)
 }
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

it('D4 locks the supporting tread against actual render displacement without altering torso or swing orientation',()=>{
 const m=make(),motion=new GroundMotion(),box=new T.Box3()
 motion.variant='d4'
 for(let i=0;i<90;i++)motion.pose(m,0,8,1,null)
 const tread=new T.Vector3(0,-.22,.20),q=new T.Quaternion()
 let anchor=new T.Vector3(),rawSlip=0,correctedSlip=0
 for(let i=0;i<=20;i++){
  const phase=i*.01,rad=phase*Math.PI*2
  m.root.position.z=5.68*phase
  motion.pose(m,rad,8,1,null)
  const raw=m.feet[0].localToWorld(tread.clone())
  const swing=m.feet[1].getWorldQuaternion(q).clone(),chest=m.body.quaternion.clone()
  motion.plant(m,rad,1/60)
  const planted=m.feet[0].localToWorld(tread.clone())
  if(i===0)anchor.copy(planted)
  rawSlip=Math.max(rawSlip,Math.hypot(raw.x-anchor.x,raw.z-anchor.z))
  correctedSlip=Math.max(correctedSlip,Math.hypot(planted.x-anchor.x,planted.z-anchor.z))
  expect(m.feet[1].getWorldQuaternion(q).angleTo(swing)).toBeLessThan(1e-5)
  expect(m.body.quaternion.angleTo(chest)).toBeLessThan(1e-5)
  expect(Math.min(...m.feet.map(f=>box.setFromObject(f,true).min.y))).toBeGreaterThan(-.008)
  expect(m.root.position.z).toBe(5.68*phase)
 }
 expect(rawSlip).toBeGreaterThan(.3)
 expect(correctedSlip).toBeLessThan(rawSlip*.35)
})
it('D4 contact layer releases in flight, resets after teleport and preserves the weapon mount',()=>{
 const m=make(),motion=new GroundMotion(),box=new T.Box3()
 motion.variant='d4'
 for(let i=0;i<90;i++)motion.pose(m,0,8,1,null)
 for(let i=0;i<100;i++){
  const p=i*.01,phase=p*Math.PI*2
  m.root.position.z=5.68*p
  motion.pose(m,phase,8,1,null)
  const foot=m.feet[0].quaternion.clone()
  motion.plant(m,phase,1/60)
  if(i===38)expect(m.feet[0].quaternion.angleTo(foot)).toBeLessThan(1e-5)
  expect(Math.min(...m.feet.map(f=>box.setFromObject(f,true).min.y))).toBeGreaterThan(-.008)
  expect(at(m.gun).distanceTo(at(m.rifleHand))).toBeLessThan(1e-5)
 }
 motion.resetContact();m.root.position.set(0,0,60);motion.pose(m,0,8,1,null)
 const before=at(m.feet[0]);motion.plant(m,0,1/60)
 expect(at(m.feet[0]).distanceTo(before)).toBeLessThan(.05)
})

it('D4 support correction keeps a mechanical hinge and continuous leg orientation through repeated contact cycles',()=>{
 const m=make(),motion=new GroundMotion(),axis=new T.Vector3(1,0,0)
 motion.variant='d4'
 for(let i=0;i<90;i++)motion.pose(m,0,8,1,null)
 const last:[T.Quaternion,T.Quaternion]=[new T.Quaternion(),new T.Quaternion()]
 let largest=0
 for(let i=0;i<=480;i++){
  const p=i/240,phase=(p%1)*Math.PI*2
  m.root.position.z=5.68*p
  motion.pose(m,phase,8,1,null)
  const authored=m.legs.map(l=>l.getWorldQuaternion(new T.Quaternion()))
  motion.plant(m,phase,1/120)
  for(let j=0;j<2;j++){
   const hip=m.legs[j].getWorldQuaternion(new T.Quaternion())
   const correction=hip.clone().multiply(authored[j].clone().invert())
   // Test the correction itself, not the naturally fast authored swing.
   if(i>0)largest=Math.max(largest,correction.angleTo(last[j]))
   last[j].copy(correction)
   expect(Math.abs(m.knees[j].rotation.y)).toBeLessThan(1e-7)
   expect(Math.abs(m.knees[j].rotation.z)).toBeLessThan(1e-7)
   expect(m.knees[j].rotation.x).toBeGreaterThanOrEqual(0)
   // The corrected hinge stays on the same side as the authored hinge.
   expect(axis.clone().applyQuaternion(hip).dot(axis.clone().applyQuaternion(authored[j]))).toBeGreaterThan(.75)
  }
 }
 expect(largest).toBeLessThan(.60)
})

it('D4 pace comparison changes only full-run visual distance and opt-in Lab movement speed',()=>{
 const trial=new MotionTrial(true,true)
 const tau=Math.PI*2,base=8
 for(const pace of Object.keys(runPaces) as RunPace[]){
  trial.setPace(pace)
  const cfg=runPaces[pace]
  expect(trial.groundSpeed(base)).toBe(base*cfg.speed)
  expect(trial.advance(0,cfg.distance*.25,1)).toBeCloseTo(tau*.25,7)
  expect(trial.advance(.2,.2,.25)).toBeCloseTo(advanceGait(.2,.2,.25),9)
 }
 trial.cycle();expect(trial.mode).toBe('original')
 expect(trial.groundSpeed(base)).toBe(base)
 expect(trial.advance(0,1,1)).toBeCloseTo(advanceGait(0,1,1),9)
 const legacy=new MotionTrial(true)
 legacy.setPace('e2')
 expect(legacy.groundSpeed(base)).toBe(base)
})
it('D4 longer cycle distances reduce raw planted-tread mismatch before IK',()=>{
 const m=make(),keys=defaultRunKeys('d4'),tread=new T.Vector3(0,-.22,.20)
 function slip(pace:RunPace){
  let sum=0
  for(let foot=0;foot<2;foot++){
   const points:T.Vector3[]=[]
   for(let i=0;i<=50;i++){
    const u=i/200,phase=u+foot*.5
    poseRunKey(m,sampleRun(keys,phase),phase)
    m.root.position.z=runPaces[pace].distance*u
    m.root.updateMatrixWorld(true)
    points.push(m.feet[foot].localToWorld(tread.clone()))
   }
   for(const v of points)sum+=(v.x-points[0].x)**2+(v.z-points[0].z)**2
  }
  return Math.sqrt(sum/102)
 }
 const baseline=slip('base')
 expect(slip('e1')).toBeLessThan(baseline*.85)
 expect(slip('e2')).toBeCloseTo(slip('e1'),8)
 expect(slip('e3')).toBeLessThan(baseline*.85)
})
it.each(['e1','e2','e3'] as RunPace[])('D4 %s retains hinge and clearance under matching speed and phase',pace=>{
 const m=make(),motion=new GroundMotion(),box=new T.Box3(),max=8*runPaces[pace].speed
 motion.variant='d4'
 for(let i=0;i<90;i++)motion.pose(m,0,max,1,null,-1,max)
 let phase=0
 const d=max/120
 for(let i=0;i<240;i++){
  m.root.position.z=i*d
  motion.pose(m,phase,max,1,null,-1,max)
  motion.plant(m,phase,1/120)
  for(const k of m.knees){expect(Math.abs(k.rotation.y)+Math.abs(k.rotation.z)).toBeLessThan(1e-6);expect(k.rotation.x).toBeGreaterThanOrEqual(0)}
  expect(Math.min(...m.feet.map(f=>box.setFromObject(f,true).min.y))).toBeGreaterThan(-.008)
  expect(at(m.gun).distanceTo(at(m.rifleHand))).toBeLessThan(1e-5)
  phase=advanceRunPace(phase,d,1,pace)
 }
})

it('retreat only engages for front targets and deliberate backward input; motion stays player controlled',()=>{
 const c=new RetreatController(),p:Pilot={x:0,z:0,vx:0,vz:0,heading:0}
 expect(c.select(p,{x:0,z:-1},{x:0,z:-7},true)).toBeUndefined()
 expect(c.select(p,{x:1,z:0},{x:0,z:7},true)).toBeDefined()
 expect(c.mode).toBe('STRAFE');expect(c.speed).toBe(STRAFE_SPEED)
 c.reset()
 expect(c.select(p,{x:0,z:1},{x:0,z:7},true)).toBeUndefined()
 const face=c.select(p,{x:0,z:-1},{x:0,z:7},true)
 expect(face).toBeDefined()
 for(let i=0;i<30;i++)step(p,{x:0,z:-1},{...defaults,speed:BACKSTEP_SPEED},1/60,face)
 expect(p.z).toBeLessThan(-2)
 expect(Math.cos(p.heading)).toBeGreaterThan(.999)
 expect(c.update(p,.5)).toBe(1)
 expect(c.select(p,{x:0,z:0},{x:0,z:7},true)).toBeDefined()
 expect(c.select(p,{x:0,z:-1},null,true)).toBeUndefined()
 expect(c.update(p,.5)).toBe(0)
 expect(c.select(p,{x:0,z:-1},{x:0,z:7},false)).toBeUndefined()
})
it('backstep support travels forward in local space by exactly the reverse root distance',()=>{
 const tau=2*Math.PI
 for(const s of [.3,.6,1]){
  const a=backstepFoot(0,s,0),p=BACKSTEP_SUPPORT*.8
  const b=backstepFoot(p*tau,s,0)
  expect(b.z-a.z).toBeCloseTo(backstepCycle(s)*p,8)
  expect(a.contact&&b.contact).toBe(true)
  expect(backstepAdvance(0,backstepCycle(s)*p,s)).toBeCloseTo(p*tau,8)
 }
})
it('reverse walking retains the rifle mount, single-axis knees and grounded alternating steps',()=>{
 const m=make(),motion=new GroundMotion(),box=new T.Box3()
 motion.variant='d4';motion.setBackstep(1)
 let first=0,last=0
 for(let i=0;i<120;i++){
  const p=i/120,phase=p*Math.PI*2
  m.root.position.z=-backstepCycle(1)*p
  motion.pose(m,phase,BACKSTEP_SPEED,1,0,-1,12)
  const low=Math.min(...m.feet.map(f=>box.setFromObject(f,true).min.y))
  expect(Math.abs(low)).toBeLessThan(.008)
  expect(at(m.gun).distanceTo(at(m.rifleHand))).toBeLessThan(1e-5)
  for(const k of m.knees){expect(Math.abs(k.rotation.y)+Math.abs(k.rotation.z)).toBeLessThan(1e-7);expect(k.rotation.x).toBeGreaterThanOrEqual(0)}
  expect(Math.abs(m.pelvis.rotation.y)).toBeLessThan(.001)
  if(i===0)first=at(m.feet[0]).z-m.root.position.z
  if(i===60)last=at(m.feet[0]).z-m.root.position.z
 }
 expect(last-first).toBeGreaterThan(2)
})

it('tactical movement uses slower reverse cadence and stable target-relative side/rear sectors',()=>{
 expect(BACKSTEP_SPEED).toBe(8)
 expect(STRAFE_SPEED).toBe(8)
 expect(backstepCycle(1)/BACKSTEP_SPEED).toBeCloseTo(.70,8)
 expect(backstepCycle(1,1)/STRAFE_SPEED).toBeCloseTo(.45,8)
 for(const lateral of [-1,-.7,0,.7,1])expect(tacticalSpeed(lateral)).toBe(8)
 const c=new RetreatController(),p:Pilot={x:0,z:0,vx:0,vz:0,heading:0},target={x:0,z:7}
 for(const angle of [90,105,125,150,180,210,235,255,270]){
  const a=angle*Math.PI/180,input={x:Math.sin(a),z:Math.cos(a)}
  const face=c.select(p,input,target,true)
  expect(face).toBeCloseTo(0,8)
  p.vx=input.x*c.speed;p.vz=input.z*c.speed
  for(let j=0;j<60;j++)c.update(p,1/60)
  expect(c.blend).toBeCloseTo(1,3)
  expect(c.lateral).toBeCloseTo(input.x,5)
  expect(c.forward).toBeCloseTo(input.z,5)
 }
 expect(c.select(p,{x:0,z:1},target,true)).toBeUndefined()
 expect(c.select(p,{x:0,z:-1},{x:0,z:-7},true)).toBeUndefined()
})
it('side and diagonal support tracks match distance and keep distinct foot lanes',()=>{
 for(const lateral of [-1,-.7,0,.7,1]){
  const forward=-Math.sqrt(1-lateral*lateral),cycle=backstepCycle(1,lateral),u=.3
  const a=backstepFoot(0,1,0,lateral,forward),b=backstepFoot(u*Math.PI*2,1,0,lateral,forward)
  expect(b.x-a.x).toBeCloseTo(-lateral*cycle*u,8)
  expect(b.z-a.z).toBeCloseTo(-forward*cycle*u,8)
  for(let i=0;i<100;i++){
   const phase=i/100*Math.PI*2
   const l=backstepFoot(phase,1,0,lateral,forward),r=backstepFoot(phase,1,1,lateral,forward)
   expect(r.x-l.x).toBeGreaterThan(.30)
  }
 }
})
it.each([-1,-.7,.7,1])('tactical step %s preserves actual sole clearance and positive hinge',lateral=>{
 const m=make(),motion=new GroundMotion(),box=new T.Box3()
 const forward=-Math.sqrt(1-lateral*lateral),speed=tacticalSpeed(lateral)
 motion.variant='d4';motion.setBackstep(1,lateral,forward)
 for(let i=0;i<100;i++){
  const phase=i/100*Math.PI*2
  motion.pose(m,phase,speed,1,0,-1,12)
  expect(Math.abs(Math.min(...m.feet.map(f=>box.setFromObject(f,true).min.y)))).toBeLessThan(.008)
  expect(at(m.gun).distanceTo(at(m.rifleHand))).toBeLessThan(1e-5)
  for(const k of m.knees){expect(k.rotation.x).toBeGreaterThanOrEqual(0);expect(Math.abs(k.rotation.y)+Math.abs(k.rotation.z)).toBeLessThan(1e-6)}
 }
})
