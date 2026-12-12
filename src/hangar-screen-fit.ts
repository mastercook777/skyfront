// Pixel coordinates registered against the original 1672×941 P10 painting.
 // TL, TR, BR, BL, in order. The first upper monitor is cropped by the source edge.
export type Point=readonly [number,number];
export type Quad=readonly [Point,Point,Point,Point];
export const OVERHEAD:readonly Quad[]=[
 [[722,-3],[827,10],[793,105],[690,94]],
 [[841,13],[948,25],[915,120],[808,108]],
 [[960,28],[1056,40],[1014,133],[927,121]],
];
export const CONSOLES:readonly Quad[]=[
 [[319,650],[490,647],[525,721],[353,725]],
 [[1129,640],[1290,635],[1330,707],[1170,712]],
];
function lerp(a:Point,b:Point,t:number):Point{return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];}
export function quadPoint(q:Quad,u:number,v:number):Point{return lerp(lerp(q[0],q[1],u),lerp(q[3],q[2],u),v);}
function path(c:CanvasRenderingContext2D,q:Quad){c.beginPath();c.moveTo(...q[0]);for(let i=1;i<4;i++)c.lineTo(...q[i]);c.closePath();}
// Source glass is not a parallelogram. Clip to ALL four corners, then map
// narrow horizontal strips to the interpolated sides. Small strip overlap
// suppresses antialias seams; the outer clip is the only alpha boundary.
export function paintScreen(target:CanvasRenderingContext2D,texture:HTMLCanvasElement,q:Quad){
 target.save();path(target,q);target.clip();target.fillStyle='#0b2636';target.fill();
 const w=texture.width,h=texture.height,bands=12;
 for(let i=0;i<bands;i++){
  const y0=Math.max(0,Math.floor(h*i/bands)-1),y1=Math.min(h,Math.ceil(h*(i+1)/bands)+1);
  const t0=y0/h,t1=y1/h,mid=(t0+t1)/2;
  const a=quadPoint(q,0,t0),b=quadPoint(q,0,t1),l=quadPoint(q,0,mid),r=quadPoint(q,1,mid);
  target.save();
  target.transform((r[0]-l[0])/w,(r[1]-l[1])/w,(b[0]-a[0])/(y1-y0),(b[1]-a[1])/(y1-y0),a[0],a[1]);
  target.drawImage(texture,0,y0,w,y1-y0,0,0,w,y1-y0);
  target.restore();
 }
 target.restore();
}
