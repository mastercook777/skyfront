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
 const swing=Math.sin(p-.37),elbowSwing=Math.sin(p-.82);
 const idlePitch=side<0?-.14:-.24;
 return {pitch:mix(idlePitch,.10*run+(.19+.28*run)*swing,motion),
  yaw:mix(side*.08,side*.045+Math.cos(p-.45)*.055*motion,motion),
  roll:side*(mix(.22,.095+.05*run,motion)-.53*fold),
  elbow:mix(side<0?-.24:-.38,-.34-.38*run-.19*Math.max(0,-elbowSwing),motion),
  wrist:mix(side<0?.03:-.06,.065*Math.sin(p-1.1),motion)};
}
