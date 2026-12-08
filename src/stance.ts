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
  hipX:(-.045*idle+.085*sway)*active,
  hipYAdjustment:(-.035*idle+.025*Math.cos(phase*2-.2)*motion)*active,
  hipYaw:(-.085*idle+.08*twist)*active,
  hipRoll:(.025*idle+.035*sway)*active,
  chestPitch:mix(-.045,.09+.17*run,motion)+fold*.35,
  chestYaw:(.13*idle-.14*twist)*active,
  chestRoll:(-.045*idle-.065*sway)*active,
  headPitch:(-.035-.075*stride-.14*run)*active,
  headYaw:(-.035*idle+.025*twist)*active,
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
export function slashPose(t:number){
 const keys=[{t:0,yaw:-.12,pitch:-.65,twist:-.08,elbow:-.58,roll:.25},{t:.16,yaw:-1.05,pitch:-1.05,twist:-.34,elbow:-.68,roll:.35},{t:.3195,yaw:.63,pitch:-1.43,twist:.28,elbow:-.12,roll:.14},{t:.48,yaw:1.15,pitch:-1.20,twist:.39,elbow:-.28,roll:.27},{t:1,yaw:0,pitch:-.22,twist:0,elbow:-.38,roll:.22}];
 t=clamp(t);let i=1;while(i<keys.length-1&&t>keys[i].t)i++;
 const a=keys[i-1],b=keys[i],u=smooth((t-a.t)/(b.t-a.t));return {yaw:mix(a.yaw,b.yaw,u),pitch:mix(a.pitch,b.pitch,u),twist:mix(a.twist,b.twist,u),elbow:mix(a.elbow,b.elbow,u),roll:mix(a.roll,b.roll,u)};
}

export type OffhandMode='open'|'dual-gun'|'shield'|'melee-balance';
// Current default is open. Future equipment-specific modes do not change combat logic.
export function riflePose(stride:number,kick:number,phase:number,mode:OffhandMode='open'){
 const sway=Math.sin(phase-.25)*stride;
 const primary={pitch:-1.02-kick*.075+.055*sway,yaw:.055,roll:.23,elbow:-.46-kick*.13-.035*sway};
 const offhand=mode==='dual-gun'?{pitch:-1.18,yaw:.12,roll:-.14,elbow:-.32}:mode==='shield'?{pitch:-.68,yaw:.10,roll:-.22,elbow:-.88}:mode==='melee-balance'?{pitch:-.30,yaw:-.14,roll:-.37,elbow:-.62}:{pitch:-.08-.13*stride+.16*sway,yaw:-.16,roll:-.33-.04*stride,elbow:-.39-.14*stride};
 return {primary,offhand};
}

// Presentation only. Raise promptly on a real shot; lower gradually; melee/flight wins immediately.
export function rifleBlend(previous:number,wantsAim:boolean,canAim:boolean,fired:boolean,dt:number){
 if(!canAim)return 0;
 const next=mix(clamp(previous),wantsAim?1:0,1-Math.exp(-Math.max(0,dt)*(wantsAim?18:10)));
 return wantsAim&&fired?Math.max(.80,next):next<.015?0:next>.985?1:next;
}
export function blendAngle(from:number,to:number,weight:number){return from+Math.atan2(Math.sin(to-from),Math.cos(to-from))*clamp(weight);}
