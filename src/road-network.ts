// One authored road network for the terrain raster, minimap, ground surface and forest speed.
export type RoadPoint=readonly [number,number];
export type RoadKind='arterial'|'street'|'track'|'service';
export type Road={id:string;kind:RoadKind;width:number;points:readonly RoadPoint[]};
type Draft=Road&{bend?:number};
const draft:Draft[]=[
 {id:'military-main',kind:'arterial',width:3.7,points:[[-54,0],[54,0]]},
 {id:'north-crossing',kind:'street',width:3.2,points:[[-17,-28],[-12,-28],[0,-28],[12,-28],[17,-28]]},
 {id:'south-crossing',kind:'street',width:3.2,points:[[-17,28],[-12,28],[0,28],[12,28],[17,28]]},
];
const local:Draft[]=[
 // North: curved access from base, a short urban main street and dead-end service branches.
 {id:'north-main',kind:'street',width:3.2,bend:1.8,points:[[54,-18],[49,-19],[44,-24],[41,-28],[17,-28]]},
 {id:'north-city-access',kind:'street',width:2.5,bend:1.5,points:[[46,0],[45,-8],[46,-15],[44,-24]]},
 {id:'north-west-service',kind:'service',width:1.7,bend:1.1,points:[[21,-28],[21,-23],[22,-18],[24,-15]]},
 {id:'north-alley',kind:'service',width:1.5,bend:.7,points:[[32,-28],[33,-31],[33,-33]]},
 {id:'north-loading',kind:'service',width:1.8,bend:.8,points:[[41,-28],[43,-33],[43,-36]]},
 // South: no paved grid. A meandering gravel lane leads to the existing bridge approach.
 {id:'south-main',kind:'track',width:2.65,bend:2.8,points:[[47,0],[46,9],[44,15],[40,19],[36,24],[32,27],[26,30],[21,28],[17,28]]},
 {id:'woodland-branch',kind:'track',width:1.65,bend:1.4,points:[[21,28],[19.5,23],[22,17],[27,13],[30,12]]},
 {id:'southern-farm',kind:'track',width:1.65,bend:1.0,points:[[26,30],[25,34],[25,37]]},
 {id:'south-depot',kind:'track',width:1.7,bend:1.0,points:[[36,24],[41,29],[42,35],[41,36]]},
 // Short base branches terminate at dispatch parking, not at the map edge.
 {id:'base-north',kind:'service',width:2.7,bend:.8,points:[[49,0],[49,-5.4],[51,-7.1],[55,-7.1]]},
 {id:'base-south',kind:'service',width:2.7,bend:.8,points:[[49,0],[49,5.4],[51,7.1],[55,7.1]]},
 // Inner repair roads are deliberately disconnected from the two riverbanks.
 {id:'repair-north',kind:'service',width:1.9,bend:1.1,points:[[5,-28],[5,-22],[4.7,-18],[4,-14]]},
 {id:'repair-south',kind:'track',width:1.7,bend:1.1,points:[[5,0],[6,5],[5,9],[4,14]]},
];
for(const side of [-1,1])for(const r of local)draft.push({...r,id:r.id+(side<0?'-blue':'-orange'),points:r.points.map(([x,z])=>[x*side,z] as const)});
function rounded(points:readonly RoadPoint[],radius:number):RoadPoint[]{
 const result:RoadPoint[]=[points[0]];
 for(let i=1;i<points.length-1;i++){const a=points[i-1],b=points[i],c=points[i+1],la=Math.hypot(a[0]-b[0],a[1]-b[1]),lc=Math.hypot(c[0]-b[0],c[1]-b[1]),r=Math.min(radius,la*.35,lc*.35);
  if(!r){result.push(b);continue;}const p:RoadPoint=[b[0]+(a[0]-b[0])*r/la,b[1]+(a[1]-b[1])*r/la],q:RoadPoint=[b[0]+(c[0]-b[0])*r/lc,b[1]+(c[1]-b[1])*r/lc];
  for(let j=0;j<=5;j++){const t=j/5,u=1-t;result.push([u*u*p[0]+2*u*t*b[0]+t*t*q[0],u*u*p[1]+2*u*t*b[1]+t*t*q[1]]);}
 }
 result.push(points[points.length-1]);return result;
}
export const roads:readonly Road[]=draft.map(r=>({...r,points:rounded(r.points,r.bend??0)}));
type Segment={road:Road;ax:number;az:number;dx:number;dz:number;len:number;along:number};
const CELL=8,MAX_SEARCH=4.5,grid=new Map<string,Segment[]>();
const key=(x:number,z:number)=>x+','+z;
for(const road of roads){let along=0;for(let i=1;i<road.points.length;i++){const [ax,az]=road.points[i-1],[bx,bz]=road.points[i],dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz);if(len<.00001)continue;const seg={road,ax,az,dx,dz,len,along};along+=len;
 const pad=road.width/2+MAX_SEARCH;
 for(let x=Math.floor((Math.min(ax,bx)-pad)/CELL);x<=Math.floor((Math.max(ax,bx)+pad)/CELL);x++)for(let z=Math.floor((Math.min(az,bz)-pad)/CELL);z<=Math.floor((Math.max(az,bz)+pad)/CELL);z++){const k=key(x,z),a=grid.get(k)??[];a.push(seg);grid.set(k,a);}
}}
const priority:Record<RoadKind,number>={arterial:4,street:3,service:2,track:1};
export type RoadSample={road:Road;edge:number;center:number;along:number};
export function sampleRoad(x:number,z:number):RoadSample|null{
 let best:RoadSample|null=null,insidePriority=0;
 for(const s of grid.get(key(Math.floor(x/CELL),Math.floor(z/CELL)))??[]){const t=Math.max(0,Math.min(1,((x-s.ax)*s.dx+(z-s.az)*s.dz)/(s.len*s.len))),center=Math.hypot(x-s.ax-t*s.dx,z-s.az-t*s.dz),edge=center-s.road.width/2;if(edge>MAX_SEARCH)continue;
  const rank=edge<=0?priority[s.road.kind]:0;
  if(!best||rank>insidePriority||rank===insidePriority&&edge<best.edge){best={road:s.road,edge,center,along:s.along+t*s.len};insidePriority=rank;}
 }return best;
}
export const roadDistance=(x:number,z:number)=>Math.max(0,sampleRoad(x,z)?.edge??Infinity);
export const onRoad=(x:number,z:number,margin=0)=>(sampleRoad(x,z)?.edge??Infinity)<margin;
