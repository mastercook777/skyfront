import type {HeldWeapon} from '../equipment'
import {syncWeapons} from '../mech'
import {T,Skin,cobalt,gold,shadow,outboard,type Rig,navy,white,scarlet,ice,snow,sides,stroke,paint} from './surface'

export type DisplayKit=HeldWeapon|'empty'

// Lab-only livery for the two existing Astra props. The flight mesh and
// its materials are shared elsewhere, so leave those resources untouched.
export function dressKit(m:Rig){
 for(const s of sides){
  const panel=outboard(m.gun,s)
  panel.plate([[-.347,-.69],[-.386,-.57],[-.352,-.422],[-.203,-.465],[-.163,-.604],[-.206,-.714]],.268,.082,navy,0,.024,false,white)
  for(let i=0;i<3;i++){
   const y=-.516-i*.052
   stroke(panel,[-.339,y+.029],[-.248,y],.017,.272,i===0?ice:snow,0,.024)
  }
  paint(panel,[[-.346,-.635],[-.209,-.68],[-.192,-.637],[-.352,-.591]],.273,scarlet,0,.024)
  panel.bake()
 }
 // The light has a long, almost parallel core with a rounded taper.
 // All layers live under the existing light node and turn with the prop.
 m.beam.clear()
 // Fade inward from a thin white-hot edge on the actual sampled sweep.
 // Use a single lookup on the existing strip, with no extra draw calls.
 const {ribbon,tint}=m.bladeTrail
 const along=new Float32Array(ribbon.geometry.attributes.position.count*2)
 for(let i=0;i<along.length/2;i++)along[2*i]=[0,1,1,0,1,0][i%6]
 ribbon.geometry.setAttribute('uv',new T.BufferAttribute(along,2))
 const pixels=new Uint8Array(64*4)
 for(let i=0;i<64;i++){
  const u=i/63,hot=T.MathUtils.smoothstep(u,.885,.986)
  pixels.set([22+233*hot,175+80*hot,255,255*T.MathUtils.smoothstep(u,.06,.92)],4*i)
 }
 const gradient=new T.DataTexture(pixels,64,1)
 gradient.magFilter=gradient.minFilter=T.LinearFilter
 gradient.needsUpdate=true
 ribbon.material.map=gradient
 tint.setHex(0xdefaff)
 for(const [radius,color,opacity] of [[.052,0xeaffff,1],[.079,0x00baff,.91],[.105,0x14eeff,.43],[.151,0x27eaff,.126]]){
  const path=[[-2.68,0],[-2.652,.37],[-2.58,.64],[-2.3,.79],[-.57,1],[-.37,1.12],[-.33,.82],[-.326,0]]
  const geo=new T.LatheGeometry(path.map(([y,r])=>new T.Vector2(radius*r,y)),16)
  const material=new T.MeshBasicMaterial({color,opacity,transparent:opacity<1,depthWrite:opacity===1,side:opacity===1?T.FrontSide:T.BackSide})
  m.beam.add(new T.Mesh(geo,material))
 }
 const trim=new Skin(m.blade)
 trim.loft([[-.364,.09,.09,0],[-.33,.132,.132,0],[-.275,.173,.173,0],[-.23,.175,.175,0],[-.184,.149,.149,0]],
  (b,j)=>b===0?gold:b===2?cobalt:j===2||j===6?navy:white,shadow,ice)
 trim.loft([[.103,.121,.121,0],[.208,.117,.117,0],[.305,.095,.095,0],[.324,.083,.083,0]],
  b=>b===1?white:navy,shadow)
 trim.bake()
}

// A still exhibition pose only. Build the wrist frame from the forearm
// and the light's direction so the palm and the existing grip move as one.
export function poseSaber(m:Rig,form:number){
 const blend=T.MathUtils.smoothstep(form,.76,.985)
 if(!blend)return
 const turn=(o:T.Object3D,x:number,y:number,z:number)=>{
  o.quaternion.slerp(new T.Quaternion().setFromEuler(new T.Euler(x,y,z)),blend)
 }
 turn(m.body,-.049,-.193,-.047)
 turn(m.head,.102,.214,.027)
 turn(m.arms[0],.03,-.11,-.355)
 turn(m.elbows[0],-.542,0,.218)
 turn(m.arms[1],.115,.23,.406)
 turn(m.elbows[1],-1.159,.168,-.151)
 const wrist=m.hands[1]
 const parent=wrist.parent!.getWorldQuaternion(new T.Quaternion())
 const y=new T.Vector3(-.457,-.825,-.35).normalize().applyQuaternion(m.root.getWorldQuaternion(new T.Quaternion()))
 const forward=new T.Vector3(0,-1,0).applyQuaternion(parent)
 const x=new T.Vector3().crossVectors(y,forward).normalize()
 const z=new T.Vector3().crossVectors(x,y)
 const target=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z))
 wrist.quaternion.slerp(target.premultiply(parent.invert()),blend)
 syncWeapons(m)
}
