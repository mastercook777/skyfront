import * as T from 'three'
import {noseFold} from '../transform-timing'
import {ANKLE_HEIGHT} from '../gait'
import {bastionMelee} from '../melee'
import {glowTrail} from '../astra/flight-07'
import {shin,thigh} from '../astra/balance'
import {pivot, type Point, Skin,hull,steel,gunmetal,ink} from './skin'
import {torso,limb} from './armor'
import {deck,cockpit,nacelle,wing} from './flight'
import {gatling,rack,rockets} from './equipment'

const {smoothstep,lerp,clamp}=T.MathUtils
const half=Math.PI/2
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)

// VF-02 only: a heavy, continuous walk. At 8 m/s one full left/right
// cycle takes .70s. Both feet share the ground during weight transfer.
const tau=Math.PI*2, support=.56
export const walkCycle=(stride:number)=>5.6*Math.max(.20,clamp(stride,0,1))
export function advanceBastionWalk(phase:number,distance:number,stride:number){
 return stride<.025||distance<=0?phase:(phase+tau*distance/walkCycle(stride))%tau
}
// Key poses are expressed in ankle space, not borrowed joint angles.
// A small heel strike, flat load-bearing middle, toe-off, knee-led swing
// and forward extension. Positive pitch rolls the toe down.
const swingKeys=[
 [0,-1,0,.20],[.18,-.91,.18,.34],[.40,-.48,.39,.24],
 [.62,.18,.40,.015],[.83,.78,.19,-.12],[1,1,0,-.10]
] as const
// Monotone cubic tangents carry velocity across swing keys. Zero the slope
// only at the ends of a swing or a genuine change of direction.
function swingSlope(k:number,axis:1|2|3){
 if(!k||k===swingKeys.length-1)return 0
 const a=swingKeys[k-1],b=swingKeys[k],c=swingKeys[k+1]
 const left=(b[axis]-a[axis])/(b[0]-a[0]),right=(c[axis]-b[axis])/(c[0]-b[0])
 return left*right<=0?0:2*left*right/(left+right)
}
function swingAt(k:number,t:number,axis:1|2|3){
 const a=swingKeys[k-1],b=swingKeys[k],span=b[0]-a[0],u=(t-a[0])/span
 return lerp(a[axis],b[axis],u*u*(3-2*u))+
  span*u*(1-u)*((1-u)*swingSlope(k-1,axis)-u*swingSlope(k,axis))
}
export function bastionWalkFoot(phase:number,stride:number,side:number){
 const u=((phase/tau+(side<0?0:.5))%1+1)%1
 const contact=u<support,t=contact?u/support:(u-support)/(1-support)
 const span=walkCycle(stride)*support*.5,weight=smoothstep(stride,0,.25)
 if(contact)return {z:span*(1-2*t),lift:0,pitch:weight*(-.10*(1-smoothstep(t,0,.18))+.20*smoothstep(t,.76,1)),contact}
 let k=1
 while(k<swingKeys.length-1&&t>swingKeys[k][0])k++
 return {z:span*swingAt(k,t,1),lift:weight*swingAt(k,t,2),pitch:weight*swingAt(k,t,3),contact}
}
// The same ankle-space clock, played through the opposite contact sequence.
// Toe-first contact and heel release retain a planted support in reverse.
// Reduce swing clearance slightly for a controlled heavy retreat, rather
// than reversing the whole character or applying Vanguard's run skeleton.
export function bastionBackstepFoot(phase:number,stride:number,side:number){
 const u=((phase/tau+(side<0?0:.5))%1+1)%1
 const reversed=(support-u+1)%1
 const sample=bastionWalkFoot((reversed-(side<0?0:.5))*tau,stride,side)
 return {...sample,lift:sample.lift*.76,contact:u<support}
}
export function bastionMotionFoot(phase:number,stride:number,side:number,backstep=0){
 const a=bastionWalkFoot(phase,stride,side)
 if(backstep<=0)return a
 const b=bastionBackstepFoot(phase,stride,side),w=clamp(backstep,0,1)
 return {z:lerp(a.z,b.z,w),pitch:lerp(a.pitch,b.pitch,w),lift:lerp(a.lift,b.lift,w),contact:a.contact}
}
// Aim-walk: the body keeps facing the fire sector, but planted foot
// displacement follows the actual travel vector in chassis coordinates.
// Preserve the approved forward/reverse sequence and flatten pitch for strafing.
export function bastionAimFoot(phase:number,stride:number,side:number,direction:{x:number;z:number}){
 const mag=Math.hypot(direction.x,direction.z),x=mag>1e-6?direction.x/mag:0,z=mag>1e-6?direction.z/mag:1;
 const forward=bastionWalkFoot(phase,stride,side),longitudinal=z<0?bastionBackstepFoot(phase,stride,side):forward;
 return {x:forward.z*x,z:longitudinal.z*Math.abs(z),pitch:longitudinal.pitch*Math.abs(z),lift:lerp(forward.lift*.72,longitudinal.lift,Math.abs(z)),contact:forward.contact,lateral:Math.abs(x)}
}
// Actual VF-02 sole profile, including the extended toe (armor.ts).
// Raise the ankle as the tread rolls so its lowest point stays on the plane.
function soleHeight(pitch:number){
 const c=Math.cos(pitch),s=Math.sin(pitch)
 return Math.max(.22*c-.443*1.083*s,.22*c+.802*1.083*s,.217*c+.872*1.083*s)
}
// Reuse one soft radial falloff across both muzzle sockets. No light or bloom pass.
function glowTexture(){
 const n=48,rgba=new Uint8Array(n*n*4)
 for(let i=0;i<n*n;i++){
  const r=Math.hypot(i%n+.5-n/2,Math.floor(i/n)+.5-n/2)/(n/2)
  rgba.set([255,255,255,Math.round(255*Math.max(0,1-r)**2.4)],i*4)
 }
 const tex=new T.DataTexture(rgba,n,n)
 tex.magFilter=tex.minFilter=T.LinearFilter;tex.needsUpdate=true
 return tex
}
// The cross-and-sweep uses the original automatic melee clock. Wrist targets
// are in shoulder-socket space: x is outward, y is relative height, z is forward.
// Gun axes are signed in the same space. Stagger the two forward depths before
// the X closes: both grips stay seated and the weapons pass on separate planes.
// Drive the swing outside and down, letting the torso follow the weight.
export const BASTION_BASH_HIT=bastionMelee.windup/bastionMelee.duration
type SweepLimb=readonly [number,number,number,number,number,number]
type SweepKey={t:number;body:readonly [number,number,number,number,number,number];left:SweepLimb;right:SweepLimb}
const low:SweepLimb=[.38,-1.24,.32,.13,-.46,.87]
const crossKeys:readonly SweepKey[]=[
 {t:0,body:[0,0,0,0,0,0],left:low,right:low},
 {t:.10,body:[0,-.14,-.09,.07,0,0],left:[-.14,-.72,1.18,-.66,.59,.46],right:[-.16,-.55,.96,-.70,.65,-.04]},
 {t:.21,body:[0,-.30,-.18,.14,0,.015],left:[-.35,-.46,1.46,-.70,.51,.50],right:[-.38,-.39,1.05,-.78,.61,-.04]},
 {t:.245,body:[0,-.31,-.16,.15,0,.01],left:[-.35,-.46,1.46,-.70,.51,.50],right:[-.38,-.39,1.05,-.78,.61,-.04]},
 {t:BASTION_BASH_HIT,body:[0,-.23,.20,.19,0,-.015],left:[.53,-.63,1.02,.73,-.43,.53],right:[.59,-.65,.92,.74,-.45,.50]},
 {t:.40,body:[0,-.26,.25,.23,0,0],left:[.96,-.75,.64,.82,-.55,.19],right:[.99,-.77,.61,.83,-.53,.16]},
 {t:.52,body:[0,-.23,.15,.20,0,.01],left:[.91,-.78,.65,.79,-.58,.20],right:[.94,-.79,.61,.80,-.56,.18]},
 {t:.72,body:[0,-.10,.02,.06,0,0],left:[.55,-.98,.62,.56,-.51,.65],right:[.57,-.99,.60,.57,-.50,.64]},
 {t:.88,body:[0,-.02,0,0,0,0],left:low,right:low},
 {t:1,body:[0,0,0,0,0,0],left:low,right:low},
]
function bashAt(progress:number){
 const p=clamp(progress,0,1);let i=1
 while(i<crossKeys.length-1&&p>crossKeys[i].t)i++
 const a=crossKeys[i-1],b=crossKeys[i],u=smoothstep(p,a.t,b.t)
 const mix=(x:readonly number[],y:readonly number[])=>x.map((v,k)=>lerp(v,y[k],u))
 return {body:mix(a.body,b.body),left:mix(a.left,b.left),right:mix(a.right,b.right)}
}
export function bastionBashFoot(p:number,side:number){
 if(side<0)return {z:0,x:0,lift:0,contact:true}
 const advance=smoothstep(p,.055,BASTION_BASH_HIT)*(1-smoothstep(p,.61,.94))
 const step=(Math.sin(Math.PI*clamp((p-.055)/(BASTION_BASH_HIT-.055),0,1))*.21+
  Math.sin(Math.PI*clamp((p-.61)/.33,0,1))*.16)
 return {z:.31*advance,x:.37*advance,lift:step,contact:step<1e-6}
}
// Solve the two rigid arm links, keeping the elbow down/out and placing the
// whole closed wrist (and therefore its original attached gun) on the key.
function sweepArm(side:number){
 const target=v(),dir=v(),pole=v(),upper=v(),lower=v(),axisX=v(),axisY=v(),axisZ=v()
 const gunAxis=v(),gunUp=v(),gunRight=v(),m=new T.Matrix4()
 const qArm=new T.Quaternion(),qFore=new T.Quaternion(),qElbow=new T.Quaternion(),qHand=new T.Quaternion(),qInv=new T.Quaternion()
 const restFix=new T.Quaternion().setFromUnitVectors(v(side*.05,-.789,0).normalize(),v(0,-1,0))
 const upperLen=Math.hypot(.05,.789),lowerLen=.7
 return (key:number[],arm:T.Group,elbow:T.Group,hand:T.Group,gun:T.Group,weight:number)=>{
  target.set(side*key[0],key[1],key[2]).sub(arm.position)
  const d=clamp(target.length(),.15,upperLen+lowerLen-.012)
  dir.copy(target).normalize()
  pole.set(side*.8,-1,.02);pole.addScaledVector(dir,-pole.dot(dir)).normalize()
  const along=(upperLen*upperLen+d*d-lowerLen*lowerLen)/(2*d)
  upper.copy(dir).multiplyScalar(along).addScaledVector(pole,Math.sqrt(Math.max(0,upperLen*upperLen-along*along)))
  lower.copy(dir).multiplyScalar(d).sub(upper)
  axisX.crossVectors(pole,dir).normalize()
  // Choose a stable outward elbow plane (same sign for both limbs).
  if(axisX.x<0)axisX.negate()
  axisY.copy(upper).normalize().negate();axisZ.crossVectors(axisX,axisY).normalize()
  qArm.setFromRotationMatrix(m.makeBasis(axisX,axisY,axisZ)).multiply(restFix)
  axisY.copy(lower).normalize().negate();axisZ.crossVectors(axisX,axisY).normalize()
  qFore.setFromRotationMatrix(m.makeBasis(axisX,axisY,axisZ))
  qElbow.copy(qArm).invert().multiply(qFore)
  gunAxis.set(side*key[3],key[4],key[5]).normalize()
  gunUp.set(0,1,0).addScaledVector(gunAxis,-gunAxis.y).normalize()
  gunRight.crossVectors(gunUp,gunAxis).normalize()
  gunUp.crossVectors(gunAxis,gunRight).normalize()
  qHand.setFromRotationMatrix(m.makeBasis(gunRight,gunUp,gunAxis)).multiply(qInv.copy(gun.quaternion).invert())
  qHand.premultiply(qInv.copy(qFore).invert())
  arm.quaternion.slerp(qArm,weight);elbow.quaternion.slerp(qElbow,weight);hand.quaternion.slerp(qHand,weight)
 }
}
export type BastionFrame={bash?:number;wave?:number;punch?:number;aimMove?:{x:number;z:number};heat?:number;brace?:number;salvo?:number;backstep?:number;fire:number;spin:number;recoil:number;target?:T.Vector3|null;speed:number;now:number;engine?:boolean}
// Like Vanguard's shared bridge tracks, each module has a flight socket and a
// posed mech socket. One rendered assembly travels between them, in root space.
export function createBastion(near=true){
 const root=new T.Group()
 root.name='bastion-vf02'
 const flight=pivot(root,'flight',0,3.32),deckGroup=pivot(flight,'deck')
 const pelvis=pivot(root,'pelvis'),body=pivot(pelvis,'body'),head=pivot(body,'head',0,1.688,.107)
 deck(deckGroup)
 torso(pelvis,body,head)
 const grip=v(),offset=v(),desired=v(),forward=v()
 const basisInv=new T.Quaternion(),correction=new T.Quaternion(),blend=new T.Quaternion()
 const inverse=new T.Matrix4(),local=new T.Matrix4()
 let gaitPhase=0,gaitStride=0,idle=0,breath=0,load=0,kick=0,grounded=false,action:BastionFrame|undefined
 let bash:ReturnType<typeof bashAt>|null=null,bashBlend=0,bashLegs=0
 const plumes:T.Mesh[]=[],guns:T.Group[]=[],rotors:T.Group[]=[],salvoPods:T.Group[]=[],salvoPorts:T.Object3D[][]=[],hotBarrels:T.Mesh<T.CylinderGeometry,T.MeshBasicMaterial>[]=[]
 const halos:T.Sprite[]=[],light=new T.SpriteMaterial({map:glowTexture(),color:0xff9b35,
  blending:T.AdditiveBlending,depthWrite:false,toneMapped:false})
 const walkTargets:Array<{x:number;y:number;z:number;yaw:number;pitch:number;idleX:number;idleZ:number;side:number}>=[]
 const joints:Array<(f:number)=>void>=[]
 const tracks:Array<(f:number)=>void>=[]
 function shared(name:string,start:Point,target:T.Group,at:Point,angles:Point,size:Point,
  begin:number,end:number,arc:Point,initial:Point=[1,1,1]){
  const from=pivot(flight,name+'-flight',...start),to=pivot(target,name+'-lock',...at)
  to.rotation.set(...angles,'ZYX')
  const part=pivot(root,name)
  const a=v(),b=v(),q=new T.Quaternion(),scale=v(),offset=v(...arc),init=v(...initial),fit=v(...size)
  tracks.push(f=>{
   const t=smoothstep(f,begin,end)
   local.multiplyMatrices(inverse,from.matrixWorld).decompose(a,part.quaternion,scale)
   local.multiplyMatrices(inverse,to.matrixWorld).decompose(b,q,scale)
   part.position.lerpVectors(a,b,t).addScaledVector(offset,Math.sin(Math.PI*t))
   part.quaternion.slerp(q,t)
   part.scale.lerpVectors(init,fit,t)
  })
  return part
 }
 const nose=shared('cockpit',[0,0,1.147],body,[0,1.076,-.729],[0,0,0],[.64,.65,.605],noseFold.start,noseFold.end,[0,.565,-.19])
 cockpit(nose,near)
 const legs:T.Group[]=[],knees:T.Group[]=[],feet:T.Group[]=[],arms:T.Group[]=[],elbows:T.Group[]=[],hands:T.Group[]=[],muzzles:T.Group[]=[]
 for(const s of [-1,1]){
  const {hip,knee,foot,arm,elbow,hand}=limb(pelvis,body,s,near)
  legs.push(hip);knees.push(knee);feet.push(foot);arms.push(arm);elbows.push(elbow);hands.push(hand)
  // Counter the taper of the wing root at the mech socket. The outer fold
  // and upper arm each have their own pivot below the shoulder deck.
  const shoulder=shared('pauldron'+s,[s*.965,.061,.036],body,[s*.855,1.375,.027],[.025,s*.01,s*.027],
   [.783,1.236,.474],.15,.83,[s*.039,.167,0])
  wing(shoulder,s,false)
  const outer=shared('wing'+s,[s*2.316,.061,.036],body,[s*1.648,1.489,-.131],[1.36,s*.076,-s*.734],
   [.371,1.11,.392],.047,.904,[s*.114,.105,-.145])
  wing(outer,s,true)
  const fin=outer.getObjectByName('fin')!
  joints.push(f=>{fin.rotation.z=s*half*smoothstep(f,.04,.39)})
  const engine=shared('nacelle'+s,[s*1.103,.742,-1.57],knee,[s*.421,-.913,-.357],[-half-.123,0,s*.058],
   [.755,.811,.708],.082,.87,[s*.136,.143,0])
  nacelle(engine,s)
  const plume=new T.Mesh();glowTrail(plume,near);plume.rotation.x=-half;plume.castShadow=false;plume.receiveShadow=false;plume.visible=false;engine.add(plume);plumes.push(plume)
  const pod=shared('quad'+s,[s*1.742,-.211,.296],body,[s*.827,1.946,-.023],[-.03,0,0],
   [.94,.98,.909],.244,.921,[s*.146,.792,-.443])
  rack(pod,s);salvoPods.push(pod)
  const ports:T.Object3D[]=[];for(const y of [-.094,.094])for(const x of [-.098,.098])ports.push(pivot(pod,'salvo-port',x,y,.191));salvoPorts.push(ports)
  // The folded arm is the underwing support. Keep the handle seated in
  // the palm, even when reversing the conversion between key poses.
  const carriage=shared('trunnion'+s,[s*1.439,-.173,.419],body,[s*1.197,1.25,.023],
   [0,0,0],[1,1,1],.127,.843,[s*.168,.162,.06])
  // A telescoping inner spar spans the moving gap between chest and shoulder.
  const spar=pivot(root,'shoulder-spar'+s),frame=new Skin(spar)
  hull(frame,[[0,.152,-.136,.136],[.48,.152,-.136,.136],[.53,.135,-.117,.117],[.96,.135,-.117,.117]],
   b=>[gunmetal,ink,steel][b])
  frame.bake()
  const anchor=pivot(body,'spar-anchor',s*.6,1.219,0),along=v(),axis=v(0,0,1)
  tracks.push(()=>{
   spar.position.setFromMatrixPosition(anchor.matrixWorld).applyMatrix4(inverse)
   along.subVectors(carriage.position,spar.position)
   spar.scale.z=along.length()
   spar.quaternion.setFromUnitVectors(axis,along.normalize())
  })
  carriage.add(arm)
  arm.position.set(0,0,0)
  const articulateSweep=sweepArm(s)
  const gun=pivot(hand,'gatling'+s)
  const belt=gatling(gun,s,near);guns.push(gun);rotors.push(gun.getObjectByName('gatling-rotor') as T.Group)
  const glow=new T.Mesh(new T.CylinderGeometry(.254,.254,.098,16,1,true),new T.MeshBasicMaterial({color:0xd94f24,transparent:true,opacity:0,depthWrite:false,toneMapped:false}));glow.rotation.x=Math.PI/2;glow.position.z=1.36;glow.visible=false;rotors[rotors.length-1].add(glow);hotBarrels.push(glow)
  const muzzle=pivot(gun,'muzzle'+s,0,0,1.451)
  muzzles.push(muzzle)
  const halo=new T.Sprite(light)
  halo.position.z=.16;halo.name='bastion-muzzle-light';halo.renderOrder=1
  muzzle.add(halo);halos.push(halo)
  const cluster=pivot(outer,'rockets'+s,s*1.654,-.392,.166)
  rockets(cluster,s)
  const roll=.213,yaw=.231*s,dz=s===1?.04:.164
  const height=(3.085-ANKLE_HEIGHT)/Math.cos(roll),d=Math.hypot(height,dz)
  const flex=Math.acos((d*d-thigh*thigh-shin*shin)/(2*thigh*shin))
  const pitch=-Math.atan2(dz,height)-Math.acos((thigh*thigh+d*d-shin*shin)/(2*thigh*d))
  const standing=new T.Quaternion().setFromEuler(new T.Euler(pitch,yaw,s*roll,'YZX'))
  const footLock=standing.clone().multiply(new T.Quaternion().setFromAxisAngle(v(1),flex)).invert()
   .multiply(new T.Quaternion().setFromAxisAngle(v(0,1),yaw))
  const idleAnkle=v(0,-thigh,0).add(v(0,-shin,0).applyAxisAngle(v(1),flex)).applyQuaternion(standing)
  const target={x:0,y:0,z:0,yaw:0,pitch:0,idleX:hip.position.x+idleAnkle.x,idleZ:idleAnkle.z,side:s};walkTargets.push(target)
  const direction=v(),pole=v(),idlePole=v(),upper=v(),axisX=v(),axisY=v(),axisZ=v(),basis=new T.Matrix4()
  const idleHinge=v(1).applyQuaternion(standing),planted=new T.Quaternion(),angles=new T.Euler()
  joints.push(f=>{
   const t=smoothstep(f,.094,.894),open=smoothstep(f,.216,.869)
   hip.quaternion.identity().slerp(standing,t)
   knee.rotation.x=flex*t+.64*Math.sin(t*Math.PI)
   foot.rotation.set(-.29,0,0)
   foot.scale.z=lerp(.673,1.083,t)
   foot.quaternion.slerp(footLock,t)
   if(grounded){
    // Solve the knee in the plane defined by the ankle and the outward
    // foot heading. A pole projected perpendicular to the hip-to-ankle line
    // turns the knee without shifting the planted ankle.
    direction.set(target.x-pelvis.position.x-hip.position.x,
     target.y-pelvis.position.y,target.z-pelvis.position.z)
    const d=clamp(direction.length(),.12,thigh+shin-.002)
    direction.normalize()
    pole.set(Math.sin(target.yaw),0,Math.cos(target.yaw))
    pole.addScaledVector(direction,-pole.dot(direction)).normalize()
    idlePole.crossVectors(direction,idleHinge).normalize()
    pole.lerp(idlePole,1-smoothstep(gaitStride,0,.28)).normalize()
    const along=(thigh*thigh+d*d-shin*shin)/(2*d)
    const offset=Math.sqrt(Math.max(0,thigh*thigh-along*along))
    upper.copy(direction).multiplyScalar(along).addScaledVector(pole,offset)
    axisX.crossVectors(pole,direction).normalize()
    axisY.copy(upper).normalize().negate()
    axisZ.crossVectors(axisX,axisY).normalize()
    hip.quaternion.setFromRotationMatrix(basis.makeBasis(axisX,axisY,axisZ))
    const bend=Math.acos(clamp((d*d-thigh*thigh-shin*shin)/(2*thigh*shin),-1,1))
    knee.rotation.x=bend
    planted.setFromEuler(angles.set(target.pitch,target.yaw,0,'YXZ'))
    foot.quaternion.copy(hip.quaternion).multiply(knee.quaternion).invert().multiply(planted)
   }
   // Retain the original folded arm path, then settle into a low heavy-weapon carry.
   const pose=smoothstep(f,.78,1),fire=clamp(action?.fire??0,0,1)
   // Heavy carry: opposed shoulder swing, with the forearms lagging the
   // torso by a small fraction of the step. Reduce, not freeze, on fire.
   const walkWeight=smoothstep(gaitStride,0,.55)
   const swing=-s*Math.cos(gaitPhase-.20)*walkWeight*lerp(1,-.55,clamp(action?.backstep??0,0,1))
   const sway=.141*swing*lerp(1,.19,fire)+.022*idle*Math.sin(breath-.58+s*.2)
   const lag=s*Math.cos(gaitPhase-.67)*walkWeight*lerp(1,-.55,clamp(action?.backstep??0,0,1))
   const elbowLag=.068*lag*lerp(1,.18,fire)+.022*load-.018*idle*Math.sin(breath-1)
   const recoil=(action?.recoil??0)*fire
   // Both hands travel with the trunnions. Leave the grip and rotor axis rigid.
   arm.position.z=pose*(-.088*recoil-.096*kick-.029*load)
   arm.position.y=pose*(-.038*load+.023*idle*Math.sin(breath-.46)-.03*kick)
   arm.rotation.set(lerp(-.054*open,lerp(-.075,-.81,fire)+sway+.074*recoil-.035*kick,pose),
    s*lerp(.035*open,.045,pose),s*lerp(lerp(half,.353,open),lerp(.29,.26,fire),pose))
   elbow.rotation.set(lerp(-.654*open,lerp(-.28,-.36,fire)+elbowLag-.042*recoil,pose),0,-s*lerp(.246*open,.14,pose))
   hand.rotation.set(lerp(.104*open,.07,pose),0,-s*lerp(lerp(half,.093,open),.09,pose))
   belt.scale.y=lerp(.268,1,smoothstep(f,.232,.792))
   gun.rotation.set(lerp(1.221*open,lerp(.82,1.10,fire),pose),s*lerp(.061*open,lerp(.13,.025,fire),pose),0)
   gun.scale.setScalar(lerp(1.03,1.26,open))
   gun.position.set(0,-.423*gun.scale.y,0).applyQuaternion(gun.quaternion)
   gun.position.y-=.142
   if(bash)articulateSweep(s<0?bash.left:bash.right,arm,elbow,hand,gun,bashBlend)
   cluster.scale.setScalar(1-.998*smoothstep(f,.167,.547))
   cluster.position.y=cluster.scale.y*-.392
   cluster.visible=f<.547
  })
 }
 function update(form:number,phase=0,stride=0,aim:number|null=null,frame?:BastionFrame){
  action=frame
  const f=clamp(form,0,1),t=smoothstep(f,.08,.86)
  gaitPhase=phase;gaitStride=f>=.985?clamp(stride,0,1)*smoothstep(f,.985,1):0
  pelvis.position.set(0,lerp(3.281,3.085,t)+.287*Math.sin(Math.PI*t),lerp(-.35,0,t))
  const planted=smoothstep(f,.985,1),fire=clamp(frame?.fire??0,0,1)
  const brace=planted*clamp(frame?.brace??0,0,1)
  const w=smoothstep(gaitStride,0,.28)
  const attack=frame?.bash??-1
  bash=f>.985&&attack>=0&&attack<=1?bashAt(attack):null
  bashBlend=bash?smoothstep(attack,0,.075)*(1-smoothstep(attack,.88,1)):0
  // Do not lock the player's feet during locomotion. The authored step and
  // planted stance dominate when stationary, the gait dominates at full speed.
  bashLegs=bashBlend*(1-smoothstep(gaitStride,.12,.64))
  idle=frame?planted*(1-w)*(1-fire)*(1-brace)*(1-bashBlend):0
  breath=(frame?.now??0)*.00166
  // The pelvis yields just after contact, then pushes back up over the support leg.
  const step=((phase/Math.PI)%1+1)%1
  load=w*smoothstep(step,0,.16)*(1-smoothstep(step,.16,.61))
  kick=planted*((frame?.punch??0)+.27*(frame?.wave??0))
  grounded=gaitStride>0||brace>0||idle>0||kick>0||bashBlend>0
  if(grounded){
   pelvis.position.x=-.127*w*Math.sin(phase-.09)+idle*.030*Math.sin(breath*.5)
   pelvis.position.y=lerp(3.085,2.955-.027*Math.cos(2*phase),w)-.058*load
    -.19*brace-.054*kick+idle*.023*Math.sin(breath)
   pelvis.position.z+=.086*brace-.047*kick
   if(bash){
    pelvis.position.x+=bash.body[0]*bashLegs
    pelvis.position.y+=bash.body[1]*bashLegs
    pelvis.position.z+=bash.body[2]*bashLegs
   }
   for(const target of walkTargets){
    const aimStep=frame?.aimMove?bastionAimFoot(phase,gaitStride,target.side,frame.aimMove):null
    const step=aimStep??bastionMotionFoot(phase,gaitStride,target.side,frame?.backstep??0)
    target.x=lerp(target.idleX,target.side*(.94+(aimStep?.lateral??0)*.26)+(aimStep?.x??0),w)
    target.z=lerp(target.idleZ,step.z,w)
    target.pitch=step.pitch*w;target.yaw=target.side*lerp(.231,.209,w)
    let lift=step.lift*w
    if(bash){
     const foot=bastionBashFoot(attack,target.side)
     target.x=lerp(target.x,target.idleX+foot.x,bashLegs)
     target.z=lerp(target.z,target.idleZ+foot.z,bashLegs)
     target.pitch=lerp(target.pitch,0,bashLegs)
     target.yaw=lerp(target.yaw,target.side*.231,bashLegs)
     lift=lerp(lift,foot.lift,bashLegs)
    }
    target.y=soleHeight(target.pitch)+lift
   }
   // Preserve a support sole while entering/exiting the bash step from a walk.
   const unsupported=bashLegs>0?Math.min(...walkTargets.map(target=>target.y-soleHeight(target.pitch))):0
   for(const target of walkTargets){
    target.y-=Math.max(0,unsupported)
    const dx=target.x-pelvis.position.x-target.side*.436,dz=target.z-pelvis.position.z
    pelvis.position.y=Math.min(pelvis.position.y,target.y+Math.sqrt(Math.max(.01,(thigh+shin-.004)**2-dx*dx-dz*dz)))
   }
  }
  pelvis.rotation.x=half*(1-t)
  pelvis.scale.set(1,lerp(.838,1,t),lerp(.493,1,t))
  // Let the heavy chest follow the stride, then counter-turn the head.
  // Walk weight vanishes at rest and through conversion. Tracking remains
  // primary while the two guns are raised; locomotion still reads.
  const weight=smoothstep(gaitStride,0,.55)
  const back=clamp(frame?.backstep??0,0,1)
  const free=lerp(1,.25,fire),twist=-.097*weight*Math.cos(phase-.26)*free*lerp(1,-.55,back)
  const roll=.052*weight*Math.sin(phase-.12)*lerp(1,.55,fire)
  const nod=(.019*weight*Math.cos(2*phase-.60)+.026*load)*lerp(1,.38,fire)
  const settle=.014*idle*Math.sin(breath-.32)
  body.rotation.x=-.057*t+lerp(.043,-.021,back)*weight+nod+settle
   -.014*(frame?.recoil??0)*fire+.115*brace-.047*kick
  body.rotation.z=roll-.009*idle*Math.sin(breath*.5)
  const tracking=aim===null?0:Math.atan2(Math.sin(aim),Math.cos(aim))*smoothstep(f,.95,1)
  body.rotation.y=clamp(tracking+twist,-1.15,1.15)
  if(bash){
   body.rotation.x+=bash.body[3]*bashBlend
   body.rotation.y=clamp(body.rotation.y+bash.body[4]*bashBlend,-1.45,1.45)
   body.rotation.z+=bash.body[5]*bashBlend
  }
  const scan=.113*idle*Math.tanh(2.3*Math.sin(.57*breath))
  head.rotation.set(.103*t-nod*.75-settle*.72-.077*brace+.024*kick,
   scan-twist*.72-(bash?bash.body[4]*bashBlend*.85:0),-roll*.72-(bash?bash.body[5]*bashBlend*.65:0))
  head.scale.setScalar(.01+1.065*smoothstep(f,.55,.878))
  head.visible=f>.55
  deckGroup.scale.setScalar(1-.999*smoothstep(f,.231,.683))
  deckGroup.visible=f<.683
  // Read sockets in model space even if the entire unit is rotated or translated.
  for(const pose of joints)pose(f)
  root.updateWorldMatrix(true,false)
  inverse.copy(root.matrixWorld).invert()
  flight.updateMatrixWorld(true)
  pelvis.updateMatrixWorld(true)
  for(const track of tracks)track(f)
  for(const pod of salvoPods){
   const recoil=(frame?.wave??0)*planted
   pod.rotateX(-.28*clamp(frame?.salvo??0,0,1)*planted-.041*recoil)
   pod.translateZ(-.068*recoil)
  }
  const n=smoothstep(f,noseFold.start,noseFold.end)
  nose.rotation.set(-3*half*n,0,Math.PI*smoothstep(n,.32,1))
  // Same geometry, palette and speed-driven pulse as Vanguard. Anchor the
  // base of each flame to the actual nozzle lip, not the hidden proxy plane.
  for(const [i,p] of plumes.entries()){
   p.visible=!!frame&&f<.45
   if(p.visible&&frame){
    const fold=smoothstep(f,0,.65)
    const length=(.55+Math.min(1.4,frame.speed/18)*1.3+Math.sin(frame.now*.032+i)*.13)*(frame.engine?1.45:1)*(1-fold*.35)
    p.scale.set(.92,length,.92);p.position.set(0,0,-1.474-.725*length)
   }
  }
  light.opacity=planted*fire*(frame?.recoil??0)*.86*(1-bashBlend)
  for(const halo of halos){
   halo.visible=light.opacity>.02
   halo.scale.setScalar(halo.visible?1.44+.64*brace:0)
  }
  for(const rotor of rotors)rotor.rotation.z=frame?.spin??0
  for(const glow of hotBarrels){const heat=clamp(frame?.heat??0,0,1);glow.visible=f>.985&&heat>.01;glow.material.opacity=heat*.74}
  // Fine aim correction around the closed grip. Shoulder lift is the primary
  // attack motion; do not turn the whole upper arm into a wrist hinge.
  if(frame?.target&&frame.fire>.01&&f>.985){
   root.updateWorldMatrix(true,true)
   for(const [i,gun] of guns.entries()){
    // Rotate the closed grip with its weapon, instead of pivoting the gun
    // independently through the palm. Shoulder remains the primary lift.
    const hand=hands[i]
    hand.parent!.getWorldQuaternion(basisInv).invert()
    hand.getWorldPosition(grip)
    desired.subVectors(frame.target,grip)
    muzzles[i].getWorldPosition(offset).sub(grip)
    gun.getWorldDirection(forward)
    // Rotating the wrist also moves the muzzle. Intersect the current
    // barrel line with the sphere about the grip through the target.
    const along=offset.dot(forward)
    const travel=Math.sqrt(Math.max(0,desired.lengthSq()-offset.lengthSq()+along*along))-along
    if(travel<0)continue
    offset.addScaledVector(forward,travel).normalize().applyQuaternion(basisInv)
    desired.normalize().applyQuaternion(basisInv)
    correction.setFromUnitVectors(offset,desired)
    const angle=2*Math.acos(clamp(Math.abs(correction.w),0,1))
    hand.quaternion.premultiply(blend.identity().slerp(correction,frame.fire*Math.min(1,.65/Math.max(.001,angle))))
   }
  }
 }
 update(1)
 return {root,pelvis,body,head,legs,knees,feet,arms,elbows,hands,nose,muzzles,plumes,rotors,salvoPorts,advance:advanceBastionWalk,update}
}
