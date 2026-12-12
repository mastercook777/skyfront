// P16 reference-space projection. Coordinates refer to the approved 1672×941
// painted cabin. The image plane is independent of viewport cover crop.
export const HOLO_W=1672,HOLO_H=941;
export const FIELD_WINDOW={left:490,right:1230,top:205,bottom:605} as const;
export const EMITTER={x:846,y:709} as const;
export type P=[number,number];
export function projectHolo(x:number,z:number,h=0):P{
 const depth=1-z*.0017;
 return [848+(x*4.95+z*.83)/depth,432+(z*2.68+x*.14-h*5.8)/depth];
}
export type Drill='flight'|'lock'|'airlift';
export function drillSample(time:number){
 const t=((time%18)+18)%18,index=Math.min(2,Math.floor(t/6)),u=(t-index*6)/6;
 return {index,kind:(['flight','lock','airlift'] as const)[index],u,fade:Math.min(1,u*12,(1-u)*12)};
}

// Keep the entire projected fighter inside the demonstration field, including
// its silhouette radius. Avoid the title and phase strip above y=306.
export const DRILL_SAFE={left:500,right:1220,top:307,bottom:554} as const;
export function flightDemoPoint(u:number):P{return projectHolo(-39+78*u,13+8*Math.sin(u*Math.PI),6+6*Math.sin(u*Math.PI));}
export const FLIGHT_MODEL_RADIUS=90;
