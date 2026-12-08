import {homePads,frontPads,HQ_X,nearestLane,walkable} from './map';
import type {Card} from './army';
import type {Territory,Post} from './territory';
export type Side='blue'|'orange';
export type Supply={card:Card['id'];x:number;z:number;post:string|null};
export function supplies(side:Side,territory:Territory):Supply[]{
 return [...homePads.map(p=>({...p,x:side==='blue'?p.x:-p.x,post:null})),...frontPads.filter(p=>territory.supplyReady(p.post,side))];
}
export function selectPost(posts:Post[],side:Side,forces:{lane:number}[],card:Card){
 const score=(p:Post)=>(p.owner===side?(card.id==='infantry'?7:2):p.owner==='neutral'?0:1)+forces.filter(u=>nearestLane(u.lane)===p.z).length*1.5;
 return [...posts].sort((a,b)=>score(a)-score(b))[0];
}
export function dispatchPoint(card:Card,side:Side,territory:Territory,lane:number){
 const dir=side==='blue'?1:-1;
 const candidates=supplies(side,territory).filter(p=>p.card===card.id);
 const p=candidates.sort((a,b)=>Math.hypot(a.x+dir*3.8,a.z-lane)-Math.hypot(b.x+dir*3.8,b.z-lane))[0];
 if(!p)return null;
 const points=[{x:p.x+dir*3,z:p.z},{x:p.x,z:p.z+3},{x:p.x,z:p.z-3},{x:p.x,z:p.z},{x:-dir*(HQ_X-12),z:0}];
 return points.find(q=>walkable(q.x,q.z))??null;
}
export function dispatchable(stock:number,reserve:boolean){return stock>(reserve?1:0);}
