import type * as T from 'three';
import {clamp,mix,step} from './land';
import type {XYZ} from './kit';
import {escortEnd} from './operation';

export const crossingDuration=8.8;
type Approach={
 eye:XYZ;target:XYZ;fov:number;jet:XYZ;heading:number;pitch:number;bank:number;vx:number;vz:number;
};

// Read the rendered aircraft, not a snapped simulation position. Reconstruct
// the actual focus ray so the first cinematic frame matches the gameplay frame.
export function approach(camera:T.Camera,plane:T.Group,form:number,vx=0,vz=0):Approach|undefined{
 const {x,y,z}=plane.position;
 if(!('isPerspectiveCamera' in camera)||form>.03||!plane.visible||
    Math.hypot(x-escortEnd,z) > 11||x>escortEnd+6||z>1.6)return;
 const c=camera as T.PerspectiveCamera;
 const target=c.getWorldDirection(c.position.clone()).multiplyScalar(c.position.distanceTo(plane.position)).add(c.position);
 return {eye:c.position.toArray(),target:target.toArray(),jet:[x,y,z],fov:c.fov,vx,vz,
  heading:plane.rotation.y,pitch:plane.rotation.x,bank:plane.rotation.z};
}

// South-bank screen direction is always left to right. The crane up clears
// the terminal tower before the lead cab reaches the fortified apron.
export function crossingShot(seconds:number,aspect:number,from?:Approach){
 const t=clamp(seconds,0,crossingDuration);
 const travel=50*t/crossingDuration,lead=escortEnd+travel*43/50;
 const wide=step(1.2,8.7,t),pan=step(.15,7.8,t);
 const eye:XYZ=[lead+mix(-6,24,pan),mix(27,56,wide),mix(37,30,pan)];
 const target:XYZ=[lead+mix(1,-4,wide),2.45,-2.4-.9*wide];
 let fov=2*Math.atan(Math.tan(Math.PI*12/180)*Math.max(1,1.66/Math.max(aspect,.6)))*180/Math.PI;
 const climb=step(5.9,8.75,t),salute=step(4.1,5.2,t)-step(6,7.4,t);
 const u=clamp((t-5.9)/2.85),rate=6*u*(1-u)/2.85;
 const depart=Math.max(0,t-6.1);
 const speed=(from?43/crossingDuration+1.65*Math.max(0,t-3.5):11.86)+5.4*depart;
 const x=(from?lead-.8+.825*Math.max(0,t-3.5)**2:-91+11.86*t)+2.7*depart**2;
 const jet:XYZ=[x,5.2+.22*t+6*climb,-8-3.4*climb];
 let bank=.44*salute*Math.sin((t-4.4)*3.94)+.34*climb;
 let heading=Math.atan2(speed,-3.4*rate);
 let pitch=-Math.atan2(.22+6*rate,Math.hypot(speed,3.4*rate));
 if(from){
  const push=step(0,3.5,t),join=step(0,2.55,t),align=step(0,1.85,t);
  // Carry a short tangent of the player's last velocity into the formation.
  const carry=.42*(1-Math.exp(-t/.42));
  for(let i=0;i<3;i++){
   eye[i]=mix(from.eye[i],eye[i],push);
   target[i]=mix(from.target[i],target[i],push);
   const v=i===0?from.vx:i===2?from.vz:0;
   jet[i]=mix(from.jet[i]+carry*v,jet[i],join);
  }
  fov=mix(from.fov,fov,push);
  const turn=heading-from.heading;
  heading=from.heading+align*Math.atan2(Math.sin(turn),Math.cos(turn));
  bank=mix(from.bank,bank,align)-.25*Math.sin(turn)*Math.sin(align*Math.PI);
  pitch=mix(from.pitch,pitch,align);
 }
 // A landed mech, opposite approach or map view needs an editorial cut.
 // Hold black across at least one whole frame even at the 100 ms dt cap.
 const hold=!from&&t<.49;
 const fade=from?0:step(.02,.38,t)*(1-step(.57,1.12,t));
 return {eye,target,jet,heading,pitch,bank,speed,travel,lead,fov,hold,fade:Math.max(fade,step(8.13,crossingDuration,t))};
}
