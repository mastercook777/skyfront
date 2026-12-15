import * as T from 'three'
import {noseFold} from '../transform-timing'
import {ANKLE_HEIGHT,footTarget} from '../gait'
import {shin,thigh} from '../astra/balance'
import {pivot, type Point, Skin,hull,steel,gunmetal,ink} from './skin'
import {torso,limb} from './armor'
import {deck,cockpit,nacelle,wing} from './flight'
import {gatling,rack,rockets} from './equipment'

const {smoothstep,lerp,clamp}=T.MathUtils
const half=Math.PI/2
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)

// Like Vanguard's shared bridge tracks, each module has a flight socket and a
// posed mech socket. One rendered assembly travels between them, in root space.
export function createBastion(near=true){
 const root=new T.Group()
 root.name='bastion-vf02'
 const flight=pivot(root,'flight',0,3.32),deckGroup=pivot(flight,'deck')
 const pelvis=pivot(root,'pelvis'),body=pivot(pelvis,'body'),head=pivot(body,'head',0,1.688,.107)
 deck(deckGroup)
 torso(pelvis,body,head)
 const inverse=new T.Matrix4(),local=new T.Matrix4()
 let gaitPhase=0,gaitStride=0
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
  const pod=shared('quad'+s,[s*1.742,-.211,.296],body,[s*.827,1.946,-.023],[-.03,0,0],
   [.94,.98,.909],.244,.921,[s*.146,.792,-.443])
  rack(pod,s)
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
  const gun=pivot(hand,'gatling'+s)
  const belt=gatling(gun,s,near)
  muzzles.push(pivot(gun,'muzzle'+s,0,0,1.451))
  const cluster=pivot(outer,'rockets'+s,s*1.654,-.392,.166)
  rockets(cluster,s)
  const roll=.213,yaw=.231*s,dz=s===1?.04:.164
  const height=(3.085-ANKLE_HEIGHT)/Math.cos(roll),d=Math.hypot(height,dz)
  const flex=Math.acos((d*d-thigh*thigh-shin*shin)/(2*thigh*shin))
  const pitch=-Math.atan2(dz,height)-Math.acos((thigh*thigh+d*d-shin*shin)/(2*thigh*d))
  const standing=new T.Quaternion().setFromEuler(new T.Euler(pitch,yaw,s*roll,'YZX'))
  const footLock=standing.clone().multiply(new T.Quaternion().setFromAxisAngle(v(1),flex)).invert()
   .multiply(new T.Quaternion().setFromAxisAngle(v(0,1),yaw))
  joints.push(f=>{
   const t=smoothstep(f,.094,.894),open=smoothstep(f,.216,.869)
   hip.quaternion.identity().slerp(standing,t)
   knee.rotation.x=flex*t+.64*Math.sin(t*Math.PI)
   foot.rotation.set(-.29,0,0)
   foot.scale.z=lerp(.673,1.083,t)
   foot.quaternion.slerp(footLock,t)
   if(gaitStride>0){
    const step=footTarget(gaitPhase,gaitStride,s),z=lerp(dz,step.z,smoothstep(gaitStride,0,.18))
    const down=(pelvis.position.y-ANKLE_HEIGHT-step.lift)/Math.cos(roll)
    const d=clamp(Math.hypot(down,z),.12,thigh+shin-.002)
    const bend=Math.acos(clamp((d*d-thigh*thigh-shin*shin)/(2*thigh*shin),-1,1))
    const swing=-Math.atan2(z,down)-Math.acos(clamp((thigh*thigh+d*d-shin*shin)/(2*thigh*d),-1,1))
    hip.rotation.set(swing,yaw,s*roll,'YZX');knee.rotation.x=bend
    foot.quaternion.copy(hip.quaternion).multiply(new T.Quaternion().setFromAxisAngle(v(1),bend)).invert().multiply(new T.Quaternion().setFromAxisAngle(v(0,1),yaw))
   }
   arm.rotation.set(-.054*open,s*.035*open,s*lerp(half,.353,open))
   elbow.rotation.set(-.654*open,0,-s*.246*open)
   hand.rotation.set(.104*open,0,-s*lerp(half,.093,open))
   belt.scale.y=lerp(.268,1,smoothstep(f,.232,.792))
   gun.rotation.set(1.221*open,s*.061*open,0)
   gun.scale.setScalar(lerp(1.03,1.26,open))
   gun.position.set(0,-.423*gun.scale.y,0).applyQuaternion(gun.quaternion)
   gun.position.y-=.142
   cluster.scale.setScalar(1-.998*smoothstep(f,.167,.547))
   cluster.position.y=cluster.scale.y*-.392
   cluster.visible=f<.547
  })
 }
 function update(form:number,phase=0,stride=0,aim:number|null=null){
  const f=clamp(form,0,1),t=smoothstep(f,.08,.86)
  gaitPhase=phase;gaitStride=f>=.985?clamp(stride,0,1)*smoothstep(f,.985,1):0
  pelvis.position.set(0,lerp(3.281,3.085,t)+.287*Math.sin(Math.PI*t),lerp(-.35,0,t))
  if(gaitStride>0){
   pelvis.position.y-=.25*gaitStride
   for(const s of [-1,1]){const step=footTarget(gaitPhase,gaitStride,s),z=lerp(s===1?.04:.164,step.z,smoothstep(gaitStride,0,.18));pelvis.position.y=Math.min(pelvis.position.y,ANKLE_HEIGHT+step.lift+Math.cos(.213)*Math.sqrt(Math.max(.01,(thigh+shin-.003)**2-z*z)))}
  }
  pelvis.rotation.x=half*(1-t)
  pelvis.scale.set(1,lerp(.838,1,t),lerp(.493,1,t))
  body.rotation.x=-.057*t-.055*gaitStride
  body.rotation.y=aim===null?0:clamp(Math.atan2(Math.sin(aim),Math.cos(aim)),-1.15,1.15)*smoothstep(f,.95,1)
  head.rotation.x=.103*t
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
  const n=smoothstep(f,noseFold.start,noseFold.end)
  nose.rotation.set(-3*half*n,0,Math.PI*smoothstep(n,.32,1))
 }
 update(1)
 return {root,pelvis,body,head,legs,knees,feet,arms,elbows,hands,nose,muzzles,update}
}
