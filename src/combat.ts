import * as T from 'three';
import {deck,model,type Card} from './army';
import type {Rival} from './rival';
import type {Soldier} from './army';
import type {Territory} from './territory';
import type {Match} from './match';
import {POST_X,HQ_X,LANES,navigator,waypoint,safeStep,type Navigator} from './map';
export type Enemy={root:T.Group;hp:number;card:Card;fall:number;shield:number;shieldTime:number;homeX:number;homeZ:number;phase:number;cd:number;lane:number;assault:boolean;bar:T.Mesh;heading:number;nav:Navigator};
const barGeo=new T.BoxGeometry(1,.065,.22);
const barBg=new T.MeshBasicMaterial({color:0x212d32});
const barFg=new T.MeshBasicMaterial({color:0xff9463});
const shotGeo=new T.CylinderGeometry(.065,.065,1,6);
const blueShot=new T.MeshBasicMaterial({color:0x9fefff}),redShot=new T.MeshBasicMaterial({color:0xffb25e});
const blastGeo=new T.IcosahedronGeometry(1,0);
const blastMat=new T.MeshBasicMaterial({color:0xffa449,transparent:true,opacity:.85,depthWrite:false});
type Effect={obj:T.Mesh;age:number;life:number;blast:boolean};
export class Combat {
 rival:Rival|null=null;enemies:Enemy[]=[];effects:Effect[]=[];hp=100;maxHp=100;kills=0;rivalKills=0;cd=0;hit=0;enemyCredits=80;reinforceClock=10;reinforcements=0;blueDefense=0;orangeDefense=0;
 constructor(private scene:T.Scene){}
 spawn(x:number,z:number,phase=0,goalX=x,goalZ=z,assault=false){return this.spawnUnit(deck[1],x,z,goalZ,0,false,goalX);}
 spawnUnit(card:Card,x:number,z:number,lane:number,fall=0,shield=false,goalX=POST_X+3.8){
  if(this.enemies.length>=24)return false;
  const root=model(card,true);root.position.set(x,fall,z);root.rotation.y=-Math.PI/2;
  const background=new T.Mesh(barGeo,barBg),bar=new T.Mesh(barGeo,barFg);
  background.scale.x=2.2;background.position.set(0,2.2,0);bar.scale.x=2.1;bar.position.set(0,2.25,0);root.add(background,bar);
  const e:Enemy={root,card,hp:card.hp,fall,shield:shield?25:0,shieldTime:shield?5:0,homeX:goalX,homeZ:lane,phase:0,lane,assault:false,cd:.4,bar,heading:-Math.PI/2,nav:navigator()};this.enemies.push(e);this.scene.add(root);return true;
 }
 remove(e:Enemy){this.scene.remove(e.root);e.root.traverse(o=>{if(o instanceof T.Mesh&&o.geometry!==barGeo)o.geometry.dispose()});}
 clear(){for(const e of this.enemies)this.remove(e);this.enemies=[];for(const f of this.effects)this.scene.remove(f.obj);this.effects=[];}
 reset(){this.clear();this.hp=100;this.maxHp=100;this.kills=0;this.rivalKills=0;this.cd=0;this.hit=0;this.blueDefense=this.orangeDefense=0;}
 nearest(x:number,z:number,range:number,air=false):Enemy|Rival|null{
  let best:Enemy|Rival|null=null;for(const e of this.enemies){if(e.hp<=0||e.fall>0)continue;const d=Math.hypot(e.root.position.x-x,e.root.position.z-z);if(d<range){range=d;best=e;}}
  const r=this.rival;if(r&&r.hp>0&&(r.ground||air)){const d=Math.hypot(r.root.position.x-x,r.root.position.z-z);if(d<range)best=r;}return best;
 }
 shot(a:T.Vector3,b:T.Vector3,enemy=false){
  const o=new T.Mesh(shotGeo,enemy?redShot:blueShot),delta=b.clone().sub(a);o.position.copy(a).addScaledVector(delta,.5);o.scale.y=delta.length();o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),delta.normalize());this.scene.add(o);this.effects.push({obj:o,age:0,life:.14,blast:false});
 }
 blast(pos:T.Vector3,large=false){const o=new T.Mesh(blastGeo,blastMat);o.position.copy(pos);o.position.y+=.5;o.scale.setScalar(large?1.4:.35);this.scene.add(o);this.effects.push({obj:o,age:0,life:large?.4:.12,blast:true});}
 damageEnemy(target:Enemy|Rival,damage:number){if(target.hp<=0)return;if('hero' in target){target.hp=Math.max(0,target.hp-damage);if(target.hp===0){this.kills++;this.rivalKills++;this.blast(target.root.position,true);}return;}const absorb=Math.min(target.shield,damage);target.shield-=absorb;target.hp-=damage-absorb;if(target.hp<=0){this.blast(target.root.position,true);this.remove(target);this.enemies=this.enemies.filter(e=>e!==target);this.kills++;}}
 update(dt:number,x:number,z:number,ground:boolean,damage:number,range:number,friends:Soldier[]=[],twin=false,match?:Match,territory?:Territory){
  this.cd=Math.max(0,this.cd-dt);this.hit=Math.max(0,this.hit-dt);
  const target=ground&&this.hp>0?this.nearest(x,z,range):null;
  if(target&&this.cd===0){this.cd=.24;const p=target.root.position.clone().add(new T.Vector3(0,1,0));this.shot(new T.Vector3(x,2.2,z),p);this.blast(p);this.damageEnemy(target,damage);if(twin&&target.hp>0){this.shot(new T.Vector3(x+.65,2.2,z),p);this.damageEnemy(target,damage*.6);}}
  if(!target&&ground&&this.hp>0&&match&&Math.hypot(x-HQ_X,z)<range+3&&this.cd===0){this.cd=.24;this.shot(new T.Vector3(x,2.2,z),new T.Vector3(HQ_X,2,0));match.damage('orange',damage*(twin?1.6:1)*.65);}
  for(const e of this.enemies){
   e.phase+=dt*.45;e.fall=Math.max(0,e.fall-dt*12);e.root.position.y=e.fall;e.shieldTime=Math.max(0,e.shieldTime-dt);if(!e.shieldTime)e.shield=0;if(e.fall>0)continue;const p=e.root.position,d=Math.hypot(x-p.x,z-p.z);const range=e.card.range;const canHitHero=ground||e.card.id==='aa';
   if(territory?.owner(e.lane)==='orange'){e.homeX=-HQ_X+6;e.homeZ=0;}else{e.homeX=POST_X+3.8;e.homeZ=e.lane;}
   if(e.card.id==='repair'){const a=this.enemies.find(a=>a!==e&&a.hp<a.card.hp&&a.hp>0&&Math.hypot(a.root.position.x-p.x,a.root.position.z-p.z)<range);if(a){e.cd=Math.max(0,e.cd-dt);if(!e.cd){a.hp=Math.min(a.card.hp,a.hp+8);e.cd=e.card.interval;}continue;}}
   let victim:Soldier|undefined;let closest=canHitHero&&this.hp>0?d:Infinity;
   for(const a of friends){if(a.hp<=0||a.fall>0)continue;const dist=Math.hypot(a.root.position.x-p.x,a.root.position.z-p.z);if(dist<closest){closest=dist;victim=a;}}
   const baseTarget=!!match&&e.card.damage>0&&Math.hypot(p.x+HQ_X,p.z)<range+3&&closest>=range;const engaging=e.card.damage>0&&(closest<range||baseTarget),aimX=baseTarget?-HQ_X:victim?victim.root.position.x:x,aimZ=baseTarget?0:victim?victim.root.position.z:z;
   const goal=engaging?null:waypoint(e.nav,p.x,p.z,e.homeX,e.homeZ,dt);let dx=(goal?.x??p.x)-p.x,dz=(goal?.z??p.z)-p.z;
   for(const other of this.enemies){if(other===e)continue;const ax=p.x-other.root.position.x,az=p.z-other.root.position.z,d=Math.hypot(ax,az);if(d>.05&&d<1.6){dx+=ax/d*(1.6-d)*.45;dz+=az/d*(1.6-d)*.45;}}
   const len=Math.hypot(dx,dz);
   if(!engaging&&len>.05){const v=Math.min(len,dt*e.card.speed),next=safeStep(p.x,p.z,dx/len*v,dz/len*v);p.x=next.x;p.z=next.z;}
   const heading=engaging?Math.atan2(aimX-p.x,aimZ-p.z):Math.atan2(dx,dz);
   e.heading+=Math.atan2(Math.sin(heading-e.heading),Math.cos(heading-e.heading))*(1-Math.exp(-6*dt));e.root.rotation.y=e.heading;
   e.bar.scale.x=2.1*Math.max(0,e.hp/e.card.hp);
   e.cd=Math.max(0,e.cd-dt);
   if(engaging&&e.cd===0){e.cd=e.card.interval/(this.rival?.hero.has('aura')&&Math.hypot(p.x-this.rival.root.position.x,p.z-this.rival.root.position.z)<12?1.15:1);this.shot(p.clone().add(new T.Vector3(0,1.3,0)),new T.Vector3(aimX,!victim&&!baseTarget&&!ground?5:1.7,aimZ),true);if(baseTarget){match?.damage('blue',e.card.damage);}else if(victim){const absorb=Math.min(victim.shield,e.card.damage);victim.shield-=absorb;victim.hp=Math.max(0,victim.hp-(e.card.damage-absorb));}else{this.hp=Math.max(0,this.hp-e.card.damage*(e.card.id==='aa'&&!ground?2:1));this.hit=.18;}}
  }
  // Both HQs defend themselves against nearby ground threats.
  if(match){
   this.blueDefense=Math.max(0,this.blueDefense-dt);this.orangeDefense=Math.max(0,this.orangeDefense-dt);
   const enemy=this.nearest(-HQ_X,0,19);
   if(match.blue>0&&enemy&&this.blueDefense===0){this.blueDefense=.85;this.shot(new T.Vector3(-HQ_X,4.7,0),enemy.root.position.clone().add(new T.Vector3(0,1,0)));this.damageEnemy(enemy,10);}
   const ally=friends.filter(u=>u.hp>0&&u.fall===0&&Math.hypot(u.root.position.x-HQ_X,u.root.position.z)<19).sort((a,b)=>Math.hypot(a.root.position.x-HQ_X,a.root.position.z)-Math.hypot(b.root.position.x-HQ_X,b.root.position.z))[0];
   const heroDistance=ground&&this.hp>0?Math.hypot(x-HQ_X,z):Infinity,allyDistance=ally?Math.hypot(ally.root.position.x-HQ_X,ally.root.position.z):Infinity;
   if(match.orange>0&&Math.min(heroDistance,allyDistance)<19&&this.orangeDefense===0){this.orangeDefense=.85;
    if(ally&&allyDistance<heroDistance){this.shot(new T.Vector3(HQ_X,4.7,0),ally.root.position.clone().add(new T.Vector3(0,1,0)),true);const absorb=Math.min(ally.shield,10);ally.shield-=absorb;ally.hp=Math.max(0,ally.hp-(10-absorb));}
    else{this.shot(new T.Vector3(HQ_X,4.7,0),new T.Vector3(x,2, z),true);this.hp=Math.max(0,this.hp-10);this.hit=.18;}
   }
  }
  this.effects=this.effects.filter(f=>{f.age+=dt;if(f.age>=f.life){this.scene.remove(f.obj);return false;}if(f.blast)f.obj.scale.multiplyScalar(1+dt*4);return true;});
  return target&&target.hp>0?target:null;
 }
}
