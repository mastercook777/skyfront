import * as T from 'three';
import {apronZ} from './hangar-transfer';
import {ease,rise} from './departure-time';

// Seconds after the catapult stroke. The daylight cut changes location
// and lens under the exit flare. The plane is already above the deck.
export const skyCut=1.59,cloudEntry=3.67,cruiseHeight=85;
const turnStart=2.59,step=1/120;
function attitude(t:number){
 const bank=ease(t,2.32,2.98)*(1-ease(t,3.08,3.74));
 const pitch=-1.24*ease(t,turnStart,3.56);
 const yaw=-.31*ease(t,2.53,3.34);
 return {pitch,yaw,roll:.13*(1-ease(t,1.62,2.58))+.76*bank};
}

// Integrate the forward vector once at fixed intervals. The airframe,
// both ribbon paths and the cloud crossing use the same trajectory.
const arc=[{lateral:0,altitude:cruiseHeight,distance:190}];
for(let k=0;k<360;k++){
 const t=skyCut+(k+.5)*step,{pitch,yaw}=attitude(t);
 const ds=(35+19*ease(t,2.86,3.97))*step,flat=ds*Math.cos(pitch),p=arc[k];
 arc.push({lateral:p.lateral+flat*Math.sin(yaw),altitude:p.altitude+ds*Math.sin(pitch),distance:p.distance+flat*Math.cos(yaw)});
}
export function diveAt(t:number){
 const s=T.MathUtils.clamp((t-skyCut)/step,0,arc.length-1);
 const i=Math.min(arc.length-2,Math.floor(s)),a=arc[i],b=arc[i+1];
 return {...attitude(t),lateral:T.MathUtils.lerp(a.lateral,b.lateral,s-i),
  altitude:T.MathUtils.lerp(a.altitude,b.altitude,s-i),distance:T.MathUtils.lerp(a.distance,b.distance,s-i)};
}
export function diveCamera(cam:T.PerspectiveCamera,t:number){
 const h=rise+1.45+cruiseHeight;
 // Formation flight, then coast above the dive. Track the entry point
 // with the lens while the aircraft falls away from the camera.
 const drift=ease(t,2.38,3.95),follow=ease(t,3.65,4.62);
 const coast=Math.max(0,t-2.49),glide=ease(t,1.5,2.92);
 const travel=35*(t-skyCut)-29*coast*coast/(coast+.35);
 cam.position.set(-13.3+1.2*glide,h+8.1+2*glide-24*follow,apronZ+190+travel-8-2.5*glide+9*follow);
 const f=diveAt(Math.min(t,cloudEntry+.06));
 const lead=2.6-.65*glide-1.85*drift;
 const lag=7.6*ease(t,2.98,3.7)*(1-ease(t,3.65,4.27));
 cam.lookAt(f.lateral,rise+1.45+f.altitude-.7+lag,apronZ+f.distance+lead);
 cam.fov=32+10*drift+6*follow;
 cam.fov*=T.MathUtils.clamp(2/cam.aspect,.91,1.27);
 cam.updateProjectionMatrix();cam.updateMatrixWorld(true);
}

// Breakwater echelon. Approach from aft on the far side of the player,
// then bank a fraction later along a parallel, physically separated arc.
export function wingDiveAt(t:number){
 const join=1-Math.min(1,Math.max(0,(t-skyCut)/1.02));
 const f=diveAt(Math.max(skyCut,t-.08));
 return {...f,lateral:f.lateral+11.8+2*join**2,altitude:f.altitude+.65+1.8*join**2,
  distance:f.distance-18*join**2,roll:f.roll-.18*join};
}
export function framePair(cam:T.PerspectiveCamera,t:number){
 // Preserve the last cloud frame and the existing descent camera.
 const weight=1-ease(t,2.72,3.91);
 cam.translateX(-4.25*weight);
 cam.translateY(1.08*weight);
 cam.translateZ(3.3*weight);
 cam.updateMatrixWorld(true);
}
