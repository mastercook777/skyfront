import {homePads,frontPads,HQ_X,nearestLane,walkable} from './map';
import {hqRepairZone} from './operations';
import type {Card} from './army';
import type {Territory,Post} from './territory';
export type Side='blue'|'orange';
export type Supply={card:Card['id'];x:number;z:number;post:string|null};
export function supplies(side:Side,territory:Territory):Supply[]{
 return [...homePads.map(p=>({...p,x:side==='blue'?p.x:-p.x,post:null})),...frontPads.filter(p=>territory.supplyReady(p.post,side))];
}
export function selectPost(posts:Post[],side:Side,forces:{lane:number;card?:Card;hp?:number}[],card:Card,opponents:readonly {hp:number;fall:number;root:{position:{x:number;z:number}}}[]=[]){
 const score=(p:Post)=>{const local=forces.filter(u=>nearestLane(u.lane)===p.z&&(u.hp??1)>0);const same=local.filter(u=>u.card?.id===card.id).length;const front=local.filter(u=>u.card?.id==='infantry'||u.card?.id==='tank').length;const support=card.id==='artillery'||card.id==='aa'||card.id==='repair';const complement=card.id==='tank'?local.some(u=>u.card?.id==='infantry'):card.id==='infantry'?local.some(u=>u.card?.id==='tank'):front>0;const pressure=opponents.filter(u=>u.hp>0&&u.fall===0&&Math.abs(u.root.position.z-p.z)<10&&Math.abs(u.root.position.x)<20).length;const threatened=p.owner===side&&(side==='blue'?p.threatened:p.orangeThreatened);const relief=(threatened||pressure>0)&&local.length<pressure+2?Math.min(3.8,pressure*.7+(threatened?1.8:0)):0;return (p.owner===side?(card.id==='infantry'?7:2):p.owner==='neutral'?0:1)+local.length*(support?.6:1.1)+same*1.35-(complement?(support?3.4:2.3):0)-relief;};
 return [...posts].sort((a,b)=>score(a)-score(b))[0];
}
// A player focus is a priority, not a new source of troops. Reserve every third
// successful dispatch for the remaining lanes; fall back to ordinary routing
// if a preferred lane has no usable exit.
export function dispatchPriority(posts:Post[],focus:number|null,sequence:number,choose:(posts:Post[])=>Post):Post[]{
 const selected=posts.find(p=>p.z===focus);
 if(!selected)return posts.length?[choose(posts)]:[];
 const others=posts.filter(p=>p!==selected);
 if(!others.length)return [selected];
 const alternate=choose(others);
 return sequence%3===2?[alternate,selected]:[selected,alternate];
}
export function dispatchPoints(card:Card,side:Side,territory:Territory,lane:number){
 const dir=side==='blue'?1:-1;
 const candidates=supplies(side,territory).filter(p=>p.card===card.id);
 const ordered=candidates.sort((a,b)=>Math.hypot(a.x+dir*3.8,a.z-lane)-Math.hypot(b.x+dir*3.8,b.z-lane));
 return ordered.flatMap(p=>[{x:p.x+dir*3,z:p.z},{x:p.x,z:p.z+3},{x:p.x,z:p.z-3},{x:p.x,z:p.z}]).concat([{x:-dir*(HQ_X-12),z:0}]).filter(q=>walkable(q.x,q.z));
}
export function dispatchPoint(card:Card,side:Side,territory:Territory,lane:number){return dispatchPoints(card,side,territory,lane)[0]??null;}
export function dispatchSpawn(card:Card,side:Side,territory:Territory,lane:number,find:(p:{x:number;z:number})=>{x:number;z:number}|null){for(const p of dispatchPoints(card,side,territory,lane)){const open=find(p);if(open)return open;}return null;}
export function dispatchable(stock:number,reserve:boolean){return stock>(reserve?1:0);}

// Counterattack the least costly enemy-held lane. Count local fighting strength,
// not distant units assigned to a lane. No extra resources or free spawns.
export function counterattackPost(posts:readonly Post[],side:Side,own:readonly {hp:number;fall:number;root:{position:{x:number;z:number}};card:Card}[],opponents:readonly {hp:number;fall:number;root:{position:{x:number;z:number}};card:Card}[]){
 const hostile=posts.filter(p=>p.owner!=='neutral'&&p.owner!==side);if(hostile.length<2)return null;
 const strength=(units:typeof own,z:number)=>units.filter(u=>u.hp>0&&u.fall===0&&Math.abs(u.root.position.z-z)<10&&Math.abs(u.root.position.x)<23).reduce((sum,u)=>sum+Math.max(.2,u.hp/u.card.hp)*(u.card.id==='tank'?2:u.card.id==='artillery'?1.6:u.card.id==='repair'?.65:1),0);
 return [...hostile].sort((a,b)=>(strength(opponents,a.z)-.7*strength(own,a.z))-(strength(opponents,b.z)-.7*strength(own,b.z)))[0];
}

// Stock service is facility-wide; supplies() retains original dispatch anchors.
export function stockServiceAt(x:number,z:number,side:Side,territory:Territory|undefined,stock:readonly Card[]):Card|undefined{
 if(hqRepairZone(x,z,side==='blue'?1:-1))return stock[0];
 const post=territory?.posts.find(p=>Math.hypot(x,p.z-z)<5.7&&territory.supplyReady(p.name,side));
 if(!post)return undefined;
 const roles=frontPads.filter(p=>p.post===post.name).map(p=>p.card);
 return stock.find(c=>roles.some(role=>role===c.id));
}
export function stockServicePoints(side:Side,territory:Territory):Supply[]{
 const dir=side==='blue'?1:-1;
 return supplies(side,territory).map(p=>({...p,x:p.post?-dir*3.8:-dir*(HQ_X-7.5),z:p.post?territory.posts.find(q=>q.name===p.post)!.z:0}));
}
