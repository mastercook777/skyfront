// P18: common pinhole camera in 1672×941 painted cabin reference coordinates.
export const HOLO_W=1672,HOLO_H=941;
// The optical volume may cross the central window sill, in FRONT of it.
export const FIELD_WINDOW={left:490,right:1230,top:205,bottom:650} as const;
export const EMITTER={x:846,y:709,lensY:670} as const;
export type P=[number,number];
export type OpticalMode='operation'|'simulator';
export const opticalPose={
 operation:{cx:846,cy:522,scale:4.1,yaw:.07,pitch:.48,distance:390},
 simulator:{cx:846,cy:544,scale:3.9,yaw:.07,pitch:.48,distance:390}
} as const;
export function projectHolo(x:number,z:number,h=0,mode:OpticalMode='operation'):P{
 const p=opticalPose[mode],u=Math.cos(p.yaw)*x+Math.sin(p.yaw)*z,v=-Math.sin(p.yaw)*x+Math.cos(p.yaw)*z,hy=h*1.45;
 const depth=1-(Math.cos(p.pitch)*v+Math.sin(p.pitch)*hy)/p.distance;
 return [p.cx+p.scale*u/depth,p.cy+p.scale*(Math.sin(p.pitch)*v-Math.cos(p.pitch)*hy)/depth];
}
// Axis intersects the underside, not the near rim of a window-facing screen.
export function opticalBeam(mode:OpticalMode){
 const w=mode==='operation'?17:12;
 return {origin:[EMITTER.x,EMITTER.lensY] as P,center:projectHolo(0,0,-3,mode),left:projectHolo(-w,0,-3,mode),right:projectHolo(w,0,-3,mode)};
}
export type Drill='flight'|'lock'|'airlift';
export function drillSample(time:number){
 const t=((time%18)+18)%18,index=Math.min(2,Math.floor(t/6)),u=(t-index*6)/6;
 return {index,kind:(['flight','lock','airlift'] as const)[index],u,fade:Math.min(1,u*12,(1-u)*12)};
}
export const DRILL_SAFE={left:500,right:1220,top:307,bottom:590} as const;
export function flightDemoPoint(u:number):P{return projectHolo(-34+68*u,-3+8*Math.sin(u*Math.PI),15+5*Math.sin(u*Math.PI),'simulator');}
export const FLIGHT_MODEL_RADIUS=88;
