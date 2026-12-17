import * as T from 'three';
import {bayCamera} from './hangar-stage';
import {apronZ,conversionPose,formDuration} from './hangar-transfer';
import {cloudEntry,departureAt,ease,flyout} from './departure-time';

export function frameDeparture(cam:T.PerspectiveCamera,flight:boolean,t:number,throughCloud=false){
 const {lock,release,form,height,distance,altitude,lateral}=departureAt(t,flight);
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
 // The lens settles before clearance. Stay on the same side of the
 // aircraft throughout the pass, inside the tunnel even at broadside.
 cam.fov-=3*ease(run,-1.1,-.37);
 if(run>0){
  const follow=ease(run,.32,1.42);
  const pass=T.MathUtils.smoothstep(run,.065,.83);
  const flank=Math.sin(Math.PI*pass)**2;
  const clearSky=ease(run,1.49,2.81),drift=ease(run,1.98,4.28);
  const fallBack=throughCloud?ease(run,2.24,3.97):0;
  const trail=9+6*follow+15*clearSky+34*drift+24*fallBack;
  const side=2.9-2.8*follow;
  const angle=T.MathUtils.lerp(azimuth,Math.atan2(side,-trail),pass);
  const radius=T.MathUtils.lerp(range,Math.hypot(side,trail),pass)-3.56*flank;
  const forward=apronZ+distance;
  p.set(Math.sin(angle)*radius+lateral*.64,
   T.MathUtils.lerp(h,height+3.13+follow*1.28+altitude*.85,pass)+.75*flank,
   forward+Math.cos(angle)*radius);
  cam.lookAt(lateral*.7,T.MathUtils.lerp(y,height+1.54,pass)-.39*flank+altitude-trail*(.065*clearSky+.092*drift),
   forward+1.1*pass*pass);
  if(throughCloud&&run>2.24){
   // Ease out of the climb and keep moving forward along the two wakes.
   // The focus stays at the point of entry once the jet is inside.
   const anchor=flyout(cloudEntry);
   const settle=ease(run,cloudEntry-.26,cloudEntry+.28);
   const x=T.MathUtils.lerp(lateral,anchor.lateral,settle);
   const up=T.MathUtils.lerp(altitude,anchor.altitude,settle);
   p.y=height+4.41+up*.85;
   p.x=side+x*.64;
   const to=T.MathUtils.lerp(forward,apronZ+anchor.distance,settle);
   cam.lookAt(x*.7,height+1.54+up-(to-p.z)*(.065*clearSky+.092*drift),to+1.1);
  }
  cam.fov=T.MathUtils.lerp(cam.fov,49+14*follow-22*clearSky,pass)+13*flank;

  // Spring response starts at zero displacement. The second, smaller
  // bounce follows the first kick. All axes settle before the fly-by.
  const pulse=Math.exp(-run*8.8)*(1-ease(run,.28,.49));
  cam.translateY(pulse*(.176*Math.sin(run*53)+.043*Math.sin(run*107)));
  cam.translateX(-.052*pulse*Math.sin(run*71));
  cam.translateZ(.13*pulse*Math.sin(run*26));
  cam.rotateZ(.012*pulse*Math.sin(run*45));
 }
 const shock=Math.max(0,Math.sin((t-lock)*45)*Math.exp(-Math.abs(t-lock)*9))*.012;
 cam.rotateZ(-.045*approach*(1-climb)+shock);
 cam.fov*=Math.max(1,Math.min(1.3,1.84/cam.aspect))**approach;
 cam.updateProjectionMatrix();m[8]=ox*(1-approach);m[9]=oy*(1-approach);
 cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
 cam.updateMatrixWorld(true);
}
