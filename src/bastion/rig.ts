import * as T from 'three'
import {noseFold} from '../transform-timing'
import {ANKLE_HEIGHT} from '../gait'
import {glowTrail} from '../astra/flight-07'
import {shin,thigh} from '../astra/balance'
import {pivot, type Point, Skin,hull,steel,gunmetal,ink} from './skin'
import {torso,limb} from './armor'
import {deck,cockpit,nacelle,wing} from './flight'
import {gatling,rack,rockets} from './equipment'

const {smoothstep,lerp,clamp}=T.MathUtils
const half=Math.PI/2
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)

// Walk-only adaptation of the original Vanguard stance/swing foot target.
// Keep support travel tied to accepted pilot displacement; never blend into a run.
const tau=Math.PI*2, support=.62
const walkCycle=(stride:number)=>4.8*Math.max(.20,clamp(stride,0,1))
export function advanceBastionWalk(phase:number,distance:number,stride:number){
 return stride<.025||distance<=0?phase:(phase+tau*distance/walkCycle(stride))%tau
}
export function bastionWalkFoot(phase:number,stride:number,side:number){
 const u=((phase/tau+(side<0?0:.5))%1+1)%1
 const contact=u<support,t=contact?u/support:(u-support)/(1-support)
 const ease=t*t*(3-2*t),span=walkCycle(stride)*support*.5
 return {z:span*(contact?1-2*t:2*ease-1),lift:contact?0:.23*stride*Math.sin(Math.PI*t)**2}
}
export type BastionFrame={fire:number;spin:number;recoil:number;target?:T.Vector3|null;speed:number;now:number;engine?:boolean}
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
 let gaitPhase=0,gaitStride=0,action:BastionFrame|undefined
 const plumes:T.Mesh[]=[],guns:T.Group[]=[],rotors:T.Group[]=[]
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
  const belt=gatling(gun,s,near);guns.push(gun);rotors.push(gun.getObjectByName('gatling-rotor') as T.Group)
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
    const step=bastionWalkFoot(gaitPhase,gaitStride,s),z=lerp(dz,step.z,smoothstep(gaitStride,0,.18))
    const down=(pelvis.position.y-ANKLE_HEIGHT-step.lift)/Math.cos(roll)
    const d=clamp(Math.hypot(down,z),.12,thigh+shin-.002)
    const bend=Math.acos(clamp((d*d-thigh*thigh-shin*shin)/(2*thigh*shin),-1,1))
    const swing=-Math.atan2(z,down)-Math.acos(clamp((thigh*thigh+d*d-shin*shin)/(2*thigh*d),-1,1))
    hip.rotation.set(swing,yaw,s*roll,'YZX');knee.rotation.x=bend
    foot.quaternion.copy(hip.quaternion).multiply(new T.Quaternion().setFromAxisAngle(v(1),bend)).invert().multiply(new T.Quaternion().setFromAxisAngle(v(0,1),yaw))
   }
   // Retain the original folded arm path, then settle into a low heavy-weapon carry.
   const pose=smoothstep(f,.78,1),fire=clamp(action?.fire??0,0,1)
   const sway=.055*gaitStride*Math.cos(gaitPhase+(s<0?0:Math.PI))*(1-fire)
   const recoil=(action?.recoil??0)*fire
   arm.rotation.set(lerp(-.054*open,lerp(-.075,-.69,fire)+sway+.025*recoil,pose),
    s*lerp(.035*open,.045,pose),s*lerp(lerp(half,.353,open),lerp(.29,.23,fire),pose))
   elbow.rotation.set(lerp(-.654*open,lerp(-.28,-.34,fire),pose),0,-s*lerp(.246*open,.14,pose))
   hand.rotation.set(lerp(.104*open,.07,pose),0,-s*lerp(lerp(half,.093,open),.09,pose))
   belt.scale.y=lerp(.268,1,smoothstep(f,.232,.792))
   gun.rotation.set(lerp(1.221*open,lerp(.82,.96,fire),pose),s*lerp(.061*open,lerp(.13,.025,fire),pose),0)
   gun.scale.setScalar(lerp(1.03,1.26,open))
   gun.position.set(0,-.423*gun.scale.y,0).applyQuaternion(gun.quaternion)
   gun.position.y-=.142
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
  if(gaitStride>0){
   pelvis.position.y-=.12*gaitStride+.025*gaitStride*(1-Math.cos(phase*2))
   for(const s of [-1,1]){const step=bastionWalkFoot(gaitPhase,gaitStride,s),z=lerp(s===1?.04:.164,step.z,smoothstep(gaitStride,0,.18));pelvis.position.y=Math.min(pelvis.position.y,ANKLE_HEIGHT+step.lift+Math.cos(.213)*Math.sqrt(Math.max(.01,(thigh+shin-.003)**2-z*z)))}
  }
  pelvis.rotation.x=half*(1-t)
  pelvis.scale.set(1,lerp(.838,1,t),lerp(.493,1,t))
  body.rotation.x=-.057*t-.022*gaitStride+.012*(frame?.recoil??0)*(frame?.fire??0)
  body.rotation.z=.014*gaitStride*Math.sin(phase)
  if(frame&&f>.985&&gaitStride<.025)body.rotation.x+=.008*Math.sin(frame.now*.0018)*(1-frame.fire)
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
  for(const rotor of rotors)rotor.rotation.z=frame?.spin??0
  // Fine aim correction around the closed grip. Shoulder lift is the primary
  // attack motion; do not turn the whole upper arm into a wrist hinge.
  if(frame?.target&&frame.fire>.01&&f>.985){
   root.updateWorldMatrix(true,true)
   for(const gun of guns){
    const parent=gun.parent!,basis=parent.getWorldQuaternion(new T.Quaternion()).invert()
    const desired=frame.target.clone().sub(gun.getWorldPosition(v())).normalize().applyQuaternion(basis)
    const forward=v(0,0,1).applyQuaternion(gun.quaternion)
    const q=new T.Quaternion().setFromUnitVectors(forward,desired)
    const angle=2*Math.acos(clamp(Math.abs(q.w),0,1))
    gun.quaternion.premultiply(new T.Quaternion().slerp(q,frame.fire*Math.min(1,.65/Math.max(.001,angle))))
    gun.position.set(0,-.423*gun.scale.y,0).applyQuaternion(gun.quaternion);gun.position.y-=.142
   }
  }
 }
 update(1)
 return {root,pelvis,body,head,legs,knees,feet,arms,elbows,hands,nose,muzzles,plumes,rotors,advance:advanceBastionWalk,update}
}
