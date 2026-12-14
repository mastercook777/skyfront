import * as T from 'three'
import {expect,it} from 'vitest'
import {createAircraft,poseAircraft} from '../vehicle'
import {TransformationRig} from '../transformation'
import {createMech} from '../mech'
import {balance,poseStudy,idlePulse} from './balance'
import {refine} from './refine'
import {GroundMotion} from './ground-motion'

// Test visible triangles in the original hierarchy before transformation blending.
function faces(node:T.Object3D){
 const faces:T.Triangle[]=[]
 node.traverseVisible(mesh=>{
  if(!(mesh instanceof T.Mesh))return
  const g=mesh.geometry
  const pt=(i:number)=>new T.Vector3().fromBufferAttribute(g.attributes.position,g.index?g.index.getX(i):i).applyMatrix4(mesh.matrixWorld)
  const count=g.index?.count??g.attributes.position.count
  for(let i=0;i<count;i+=3)faces.push(new T.Triangle(pt(i),pt(i+1),pt(i+2)))
 })
 return faces.map(tri=>({tri,box:new T.Box3().setFromPoints([tri.a,tri.b,tri.c])}))
}
const ray=new T.Ray(),hit=new T.Vector3()
function crosses(a:T.Vector3,b:T.Vector3,t:T.Triangle){
 ray.origin.copy(a)
 ray.direction.subVectors(b,a).normalize()
 return !!ray.intersectTriangle(t.a,t.b,t.c,false,hit)&&a.distanceToSquared(hit)<=a.distanceToSquared(b)
}
function edges(t:T.Triangle,u:T.Triangle){
 return crosses(t.a,t.b,u)||crosses(t.b,t.c,u)||crosses(t.c,t.a,u)
}
function overlap(a:T.Object3D,b:T.Object3D){
 const box=new T.Box3().setFromObject(b,true)
 const left=faces(a).filter(f=>box.intersectsBox(f.box))
 if(!left.length)return false
 const right=faces(b)
 return left.some(f=>right.some(g=>f.box.intersectsBox(g.box)&&(edges(f.tri,g.tri)||edges(g.tri,f.tri))))
}

it.each([true,false])('keeps moving arms clear of wings and lower legs clear of each other (near %s)',near=>{
 const m=refine(createMech(),near),failures:string[]=[]
 for(const action of ['ready','walk','run','aim','slash','fold']){
  for(let n=0;n<(action==='ready'?1:48);n++){
   const t=n/48
   m.equipment.reset()
   m.aimBlend=action==='aim'?1:0
   poseStudy(m,t*2*Math.PI,action==='walk'?2.7:action==='run'?8:0,action==='fold'?t:1,action==='aim'?.18:null,action==='slash'?t:-1)
   if(action==='ready')balance(m)
   m.root.updateMatrixWorld(true)
   if(overlap(m.knees[0],m.knees[1]))failures.push(action+' '+n+' lower legs')
   for(const i of [0,1])if(m.arms.some(arm=>overlap(m.wings[i],arm)))failures.push(action+' '+n+' arm '+i)
  }
 }
 expect(failures).toEqual([])
})

it('separates the moving wing and arm shells during the late handoff',()=>{
 const parent=new T.Group(),plane=createAircraft(),m=refine(createMech())
 parent.add(m.root,plane)
 const rig=new TransformationRig(plane,m,parent)
 const contacts:string[]=[]
 for(let n=70;n<=98;n++){
  const f=n/100
  poseAircraft(plane,f,0,0);poseStudy(m,0,0,f,null)
  rig.update(f);parent.updateMatrixWorld(true)
  for(const i of [0,1]){
   const w=rig.root.getObjectByName('wing-'+i+'-mech')!,arm=rig.root.getObjectByName('arm-'+i+'-mech')!
   if(w.visible&&arm.visible&&overlap(w,arm))contacts.push(n+' '+i)
  }
 }
 expect(contacts).toEqual([])
})
it.each([true,false])('keeps equipment and fists clear of thighs and knees in the Ka stance (near %s)',near=>{
 const m=refine(createMech(),near)
 const contacts:string[]=[]
 for(let n=0;n<=24;n++){
  poseStudy(m,0,0,1,null)
  balance(m);idlePulse(m,n/3)
  m.root.updateMatrixWorld(true)
  for(const [name,part] of [['pod',m.gun],['fist',m.hands[0]],['grip',m.hands[1]]] as const){
   if(m.legs.some(leg=>overlap(part,leg)))contacts.push(name+' '+n)
  }
 }
 expect(contacts).toEqual([])
})


it('samples M1/M2 limb and folded wing clearance on the combat rig',()=>{
 const rig=refine(createMech(),false),motion=new GroundMotion()
 const hits:Record<string,number[]>={}
 for(const speed of [0,3,8]){
  for(let i=-24;i<40;i++){
   motion.pose(rig,i/40*Math.PI*2,speed,1,null)
   if(i<0)continue
   rig.root.updateMatrixWorld(true)
   const check=(name:string,a:T.Object3D,b:T.Object3D)=>{
    if(overlap(a,b))(hits[speed+' '+name]??=[]).push(i)
   }
   check('calves',rig.knees[0],rig.knees[1])
   for(const j of [0,1]){
    check('wing'+j,rig.wings[j],rig.arms[j])
    check('hand'+j,rig.hands[j],rig.legs[j])
    check('pod'+j,rig.gun,rig.legs[j])
   }
  }
 }
 expect(hits).toEqual({})
},15000)
