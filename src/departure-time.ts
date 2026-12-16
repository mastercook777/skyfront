import {MathUtils} from 'three';
import {formDuration} from './hangar-transfer';

export const ease=MathUtils.smootherstep;
export const rise=5.6;
export function departureAt(t:number,flight:boolean){
 const lock=flight?4.65:5.75;
 const release=lock+(flight?2.05:3.35);
 const run=Math.max(0,t-release);
 const up=ease(t,lock-2.35,lock);
 const settle=Math.max(0,t-lock);
 const height=up*rise+.036*Math.exp(-settle*10)*Math.sin(settle*35);
 return {
  lock,release,height,finish:release+4.17,bank:ease(run,2.32,4.5),
  form:flight?formDuration:t<lock?MathUtils.clamp(t-.62,0,2.48):Math.min(formDuration,2.48+1.29*(t-lock)),
  distance:run*run*33,ignition:ease(t,release-.62,release+.08),
  red:(.52+.48*Math.cos(8.4*(t-.31)))*ease(t,0,.22)*(1-ease(t,lock-.3,lock+.48)),
  climb:ease(run,1.4,2.66),
  cut:!flight&&t>=lock+.17&&t<lock+1.16,
  pressed:t>=lock+.47,
  flash:.64*ease(run,1.33,1.55)*(1-ease(run,1.55,1.93)),
 };
}
