// P19: concept-approved player-facing optics in shared 1672×941 cabin coordinates.
export const HOLO_W=1672,HOLO_H=941;
// The optical volume may cross the central window sill, in FRONT of it.
export const FIELD_WINDOW={left:400,right:1292,top:205,bottom:650} as const;
// P23: shallow horizontal optical fixture on the painted console. The
// lens, upper housing, base bevel and front skirt have separate depths.
export const PROJECTOR_MOUNT={width:146,height:40,lensOffset:9,seatY:742,tableTop:726,tableFront:750,footprintBack:728,sourceBands:[0,34,56,68,86],mountedBands:[0,20,30,41,48]} as const;
export const EMITTER={x:846,y:PROJECTOR_MOUNT.seatY,lensY:PROJECTOR_MOUNT.seatY-PROJECTOR_MOUNT.height+PROJECTOR_MOUNT.lensOffset} as const;
// Retain the original alpha artwork; remap its structural depth bands
// rather than rotate or merely translate the tall source sprite.
export function projectorBands(){
 const m=PROJECTOR_MOUNT;
 return m.sourceBands.slice(0,-1).map((from,i)=>({from,to:m.sourceBands[i+1],top:m.mountedBands[i],bottom:m.mountedBands[i+1]}));
}
// Screen-readable legend, deliberately inset from the optical/window rim.
export const FORCE_LABELS={blueX:550,rivalX:1142,y:255,size:17} as const;
export type P=[number,number];
export type OpticalMode='operation'|'simulator';
export const opticalPose={
 operation:{cx:846,cy:399,scale:6.05,yaw:0,pitch:.53,distance:330},
 simulator:{cx:846,cy:500,scale:5,yaw:0,pitch:.49,distance:330}
} as const;
// P30: preserve the accepted pose envelope; fine sub-degree steps avoid
// visible stair-stepping while allowing the settled relief cache to be reused.
export type OpticalTilt={yaw:number;pitch:number};
export const NEUTRAL_TILT:OpticalTilt={yaw:0,pitch:0};
export function opticalTilt(x:number,y:number):OpticalTilt{
 const steps=(v:number,limit:number)=>(Math.round(Math.max(-limit,Math.min(limit,v))*20)||0)*Math.PI/3600;
 return {yaw:steps(x*.8,4),pitch:steps(-y*2.5/3,2.5)};
}
export function opticalInterval(next:OpticalTilt,previous:OpticalTilt){
 return next.yaw!==previous.yaw||next.pitch!==previous.pitch?1000/30:1000/15;
}
export function projectHolo(x:number,z:number,h=0,mode:OpticalMode='operation',tilt=NEUTRAL_TILT):P{
 const p=opticalPose[mode],yaw=p.yaw+tilt.yaw,pitch=p.pitch+tilt.pitch;
 const u=Math.cos(yaw)*x+Math.sin(yaw)*z,v=-Math.sin(yaw)*x+Math.cos(yaw)*z,hy=h*1.45;
 const depth=1-(Math.cos(pitch)*v+Math.sin(pitch)*hy)/p.distance;
 return [p.cx+p.scale*u/depth,p.cy+p.scale*(Math.sin(pitch)*v-Math.cos(pitch)*hy)/depth];
}
// Full surface footprint receives rays from the actual lens.
export function opticalBeam(mode:OpticalMode,tilt=NEUTRAL_TILT){
 const w=mode==='operation'?62:41,d=mode==='operation'?41:27;
 const corners=[projectHolo(-w,-d,-3,mode,tilt),projectHolo(w,-d,-3,mode,tilt),projectHolo(w,d,-3,mode,tilt),projectHolo(-w,d,-3,mode,tilt)];
 const footprint=mode==='operation'?corners:Array.from({length:48},(_,i)=>{const a=i*Math.PI/24;return projectHolo(39*Math.cos(a),39*Math.sin(a),-3,mode,tilt);});
 return {origin:[EMITTER.x,EMITTER.lensY] as P,center:projectHolo(0,0,-3,mode,tilt),left:corners[3],right:corners[2],corners,footprint};
}
export type Drill='flight'|'lock'|'airlift';
export function drillSample(time:number){
 const t=((time%18)+18)%18,index=Math.min(2,Math.floor(t/6)),u=(t-index*6)/6;
 return {index,kind:(['flight','lock','airlift'] as const)[index],u,fade:Math.min(1,u*12,(1-u)*12)};
}
export const DRILL_SAFE={left:450,right:1250,top:280,bottom:630} as const;
export function flightDemoPoint(u:number,tilt=NEUTRAL_TILT):P{return projectHolo(-34+68*u,-3+8*Math.sin(u*Math.PI),13+4*Math.sin(u*Math.PI),'simulator',tilt);}
export const FLIGHT_MODEL_RADIUS=104;
