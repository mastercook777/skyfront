export const POST_X=0;
export const LIMIT_X=60,LIMIT_Z=39,HQ_X=54,FIELD_X=66,FIELD_Z=45;
export const LANES=[-28,0,28] as const;
export const nearestLane=(z:number)=>LANES.reduce((a,b)=>Math.abs(z-a)<=Math.abs(z-b)?a:b);
export const CHANNELS=[-12,12] as const;
export const isWater=(x:number,z:number)=>CHANNELS.some(c=>Math.abs(x-c)<2.75)&&Math.abs(z-nearestLane(z))>1.65;
export const homePads=[{card:'infantry',x:-HQ_X+7.5,z:0},{card:'tank',x:-HQ_X+7.5,z:5.4},{card:'artillery',x:-HQ_X+7.5,z:-5.4},{card:'aa',x:-HQ_X,z:-7.2},{card:'repair',x:-HQ_X,z:7.2}] as const;
export const sectors=[{name:'A',title:'BARRACKS',z:-28,cards:['infantry']},{name:'B',title:'MOTOR POOL',z:0,cards:['tank','repair']},{name:'C',title:'ARSENAL',z:28,cards:['artillery','aa']}] as const;
export const frontPads=sectors.flatMap(s=>s.cards.map((card,i)=>({card,x:s.cards.length===1?0:i===0?-2.55:2.55,z:s.z+(s.z===28?-4.8:4.8),post:s.name})));
export type Point={x:number;z:number};
export function walkable(x:number,z:number){
 if(x< -LIMIT_X||x>LIMIT_X||z< -LIMIT_Z||z>LIMIT_Z)return false;
 if(CHANNELS.some(c=>Math.abs(x-c)<3.15)&&Math.abs(z-nearestLane(z))>1.25)return false;
 if(LANES.some(l=>Math.abs(x-POST_X)<1.65&&Math.abs(z-l)<1.65))return false;
 if(Math.abs(Math.abs(x)-HQ_X)<4.6&&Math.abs(z)<3.9)return false;
 return true;
}
export function safeStep(x:number,z:number,dx:number,dz:number):Point{
 // Allow recovery if a unit starts inside a blocked cell, otherwise never step through it.
 if(!walkable(x,z)||walkable(x+dx,z+dz))return {x:x+dx,z:z+dz};
 if(walkable(x+dx,z))return {x:x+dx,z};
 if(walkable(x,z+dz))return {x,z:z+dz};
 return {x,z};
}
const W=LIMIT_X*2+1,H=LIMIT_Z*2+1,N=W*H;
const idx=(x:number,z:number)=>(z+LIMIT_Z)*W+x+LIMIT_X;
const coord=(i:number):Point=>({x:i%W-LIMIT_X,z:Math.floor(i/W)-LIMIT_Z});
const grid=Array.from({length:N},(_,i)=>{const p=coord(i);return walkable(p.x,p.z);});
function nearestCell(x:number,z:number){
 const sx=Math.max(-LIMIT_X,Math.min(LIMIT_X,Math.round(x))),sz=Math.max(-LIMIT_Z,Math.min(LIMIT_Z,Math.round(z)));
 let best=-1,d=Infinity;
 for(let j=-5;j<=5;j++)for(let i=-5;i<=5;i++){
  const a=sx+i,b=sz+j;if(a< -LIMIT_X||a>LIMIT_X||b< -LIMIT_Z||b>LIMIT_Z)continue;
  const n=idx(a,b),dd=(a-x)**2+(b-z)**2;if(grid[n]&&dd<d){best=n;d=dd;}
 }return best;
}
function lineClear(a:Point,b:Point){
 const n=Math.max(1,Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)*4));
 for(let i=0;i<=n;i++){const t=i/n;if(!walkable(a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t))return false;}return true;
}
export function findPath(x:number,z:number,tx:number,tz:number):Point[]{
 const start=nearestCell(x,z),goal=nearestCell(tx,tz);if(start<0||goal<0)return [];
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
   if(!dx&&!dz)continue;const xx=a.x+dx,zz=a.z+dz;if(xx< -LIMIT_X||xx>LIMIT_X||zz< -LIMIT_Z||zz>LIMIT_Z)continue;
   const j=idx(xx,zz);if(!grid[j]||closed[j]||dx&&dz&&(!grid[idx(a.x+dx,a.z)]||!grid[idx(a.x,a.z+dz)]))continue;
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
export type Navigator={path:Point[];goalX:number;goalZ:number;retry:number;lastX:number;lastZ:number};
export const navigator=():Navigator=>({path:[],goalX:Infinity,goalZ:Infinity,retry:0,lastX:Infinity,lastZ:Infinity});
export function waypoint(nav:Navigator,x:number,z:number,tx:number,tz:number,dt:number):Point|null{
 nav.retry-=dt;
 const changed=Math.hypot(tx-nav.goalX,tz-nav.goalZ)>1.5;
 if(changed||nav.retry<=0&&(!nav.path.length||Math.hypot(x-nav.lastX,z-nav.lastZ)<.4)){
  nav.path=findPath(x,z,tx,tz);nav.goalX=tx;nav.goalZ=tz;nav.retry=1.25;nav.lastX=x;nav.lastZ=z;
 }else if(nav.retry<=0){nav.retry=1.25;nav.lastX=x;nav.lastZ=z;}
 while(nav.path.length&&Math.hypot(x-nav.path[0].x,z-nav.path[0].z)<.35)nav.path.shift();
 return nav.path[0]??(walkable(tx,tz)&&lineClear({x,z},{x:tx,z:tz})?{x:tx,z:tz}:null);
}
