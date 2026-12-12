// P17 reference-space projection. Coordinates refer to the approved 1672×941
// painted cabin. The image plane is independent of viewport cover crop.
export const HOLO_W=1672,HOLO_H=941;
export const FIELD_WINDOW={left:490,right:1230,top:205,bottom:605} as const;
export const EMITTER={x:846,y:709} as const;
export type P=[number,number];
export type OpticalMode='operation'|'simulator';
// Near edge expands towards the viewer; transverse axis follows the console's
// shallow rightward slope. Two footprints share one physical emitter axis.
export const opticalPose={
 operation:{cx:846,cy:451,sx:4.55,skew:.43,sz:2.53,roll:.17,depth:.0029,height:5.8},
 simulator:{cx:846,cy:443,sx:4.35,skew:.35,sz:2.45,roll:.14,depth:.0025,height:5.8}
} as const;
export function projectHolo(x:number,z:number,h=0,mode:OpticalMode='operation'):P{
 const p=opticalPose[mode],depth=1-z*p.depth;
 return [p.cx+(x*p.sx+z*p.skew)/depth,p.cy+(z*p.sz+x*p.roll-h*p.height)/depth];
}
// The cone follows the actual receiving footprint rather than a fixed point
// on the window; its origin is always the same lens on the central console.
export function opticalBeam(mode:OpticalMode){
 const z=mode==='operation'?34:40,w=mode==='operation'?34:23;
 return {origin:[EMITTER.x,EMITTER.y-10] as P,center:projectHolo(0,z,0,mode),
 left:projectHolo(-w,z,0,mode),right:projectHolo(w,z,0,mode)};
}
export type Drill='flight'|'lock'|'airlift';
export function drillSample(time:number){
 const t=((time%18)+18)%18,index=Math.min(2,Math.floor(t/6)),u=(t-index*6)/6;
 return {index,kind:(['flight','lock','airlift'] as const)[index],u,fade:Math.min(1,u*12,(1-u)*12)};
}

// Keep the entire projected fighter inside the demonstration field, including
// its silhouette radius. Avoid the title and phase strip above y=306.
export const DRILL_SAFE={left:500,right:1220,top:307,bottom:554} as const;
export function flightDemoPoint(u:number):P{return projectHolo(-39+78*u,13+8*Math.sin(u*Math.PI),6+6*Math.sin(u*Math.PI),'simulator');}
export const FLIGHT_MODEL_RADIUS=90;
