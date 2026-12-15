import {describe,it,expect} from 'vitest'
import * as T from 'three'
import {createBastion} from './rig'

describe('VF-02 lab rig',()=>{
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
