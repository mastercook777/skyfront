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

it.each([true,false])('keeps bilateral gold chest louvers visible from an elevated view (near=%s)',near=>{
 const m=refine(createMech(),near);m.root.updateMatrixWorld(true);
 const gold=new T.Color(0xf5ab40);
 for(const side of [-1,1]){
  let visible=0;
  for(const y of [.86,.934,1.008]){
   const x=(.246+.475+(y-.86)*.36)/2,cy=y+.054;
   const point=m.body.localToWorld(new T.Vector3(side*x,cy,.663-.34*x-.06*cy));
   const direction=new T.Vector3(0,1,1).normalize().applyQuaternion(m.body.getWorldQuaternion(new T.Quaternion()));
   const ray=new T.Raycaster(point.clone().addScaledVector(direction,2),direction.clone().negate());
   const first=ray.intersectObject(m.body,false); // children are batched armor meshes, not the limbs
   const hit=first[0]??ray.intersectObjects(m.body.children.filter(n=>n instanceof T.Mesh),false)[0];
   if(!hit||!(hit.object instanceof T.Mesh)||!hit.face)continue;
   const c=hit.object.geometry.getAttribute('color');if(!c)continue;
   const col=new T.Color().fromBufferAttribute(c,hit.face.a);
   if(Math.abs(col.r-gold.r)<.05&&Math.abs(col.g-gold.g)<.05&&Math.abs(col.b-gold.b)<.05)visible++;
  }
  expect(visible).toBeGreaterThanOrEqual(2);
 }
});

it.each([true,false])('keeps the candidate gun and forearm on the close firing line (near=%s)',near=>{
 const m=refine(createMech(),near);
 for(const yaw of [-.5,0,.5])for(const distance of [4.1,5.3]){
  const target=new T.Vector3(Math.sin(yaw)*distance,1,Math.cos(yaw)*distance);
  for(let i=0;i<24;i++)poseStudy(m,0,0,1,yaw,-1,8,0,false);
  aimRifle(m,target);
  const axis=new T.Vector3(0,-1,0).applyQuaternion(m.gun.getWorldQuaternion(new T.Quaternion()));
  const forearm=new T.Vector3(0,-1,0).applyQuaternion(m.elbows[1].getWorldQuaternion(new T.Quaternion()));
  const delta=target.clone().sub(rifleMuzzle(m));
  expect(axis.dot(forearm)).toBeGreaterThan(.97);
  expect(delta.dot(axis)).toBeGreaterThan(0);
  expect(delta.clone().cross(axis).length()).toBeLessThan(.06);
 }
});
