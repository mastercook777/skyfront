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
  rig.update(1,equipped)
  expect(m.hands[1].getObjectByName('pod-hand')!.visible).toBe(equipped)
  expect(m.gun.visible).toBe(equipped)
  expect(m.blade.visible).toBe(equipped)
  for(const mnt of m.missileRacks)expect(mnt.getObjectByName('astra-shoulder-grille')).toBeDefined()
 }
})
