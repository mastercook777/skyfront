import {footTarget,gaitProfile} from './gait';
// Code-authored ready stance and locomotion accents. Radians, local rig coordinates.
const clamp=(n:number)=>Math.max(0,Math.min(1,n));
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
const smooth=(n:number)=>{const t=clamp(n);return t*t*(3-2*t);};
export function stancePose(phase:number,stride:number,run:number,fold=0){
 const motion=smooth(stride/.28),idle=1-motion,active=1-fold;
 const sway=Math.sin(phase-.18)*motion,twist=Math.cos(phase-.24)*motion;
 return {
  motion,idle,
  hipX:(-.018*idle+.085*sway)*active,
  hipYAdjustment:(.005*idle+.025*Math.cos(phase*2-.2)*motion)*active,
  hipYaw:(-.040*idle+.08*twist)*active,
  hipRoll:(.012*idle+.035*sway)*active,
  chestPitch:mix(-.085,.09+.17*run,motion)+fold*.35,
  chestYaw:(.065*idle-.14*twist)*active,
  chestRoll:(-.018*idle-.065*sway)*active,
  headPitch:(-.035+.050*idle-.075*stride-.14*run)*active,
  headYaw:(-.015*idle+.025*twist)*active,
  legSpread:mix(.115,.032,motion)*active,
 };
}
export function armPose(phase:number,stride:number,run:number,side:number,fold=0){
 const motion=smooth(stride/.28),p=phase+(side<0?0:Math.PI);
 // Shoulder follows the opposing leg, elbow lags and bends more in forward drive.
 const reach=Math.max(.12,gaitProfile(stride).reach);
 const swing=footTarget(phase-.13,stride,side).z/reach,elbowSwing=footTarget(phase-.34,stride,side).z/reach;
 const idlePitch=side<0?-.14:-.24;
 return {pitch:mix(idlePitch,.10*run+(.19+.28*run)*swing,motion),
  yaw:mix(side*.08,side*.045+Math.cos(p-.45)*.055*motion,motion),
  roll:side*(mix(.22,.095+.05*run,motion)-.53*fold),
  elbow:mix(side<0?-.24:-.38,-.30-.30*run-.13*Math.max(0,-elbowSwing),motion),
  wrist:mix(side<0?.03:-.06,.065*Math.sin(p-1.1),motion)};
}

export function recoilPose(cooldown:number){
 const age=Math.max(0,.24-cooldown);
 return cooldown>0?Math.exp(-age*27):0;
}
// Equipment adds offsets to the accepted contralateral gait, never freezes it.
export function rifleCarryPose(phase:number,stride:number){
 const run=gaitProfile(stride).run,motion=smooth(stride/.28);
 const a=armPose(phase,stride,run,1),neutral=armPose(0,0,0,1);
 return {pitch:-.32-.11*run+(a.pitch-neutral.pitch)*.46*motion,yaw:.035+(a.yaw-neutral.yaw)*.60*motion,roll:mix(.18,.13,run),
  elbow:-.46-.12*run+(a.elbow-neutral.elbow)*.43*motion,wrist:-.075+a.wrist*.38*motion};
}
// Lowered guard: relaxed shoulder, saber forward/down beside the leg.
export function saberGuardPose(stride=0,phase=0){
 const run=gaitProfile(stride).run,motion=smooth(stride/.28);
 const a=armPose(phase,stride,run,1),neutral=armPose(0,0,0,1),off=armPose(phase,stride,run,-1);
 const swing=(a.pitch-neutral.pitch)*motion;
 return {yaw:(a.yaw-neutral.yaw)*.4*motion,pitch:-.15-.08*run+.62*swing,twist:-.10,elbow:-.27-.12*run+(a.elbow-neutral.elbow)*.55*motion,roll:mix(.22,.16,run),
  bladeYaw:.49+.075*Math.sin(phase-.30)*motion,bladeY:-.77+.14*run-.11*swing,
  hipShift:.025*(1-motion),hipTwist:.035*(1-motion),lean:-.015+.04*run,
  offPitch:mix(-.13,off.pitch*.92,motion),offRoll:mix(-.22,off.roll,motion),offElbow:mix(-.31,off.elbow,motion)};
}
export function slashPose(t:number,stride=0,phase=0){
 const guard=saberGuardPose(stride,phase);
 if(t<=0||t>=1)return guard;
 const keys=[{t:0,...guard},
 {t:.17,yaw:-.92,pitch:-.85,twist:-.52,elbow:-.86,roll:.41,bladeYaw:-1.36,bladeY:.35,hipShift:-.12,hipTwist:-.21,lean:-.10,offPitch:-.35,offRoll:-.43,offElbow:-.62},
 {t:.235,yaw:-.76,pitch:-.94,twist:-.39,elbow:-.70,roll:.38,bladeYaw:-1.12,bladeY:.23,hipShift:-.08,hipTwist:-.13,lean:-.05,offPitch:-.37,offRoll:-.43,offElbow:-.60},
 {t:.23/.72,yaw:.68,pitch:-1.18,twist:.36,elbow:-.12,roll:.30,bladeYaw:0,bladeY:-.18,hipShift:.10,hipTwist:.16,lean:.14,offPitch:-.40,offRoll:-.43,offElbow:-.55},
 {t:.43,yaw:1.12,pitch:-.78,twist:.49,elbow:-.29,roll:.45,bladeYaw:1.48,bladeY:-.36,hipShift:.14,hipTwist:.21,lean:.09,offPitch:-.22,offRoll:-.38,offElbow:-.49},
 {t:.60,yaw:.83,pitch:-.56,twist:.33,elbow:-.32,roll:.35,bladeYaw:1.12,bladeY:-.51,hipShift:.085,hipTwist:.13,lean:.045,offPitch:-.17,offRoll:-.31,offElbow:-.40},
 {t:1,...guard}];
 t=clamp(t);let i=1;while(i<keys.length-1&&t>keys[i].t)i++;
 const a=keys[i-1],b=keys[i],u=smooth((t-a.t)/(b.t-a.t));const out={...guard};for(const k of Object.keys(guard) as (keyof typeof guard)[])out[k]=mix(a[k],b[k],u);return out;
}

export type OffhandMode='open'|'dual-gun'|'shield'|'melee-balance';
// Current default is open. Future equipment-specific modes do not change combat logic.
export function riflePose(stride:number,kick:number,phase:number,mode:OffhandMode='open'){
 const run=gaitProfile(stride).run,motion=smooth(stride/.28),sway=Math.sin(phase-.25)*stride,off=armPose(phase,stride,run,-1);
 const primary={pitch:-1.02-kick*.075+.085*sway,yaw:.055+.025*sway,roll:.23,elbow:-.46-kick*.13-.045*sway};
 const offhand=mode==='dual-gun'?{pitch:-1.18,yaw:.12,roll:-.14,elbow:-.32}:mode==='shield'?{pitch:-.68,yaw:.10,roll:-.22,elbow:-.88}:mode==='melee-balance'?{pitch:-.30,yaw:-.14,roll:-.37,elbow:-.62}:{pitch:mix(-.12,off.pitch*.75-.055,motion),yaw:mix(-.12,off.yaw,motion),roll:mix(-.26,off.roll-.045,motion),elbow:mix(-.39,off.elbow,motion)};
 return {primary,offhand};
}

// Presentation only. Raise promptly on a real shot; lower gradually; melee/flight wins immediately.
export function rifleBlend(previous:number,wantsAim:boolean,canAim:boolean,fired:boolean,dt:number){
 if(!canAim)return 0;
 const next=mix(clamp(previous),wantsAim?1:0,1-Math.exp(-Math.max(0,dt)*(wantsAim?18:10)));
 return wantsAim&&fired?Math.max(.80,next):next<.015?0:next>.985?1:next;
}
export function blendAngle(from:number,to:number,weight:number){return from+Math.atan2(Math.sin(to-from),Math.cos(to-from))*clamp(weight);}

export type ArmedMotion={previousStride:number;previousHeading:number|null;accel:number;turn:number};
export function createArmedMotion():ArmedMotion{return {previousStride:0,previousHeading:null,accel:0,turn:0};}
// Short lived presentation-only inertia. Heading follows the actual rig; wrap at +/- pi.
export function updateArmedMotion(state:ArmedMotion,stride:number,heading:number,dt:number,grounded:boolean){
 if(!grounded){state.previousStride=0;state.previousHeading=null;state.accel=state.turn=0;return state;}
 const time=Math.max(.001,dt),clampSigned=(n:number)=>Math.max(-1,Math.min(1,n));
 const delta=state.previousHeading===null?0:Math.atan2(Math.sin(heading-state.previousHeading),Math.cos(heading-state.previousHeading));
 const turnTarget=clampSigned(delta/time/6),accelTarget=clampSigned((stride-state.previousStride)/time/3.5);
 state.accel=mix(state.accel,accelTarget,1-Math.exp(-10*time));
 state.turn=mix(state.turn,turnTarget,1-Math.exp(-12*time));
 state.previousStride=stride;state.previousHeading=heading;return state;
}
