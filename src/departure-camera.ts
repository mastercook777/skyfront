import * as T from 'three';
import {bayCamera} from './hangar-stage';
import {apronZ,conversionPose,formDuration} from './hangar-transfer';
import {departureAt,ease} from './departure-time';

export function frameDeparture(cam:T.PerspectiveCamera,flight:boolean,t:number){
 const {lock,release,form,height,distance,altitude,lateral,hit}=departureAt(t,flight);
 const {z,deploy}=conversionPose(form);
 // Start with the live off-axis registration and ease to a centred lens as the sill passes.
 const origin=conversionPose(flight?formDuration:0);
 bayCamera(cam.aspect,true,origin,cam);
 const m=cam.projectionMatrix.elements,ox=m[8],oy=m[9];
 const approach=ease(t,.31,flight?2.25:2.83);
 const climb=ease(t,lock-2.85,lock+.17);
 const orbit=ease(t,lock-.46,release-.37);
 // Let the trolley pass the lens. Move over the fixed deck only after reaching its level.
 const turn=ease(t,1.37,flight?2.28:3.29);
 const clear=ease(t,lock-.82,lock+.36);
 const azimuth=-.36-.52*turn+.36*clear+.90*orbit;
 const range=7.65+.21*climb+2.35*clear-1.36*orbit;
 const p=cam.position;
 const h=1.12+height+.41*climb+1.38*orbit;
 p.lerp(new T.Vector3(range*Math.sin(azimuth),h,z+range*Math.cos(azimuth)),approach);
 const y=T.MathUtils.lerp(2.65+.38*origin.slide-1.52*origin.deploy,
  height+T.MathUtils.lerp(1.72+1.58*ease(t,2.66,lock-.5),1.53,deploy),approach);
 cam.lookAt(0,y,z);
 cam.fov=T.MathUtils.lerp(cam.fov,41+6*ease(t,1.98,3.25)-5*clear+5*orbit,approach);
 const run=t-release;
 // Come to rest before the grip moves. A short recoil opens the lens
 // on the release frame, then dies out before the track camera takes over.
 const preload=ease(run,-1.1,-.37);
 cam.fov-=3*preload;
 if(hit){
  const kick=hit*Math.sin(run*51);
  cam.translateY(-.086*kick);
  cam.translateZ(.19*hit);
  cam.fov+=5.3*hit;
 }
 if(run>.32){
  // Pick up behind the aircraft once its nose crosses the track camera.
  const follow=ease(run,.32,1.42);
  // Let the ship pull away along a single climbing arc. Keep the horizon
  // level and leave a little space ahead of the bank towards screen left.
  const clearSky=ease(run,1.49,2.81),drift=ease(run,1.98,4.28);
  const trail=9+6*follow+15*clearSky+34*drift;
  p.set(-2.9+2.8*follow+lateral*.64,height+3.13+follow*1.28+altitude*.85,apronZ+distance-trail);
  cam.lookAt(lateral*.7,height+1.54+altitude-trail*(.065*clearSky+.092*drift),apronZ+distance+1.1);
  cam.fov=49+14*follow-22*clearSky;
 }
 const shock=Math.max(0,Math.sin((t-lock)*45)*Math.exp(-Math.abs(t-lock)*9))*.012;
 cam.rotateZ(-.045*approach*(1-climb)+shock);
 cam.fov*=Math.max(1,Math.min(1.3,1.84/cam.aspect))**approach;
 cam.updateProjectionMatrix();m[8]=ox*(1-approach);m[9]=oy*(1-approach);
 cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
 cam.updateMatrixWorld(true);
}
