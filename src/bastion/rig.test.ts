import {describe,it,expect} from 'vitest'
import * as T from 'three'
import {createBastion,advanceBastionWalk,bastionWalkFoot,bastionBackstepFoot,bastionAimFoot} from './rig'
import {RetreatController} from '../astra/backstep'
import {GatlingCycle,GATLING_INTERVAL,GATLING_PAIR_DAMAGE_SCALE} from './gatling'

describe('VF-02 lab rig',()=>{
 it('exposes four physical launch ports per shoulder and raises the pods only in mech salvo',()=>{
  const b=createBastion(false),frame={fire:1,spin:1,recoil:0,speed:0,now:1000}
  b.update(1,0,0,0,frame);const before=b.salvoPorts.map(p=>p[0].getWorldDirection(new T.Vector3()).y)
  b.update(1,0,0,0,{...frame,salvo:1})
  expect(b.salvoPorts.map(p=>p.length)).toEqual([4,4])
  for(let i=0;i<2;i++){expect(b.salvoPorts[i][0].getWorldDirection(new T.Vector3()).y).toBeGreaterThan(before[i]+.15);expect(b.salvoPorts[i][0].getWorldPosition(new T.Vector3()).distanceTo(b.salvoPorts[i][3].getWorldPosition(new T.Vector3()))).toBeGreaterThan(.1)}
  b.update(0);const a=b.salvoPorts[0][0].getWorldPosition(new T.Vector3());b.update(0,0,0,0,{...frame,salvo:1});expect(a.distanceTo(b.salvoPorts[0][0].getWorldPosition(new T.Vector3()))).toBeLessThan(1e-6)
 });
 it('shares Vanguard retreat selection but keeps the heavy reverse walk planted',()=>{
  const retreat=new RetreatController(),pilot={x:0,z:0,vx:0,vz:-8,heading:0},target={x:0,z:8}
  expect(retreat.select(pilot,{x:0,z:-1},target,true)).toBeCloseTo(0)
  expect(retreat.speed).toBe(8);expect(retreat.update(pilot,1)).toBe(1)
  const b=createBastion(false),frame={backstep:1,fire:1,spin:2,recoil:0,speed:8,now:1000}
  for(let k=0;k<64;k++){
   const phase=k*Math.PI/32
   b.update(1,phase,1,0,frame)
   const soles=b.feet.map(f=>new T.Box3().setFromObject(f,true).min.y)
   const contacts=[-1,1].map(s=>bastionBackstepFoot(phase,1,s).contact)
   expect(contacts.some(Boolean)).toBe(true)
   expect(Math.min(...soles)).toBeGreaterThan(-.012)
   for(let i=0;i<2;i++)if(contacts[i])expect(Math.abs(soles[i])).toBeLessThan(.012)
  }
  const phase=Math.PI*.35,dist=.2
  b.update(1,phase,1,0,frame);const a=b.feet[0].getWorldPosition(new T.Vector3())
  b.root.position.z=-dist;b.update(1,advanceBastionWalk(phase,dist,1),1,0,frame)
  expect(Math.abs(b.feet[0].getWorldPosition(new T.Vector3()).z-a.z)).toBeLessThan(.01)
  expect(retreat.select(pilot,{x:1,z:0},target,true)).toBeUndefined()
  expect(retreat.select(pilot,{x:0,z:1},target,true)).toBeUndefined()
  expect(retreat.select(pilot,{x:0,z:1},{x:0,z:-8},true)).toBeUndefined()
 });
 it('spools before firing, sustains a paired high-rate cadence across frame rates and coasts down',()=>{
  for(const dt of [.01,.016,.04,.08]){
   const c=new GatlingCycle();let count=0
   for(let t=0;t<.12-1e-9;t+=.01)expect(c.update(.01,true)).toBe(0)
   expect(c.raise).toBeGreaterThan(.7);expect(c.spin).toBeLessThan(1)
   for(let t=0;t<1.28-1e-9;t+=dt)count+=c.update(Math.min(dt,1.28-t),true)
   expect(count).toBe(16);expect(c.spin).toBe(1)
   expect(c.update(.04,false)).toBe(0);expect(c.spin).toBeGreaterThan(0)
   c.update(.30,false);expect(c.spin).toBe(0);expect(c.raise).toBe(0)
  }
  expect(GATLING_PAIR_DAMAGE_SCALE/GATLING_INTERVAL).toBeCloseTo(1.6/.24)
 });
 it('aims with the closed hand without moving the weapon relative to the grip',()=>{
  const b=createBastion(false),frame={fire:1,spin:1,recoil:0,speed:0,now:1000}
  b.update(1,0,0,0,frame);const before=b.muzzles.map(m=>m.parent!.quaternion.clone())
  b.update(1,0,0,0,{...frame,target:new T.Vector3(0,1,10)})
  for(let i=0;i<2;i++)expect(b.muzzles[i].parent!.quaternion.angleTo(before[i])).toBeLessThan(1e-6)
 });
 it('uses a walk-only distance clock and lifts both shoulders for paired fire',()=>{
  const b=createBastion(false),frame={fire:0,spin:0,recoil:0,speed:8,now:1000};
  const dir=(i:number)=>b.muzzles[i].getWorldDirection(new T.Vector3());
  b.update(1,0,0,null,frame);b.root.updateMatrixWorld(true);
  const idle=[dir(0),dir(1)],arms=b.arms.map(a=>a.rotation.x);
  b.update(1,0,0,0,{...frame,fire:1,spin:1.2});b.root.updateMatrixWorld(true);
  for(let i=0;i<2;i++){expect(b.arms[i].rotation.x).toBeLessThan(arms[i]-.4);expect(dir(i).y).toBeGreaterThan(idle[i].y+.15);expect(b.rotors[i].rotation.z).toBeCloseTo(1.2)}
  expect(advanceBastionWalk(0,5.6,1)).toBeCloseTo(0);
  expect(bastionWalkFoot(Math.PI,1,-1).lift).toBe(0);
  b.update(0,0,0,null,frame);expect(b.plumes.every(p=>p.visible&&p.parent?.name.startsWith('nacelle'))).toBe(true);
  b.update(1,0,0,null,frame);expect(b.plumes.every(p=>!p.visible)).toBe(true);
 });
 it('keeps a supporting sole planted throughout the heavy gait, including toe roll and heel strike',()=>{
  const b=createBastion(false)
  for(const stride of [.05,.2,.5,1])for(let k=0;k<64;k++){
   const phase=k*Math.PI/32
   b.update(1,phase,stride);b.root.updateMatrixWorld(true)
   const soles=b.feet.map(f=>new T.Box3().setFromObject(f,true).min.y)
   const contacts=[-1,1].map(side=>bastionWalkFoot(phase,stride,side).contact)
   expect(contacts.some(Boolean)).toBe(true)
   expect(Math.min(...soles)).toBeGreaterThan(-.012)
   for(let i=0;i<2;i++)if(contacts[i])expect(Math.abs(soles[i])).toBeLessThan(.012)
  }
  // During a flat supporting stride, root travel and local ankle travel cancel.
  const phase=Math.PI*.35,dist=.2
  b.update(1,phase,1);const a=b.feet[0].getWorldPosition(new T.Vector3())
  b.root.position.z=dist;b.update(1,advanceBastionWalk(phase,dist,1),1)
  const z=b.feet[0].getWorldPosition(new T.Vector3()).z
  expect(Math.abs(z-a.z)).toBeLessThan(.01)
 });
 it('aligns the walking knee plane with the outward toes while preserving foot contact',()=>{
  const b=createBastion(false)
  for(let k=0;k<64;k++){
   b.update(1,k*Math.PI/32,1)
   for(let i=0;i<2;i++){
    const h=b.legs[i].getWorldPosition(new T.Vector3())
    const a=b.feet[i].getWorldPosition(new T.Vector3())
    const knee=b.knees[i].getWorldPosition(new T.Vector3())
    const line=a.clone().sub(h).normalize()
    const pole=knee.sub(h);pole.addScaledVector(line,-pole.dot(line)).normalize()
    const side=i===0?-1:1
    const desired=new T.Vector3(Math.sin(side*.209),0,Math.cos(.209))
    desired.addScaledVector(line,-desired.dot(line)).normalize()
    expect(pole.dot(desired)).toBeGreaterThan(.999)
    const toe=b.feet[i].getWorldDirection(new T.Vector3())
    expect(side*toe.x).toBeGreaterThan(.17)
   }
  }
 });
 it('counter-swings the heavy upper body without disturbing the approved support or idle',()=>{
  const b=createBastion(false),frame={fire:0,spin:0,recoil:0,speed:8,now:1000};
  b.update(1,0,0,null,frame);const idle=b.body.rotation.toArray(),idleArms=b.arms.map(a=>a.rotation.x)
  b.update(1,0,1,null,frame);const first=b.body.rotation.y,arms=b.arms.map(a=>a.rotation.x)
  b.update(1,Math.PI,1,null,frame);
  expect(Math.abs(b.body.rotation.y-first)).toBeGreaterThan(.14)
  expect((b.arms[0].rotation.x-arms[0])*(b.arms[1].rotation.x-arms[1])).toBeLessThan(0)
  b.update(1,Math.PI/2,1,null,frame);expect(Math.abs(b.body.rotation.z)).toBeGreaterThan(.04)
  const feet=b.feet.map(f=>f.getWorldPosition(new T.Vector3()))
  b.update(1,Math.PI/2,1,0,{...frame,fire:1});expect(Math.abs(b.body.rotation.z)).toBeGreaterThan(.02);expect(Math.abs(b.body.rotation.z)).toBeLessThan(.035)
  b.feet.forEach((f,i)=>expect(f.getWorldPosition(new T.Vector3()).distanceTo(feet[i])).toBeLessThan(1e-6))
  b.update(1,0,0,null,frame);expect(b.body.rotation.toArray()).toEqual(idle);expect(b.arms.map(a=>a.rotation.x)).toEqual(idleArms)
 });
 it('moves alternating feet and preserves the approved stationary pose; both live muzzles follow the held guns',()=>{
  const b=createBastion(false);b.root.updateMatrixWorld(true);const initial=b.feet.map(x=>x.getWorldPosition(new T.Vector3()));
  b.update(1,0,1,.7);b.root.updateMatrixWorld(true);const first=b.feet.map(x=>x.getWorldPosition(new T.Vector3()));
  b.update(1,Math.PI,1,-.7);b.root.updateMatrixWorld(true);const second=b.feet.map(x=>x.getWorldPosition(new T.Vector3()));
  expect(first[0].distanceTo(second[0])).toBeGreaterThan(.2);expect(first[1].distanceTo(second[1])).toBeGreaterThan(.2);
  for(const form of [0,.4,1]){b.update(form,1,.6,.4);b.root.updateMatrixWorld(true);b.muzzles.forEach((m,i)=>{expect(m.parent).toBe(b.root.getObjectByName('gatling'+(i===0?-1:1)));expect(m.getWorldPosition(new T.Vector3()).toArray().every(Number.isFinite)).toBe(true)});expect(b.muzzles[0].getWorldPosition(new T.Vector3()).distanceTo(b.muzzles[1].getWorldPosition(new T.Vector3()))).toBeGreaterThan(.1)}
  b.update(1);b.root.updateMatrixWorld(true);b.feet.forEach((x,i)=>expect(x.getWorldPosition(new T.Vector3()).distanceTo(initial[i])).toBeLessThan(.00001));
 });
 it('keeps the same moving assemblies through conversion, with two closed grips and no blade',()=>{
  const b=createBastion()
  const modules=['cockpit','wing-1','wing1','quad-1','quad1','nacelle-1','nacelle1','gatling-1','gatling1','pauldron-1','pauldron1']
    .map(name=>b.root.getObjectByName(name)!)
  b.hands.forEach((hand,i)=>expect(modules[i+7].parent===hand).toBe(true))
  const record=(f:number)=>{
   b.update(f)
   b.root.updateMatrixWorld(true)
   return modules.map(m=>m.matrixWorld.toArray())
  }
  const forward=Array.from({length:101},(_,i)=>record(i/100))
  for(let i=100;i>=0;i--){
   const pose=record(i/100)
   expect(pose).toEqual(forward[i])
   for(const [j,m] of modules.entries()){
    expect(m.visible).toBe(true)
    expect(pose[j].every(Number.isFinite)).toBe(true)
    if(i>0){
     const a=forward[i-1][j]
     expect(Math.hypot(...pose[j].slice(12,15).map((v,k)=>v-a[12+k]))).toBeLessThan(.32)
    }
   }
  }
  b.root.traverse(o=>expect(o.name).not.toMatch(/blade|saber/i))
 })
 it('keeps both wing loads mirrored outboard in flight and on the folding panels',()=>{
  const rig=createBastion()
  const bounds=(name:string)=>new T.Box3().setFromObject(rig.root.getObjectByName(name)!,true)
  for(const f of [0,.12,.24,.4,.52]){
   rig.update(f)
   rig.root.updateMatrixWorld(true)
   const left=bounds('rockets-1'),right=bounds('rockets1')
   expect(left.max.x).toBeCloseTo(-right.min.x,4)
   expect(left.min.x).toBeCloseTo(-right.max.x,4)
   expect(left.min.y).toBeCloseTo(right.min.y,4)
   expect(left.max.z).toBeCloseTo(right.max.z,4)
   if(!f){
    expect(right.min.x).toBeGreaterThan(bounds('gatling1').max.x)
    expect(right.max.x).toBeLessThan(bounds('wing1').max.x)
   }
  }
 })
 it('plants both feet, keeps paired sockets local and limits rigid batches at both detail levels',()=>{
  for(const near of [true,false]){
   const b=createBastion(near)
   b.update(1)
   for(const foot of b.feet)expect(new T.Box3().setFromObject(foot,true).min.y).toBeCloseTo(0,4)
   const frame=new T.Group()
   frame.add(b.root)
   b.update(.47)
   const pos=b.nose.position.clone()
   frame.position.set(21,3,-12);frame.rotation.y=.63
   b.update(.47)
   expect(pos.distanceTo(b.nose.position)).toBeLessThan(.00001)
   for(const f of [0,.5,.58,.78,1]){
    b.update(f)
    let draws=0,tri=0
    b.root.traverseVisible(o=>{
     if(o instanceof T.Mesh){
      draws++
      tri+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3
     }
    })
    expect(draws).toBeLessThan(100)
    expect(tri).toBeLessThan(26000)
   }
  }
 })
})

it('braces on planted soles for full salvo without changing approved idle pose',()=>{
 const b=createBastion(false),frame={fire:1,spin:1,recoil:0,speed:0,now:1000};
 b.update(1,0,0,0,frame);const height=b.pelvis.position.y;
 b.update(1,0,0,0,{...frame,brace:1,salvo:1});expect(b.pelvis.position.y).toBeLessThan(height-.1);
 for(const foot of b.feet)expect(Math.abs(new T.Box3().setFromObject(foot,true).min.y)).toBeLessThan(.012);
 b.update(1,0,0,0,frame);expect(b.pelvis.position.y).toBeCloseTo(height);
});

it('keeps aim-walk support soles planted across eight travel directions at half speed',()=>{
 const b=createBastion(false),stride=.5,phase=Math.PI*.35,dist=.08;
 for(let d=0;d<8;d++){
  const direction={x:Math.sin(d*Math.PI/4),z:Math.cos(d*Math.PI/4)},frame={aimMove:direction,fire:1,spin:1,recoil:0,speed:4,now:1000};
  for(let k=0;k<32;k++){
   const p=k*Math.PI/16;b.root.position.set(0,0,0);b.update(1,p,stride,0,frame);
   const soles=b.feet.map(f=>new T.Box3().setFromObject(f,true).min.y);
   expect(Math.min(...soles)).toBeGreaterThan(-.012);
   for(let i=0;i<2;i++)if(bastionAimFoot(p,stride,i===0?-1:1,direction).contact)expect(Math.abs(soles[i])).toBeLessThan(.012);
  }
  b.root.position.set(0,0,0);b.update(1,phase,stride,0,frame);const start=b.feet[0].getWorldPosition(new T.Vector3());
  b.root.position.set(direction.x*dist,0,direction.z*dist);b.update(1,advanceBastionWalk(phase,dist,stride),stride,0,frame);
  const end=b.feet[0].getWorldPosition(new T.Vector3());expect(Math.hypot(start.x-end.x,start.z-end.z)).toBeLessThan(.012);
 }
});
