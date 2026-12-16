import {MathUtils} from 'three';
import {formDuration} from './hangar-transfer';

export const ease=MathUtils.smootherstep;
export const rise=5.6;
// The bridge, bore lamps and their glow all take the same clearance cue.
export const cleared=(run:number)=>run>=-.12;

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
 const distance=run<1.5?33*run*run:74.25+99*(run-1.5);
 const up=bend(distance,71,104,.275),turn=bend(distance,115,185,.145);
 const yaw=Math.atan(turn.tangent);
 const pitch=Math.atan(up.tangent*Math.cos(yaw));
 const roll=-.171*ease(distance,95,173)*(1-ease(distance,222,318));
 return {distance,altitude:up.offset,lateral:turn.offset,yaw,pitch,roll};
}
export function departureAt(t:number,flight:boolean){
 const lock=flight?4.65:5.75;
 const release=lock+(flight?2.05:3.35);
 const run=Math.max(0,t-release);
 const up=ease(t,lock-2.35,lock);
 const settle=Math.max(0,t-lock);
 const height=up*rise+.036*Math.exp(-settle*10)*Math.sin(settle*35);
 return {
  lock,release,height,finish:release+4.17,...flyout(run),
  form:flight?formDuration:t<lock?MathUtils.clamp(t-.62,0,2.48):Math.min(formDuration,2.48+1.29*(t-lock)),
  ignition:ease(t,release-.62,release+.08),
  red:(.52+.48*Math.cos(8.4*(t-.31)))*ease(t,0,.22)*(1-ease(t,lock-.3,lock+.48)),
  cut:!flight&&t>=lock+.17&&t<lock+1.16,
  pressed:t>=lock+.47,
  flash:.64*ease(run,1.33,1.55)*(1-ease(run,1.55,1.93)),
 };
}
