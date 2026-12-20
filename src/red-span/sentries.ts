import type {Soldier} from '../army';
import type {Enemy} from '../combat';
import type {Point} from '../map';
import {dist} from '../lifeline-map';
import {isAir} from '../air';

// The two teams cover different approaches. A breach takes precedence over
// sector ownership. Otherwise finish the current engagement before swivelling.
export class Sentries {
 private tracking=new WeakMap<Soldier,Enemy>();
 watch(u:Soldier,slot:Point,enemies:Enemy[],range:number){
  const p=u.root.position,prior=this.tracking.get(u);
  const south=slot.z>2,face=slot.x< -15?Math.PI/2:south?.39:-Math.PI/2;
  let target:Enemy|null=null,best=Infinity;
  for(const e of enemies){
   if(e.hp<=0||e.fall||e.carried||isAir(e.card.id))continue;
   const q=e.root.position,r=dist(p,q);
   if(r>=range)continue;
   const breach=Math.hypot(q.x,q.z)<5.2;
   const inSector=(q.x-p.x)*Math.sin(face)+(q.z-p.z)*Math.cos(face)>0;
   const rank=r+(inSector?0:5)-(breach?18:0)-(e===prior?3:0);
   if(rank<best){best=rank;target=e;}
  }
  if(target)this.tracking.set(u,target);else this.tracking.delete(u);
  return {face,target};
 }
}
