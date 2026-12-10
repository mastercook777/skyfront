import * as T from 'three';
import {defenseGoal} from './tactical-airlift';
import {groupGoal,groupSpeed,openingDelay} from './formation';
import {hqFireFactor,terrainSpeed} from './warfield-layout';
import {fronts,frontGoal,captureAdvance} from './frontline';
import {BattleFX,type Weapon} from './fx';
import type {Sound} from './audio';
import {selectWeapon,weaponPresentation,type WeaponId} from './weapons';
import {disposeUnit,unitMuzzle,updateUnitVisual,aimUnit} from './unit-art';
import {createUnitHealth} from './unit-health';
import {Melee} from './melee';
import {Equipment} from './equipment';
import {deck,model,type Card} from './army';
import type {Rival} from './rival';
import type {Soldier} from './army';
import type {Territory} from './territory';
import type {Match} from './match';
import {POST_X,HQ_X,LANES,nearestLane,navigator,waypoint,routeStep,walkable,type Navigator} from './map';
export type Enemy={carried?:boolean;root:T.Group;hp:number;card:Card;fall:number;shield:number;shieldTime:number;homeX:number;homeZ:number;phase:number;cd:number;lane:number;assault:boolean;bar:T.Mesh;heading:number;nav:Navigator};
export class Combat {
 rival:Rival|null=null;enemies:Enemy[]=[];readonly fx:BattleFX;readonly melee=new Melee();readonly equipment=new Equipment();heroShots:{target:T.Vector3;weapon:WeaponId;secondary:boolean}[]=[];heroAim:T.Vector3|null=null;unitCap=36;hp=100;maxHp=100;kills=0;rivalKills=0;cd=0;hit=0;enemyCredits=80;reinforceClock=10;reinforcements=0;blueDefense=0;orangeDefense=0;
 private exchange:(()=>void)[]|null=null;
 constructor(private scene:T.Scene){this.fx=new BattleFX(scene);}
 // Collect damage during both sides' decisions, then commit once per simulation step.
 beginExchange(){this.exchange=[];}
 resolveExchange(){const pending=this.exchange;this.exchange=null;for(const apply of pending??[])apply();}
 private deal(apply:()=>void){if(this.exchange)this.exchange.push(apply);else apply();}
 damageFriend(target:Soldier,damage:number){this.deal(()=>{if(target.hp<=0||target.carried)return;const absorb=Math.min(target.shield,damage);target.shield-=absorb;target.hp=Math.max(0,target.hp-(damage-absorb));});}
 damagePlayer(damage:number,rivalHero=false){this.deal(()=>{if(this.hp<=0)return;this.hp=Math.max(0,this.hp-damage);this.hit=.18;if(this.hp===0&&rivalHero&&this.rival)this.rival.kills++;});}
 spawn(x:number,z:number,phase=0,goalX=x,goalZ=z,assault=false){return this.spawnUnit(deck[1],x,z,goalZ,0,false,goalX);}
 spawnUnit(card:Card,x:number,z:number,lane:number,fall=0,shield=false,goalX=POST_X+3.8){
  if(this.enemies.length>=this.unitCap||!walkable(x,z))return false;
  const root=model(card,true);root.position.set(x,fall,z);root.rotation.y=-Math.PI/2;
  const bar=createUnitHealth(root,card.id,true);
  const e:Enemy={root,card,hp:card.hp,fall,shield:shield?25:0,shieldTime:shield?5:0,homeX:goalX,homeZ:lane,phase:0,lane,assault:false,cd:openingDelay(this.enemies.length),bar,heading:-Math.PI/2,nav:navigator()};this.enemies.push(e);this.scene.add(root);return true;
 }
 extractForAirlift(e:Enemy){if(e.hp<=0||e.fall!==0||e.carried||!this.enemies.includes(e))return false;this.enemies=this.enemies.filter(u=>u!==e);this.scene.remove(e.root);e.carried=true;e.bar.parent!.visible=false;return true;}
 restoreAirlift(e:Enemy,x:number,z:number,lane:number,fall:number){if(!e.carried||e.hp<=0||!walkable(x,z)||this.enemies.length>=this.unitCap)return false;e.carried=false;e.root.position.set(x,fall,z);e.fall=fall;e.lane=lane;e.homeX=POST_X+3.8;e.homeZ=lane;e.nav=navigator();this.enemies.push(e);this.scene.add(e.root);return true;}
 remove(e:Enemy){this.scene.remove(e.root);disposeUnit(e.root);}
 clear(){this.exchange=null;for(const e of this.enemies)this.remove(e);this.enemies=[];this.fx.clear();this.melee.reset();this.heroShots=[];this.heroAim=null;}
 reset(){this.clear();this.equipment.reset();this.unitCap=36;this.hp=100;this.maxHp=100;this.kills=0;this.rivalKills=0;this.cd=0;this.hit=0;this.blueDefense=this.orangeDefense=0;}
 nearest(x:number,z:number,range:number,air=false):Enemy|Rival|null{
  let best:Enemy|Rival|null=null;for(const e of this.enemies){if(e.hp<=0||e.fall>0)continue;const d=Math.hypot(e.root.position.x-x,e.root.position.z-z);if(d<range){range=d;best=e;}}
  const r=this.rival;if(r&&r.hp>0&&(r.ground||air)){const d=Math.hypot(r.root.position.x-x,r.root.position.z-z);if(d<range)best=r;}return best;
 }
 shot(a:T.Vector3,b:T.Vector3,enemy=false,weapon:Weapon='bullet',sound?:Sound){this.fx.shot(a,b,enemy,weapon,sound);}
 fireWeapon(a:T.Vector3,b:T.Vector3,enemy:boolean,id:WeaponId){const p=weaponPresentation(id);if(!p.previewOnly&&p.visual)this.fx.shot(a,b,enemy,p.visual,p.sound,id);}
 blast(pos:T.Vector3,large=false){this.fx.burst(pos,large);}
 salvo(origin:T.Vector3,heading:number,targets:(Enemy|Rival)[],launchOrigin=()=>origin.clone(),profile?:import('./war').SalvoProfile,launchOffset?:(side:number,heading:number)=>T.Vector3){this.fx.salvo(origin,heading,targets.map(e=>({position:()=>e.root.position.clone().add(new T.Vector3(0,1,0)),alive:()=>e.hp>0&&('hero' in e?e===this.rival:this.enemies.includes(e)),hit:damage=>this.damageEnemy(e,damage)})),false,launchOrigin,false,profile,launchOffset);}
 damageEnemy(target:Enemy|Rival,damage:number){this.deal(()=>this.applyEnemyDamage(target,damage));}
 private applyEnemyDamage(target:Enemy|Rival,damage:number){if(target.hp<=0||'card' in target&&target.carried)return;if('hero' in target){target.hp=Math.max(0,target.hp-damage);if(target.hp===0){this.kills++;this.rivalKills++;this.blast(target.root.position,true);}return;}const absorb=Math.min(target.shield,damage);target.shield-=absorb;target.hp-=damage-absorb;if(target.hp<=0){this.blast(target.root.position,true);this.fx.wreck(target.root.position,target.heading,target.card.id);this.remove(target);this.enemies=this.enemies.filter(e=>e!==target);this.kills++;}}
 update(dt:number,x:number,z:number,ground:boolean,damage:number,range:number,friends:Soldier[]=[],twin=false,match?:Match,territory?:Territory,pierce=false,training=false){
  this.heroShots=[];this.cd=Math.max(0,this.cd-dt);if(!ground||this.cd===0)this.heroAim=null;this.hit=Math.max(0,this.hit-dt);
  const target=ground&&this.hp>0?this.nearest(x,z,range):null;
  const hq=ground&&this.hp>0&&match&&hqFireFactor(Math.hypot(x-HQ_X,z),range)>0;
  const close=target&&Math.hypot(target.root.position.x-x,target.root.position.z-z)<=this.melee.profile.range&&(!('hero' in target)||target.form>.95);
  this.equipment.update(dt,ground&&this.hp>0,close?'saber':target||hq?'rifle':null,this.melee.active);
  const meleeTarget=(e:Enemy|Rival)=>({key:e,position:()=>e.root.position,alive:()=>e.hp>0&&('hero' in e?e===this.rival&&e.ground&&e.form>.95:this.enemies.includes(e)&&e.fall===0),hit:(d:number)=>this.damageEnemy(e,d)});
  const meleeBusy=this.melee.update(dt,ground&&this.hp>0,x,z,target?meleeTarget(target):null,this.cd===0&&this.equipment.ready('saber'),(angle,hit)=>this.fx.slash(x,z,angle,false,hit),()=>[...this.enemies,...(this.rival?[this.rival]:[])].map(meleeTarget),(point,secondary)=>this.fx.saberHit(point.x,point.z,false,secondary));
  if(target&&this.cd===0&&!meleeBusy&&this.equipment.ready('rifle')&&!close){this.cd=.24;const p=target.root.position.clone().add(new T.Vector3(0,1,0));const angle=Math.atan2(p.x-x,p.z-z),dx=Math.cos(angle)*.95,dz=-Math.sin(angle)*.95,penetrate=pierce&&'card' in target&&target.card.id==='tank',power=damage*(penetrate?1.3:1);this.heroAim=p;this.heroShots.push({target:p,weapon:selectWeapon(this.equipment.rangedWeapon,penetrate),secondary:false});this.damageEnemy(target,power);if(twin){this.heroShots.push({target:p,weapon:selectWeapon(this.equipment.rangedWeapon,penetrate),secondary:true});this.damageEnemy(target,power*.6);}}
  if(!meleeBusy&&!target&&hq&&match&&this.cd===0&&this.equipment.ready('rifle')){this.cd=.24;this.heroAim=new T.Vector3(HQ_X,2,0);this.heroShots.push({target:this.heroAim,weapon:this.equipment.rangedWeapon,secondary:false});match.damage('orange',damage*(twin?1.6:1)*.65);}
  if(training){for(const e of this.enemies){updateUnitVisual(e.root,dt,e.fall===0);}this.fx.update(dt);return target&&target.hp>0?target:null;}
  const lines=fronts(this.enemies,friends,territory?.posts??[],-1);
  const hqRelief=match?defenseGoal(friends,ground&&this.hp>0?{x,z}:null):null;
  const repairOrders=match&&territory?territory.repairs.orders(this.enemies,'orange',territory.posts):undefined;
  for(const e of this.enemies){try{
   e.phase+=dt*.45;e.fall=Math.max(0,e.fall-dt*12);e.root.position.y=e.fall;e.shieldTime=Math.max(0,e.shieldTime-dt);if(!e.shieldTime)e.shield=0;if(e.fall>0)continue;const p=e.root.position,d=Math.hypot(x-p.x,z-p.z);const range=e.card.range;const canHitHero=ground||e.card.id==='aa';
   const line=lines.find(f=>f.lane===nearestLane(e.lane))!,repairOrder=repairOrders?.get(e),order=hqRelief&&Math.hypot(p.x-HQ_X,p.z)<20?{...hqRelief,guard:true,assault:false}:repairOrder?{...repairOrder,guard:true,assault:false}:frontGoal(e,line,-1);e.homeX=order.x;e.homeZ=order.z;
   if(e.card.id==='repair'){const a=this.enemies.filter(a=>a!==e&&a.hp<a.card.hp&&a.hp>0&&a.fall===0&&Math.hypot(a.root.position.x-p.x,a.root.position.z-p.z)<range).sort((a,b)=>a.hp/a.card.hp-b.hp/b.card.hp)[0];if(a){const aim=a.root.position.clone().add(new T.Vector3(0,1,0));aimUnit(e.root,aim);e.cd=Math.max(0,e.cd-dt);if(!e.cd){a.hp=Math.min(a.card.hp,a.hp+8);e.cd=e.card.interval;this.fireWeapon(unitMuzzle(e.root,aim,e.card.weapon),aim,true,e.card.weapon);}continue;}}
   let victim:Soldier|undefined;let closest=canHitHero&&this.hp>0?d:Infinity;
   for(const a of friends){if(a.hp<=0||a.fall>0)continue;const dist=Math.hypot(a.root.position.x-p.x,a.root.position.z-p.z);if(dist<closest){closest=dist;victim=a;}}
   const hqFactor=hqFireFactor(Math.hypot(p.x+HQ_X,p.z),range,e.card.id==='artillery');const baseTarget=!!match&&e.card.damage>0&&hqFactor>0&&closest>=range;const engaging=e.card.damage>0&&(closest<range||baseTarget),aimX=baseTarget?-HQ_X:victim?victim.root.position.x:x,aimZ=baseTarget?0:victim?victim.root.position.z:z;
   const movingCapture=engaging&&!baseTarget&&(repairOrder?Math.hypot(p.x-repairOrder.x,p.z-repairOrder.z)>1.2&&closest>3.8:captureAdvance(e,line,closest));const canMove=!engaging||movingCapture;
   const formation=order.guard?order:groupGoal(e,this.enemies,-1,e.homeX,e.homeZ,order.assault,walkable);
   const goal=!canMove?null:waypoint(e.nav,p.x,p.z,formation.x,formation.z,dt);const dx=(goal?.x??p.x)-p.x,dz=(goal?.z??p.z)-p.z;let ax=0,az=0;
   for(const other of this.enemies){if(other===e)continue;const sx=p.x-other.root.position.x,sz=p.z-other.root.position.z,d=Math.hypot(sx,sz);if(d>.05&&d<1.6){ax+=sx/d*(1.6-d)*.45;az+=sz/d*(1.6-d)*.45;}}
   if(goal){const next=routeStep(e.nav,p.x,p.z,goal,dt*groupSpeed(e,this.enemies,-1)*terrainSpeed(p.x,p.z,e.card.id),ax,az);if(Math.hypot(next.x-p.x,next.z-p.z)>.001){p.x=next.x;p.z=next.z;this.fx.march(e.root,dt,e.card.id!=='infantry');}}
   const heading=engaging?Math.atan2(aimX-p.x,aimZ-p.z):Math.atan2(dx,dz);
   e.heading+=Math.atan2(Math.sin(heading-e.heading),Math.cos(heading-e.heading))*(1-Math.exp(-6*dt));e.root.rotation.y=e.heading;
   e.cd=Math.max(0,e.cd-dt);const aim=new T.Vector3(aimX,!victim&&!baseTarget&&!ground?5:1.7,aimZ);if(engaging)aimUnit(e.root,aim);
   if(engaging&&e.cd===0){e.cd=e.card.interval/(this.rival?.hero.has('aura')&&Math.hypot(p.x-this.rival.root.position.x,p.z-this.rival.root.position.z)<12?1.15:1);this.fireWeapon(unitMuzzle(e.root,aim,e.card.weapon),aim,true,e.card.weapon);if(baseTarget){match?.damage('blue',e.card.damage*hqFactor);}else if(victim){this.damageFriend(victim,e.card.damage);}else{this.damagePlayer(e.card.damage*(e.card.id==='aa'&&!ground?2:1));}}
  }finally{updateUnitVisual(e.root,dt,e.fall===0);}}
  // Both HQs defend themselves against nearby ground threats.
  if(match){
   this.blueDefense=Math.max(0,this.blueDefense-dt);this.orangeDefense=Math.max(0,this.orangeDefense-dt);
   const enemy=this.nearest(-HQ_X,0,19);
   if(match.blue>0&&enemy&&this.blueDefense===0){this.blueDefense=.85;this.fireWeapon(new T.Vector3(-HQ_X,4.7,0),enemy.root.position.clone().add(new T.Vector3(0,1,0)),false,'battleCannon');this.damageEnemy(enemy,10);}
   const ally=friends.filter(u=>u.hp>0&&u.fall===0&&Math.hypot(u.root.position.x-HQ_X,u.root.position.z)<19).sort((a,b)=>Math.hypot(a.root.position.x-HQ_X,a.root.position.z)-Math.hypot(b.root.position.x-HQ_X,b.root.position.z))[0];
   const heroDistance=ground&&this.hp>0?Math.hypot(x-HQ_X,z):Infinity,allyDistance=ally?Math.hypot(ally.root.position.x-HQ_X,ally.root.position.z):Infinity;
   if(match.orange>0&&Math.min(heroDistance,allyDistance)<19&&this.orangeDefense===0){this.orangeDefense=.85;
    if(ally&&allyDistance<heroDistance){this.fireWeapon(new T.Vector3(HQ_X,4.7,0),ally.root.position.clone().add(new T.Vector3(0,1,0)),true,'battleCannon');this.damageFriend(ally,10);}
    else{this.fireWeapon(new T.Vector3(HQ_X,4.7,0),new T.Vector3(x,2,z),true,'battleCannon');this.damagePlayer(10);}
   }
  }
  this.fx.update(dt);
  return target&&target.hp>0?target:null;
 }
}
