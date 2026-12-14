import * as T from 'three'
import {it,expect} from 'vitest'
import {createMech} from '../mech'
import {refine} from './refine'
import {channels,defaultRunKeys,sampleRun,poseRunKey,type RunPreset} from './run-keys'
it('stores eight independently editable exact poses and loops continuously',()=>{
 const keys=defaultRunKeys()
 expect(keys.length).toBe(8)
 for(let i=0;i<8;i++)expect(sampleRun(keys,i/8)).toEqual(keys[i])
 expect(sampleRun(keys,1)).toEqual(keys[0])
 const original=keys[1].chestPitch
 keys[0].chestPitch=30
 expect(keys[1].chestPitch).toBe(original)
 expect(sampleRun(keys,0).chestPitch).toBe(30)
 for(let i=0;i<128;i++)for(const [name,,min,max] of channels){
  const value=sampleRun(keys,i/128)[name]
  expect(value).toBeGreaterThanOrEqual(min)
  expect(value).toBeLessThanOrEqual(max)
 }
})
it('authored full-body pose retains grip, ground envelope, true flight keys and no exhaust',()=>{
 const m=refine(createMech(),false),keys=defaultRunKeys(),box=new T.Box3(),v=new T.Vector3()
 const pitches:number[]=[]
 for(let i=0;i<32;i++){
  const phase=i/32,k=sampleRun(keys,phase)
  poseRunKey(m,k,phase)
  const low=Math.min(...m.feet.map(f=>box.setFromObject(f,true).min.y))
  expect(low).toBeCloseTo(k.air,5)
  expect(m.gun.getWorldPosition(v).distanceTo(m.rifleHand.getWorldPosition(new T.Vector3()))).toBeLessThan(1e-5)
  expect([...m.runJets,...m.legJets].every(j=>!j.visible)).toBe(true)
  pitches.push(m.body.rotation.x+m.pelvis.rotation.x)
 }
 expect(Math.max(...pitches)-Math.min(...pitches)).toBeGreaterThan(.15)
 expect(keys[3].air).toBeGreaterThan(.1)
 expect(keys[7].air).toBeGreaterThan(.1)
})

it.each(['d1','d2','d3'] as RunPreset[])('%s keys are independent, bounded and preserve actual grip and flight clearance',preset=>{
 const keys=defaultRunKeys(preset),m=refine(createMech(),false),box=new T.Box3()
 expect(keys).toHaveLength(8)
 for(let i=0;i<64;i++){
  const phase=i/64,k=sampleRun(keys,phase)
  for(const [name,,min,max] of channels){
   expect(k[name]).toBeGreaterThanOrEqual(min)
   expect(k[name]).toBeLessThanOrEqual(max)
  }
  poseRunKey(m,k,phase)
  expect(Math.min(...m.feet.map(f=>box.setFromObject(f,true).min.y))).toBeCloseTo(k.air,5)
  expect(m.gun.getWorldPosition(new T.Vector3()).distanceTo(m.rifleHand.getWorldPosition(new T.Vector3()))).toBeLessThan(1e-5)
 }
 const before=defaultRunKeys(preset)[0].chestPitch
 keys[0].chestPitch=0
 expect(defaultRunKeys(preset)[0].chestPitch).toBe(before)
})
it('preserves D1 and differentiates authored D2 and D3 poses, not only playback speed',()=>{
 const d1=defaultRunKeys(),d2=defaultRunKeys('d2'),d3=defaultRunKeys('d3')
 expect(d1).toEqual(defaultRunKeys('d1'))
 expect(d2[0].chestPitch).toBeGreaterThan(d3[0].chestPitch)
 expect(d2[1].rKnee).toBeGreaterThan(d3[1].rKnee)
 expect(d3[1].lKnee).toBeGreaterThan(d2[1].lKnee)
 expect(d2[3].air).toBeGreaterThan(d3[3].air)
 for(let i=0;i<8;i++){expect(d1[i]).not.toEqual(d2[i]);expect(d2[i]).not.toEqual(d3[i])}
})
