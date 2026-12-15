import {walkable,findPath,type Point} from './map';
export const OUTPOST_CAPTURE_RADIUS=5.7;
export const captureWeight=(id:string)=>id==='infantry'?1:id==='rocket'?.5:0;
export const canCapture=(id:string)=>captureWeight(id)>0;
type Capturer={card:{id:string};root:{position:Point}};
export function capturePower(units:readonly Capturer[]){return units.reduce((n,u)=>n+captureWeight(u.card.id),0);}
export function captureRole(units:readonly Capturer[]):'infantry'|'rocket'{return units.filter(u=>u.card.id==='rocket').length*.5>units.filter(u=>u.card.id==='infantry').length?'rocket':'infantry';}
const d=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.z-b.z);
// Cache a reachable interior anchor per unit, not the nearest arbitrary
// navigation cell outside the ring. Retry a different anchor on stalls.
type Anchor={center:Point;radius:number;goal:Point|null;last:Point;elapsed:number;retry:number;rejected:Point[]};
export class CaptureNavigator{
 private states=new WeakMap<Capturer,Anchor>();
 reset(){this.states=new WeakMap();}
 drop(u:Capturer){this.states.delete(u);}
 goal(u:Capturer,center:Point,radius:number,dt:number,side:1|-1,allies:readonly Capturer[]=[]):Point|null{
  const p=u.root.position;
  if(d(p,center)<radius-.25&&walkable(p.x,p.z)){this.states.delete(u);return {x:p.x,z:p.z};}
  let s=this.states.get(u);
  if(!s||d(s.center,center)>.1||s.radius!==radius){s={center:{...center},radius,goal:null,last:{x:p.x,z:p.z},elapsed:0,retry:0,rejected:[]};this.states.set(u,s);}
  s.elapsed+=dt;s.retry-=dt;
  if(s.elapsed>=1.5){
   if(s.goal&&d(p,s.last)<.3){s.rejected.push(s.goal);s.goal=null;s.retry=0;}
   s.elapsed=0;s.last={x:p.x,z:p.z};
  }
  if(s.goal&&walkable(s.goal.x,s.goal.z))return s.goal;
  if(s.retry>0)return null;
  s.retry=.8;
  const candidates:Point[]=[];
  // Integer cells match the navigation grid; allow a margin from the ring.
  for(let x=Math.ceil(center.x-radius);x<=center.x+radius;x++)for(let z=Math.ceil(center.z-radius);z<=center.z+radius;z++){
   const q={x,z};if(d(q,center)<radius-.65&&walkable(x,z))candidates.push(q);
  }
  const score=(q:Point)=>d(p,q)+.08*side*q.x+allies.reduce((n,v)=>{if(v===u)return n;const target=this.states.get(v)?.goal??v.root.position;return n+Math.max(0,1.6-d(target,q))*2;},0);candidates.sort((a,b)=>score(a)-score(b));
  if(!candidates.length)return null;
  const fresh=candidates.filter(q=>!s!.rejected.some(r=>d(r,q)<.4));
  if(!fresh.length)s.rejected=[];
  for(const q of (fresh.length?fresh:candidates).slice(0,8)){
   const path=findPath(p.x,p.z,q.x,q.z),end=path.at(-1);
   if(end&&d(end,center)<radius-.35){s.goal=q;return q;}
   s.rejected.push(q);
  }
  return null;
 }
}
export function captureOpportunity(u:Capturer,center:Point,owned:boolean,hostile:boolean,rally:boolean,assault:boolean){
 if(!canCapture(u.card.id)||owned)return false;
 const near=d(u.root.position,center)<15;
 return (!rally&&!assault)||near&&!hostile;
}
