import * as T from 'three'
import type {Rig} from './armor'

const {smoothstep:smooth,clamp}=T.MathUtils
const tau=Math.PI*2
const tread=new T.Vector3(0,-.22,.20)
const maxCorrection=1.4
type Plant={active:boolean;anchor:T.Vector3;release:T.Vector3}
const makePlant=():Plant=>({active:false,anchor:new T.Vector3(),release:new T.Vector3()})

// A narrow presentation-only layer on the final, redistributed D4 rig.
// Preserve the FK master and the swinging leg. Lock a reference point on
// the supporting sole in world space, retaining authored ankle orientation.
// Release the last correction progressively into the next swing.
export class RunContact{
 private feet=[makePlant(),makePlant()]
 private previous=-1
 private root=new T.Vector3()
 private box=new T.Box3()
 reset(){this.previous=-1;for(const f of this.feet){f.active=false;f.release.set(0,0,0)}}
 apply(m:Rig,phase:number,blend:number,dt:number){
  if(blend<.55){this.reset();return}
  const p=((phase/tau)%1+1)%1,root=m.root.getWorldPosition(new T.Vector3())
  if(this.previous>=0&&(((p-this.previous+1)%1)>.18||root.distanceTo(this.root)>2.0))this.reset()
  this.previous=p;this.root.copy(root)
  const strength=smooth(blend,.55,.92)
  m.root.updateMatrixWorld(true)
  for(let i=0;i<2;i++){
   const u=(p+i*.5)%1,f=this.feet[i],foot=m.feet[i]
   // D4 has contact, compression and push keys at 0, .125, .25.
   // The .375 key is explicitly airborne; don't use M2 support timing.
   const contact=u<=.25
   const current=foot.localToWorld(tread.clone())
   let delta=new T.Vector3()
   if(contact){
    if(!f.active){f.anchor.copy(current);f.active=true;f.release.set(0,0,0)}
    delta.copy(f.anchor).sub(current);delta.y=0
    const len=delta.length()
    if(len>maxCorrection)delta.multiplyScalar(maxCorrection/len)
    // Correct supporting ankle height against actual model treads, not
    // the analytical M2 footprint. Leave the other leg and torso untouched.
    const low=this.box.setFromObject(foot,true).min.y
    delta.y=clamp(root.y-low,-.40,.20)
    f.release.copy(delta)
   }else{
    f.active=false
    if(u<.36){delta.copy(f.release).multiplyScalar(1-smooth(u,.25,.36));delta.y=0}
    else f.release.set(0,0,0)
   }
   delta.multiplyScalar(strength)
   if(delta.lengthSq()>1e-9)this.solve(m,i,delta)
  }
  // A reach-limited correction must never push a tread through the floor.
  const low=Math.min(this.box.setFromObject(m.feet[0],true).min.y,this.box.setFromObject(m.feet[1],true).min.y)
  if(low<root.y-.001){
   const dy=root.y-low;m.pelvis.position.y+=dy;m.gun.position.y+=dy;m.blade.position.y+=dy
   m.root.updateMatrixWorld(true)
  }
 }
 private solve(m:Rig,i:number,delta:T.Vector3){
  const hip=m.legs[i],knee=m.knees[i],foot=m.feet[i]
  const h=hip.getWorldPosition(new T.Vector3()),k=knee.getWorldPosition(new T.Vector3()),f=foot.getWorldPosition(new T.Vector3())
  const footQ=foot.getWorldQuaternion(new T.Quaternion())
  const l1=h.distanceTo(k),l2=k.distanceTo(f)
  const d=f.clone().add(delta).sub(h),length=d.length()
  if(length<1e-5)return
  d.divideScalar(length)
  const r=clamp(length,Math.abs(l1-l2)+.002,l1+l2-.002)
  const pole=k.clone().sub(h);pole.addScaledVector(d,-pole.dot(d))
  if(pole.lengthSq()<1e-8){pole.set(0,0,1).applyQuaternion(m.root.getWorldQuaternion(new T.Quaternion()));pole.addScaledVector(d,-pole.dot(d))}
  if(pole.lengthSq()<1e-8)return
  pole.normalize()
  const along=(l1*l1+r*r-l2*l2)/(2*r)
  const wantedK=h.clone().addScaledVector(d,along).addScaledVector(pole,Math.sqrt(Math.max(0,l1*l1-along*along)))
  const wantedF=h.clone().addScaledVector(d,r)
  const rotate=(o:T.Object3D,from:T.Vector3,to:T.Vector3)=>{
   const q=new T.Quaternion().setFromUnitVectors(from.normalize(),to.normalize()).multiply(o.getWorldQuaternion(new T.Quaternion()))
   o.quaternion.copy(o.parent!.getWorldQuaternion(new T.Quaternion()).invert().multiply(q));o.updateWorldMatrix(false,true)
  }
  rotate(hip,k.clone().sub(h),wantedK.clone().sub(h))
  const nowK=knee.getWorldPosition(new T.Vector3())
  rotate(knee,foot.getWorldPosition(new T.Vector3()).sub(nowK),wantedF.sub(nowK))
  foot.quaternion.copy(foot.parent!.getWorldQuaternion(new T.Quaternion()).invert().multiply(footQ))
  foot.updateWorldMatrix(false,true)
 }
}
