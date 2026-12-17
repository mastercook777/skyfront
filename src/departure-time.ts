import {MathUtils} from 'three';
import {formDuration} from './hangar-transfer';

export const ease=MathUtils.smootherstep;
export const rise=5.6;
export const cloudEntry=3.50; // seconds after release in the linked flyout
// The bridge, bore lamps and their glow all take the same clearance cue.
export const cleared=(run:number)=>run>=0;

// Integral of smoothstep over forward travel. The slope is also the
// tangent used by the aircraft, including when seeking across the exit.
function bend(z:number,start:number,length:number,slope:number){
 const u=MathUtils.clamp((z-start)/length,0,1);
 return {offset:slope*(length*u**3*(1-u/2)+Math.max(0,z-start-length)),
  tangent:slope*u*u*(3-2*u)};
}
export function flyout(elapsed:number){
 const run=Math.max(0,elapsed);
 // Match both position and speed at the end of the rail.
 // Front-load the first metres without moving the exit or changing exit velocity.
 const distance=run<1.5?(33+59*(1-run/1.5)**6)*run*run:74.25+99*(run-1.5);
 const up=bend(distance,71,104,.275),turn=bend(distance,115,185,.145);
 const yaw=Math.atan(turn.tangent);
 const pitch=Math.atan(up.tangent*Math.cos(yaw));
 const roll=-.171*ease(distance,95,173)*(1-ease(distance,222,318));
 return {distance,altitude:up.offset,lateral:turn.offset,yaw,pitch,roll};
}
export function departureAt(t:number,flight:boolean){
 const lock=flight?4.65:5.75;
 const release=flight?6.7:9.1;
 const delta=t-release,run=Math.max(0,delta);
 const hit=cleared(delta)?Math.exp(-run*9):0;
 const up=ease(t,lock-2.35,lock);
 const settle=Math.max(0,t-lock);
 const height=up*rise+.036*Math.exp(-settle*10)*Math.sin(settle*35);
 return {
  lock,release,height,finish:release+4.17,...flyout(run),
  form:flight?formDuration:t<lock?MathUtils.clamp(t-.62,0,2.48):Math.min(formDuration,2.48+1.29*(t-lock)),
  ignition:cleared(delta)?1:0,hit,
  throttle:cleared(delta)?.85:.7*ease(delta,-.21,0),
  inset:ease(delta,-.75,-.58)*(1-ease(delta,.15,.32)),
  red:(.52+.48*Math.cos(8.4*(t-.31)))*ease(t,0,.22)*(1-ease(t,lock-.3,lock+.48)),
  cut:!flight&&t>=lock+.17&&t<lock+1.16,
  pressed:t>=lock+.47,
  flash:.49*ease(run,1.36,1.56)*(1-ease(run,1.56,2.04)),
 };
}
