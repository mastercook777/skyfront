import * as T from 'three'
import type {Rig} from './armor'
import {poseStudy} from './balance'

// Full-body poses, not offsets on top of a sine-wave run. Degrees except
// root translation and flight clearance (model units). Eight separate keys.
export const channels=[
 ['shift','骨盆横移',-.25,.25,.01],['advance','骨盆前移',-.3,.3,.01],['air','脚底离地',0,.35,.01],
 ['hipPitch','骨盆俯仰',-20,25,1],['hipYaw','骨盆扭转',-25,25,1],['hipRoll','骨盆侧倾',-15,15,1],
 ['chestPitch','胸部前倾',-10,40,1],['chestYaw','胸部扭转',-35,35,1],['chestRoll','胸部侧倾',-20,20,1],
 ['headPitch','头部俯仰',-40,20,1],['headYaw','头部转向',-20,20,1],['headRoll','头部侧倾',-15,15,1],
 ['lHip','左大腿',-80,50,1],['lKnee','左膝',0,115,1],['lFoot','左脚掌俯仰',-45,55,1],
 ['rHip','右大腿',-80,50,1],['rKnee','右膝',0,115,1],['rFoot','右脚掌俯仰',-45,55,1],
 ['lArm','左肩前后',-75,65,1],['lOut','左肩外展',-40,-4,1],['lElbow','左肘',-115,-5,1],
 ['rArm','持枪肩前后',-85,25,1],['rOut','持枪肩外展',4,40,1],['rElbow','持枪肘',-115,-5,1],
 ['wing','背翼张角',8,32,1]
] as const
export type Channel=typeof channels[number][0]
export type RunKey=Record<Channel,number>
export const keyNames=['左脚触地','左脚承重','左脚蹬地','腾空 / 右腿前伸','右脚触地','右脚承重','右脚蹬地','腾空 / 左腿前伸'] as const
const rows=[
 // root xyz, pelvis xyz, chest xyz, head xyz, left leg, right leg, left arm, right arm, wing
 [-.035,.035,0, 3,8,-2, 11,-11,3, -13,3,-1, -30,18,-5, 12,75,26, 24,-14,-47, -50,13,-54,15],
 [-.075,.08,0, 6,3,-4, 19,-4,5, -20,1,-2, -23,36,0, -25,92,20, 8,-15,-58, -44,14,-58,16],
 [-.04,.13,0, 8,-7,-2, 23,9,2, -24,-2,-1, 8,12,28, -48,62,4, -27,-17,-70, -32,14,-61,17],
 [0,.11,.14, 5,-10,0, 15,12,-1, -16,-3,0, 26,46,33, -37,14,-8, -37,-15,-72, -29,13,-60,15],
 [.035,.035,0, 3,-8,2, 12,11,-3, -14,-3,1, 12,75,26, -30,18,-5, -31,-15,-71, -28,13,-62,15],
 [.075,.08,0, 6,-3,4, 20,4,-5, -21,-1,2, -25,92,20, -23,36,0, -17,-16,-63, -35,14,-60,16],
 [.04,.13,0, 8,7,2, 24,-9,-2, -25,2,1, -48,62,4, 8,12,28, 17,-16,-49, -46,14,-54,17],
 [0,.11,.14, 5,10,0, 15,-12,1, -16,3,0, -37,14,-8, 26,46,33, 31,-14,-46, -52,13,-52,15]
] as const
// D2 and D3 are separately authored poses on the same eight event markers.
// D2: aggressive forward travel, quick heel recovery and compact weapon carry.
// D3: longer supporting-leg compression, substantial push-off, quieter equipment.
// Original producer footage (RX-78/Unicorn) informs design; not extracted angles.
const agileRows=[
 [-.035,.10,0, 9,9,-2, 23,-12,2, -22,2,0, -37,13,-4, 19,70,24, 28,-16,-52, -48,14,-64,16],
 [-.060,.14,0, 12,4,-4, 30,-7,4, -29,1,-1, -16,35,0, -14,101,18, 6,-17,-65, -42,13,-66,16],
 [-.025,.20,0, 14,-8,-1, 29,8,1, -28,-1,0, 23,9,33, -48,43,2, -39,-16,-77, -28,13,-66,17],
 [0,.17,.19, 10,-10,0, 22,12,0, -21,-2,0, 17,69,27, -41,10,-9, -42,-16,-78, -24,13,-65,16],
 [.035,.10,0, 9,-9,2, 23,12,-2, -22,-2,0, 19,70,24, -37,13,-4, -38,-16,-75, -25,13,-66,16],
 [.060,.14,0, 12,-4,4, 30,7,-4, -29,-1,1, -14,101,18, -16,35,0, -10,-17,-63, -35,13,-67,16],
 [.025,.20,0, 14,8,1, 29,-8,-1, -28,1,0, -48,43,2, 23,9,33, 24,-16,-52, -49,14,-62,17],
 [0,.17,.19, 10,10,0, 22,-12,0, -21,2,0, -41,10,-9, 17,69,27, 33,-16,-50, -52,14,-62,16]
] as const
const powerRows=[
 [-.055,.04,0, 4,6,-2, 13,-8,2, -13,2,0, -34,20,-6, 15,60,23, 20,-19,-48, -37,17,-49,18],
 [-.105,.08,0, 8,2,-5, 24,-5,5, -23,0,-2, -24,48,0, -12,91,23, 6,-21,-60, -33,18,-55,19],
 [-.055,.16,0, 10,-8,-2, 26,7,3, -25,-1,-1, 24,12,35, -42,53,4, -29,-19,-65, -24,17,-58,20],
 [0,.13,.12, 5,-9,0, 14,10,0, -14,-2,0, 28,52,32, -36,19,-7, -32,-18,-66, -24,17,-57,18],
 [.055,.04,0, 4,-6,2, 13,8,-2, -13,-2,0, 15,60,23, -34,20,-6, -27,-19,-64, -25,17,-58,18],
 [.105,.08,0, 8,-2,5, 24,5,-5, -23,0,2, -12,91,23, -24,48,0, -8,-21,-57, -32,18,-54,19],
 [.055,.16,0, 10,8,2, 26,-7,-3, -25,1,1, -42,53,4, 24,12,35, 19,-19,-49, -40,17,-49,20],
 [0,.13,.12, 5,9,0, 14,-10,0, -14,2,0, -36,19,-7, 28,52,32, 25,-18,-46, -41,17,-48,18]
] as const
// D4: natural armed running study informed by the producer's Z reference.
// Low rifle carry, trailing heel recovery, modest torso motion, fixed wing spread.
// These are original poses fitted to Vanguard, not measured source joint angles.
const naturalRows=[
 [-.033,.04,0, 4,7,-2, 12,-8,2, -11,2,-1, -33,15,-5, 17,79,19, 19,-14,-42, -8,16,-28,16],
 [-.065,.08,0, 7,3,-3, 20,-4,3, -18,1,-1, -18,37,0, -12,99,15, 3,-15,-54, -13,16,-31,16],
 [-.036,.14,0, 9,-6,-1, 23,7,1, -21,-1,0, 21,10,31, -43,49,3, -26,-15,-65, -18,16,-32,16],
 [0,.12,.15, 5,-8,0, 15,9,0, -14,-2,0, 23,67,24, -38,13,-7, -32,-14,-66, -20,16,-33,16],
 [.033,.04,0, 4,-7,2, 12,8,-2, -11,-2,1, 17,79,19, -33,15,-5, -28,-14,-63, -21,16,-34,16],
 [.065,.08,0, 7,-3,3, 20,4,-3, -18,-1,1, -12,99,15, -18,37,0, -12,-15,-58, -15,16,-31,16],
 [.036,.14,0, 9,6,1, 23,-7,-1, -21,1,0, -43,49,3, 21,10,31, 16,-15,-45, -8,16,-27,16],
 [0,.12,.15, 5,8,0, 15,-9,0, -14,2,0, -38,13,-7, 23,67,24, 24,-14,-41, -6,16,-27,16]
] as const
export type RunPreset='d1'|'d2'|'d3'|'d4'
export const runPresets:Record<RunPreset,{label:string,description:string}>={
 d1:{label:'D1 · 原版',description:'保留已获初步认可的全身关键帧'},
 d2:{label:'D2 · 敏捷',description:'前冲重心、快速收腿、紧凑持枪'},
 d3:{label:'D3 · 力量',description:'承重压缩、蹬地伸展、低腾空'},
 d4:{label:'D4 · 自然',description:'自然前倾、单手低位持枪、后腿折叠、背翼稳定'}
}
export function defaultRunKeys(preset:RunPreset='d1'):RunKey[]{
 const source=preset==='d2'?agileRows:preset==='d3'?powerRows:preset==='d4'?naturalRows:rows
 return source.map(row=>Object.fromEntries(channels.map((c,i)=>[c[0],row[i]])) as RunKey)
}
// Periodic bounded cubic interpolation: continuous motion through the keys,
// no stop at every pose and no overshoot beyond the adjacent authored range.
export function sampleRun(keys:RunKey[],phase:number):RunKey{
 const x=((phase%1+1)%1)*8,i=Math.floor(x),t=x-i
 const a=keys[i],b=keys[(i+1)%8],p=keys[(i+7)%8],q=keys[(i+2)%8]
 const out={} as RunKey
 for(const [k] of channels){
  const d=b[k]-a[k],m=(a[k]-p[k])*d>0?Math.sign(d)*Math.min(Math.abs(d),Math.abs(b[k]-p[k])*.5):0
  const n=(q[k]-b[k])*d>0?Math.sign(d)*Math.min(Math.abs(d),Math.abs(q[k]-a[k])*.5):0
  const v=(2*t*t*t-3*t*t+1)*a[k]+(t*t*t-2*t*t+t)*m+(-2*t*t*t+3*t*t)*b[k]+(t*t*t-t*t)*n
  out[k]=T.MathUtils.clamp(v,Math.min(a[k],b[k]),Math.max(a[k],b[k]))
 }
 return out
}
const rad=T.MathUtils.degToRad
const box=new T.Box3()
const rootWorld=new T.Vector3()
const {lerp:mix}=T.MathUtils
// Shared FK authoring path. Both Studio and the playable trial use the same
// rotation order and original full-body channels before the limb length remap.
export function applyRunKey(rig:Rig,k:RunKey,w=1){
 const rotate=(o:T.Object3D,x:number,y:number,z:number)=>{
  if(w===1)o.rotation.set(x,y,z,'XYZ')
  else{
   o.rotation.reorder('XYZ')
   o.rotation.set(mix(o.rotation.x,x,w),mix(o.rotation.y,y,w),mix(o.rotation.z,z,w))
  }
 }
 rig.pelvis.position.set(mix(rig.pelvis.position.x,k.shift,w),mix(rig.pelvis.position.y,3,w),mix(rig.pelvis.position.z,k.advance,w))
 rotate(rig.pelvis,rad(k.hipPitch),rad(k.hipYaw),rad(k.hipRoll))
 rotate(rig.body,rad(k.chestPitch-k.hipPitch),rad(k.chestYaw),rad(k.chestRoll))
 rotate(rig.head,rad(k.headPitch),rad(k.headYaw),rad(k.headRoll))
 for(let i=0;i<2;i++){
  const side=i?1:-1,hip=i?k.rHip:k.lHip,knee=i?k.rKnee:k.lKnee,foot=i?k.rFoot:k.lFoot
  rotate(rig.legs[i],rad(hip),side*.025,side*.045)
  rotate(rig.knees[i],rad(knee),0,0)
  rotate(rig.feet[i],rad(foot-hip-knee-k.hipPitch),-side*.025,-side*.045-rad(k.hipRoll))
  rotate(rig.arms[i],rad(i?k.rArm:k.lArm),i?.045:-.04,rad(i?k.rOut:k.lOut))
  rotate(rig.elbows[i],rad(i?k.rElbow:k.lElbow),0,0)
  rotate(rig.hands[i],i?-.075:.03,i?0:-.40,0)
  rotate(rig.wings[i],.19,0,side*rad(k.wing))
 }
}
// The exact Studio sole-height correction, measured after redistribution.
// Playable rig keeps the simulation root fixed and shifts the pelvis plus
// its root-level mounted weapon meshes instead.
export function runSoleOffset(m:Rig,air:number,w=1){
 m.root.updateMatrixWorld(true)
 const floor=m.root.getWorldPosition(rootWorld).y
 const low=Math.min(box.setFromObject(m.feet[0],true).min.y,box.setFromObject(m.feet[1],true).min.y)-floor
 return mix(Math.max(0,low),air,w)-low
}
export function poseRunKey(m:Rig,k:RunKey,phase:number){
 m.root.position.y=0
 poseStudy(m,phase*Math.PI*2,8,1,null,-1,8,0,false,0,undefined,null,rig=>applyRunKey(rig,k))
 m.root.position.y=runSoleOffset(m,k.air)
 m.root.updateMatrixWorld(true)
}
