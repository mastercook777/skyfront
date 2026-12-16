import * as T from 'three';
import {bayCamera} from './hangar-stage';
import {apronZ,conversionPose,formDuration} from './hangar-transfer';
import {departureAt,ease} from './departure-time';

export function frameDeparture(cam:T.PerspectiveCamera,flight:boolean,t:number){
 const {lock,release,form,height,distance,climb:sky,bank}=departureAt(t,flight);
 const {z,deploy}=conversionPose(form);
 // Start with the live off-axis registration and ease to a centred lens as the sill passes.
 const origin=conversionPose(flight?formDuration:0);
 bayCamera(cam.aspect,true,origin,cam);
 const m=cam.projectionMatrix.elements,ox=m[8],oy=m[9];
 const approach=ease(t,.31,flight?2.25:2.83);
 const climb=ease(t,lock-2.85,lock+.17);
 const orbit=ease(t,lock-.46,release+.32);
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
 if(run>.36){
  // Pick up behind the aircraft once its nose crosses the track camera.
  const follow=ease(run,.36,1.42);
  p.set(-2.9+2.8*follow+15*bank,height+3.13+follow*1.28+sky*4,apronZ+distance-9-6*follow-19*sky-37*bank);
  cam.lookAt(0,height+1.54+sky*9+bank*9,apronZ+distance+1.1);
  cam.fov=49+14*follow-22*sky;
 }
 const shock=Math.max(0,Math.sin((t-lock)*45)*Math.exp(-Math.abs(t-lock)*9))*.012;
 cam.rotateZ(-.045*approach*(1-climb)+shock);
 cam.fov*=Math.max(1,Math.min(1.3,1.84/cam.aspect))**approach;
 cam.updateProjectionMatrix();m[8]=ox*(1-approach);m[9]=oy*(1-approach);
 cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
 cam.updateMatrixWorld(true);
}
