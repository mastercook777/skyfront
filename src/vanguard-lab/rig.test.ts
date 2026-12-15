import {expect,it} from 'vitest'
import * as T from 'three'
import {createStudy} from './rig'

function poseOf(plane:T.Group){
 const transforms:number[]=[]
 plane.traverse(node=>transforms.push(...node.matrixWorld.elements))
 return transforms
}

it('keeps the production airframe and conversion sequence in both directions',()=>{
 const study=createStudy(),original=createStudy(true)
 expect(study.mech.root.userData.vanguardModel).toBe('vf01-r43')
 expect(original.mech.root.userData.vanguardModel).toBe('astra-07')
 const sequence=({bridge}:typeof study)=>bridge.parts.map(({name,start,end,mode,swap})=>[name,start,end,mode,swap])
 expect(sequence(study)).toEqual(sequence(original))
 for(const f of [1,.91,.72,.5,.25,0,.25,.5,.72,.91,1]){
  study.update(f);original.update(f)
  expect(poseOf(study.plane)).toEqual(poseOf(original.plane))
  expect(study.plane.visible).toBe(original.plane.visible)
  expect(study.bridge.root.visible).toBe(original.bridge.root.visible)
  expect(study.mech.root.visible).toBe(original.mech.root.visible)
  study.root.traverseVisible(node=>{
   if(!node.matrixWorld.elements.every(Number.isFinite))throw Error('Invalid part '+node.name)
  })
 }
})

it('plants the inspection pose, retains helmet depth and restores both grips',()=>{
 const rig=createStudy(),m=rig.mech
 const bounds=new T.Box3().setFromObject(m.head,true)
 const size=bounds.getSize(new T.Vector3())
 expect(size.z).toBeGreaterThan(.84)
 expect(size.x).toBeGreaterThan(.79)
 expect(size.y).toBeGreaterThan(.87)
 for(const foot of m.feet)expect(new T.Box3().setFromObject(foot,true).min.y).toBeCloseTo(0,3)
 for(const equipped of [true,false,true]){
  rig.update(1,equipped?'rifle':'empty')
  expect(m.hands[1].getObjectByName('pod-hand')!.visible).toBe(equipped)
  expect(m.gun.visible).toBe(equipped)
  expect(m.blade.visible).toBe(equipped)
  for(const mnt of m.missileRacks)expect(mnt.getObjectByName('astra-shoulder-grille')).toBeDefined()
 }
})

it('restores both props and the correct hand after scrubbing or switching kits',()=>{
 const {update,mech:m,plane}=createStudy()
 const originalAirframe=createStudy(true)
 const hand=m.hands[1]
 const position=(obj:T.Object3D)=>obj.getWorldPosition(new T.Vector3())
 for(const kit of ['saber','rifle','empty','saber'] as const){
  for(const f of [1,.94,.79,0,.51,.97,1]){
   update(f,kit)
   originalAirframe.update(f)
   expect(poseOf(plane)).toEqual(poseOf(originalAirframe.plane))
   expect(m.beam.visible).toBe(kit==='saber'&&f===1)
   if(f!==1)continue
   expect(hand.getObjectByName('blade-hand')!.visible).toBe(kit==='saber')
   expect(hand.getObjectByName('pod-hand')!.visible).toBe(kit==='rifle')
   if(kit==='empty')continue
   expect(position(m.blade).distanceTo(position(kit==='saber'?m.saberHand:m.saberRack))).toBeLessThan(1e-5)
   expect(position(m.gun).distanceTo(position(kit==='rifle'?m.rifleHand:m.rifleRack))).toBeLessThan(1e-5)
   if(kit==='saber'){
    const beam=new T.Box3().setFromObject(m.beam,true)
    expect(beam.min.x).toBeGreaterThan(position(m.head).x+.45)
    expect(beam.max.y-position(m.blade).y).toBeGreaterThan(1.9)
   }
  }
 }
})

it('keeps both calf shells finite and leaves room for the ankle above the foot',()=>{
 const {mech:m}=createStudy()
 for(const knee of m.knees){
  const shell=knee.getObjectByName('r43-calf-shell') as T.Mesh
  const {normal}=shell.geometry.attributes
  expect(normal.array.every(Number.isFinite)).toBe(true)
  shell.geometry.computeBoundingBox()
  const rim=shell.geometry.boundingBox!
  expect(rim.min.y).toBeGreaterThan(-1.65)
  expect(rim.max.y).toBeCloseTo(-.29)
 }
})
