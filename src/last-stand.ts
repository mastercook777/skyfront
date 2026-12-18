import type {Card} from './army';
import {HQ_HP} from './match';
import {HQ_X,type Point} from './map';
import {isFrontArmor} from './air';
type Force={card:Card;hp:number;fall:number;carried?:boolean;root:{position:Point}};
function pressure(units:readonly Force[],home:number){
 let total=0;
 for(const u of units){
  const p=u.root.position;
  if(u.carried||u.hp<=0||u.fall>0||!u.card.damage||Math.hypot(p.x-home,p.z)>20)continue;
  total+=(u.card.id==='heavyTank'?3:isFrontArmor(u.card.id)?2:1)*Math.min(1,u.hp/u.card.hp);
 }
 return total;
}
// Only completed, paid units can be held. The ordinary exit queue owns them
// throughout, so blocked exits, unit caps and reset never duplicate a soldier.
export class LastStand{
 private hp=HQ_HP;
 private quiet=10;
 private attacks=0;
 private damage=0;
 private age=0;
 private cooldown=0;
 holding=false;
 launch=0;
 batches=0;
 deployed=0;
 reset(){Object.assign(this,new LastStand());}
 update(dt:number,hp:number,home:1|-1,own:readonly Force[],enemy:readonly Force[],ready:number,hero?:Point|null){
  this.launch=Math.max(0,this.launch-dt);
  this.cooldown=Math.max(0,this.cooldown-dt);
  this.quiet+=dt;
  this.damage*=Math.exp(-dt/2);
  if(this.quiet>2){this.attacks=0;this.damage=0;}
  if(hp<this.hp){this.attacks++;this.damage+=this.hp-hp;this.quiet=0;}
  this.hp=hp;
  if(!this.holding&&(this.cooldown>0||this.attacks<2||!ready))return false;
  const x=home*HQ_X;
  const hostile=pressure(enemy,x)+(hero&&Math.hypot(hero.x-x,hero.z)<18?2:0);
  const siege=this.quiet<=2&&hostile>=2&&hostile>=pressure(own,x)*1.4+1;
  // Two-second exponentially weighted damage estimates the remaining time to fall.
  const critical=hp<=Math.max(100,this.damage*Math.max(1,(6-(this.holding?this.age:0))/2));
  if(!this.holding){
   if(!siege||critical)return false;
   this.holding=true;this.age=0;
  }
  this.age+=dt;
  if(siege&&!critical&&ready<3&&this.age<6)return false;
  this.holding=false;this.cooldown=5;this.attacks=0;
  return siege&&hp>0&&ready>0;
 }
 released(count:number){
  if(!count)return;
  this.batches++;this.deployed+=count;this.launch=1.6;
 }
 report(){return {batches:this.batches,deployed:this.deployed};}
}
