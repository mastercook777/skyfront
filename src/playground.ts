import {walkable,LIMIT_X,LIMIT_Z} from './map';
export type SessionMode='playground'|'match';
export function trainingPositions(x:number,z:number,heading:number){
 const points:{x:number;z:number}[]=[];
 for(const distance of [9,13,6,17])for(const side of [-4,0,4]){
  const px=x+Math.sin(heading)*distance+Math.cos(heading)*side,pz=z+Math.cos(heading)*distance-Math.sin(heading)*side;
  if(Math.abs(px)>LIMIT_X-1||Math.abs(pz)>LIMIT_Z-1||!walkable(px,pz)||points.some(p=>Math.hypot(p.x-px,p.z-pz)<3))continue;
  points.push({x:px,z:pz});if(points.length===3)return points;
 }
 return points;
}

// LAB target buttons must preserve the requested combat distance even if the
// preferred forward position intersects a wall or the playable boundary.
export function trainingTargetPosition(x:number,z:number,heading:number,distance:number){
 for(const radius of [distance,distance*.85,distance*1.15])for(const offset of [0,Math.PI/6,-Math.PI/6,Math.PI/3,-Math.PI/3,Math.PI/2,-Math.PI/2,Math.PI]){
  const px=x+Math.sin(heading+offset)*radius,pz=z+Math.cos(heading+offset)*radius;
  if(Math.abs(px)<=LIMIT_X-1&&Math.abs(pz)<=LIMIT_Z-1&&walkable(px,pz))return {x:px,z:pz};
 }
 return null;
}
