import {describe,expect,it} from 'vitest'
import * as T from 'three'
import {createMech,poseMech,aimRifle,rifleMuzzle} from '../mech'
import {createAircraft,poseAircraft} from '../vehicle'
import {TransformationRig} from '../transformation'
import {refine} from './refine'
import {poseStudy,balance,idlePulse,shin,thigh} from './balance'
const at=(o:T.Object3D)=>o.getWorldPosition(new T.Vector3())
const sameFrame=(a:T.Object3D,b:T.Object3D)=>{
 expect(at(a).distanceTo(at(b))).toBeLessThan(1e-6)
 expect(a.getWorldQuaternion(new T.Quaternion()).angleTo(b.getWorldQuaternion(new T.Quaternion()))).toBeLessThan(1e-6)
}
describe.each([true,false])('Astra 06 close=%s',near=>{
 it('keeps original mounts and animation transforms across gait, fire, stow and slash',()=>{
  const base=createMech(),b=refine(createMech(),near)
  for(const [speed,aim,slash] of [[0,null,-1],[4,null,-1],[8,.4,-1],[0,.12,-1],[5,null,.32],[0,null,.69]] as const){
   for(const m of [base,b]){
    const animate=m===b?poseStudy:poseMech
    animate(m,1.9,speed,1,aim,slash,8,.24,true,1/60,undefined,aim===null?null:'heavyAutocannon')
    if(aim!==null)aimRifle(m,new T.Vector3(3,2,8))
   }
   for(const k of ['gun','blade','rifleHand','saberHand','rifleRack','saberRack','muzzle','extraMuzzle'] as const)sameFrame(base[k],b[k])
   for(const k of ['feet','missileMounts'] as const)base[k].forEach((n,i)=>sameFrame(n,b[k][i]))
   for(const [i,wing] of b.wings.entries()){
    expect(wing.quaternion.angleTo(base.wings[i].quaternion)).toBeLessThan(1e-6)
    expect(wing.position.z).toBeCloseTo(-.978)
   }
   for(const k of ['mainEngines','thighMounts'] as const)base[k].forEach((n,i)=>{
    expect(n.position.equals(b[k][i].position)).toBe(true)
    expect(n.quaternion.equals(b[k][i].quaternion)).toBe(true)
   })
   expect(b.hands[1].getObjectByName('blade-hand')!.visible).toBe(slash>=0)
   expect(b.hands[1].getObjectByName('pod-hand')!.visible).toBe(slash<0)
   expect(rifleMuzzle(b).distanceTo(rifleMuzzle(base))).toBeLessThan(1e-6)
  }
 })
 it('plants both soles and follows grip and rack in the optional display stance',()=>{
  const m=refine(createMech(),near)
  m.root.rotation.y=.65
  poseStudy(m,0,0,1,null);balance(m);idlePulse(m,.8)
  for(const [i,foot] of m.feet.entries()){
   expect(m.knees[i].position.y).toBe(-thigh)
   expect(foot.position.y).toBe(-shin)
   expect(m.knees[i].rotation.x).toBeGreaterThan(.08)
   const axis=new T.Vector3(1,0,0).applyQuaternion(m.knees[i].getWorldQuaternion(new T.Quaternion()))
   expect(Math.abs(foot.getWorldDirection(new T.Vector3()).dot(axis))).toBeLessThan(1e-6)
   expect(new T.Box3().setFromObject(foot,true).min.y).toBeCloseTo(0,5)
   expect(new T.Vector3(0,1,0).applyQuaternion(foot.getWorldQuaternion(new T.Quaternion())).y).toBeCloseTo(1,6)
  }
  sameFrame(m.gun,m.rifleHand);sameFrame(m.blade,m.saberRack)
  poseStudy(m,0,0,1,null)
  const a=createMech();a.root.rotation.y=.65;poseMech(a,0,0,1,null)
  sameFrame(m.gun,a.gun);sameFrame(m.feet[0],a.feet[0])
 })
 it('copies the actual replacement skin through a reversible transformation',()=>{
  const parent=new T.Group(),plane=createAircraft(),m=refine(createMech(),near)
  parent.add(m.root,plane)
  const rig=new TransformationRig(plane,m,parent)
  const surface=m.knees[0].getObjectByName('astra-ceramic') as T.Mesh
  expect((rig.root.getObjectByName('leg-0-mech')!.children.find(n=>n instanceof T.Group)!.getObjectByName('astra-ceramic') as T.Mesh).geometry).toBe(surface.geometry)
  for(const f of [0,.18,.54,.8,1,.88,.42,.08,0,1]){
   poseAircraft(plane,f,0,0);poseStudy(m,0,0,f,null);rig.update(f);parent.updateMatrixWorld(true)
   expect(m.root.visible).toBe(f===1)
   expect(rig.root.visible).toBe(f>0&&f<1)
   expect(rig.parts.every(p=>[p.left,p.right].every(s=>!s||s.root.matrixWorld.elements.every(Number.isFinite)))).toBe(true)
  }
  let triangles=0,meshes=0
  parent.traverseVisible(n=>{
   if(!(n instanceof T.Mesh))return
   triangles+=(n.geometry.index?.count??n.geometry.attributes.position.count)/3
   meshes++
   if(n.name.startsWith('astra-'))expect(n.geometry.attributes.position.array.every(Number.isFinite)).toBe(true)
  })
  expect(triangles).toBeLessThan(near?15000:9400)
  expect(meshes).toBeLessThan(145)
 })
})
