import {defenseBlocked,repairBlocked} from './warfield-layout';
import {facilityBlocked} from './facility-layout';
import {citySites,structureHeight,type Structure} from './city-layout';
export const POST_X=0;
export const LIMIT_X=60,LIMIT_Z=39,HQ_X=54,FIELD_X=66,FIELD_Z=45;
export const LANES=[-28,0,28] as const;
export const nearestLane=(z:number)=>LANES.reduce((a,b)=>Math.abs(z-a)<=Math.abs(z-b)?a:b);
export const CHANNELS=[-12,12] as const;
export const isWater=(x:number,z:number)=>scenario?scenario.water(x,z):CHANNELS.some(c=>Math.abs(x-c)<2.75)&&Math.abs(z-nearestLane(z))>1.65;
export const homePads=[{card:'infantry',x:-HQ_X+7.5,z:0},{card:'tank',x:-HQ_X+7.5,z:5.4},{card:'artillery',x:-HQ_X+7.5,z:-5.4},{card:'aa',x:-HQ_X,z:-7.2},{card:'repair',x:-HQ_X,z:7.2}] as const;
export const sectors=[{name:'A',title:'BARRACKS',z:-28,cards:['infantry']},{name:'B',title:'MOTOR POOL',z:0,cards:['tank','repair']},{name:'C',title:'ARSENAL',z:28,cards:['artillery','aa']}] as const;
export const frontPads=sectors.flatMap(s=>s.cards.map((card,i)=>({card,x:s.cards.length===1?0:i===0?-2.55:2.55,z:s.z+(s.z===28?-4.8:4.8),post:s.name})));
export type Point={x:number;z:number};
// The runtime owns one battlefield. Rebuild shared A* and landing caches on both edges.
export interface ScenarioGround {
 // Large scenarios opt into their own A* grid separately from deployment bounds.
 elevation?(x:number,z:number):number
 navigationBounds?:Readonly<Point>
 fieldBounds?:Readonly<{x:number;z:number}>
 water(x:number,z:number):boolean
 clear(x:number,z:number):boolean
 altitude(x:number,z:number,base:number):number
}
let scenario:ScenarioGround|undefined;
export function useScenario(ground:ScenarioGround){
 if(scenario)throw Error('A battlefield is already active');
 resizeGrid(ground.navigationBounds);scenario=ground;navRevision++;gridDirty=true;
 return ()=>{if(scenario===ground){resizeGrid();scenario=undefined;navRevision++;gridDirty=true;}};
}
const solids=new Set<Structure>(citySites);let navRevision=0;let gridDirty=true;
export function setCitySolid(s:Structure,solid:boolean){if(!citySites.includes(s)||solids.has(s)===solid)return;if(solid)solids.add(s);else solids.delete(s);navRevision++;gridDirty=true;}
export function cityBlocked(x:number,z:number,padding=.55){for(const s of solids)if(Math.abs(x-s.x)<s.w/2+padding&&Math.abs(z-s.z)<s.d/2+padding)return true;return false;}
// Aircraft automatically clear roof height, with a smooth approach margin.
export function heightOverRoof(dx:number,dz:number,roof:number,base:number){
 const d=Math.hypot(Math.max(0,dx-1.8),Math.max(0,dz-1.8));
 const t=Math.max(0,1-d/5);
 return base+Math.max(0,roof+1.15-base)*t*t*(3-2*t);
}
export function cityFlightHeight(x:number,z:number,base:number){if(scenario)return scenario.altitude(x,z,base);let h=base;for(const s of solids)h=Math.max(h,heightOverRoof(Math.abs(x-s.x)-s.w/2,Math.abs(z-s.z)-s.d/2,structureHeight(s),base));return h;}
export const groundY=(x:number,z:number)=>scenario?.elevation?.(x,z)??0;
const standardBounds={x:LIMIT_X,z:LIMIT_Z};
export const deploymentBounds=()=>scenario?.fieldBounds??standardBounds;
export function walkable(x:number,z:number){
 const b=deploymentBounds();
 if(x< -b.x||x>b.x||z< -b.z||z>b.z)return false;
 if(scenario)return scenario.clear(x,z);
 if(CHANNELS.some(c=>Math.abs(x-c)<3.15)&&Math.abs(z-nearestLane(z))>1.25)return false;
 if(facilityBlocked(x,z,HQ_X,LANES))return false;
 return !defenseBlocked(x,z)&&!repairBlocked(x,z)&&!cityBlocked(x,z);
}
export function safeStep(x:number,z:number,dx:number,dz:number):Point{
 // A restored building may cover an existing unit. Recover to the closest legal cell.
 if(!walkable(x,z)){const n=nearestCell(x,z);return n<0?{x,z}:coord(n);}
 // Swept incremental slide: never jump through a narrow obstacle on a long frame.
 const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.20));
 for(let i=0;i<steps;i++){const a=dx/steps,b=dz/steps;if(walkable(x+a,z+b)){x+=a;z+=b;}else if(walkable(x+a,z))x+=a;else if(walkable(x,z+b))z+=b;}
 return {x,z};
}
let nx:number=LIMIT_X,nz:number=LIMIT_Z;
let W=nx*2+1,H=nz*2+1,N=W*H;
const idx=(x:number,z:number)=>(z+nz)*W+x+nx;
const coord=(i:number):Point=>({x:i%W-nx,z:Math.floor(i/W)-nz});
let grid=new Uint8Array(N),edgeKnown=new Uint16Array(N),edgeValid=new Uint16Array(N);
function resizeGrid(bounds:Readonly<Point>=standardBounds){
 if(bounds.x===nx&&bounds.z===nz)return;
 nx=bounds.x;nz=bounds.z;W=nx*2+1;H=nz*2+1;N=W*H;
 grid=new Uint8Array(N);edgeKnown=new Uint16Array(N);edgeValid=new Uint16Array(N);
 landingCells=new Uint8Array(N);
}
function refreshGrid(){if(!gridDirty)return;edgeKnown.fill(0);edgeValid.fill(0);for(let i=0;i<N;i++){const p=coord(i);grid[i]=walkable(p.x,p.z)?1:0;}gridDirty=false;}
function nearestCell(x:number,z:number,reachable=false){
 refreshGrid();
 const sx=Math.max(-nx,Math.min(nx,Math.round(x))),sz=Math.max(-nz,Math.min(nz,Math.round(z)));
 let best=-1,d=Infinity;
 for(let j=-5;j<=5;j++)for(let i=-5;i<=5;i++){
  const a=sx+i,b=sz+j;if(a< -nx||a>nx||b< -nz||b>nz)continue;
  const n=idx(a,b),dd=(a-x)**2+(b-z)**2;if(grid[n]&&dd<d&&(!reachable||lineClear({x,z},{x:a,z:b}))){best=n;d=dd;}
 }return best;
}
export function lineClear(a:Point,b:Point){
 const n=Math.max(1,Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)*8));
 for(let i=0;i<=n;i++){const t=i/n;if(!walkable(a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t))return false;}return true;
}
export function findPath(x:number,z:number,tx:number,tz:number):Point[]{
 const start=nearestCell(x,z,walkable(x,z)),goal=nearestCell(tx,tz);if(start<0||goal<0)return [];
 const dest=coord(goal),origin={x,z};
 if(lineClear(origin,dest))return [dest];
 const g=new Float32Array(N).fill(Infinity),parent=new Int32Array(N).fill(-1),closed=new Uint8Array(N);
 const heap:{n:number;f:number}[]=[];
 function push(n:number,f:number){let i=heap.length;heap.push({n,f});while(i>0){const p=(i-1)>>1;if(heap[p].f<=f)break;heap[i]=heap[p];i=p;}heap[i]={n,f};}
 function pop(){const top=heap[0],last=heap.pop()!;if(heap.length){let i=0;while(i*2+1<heap.length){let c=i*2+1;if(c+1<heap.length&&heap[c+1].f<heap[c].f)c++;if(heap[c].f>=last.f)break;heap[i]=heap[c];i=c;}heap[i]=last;}return top.n;}
 const h=(a:Point)=>Math.hypot(a.x-dest.x,a.z-dest.z);
 g[start]=0;push(start,h(coord(start)));
 while(heap.length){
  const n=pop();if(closed[n])continue;closed[n]=1;if(n===goal)break;
  const a=coord(n);
  for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){
   if(!dx&&!dz)continue;const xx=a.x+dx,zz=a.z+dz;if(xx< -nx||xx>nx||zz< -nz||zz>nz)continue;
   const j=idx(xx,zz);if(!grid[j]||closed[j]||dx&&dz&&(!grid[idx(a.x+dx,a.z)]||!grid[idx(a.x,a.z+dz)]))continue;
   const bit=1<<((dz+1)*3+dx+1);if(!(edgeKnown[n]&bit)){edgeKnown[n]|=bit;if(lineClear(a,{x:xx,z:zz}))edgeValid[n]|=bit;}if(!(edgeValid[n]&bit))continue;
   const cost=g[n]+(dx&&dz?Math.SQRT2:1);if(cost>=g[j])continue;g[j]=cost;parent[j]=n;push(j,cost+h({x:xx,z:zz}));
  }
 }
 if(!closed[goal])return [];
 const raw:Point[]=[];for(let n=goal;n!==-1;n=parent[n]){raw.push(coord(n));if(n===start)break;}raw.reverse();
 // Smooth only across traversable terrain; retain corners where bridges/buildings require them.
 const result:Point[]=[];let anchor=origin,i=0;
 while(i<raw.length){let next=i;while(next+1<raw.length&&lineClear(anchor,raw[next+1]))next++;result.push(raw[next]);anchor=raw[next];i=next+1;}
 return result;
}
export type Navigator={path:Point[];goalX:number;goalZ:number;retry:number;lastX:number;lastZ:number;revision:number;stalled:boolean};
export const navigator=():Navigator=>({path:[],goalX:Infinity,goalZ:Infinity,retry:0,lastX:Infinity,lastZ:Infinity,revision:-1,stalled:false});
export function waypoint(nav:Navigator,x:number,z:number,tx:number,tz:number,dt:number):Point|null{
 nav.retry-=dt;
 const origin={x,z};
 if(!walkable(x,z)){const cell=nearestCell(x,z);nav.path=[];nav.retry=0;return cell<0?null:coord(cell);}
 const changed=Math.hypot(tx-nav.goalX,tz-nav.goalZ)>1.5;
 const stalled=nav.retry<=0&&nav.path.length>0&&Math.hypot(x-nav.lastX,z-nav.lastZ)<.4;
 if(nav.revision!==navRevision||changed||nav.retry<=0&&(!nav.path.length||stalled)){
  nav.stalled=stalled;nav.revision=navRevision;nav.path=findPath(x,z,tx,tz);nav.goalX=tx;nav.goalZ=tz;nav.retry=1.25;nav.lastX=x;nav.lastZ=z;
 }else if(nav.retry<=0){nav.stalled=false;nav.retry=1.25;nav.lastX=x;nav.lastZ=z;}
 // Never discard a corner merely because the unit is close: the next segment
 // must actually be visible from its current continuous position.
 while(nav.path.length){
  const d=Math.hypot(x-nav.path[0].x,z-nav.path[0].z);
  if(d>.35)break;
  if(nav.path.length>1){if(!lineClear(origin,nav.path[1]))break;}
  else if(d>.08)break;
  nav.path.shift();
 }
 if(nav.path.length)return nav.path[0];
 return walkable(tx,tz)&&Math.hypot(tx-x,tz-z)>.10&&lineClear(origin,{x:tx,z:tz})?{x:tx,z:tz}:null;
}
// Soft separation may not steer a moving unit backwards into a wall or skip a
// corner. Near corners and during a stalled retry, follow the actual route.
export function routeStep(nav:Navigator,x:number,z:number,goal:Point,speedStep:number,ax=0,az=0):Point{
 const dx=goal.x-x,dz=goal.z-z,d=Math.hypot(dx,dz);if(d<.015)return {x,z};
 const v=Math.min(d,speedStep),ux=dx/d,uz=dz/d,direct=safeStep(x,z,ux*v,uz*v);
 if(nav.stalled||d<.9||Math.hypot(ax,az)<.001)return direct;
 const a=Math.hypot(ax,az),scale=Math.min(1,d*.35/a),sx=dx+ax*scale,sz=dz+az*scale,len=Math.hypot(sx,sz);
 const steered=safeStep(x,z,sx/len*v,sz/len*v);
 const progress=(p:Point)=>(p.x-x)*ux+(p.z-z)*uz;
 return progress(steered)>=Math.max(v*.55,progress(direct)*.85)?steered:direct;
}
// Resolve an occupied flight anchor to a nearby clear landing footprint.
export const canLand=(a:number,b:number)=>walkable(a,b)&&walkable(a+.55,b)&&walkable(a-.55,b)&&walkable(a,b+.55)&&walkable(a,b-.55);
// Integer fallback footprints are static until the city collision revision changes.
let landingCells=new Uint8Array(N);let landingRevision=-1;
function cachedLandingCell(x:number,z:number){
 if(x< -nx||x>nx||z< -nz||z>nz)return false;
 if(landingRevision!==navRevision){landingCells.fill(0);landingRevision=navRevision;}
 const i=idx(x,z);if(!landingCells[i])landingCells[i]=canLand(x,z)?1:2;
 return landingCells[i]===1;
}
export function landingPoint(x:number,z:number):Point|null{
 if(canLand(x,z))return {x,z};
 let best:Point|null=null,d=Infinity;
 for(let i=-6;i<=6;i++)for(let j=-6;j<=6;j++){const a=Math.round(x)+i,b=Math.round(z)+j,dd=(a-x)**2+(b-z)**2;if(dd<d&&cachedLandingCell(a,b)){best={x:a,z:b};d=dd;}}
 return best;
}
