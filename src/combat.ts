import type {SquadState} from './squad';
import {BattleReport,type Role} from './battle-report';
import {GroundCommand,type GroundTask} from './ground-command';
import {canCapture,captureOpportunity,OUTPOST_CAPTURE_RADIUS} from './capture';
import {CAPTURE_RADIUS} from './repair-sites';
import {repairSites as tacticalRepairSites} from './warfield-layout';
import {unitSpacing} from './unit-scale';
import {AIR_GUN,HELICOPTER_ALTITUDE,HELICOPTER_SIEGE,helicopterGoal,helicopterSiegeDamage,helicopterTarget,helicopterStandoff,helicopterMaySiege,helicopterFinish,airGunMuzzles,isAir,canTransport,canTarget,unitDamage,targetRank,helicopterDamage,airGunTarget,airStep,isFrontArmor,HEAVY_AA} from './air';
import * as T from 'three';
import {defenseGoal,localHQRelief} from './tactical-airlift';
import {groupGoal,groupSpeed,openingDelay} from './formation';
import {hqFireFactor,terrainSpeed,HQ_GROUND_DEFENSE} from './warfield-layout';
import {fronts,frontGoal,captureAdvance} from './frontline';
import {BattleFX,type Weapon} from './fx';
import type {Sound} from './audio';
import {selectWeapon,weaponPresentation,type WeaponId} from './weapons';
import {disposeUnit,unitMuzzle,updateUnitVisual,aimUnit,heavyAAMuzzle} from './unit-art';
import {createUnitHealth} from './unit-health';
import {Melee,bastionMelee,vanguardMelee} from './melee';
import {baseHeroHP,type Hero,type HeroFrame} from './hero';
import {Equipment} from './equipment';
import {GatlingCycle,gatlingPairDamage} from './bastion/gatling';
import {FULL_SALVO_RANGE,FULL_SALVO_HALF_ANGLE,FULL_SALVO_MISSILE_DAMAGE,fullSalvoGroundDamage,fullSalvoMissileDamage,SalvoAllocation,salvoPoint,inSalvoSector} from './bastion/full-salvo';
import {deck,model,type Card} from './army';
import type {Rival} from './rival';
import type {Soldier} from './army';
import type {Territory} from './territory';
import {HQ_HP,type Match,type HQDamageSource} from './match';
import {POST_X,HQ_X,LANES,nearestLane,navigator,waypoint,routeStep,walkable,cityFlightHeight,groundY,type Navigator} from './map';
export type Enemy=SquadState&{carried?:boolean;root:T.Group;hp:number;card:Card;fall:number;shield:number;shieldTime:number;homeX:number;homeZ:number;phase:number;cd:number;lane:number;assault:boolean;bar:T.Mesh;heading:number;nav:Navigator;repairDrop?:boolean;frontGuard?:boolean};
export class Combat {
 incomingScale=1;
 fieldOrder?:(unit:Enemy)=>{x:number;z:number};
 rival:Rival|null=null;enemies:Enemy[]=[];readonly fx:BattleFX;readonly melee:Melee;readonly equipment=new Equipment();heroShots:{target:T.Vector3;weapon:WeaponId;secondary:boolean}[]=[];heroAim:T.Vector3|null=null;unitCap=36;hp:number;maxHp:number;kills=0;rivalKills=0;cd=0;hit=0;enemyCredits=80;reinforceClock=10;reinforcements=0;blueDefense=0;orangeDefense=0;
 private heavyAACooldowns=new WeakMap<Soldier|Enemy,number>();private playerAirPosition=new T.Vector3();private playerAirborne=false;
 private helicopterTracks=new WeakMap<Soldier|Enemy,Soldier|Enemy>();private helicopterFinishing=new WeakSet<Soldier|Enemy>();private airCd=0;private airTrack:Enemy|Rival|undefined;private blueAirDefense=0;private orangeAirDefense=0;airGunFiring=false;
 private exchange:(()=>void)[]|null=null;
 onHeroDown?:(side:'player'|'rival')=>void;
 onTrainingHit:((kind:'rifle'|'saber'|'missile',air:boolean,killed:boolean)=>void)|null=null;
 // Optional evidence observer; emitted only after authoritative damage resolves.
 onEnemyDamageResolved?:(event:{target:Role;source?:Role;amount:number;killed:boolean})=>void;
 private playerHit(target:Enemy|Rival,damage:number,kind:'rifle'|'saber'|'missile'){const before=target.hp,shield='card' in target?target.shield:0;this.damageEnemy(target,damage);if(this.onTrainingHit&&before>0&&'card' in target&&(target.hp<before||target.shield<shield))this.onTrainingHit(kind,isAir(target.card.id),target.hp<=0);}
 readonly groundCommand=new GroundCommand();
 rangedOnly=false;heroGatling=false;bastionOverride=false;readonly gatling=new GatlingCycle();heroAirMuzzles?:()=>T.Vector3[];
 constructor(private scene:T.Scene,readonly report=new BattleReport(),readonly frame:HeroFrame='vanguard'){this.fx=new BattleFX(scene);this.melee=new Melee(frame==='bastion'?bastionMelee:vanguardMelee);this.hp=this.maxHp=baseHeroHP(frame);}
 restoreFullHealth(){this.hp=this.maxHp;}
 // Collect damage during both sides' decisions, then commit once per simulation step.
 beginExchange(){this.exchange=[];}
 resolveExchange(){const pending=this.exchange;this.exchange=null;for(const apply of pending??[])apply();}
 private deal(apply:()=>void){if(this.exchange)this.exchange.push(apply);else apply();}
 damageFriend(target:Soldier,damage:number,role?:Role){this.deal(()=>{if(target.hp<=0||target.carried)return;damage*=target.squad?.damageTaken??1;const before=target.hp,shield=target.shield;const absorb=Math.min(target.shield,damage);target.shield-=absorb;target.hp=Math.max(0,target.hp-(damage-absorb));this.report.hit('orange',role,before,target.hp,shield,target.shield,isAir(target.card.id));});}
 damagePlayer(damage:number,rivalHero=false,role?:Role){this.deal(()=>{if(this.hp<=0)return;const before=this.hp;this.hp=Math.max(0,this.hp-damage*this.incomingScale);this.report.hit('orange',role,before,this.hp,0,0,this.playerAirborne,false);this.hit=.18;if(this.hp===0){if(rivalHero&&this.rival)this.rival.kills++;this.onHeroDown?.('player');}});}
 spawn(x:number,z:number,phase=0,goalX=x,goalZ=z,assault=false){return this.spawnUnit(deck[1],x,z,goalZ,0,false,goalX);}
 spawnUnit(card:Card,x:number,z:number,lane:number,fall=0,shield=false,goalX=POST_X+3.8){
  if(this.enemies.length>=this.unitCap||!walkable(x,z))return false;
  const root=model(card,true);root.position.set(x,isAir(card.id)?cityFlightHeight(x,z,HELICOPTER_ALTITUDE):fall,z);root.rotation.y=-Math.PI/2;
  const bar=createUnitHealth(root,card.id,true);
  const e:Enemy={root,card,hp:card.hp,fall,shield:shield?25:0,shieldTime:shield?5:0,homeX:goalX,homeZ:lane,phase:0,lane,assault:false,cd:openingDelay(this.enemies.length),bar,heading:-Math.PI/2,nav:navigator()};if(fall>0){e.repairDrop=tacticalRepairSites.some(s=>Math.hypot(s.x-x,s.z-z)<4.8);this.groundCommand.drop(e);}this.enemies.push(e);this.scene.add(root);return true;
 }
 extractForAirlift(e:Enemy){if(!canTransport(e.card.id)||e.hp<=0||e.fall!==0||e.carried||!this.enemies.includes(e))return false;this.enemies=this.enemies.filter(u=>u!==e);this.scene.remove(e.root);e.carried=true;e.bar.parent!.visible=false;return true;}
 restoreAirlift(e:Enemy,x:number,z:number,lane:number,fall:number){if(!canTransport(e.card.id)||!e.carried||e.hp<=0||!walkable(x,z)||this.enemies.length>=this.unitCap)return false;e.carried=false;e.root.position.set(x,fall,z);e.fall=fall;e.lane=lane;e.homeX=POST_X+3.8;e.homeZ=lane;e.assault=false;e.nav=navigator();e.repairDrop=tacticalRepairSites.some(s=>Math.hypot(s.x-x,s.z-z)<4.8);this.groundCommand.drop(e);this.enemies.push(e);this.scene.add(e.root);return true;}
 remove(e:Enemy){this.scene.remove(e.root);disposeUnit(e.root);}
 clear(){this.exchange=null;for(const e of this.enemies)this.remove(e);this.enemies=[];this.fx.clear();this.melee.reset();this.gatling.reset();this.salvoAllocation.reset();this.bastionOverride=false;this.heroShots=[];this.heroAim=null;}
 reset(){this.groundCommand.reset();this.heavyAACooldowns=new WeakMap();this.playerAirborne=false;this.helicopterTracks=new WeakMap();this.helicopterFinishing=new WeakSet();this.airCd=this.blueAirDefense=this.orangeAirDefense=0;this.airGunFiring=false;this.airTrack=undefined;this.clear();this.equipment.reset();this.unitCap=36;this.hp=this.maxHp=baseHeroHP(this.frame);this.kills=0;this.rivalKills=0;this.cd=0;this.hit=0;this.blueDefense=this.orangeDefense=0;}
 nearest(x:number,z:number,range:number,air=false,attacker=air?'aa':'ground'):Enemy|Rival|null{
  let best:Enemy|Rival|null=null,score=Infinity;
  const consider=(t:Enemy|Rival,airborne:boolean)=>{if(t.hp<=0||airborne&&!air)return;const d=Math.hypot(t.root.position.x-x,t.root.position.z-z);if(d>=range)return;const s=targetRank(d,range,attacker,airborne,'card' in t?t.card.id:'hero');if(s<score){best=t;score=s;}};
  for(const e of this.enemies)if(!e.fall&&!e.carried)consider(e,isAir(e.card.id));
  if(this.rival)consider(this.rival,!this.rival.ground);return best;
 }
 airCannon(dt:number,x:number,z:number,heading:number,altitude:number,enabled:boolean){
  this.airCd=Math.max(0,this.airCd-dt);this.airGunFiring=false;if(!enabled||this.hp<=0){this.airTrack=undefined;return;}
  const candidates:(Enemy|Rival)[]=this.enemies.filter(e=>e.hp>0&&!e.carried&&isAir(e.card.id));
  if(this.rival&&this.rival.hp>0&&!this.rival.ground&&this.rival.form<.05)candidates.push(this.rival);
  const t=airGunTarget({x,z},heading,candidates,e=>e.root.position,this.airTrack);this.airTrack=t;if(!t)return;this.airGunFiring=true;if(this.airCd>0)return;
  this.airCd=AIR_GUN.interval;this.airGunFiring=true;this.fireAirGun({x,z},altitude,heading,t.root.position.clone(),false);this.damageEnemy(t,AIR_GUN.damage);
 }
 fireAirGun(origin:{x:number;z:number},altitude:number,heading:number,target:T.Vector3,enemy:boolean){
  const muzzles=!enemy&&this.heroAirMuzzles?this.heroAirMuzzles():airGunMuzzles(origin,altitude,heading);for(const [i,m] of muzzles.entries())this.fx.shot(new T.Vector3(m.x,m.y,m.z),target,enemy,'bullet','aa','aircraftCannon',false,i===0);
 }
 // Shared helicopter combat. Ground obstacles never block flight; secure fronts unlock HQ assault.
 updateHelicopter(u:Soldier|Enemy,own:readonly (Soldier|Enemy)[],opponents:readonly (Soldier|Enemy)[],hero:{position:T.Vector3;hit:(d:number)=>void;alive:()=>boolean}|undefined,side:1|-1,dt:number,posts:readonly {z:number;owner:'blue'|'orange'|'neutral'}[],match?:Match){
  if(u.hp<=0)return;
  const p=u.root.position;u.cd=Math.max(0,u.cd-dt);u.fall=0;u.shieldTime=Math.max(0,u.shieldTime-dt);if(!u.shieldTime)u.shield=0;
  p.y=cityFlightHeight(p.x,p.z,HELICOPTER_ALTITUDE);
  const distance=(q:{x:number;z:number})=>Math.hypot(q.x-p.x,q.z-p.z);
  const enemy=side===1?'orange':'blue';
  const secured=helicopterMaySiege(own,posts,side,HQ_X);
  const wasFinishing=this.helicopterFinishing.has(u),team=side===1?'blue':'orange';
  const finish=match&&match.outcome==='playing'?helicopterFinish(u,own,opponents,posts,side,HQ_X,match[enemy],match[team],HQ_HP,wasFinishing,hero?.alive()?hero.position:undefined):undefined;
  const finishing=!!finish?.commit;
  if(finishing){if(!wasFinishing){this.helicopterFinishing.add(u);this.report.ai[team].finishingStarts++;}this.report.ai[team].finishingSeconds+=dt;}
  else if(wasFinishing){this.helicopterFinishing.delete(u);if(match&&match[enemy]>0&&match.outcome==='playing')this.report.ai[team].finishingAborts++;}
  const victim=finishing?finish?.threat:finish?.reason==='defend'&&finish.homeTarget?finish.homeTarget:helicopterTarget(p,opponents,own,posts,side,u.card.range,this.helicopterTracks.get(u),secured);
  if(victim){this.helicopterTracks.set(u,victim);u.lane=nearestLane(victim.root.position.z);}else this.helicopterTracks.delete(u);
  const h=!finishing&&hero&&hero.alive()&&distance(hero.position)<u.card.range?hero:undefined;
  const unitTarget=victim?{position:()=>victim.root.position.clone().add(new T.Vector3(0,1,0)),alive:()=>victim.hp>0&&!victim.carried&&victim.fall===0,hit:(d:number)=>side===1?this.damageEnemy(victim as Enemy,d,u.card.id):this.damageFriend(victim as Soldier,d,u.card.id),damage:helicopterDamage(victim.card.id)}:h?{position:()=>h.position.clone().add(new T.Vector3(0,1,0)),alive:h.alive,hit:h.hit,damage:20}:undefined;
  const basePoint=new T.Vector3(side*HQ_X,2.5,0);
  const canSiege=!!match&&match.outcome==='playing'&&match[enemy]>0&&(secured||finishing)&&distance(basePoint)<u.card.range;
  const baseTarget=canSiege?{position:()=>basePoint.clone(),alive:()=>match!.outcome==='playing'&&match![enemy]>0,hit:(d:number)=>{const before=match![enemy];this.damageHQ(match!,enemy,d,'helicopter',u.card.id);if(finishing)this.report.ai[team].finishingHQDamage+=before-match![enemy];},damage:helicopterSiegeDamage(u.card.damage)}:undefined;
  const t=unitTarget??baseTarget;
  let goal=helicopterGoal(side,u.lane,HQ_X,(secured||finishing)&&!!match);
  if(t){const q=t.position();if(unitTarget)goal=helicopterStandoff(p,q,u.card.range,side);
   u.heading=Math.atan2(q.x-p.x,q.z-p.z);u.root.rotation.y=u.heading;
   // Strategic target may be in another lane; don't launch beyond weapon range.
   if(u.cd===0&&distance(q)<u.card.range){u.cd=u.card.interval;const origin=unitMuzzle(u.root,q);this.fx.salvo(origin,u.heading,[{position:t.position,alive:t.alive,hit:t.hit}],side===-1,()=>origin.clone(),false,{targets:1,perTarget:1,damage:t.damage},()=>new T.Vector3());}
  }else if(distance(goal)>.1)u.heading=Math.atan2(goal.x-p.x,goal.z-p.z);
  // Separate only aircraft in the same flight layer. Ground units never block them.
  let ax=0,az=0;for(const a of own){if(a===u||a.hp<=0||!isAir(a.card.id))continue;const q=a.root.position,dx=p.x-q.x,dz=p.z-q.z,d=Math.hypot(dx,dz);if(d<3.2){ax+=(d>.01?dx/d:side)*(3.2-d)*.55;az+=(d>.01?dz/d:0)*(3.2-d)*.55;}}
  const next=airStep(p,goal,u.card.speed,dt);p.x=T.MathUtils.clamp(next.x+ax*dt,-HQ_X+5,HQ_X-5);p.z=T.MathUtils.clamp(next.z+az*dt,LANES[0]-5,LANES[LANES.length-1]+5);p.y=cityFlightHeight(p.x,p.z,HELICOPTER_ALTITUDE);u.root.rotation.y=u.heading;
 }
 shot(a:T.Vector3,b:T.Vector3,enemy=false,weapon:Weapon='bullet',sound?:Sound){this.fx.shot(a,b,enemy,weapon,sound);}
 // Both barrels fire once per volley; gameplay damage is resolved once (22 total).
 fireArmyWeapon(u:Soldier|Enemy,aim:T.Vector3,enemy:boolean){this.fireWeapon(unitMuzzle(u.root,aim,u.card.weapon),aim,enemy,u.card.weapon);if(u.card.id==='heavyTank')this.fx.shot(unitMuzzle(u.root,aim,u.card.weapon),aim,enemy,'shell','shell','battleCannon',true,false);}
 // Separate AA launcher/cooldown; no main gun retarget or movement interrupt.
 updateHeavyAA(u:Soldier|Enemy,opponents:readonly (Soldier|Enemy)[],side:1|-1,dt:number){
  if(u.card.id!=='heavyTank'||u.hp<=0||u.carried||u.fall>0)return;
  const cd=Math.max(0,(this.heavyAACooldowns.get(u)??0)-dt);this.heavyAACooldowns.set(u,cd);if(cd>0)return;
  type AirTarget={position:()=>T.Vector3;alive:()=>boolean;hit:(d:number)=>void};
  const targets:AirTarget[]=opponents.filter(a=>isAir(a.card.id)&&a.hp>0&&!a.carried&&!a.fall).map(a=>({position:()=>a.root.position.clone(),alive:()=>a.hp>0&&!a.carried,hit:d=>side===1?this.damageEnemy(a as Enemy,d,u.card.id):this.damageFriend(a as Soldier,d,u.card.id)}));
  const rival=this.rival;if(side===1&&rival&&rival.hp>0&&!rival.ground&&rival.form<.05)targets.push({position:()=>rival.root.position.clone().setY(cityFlightHeight(rival.root.position.x,rival.root.position.z,5)),alive:()=>this.rival===rival&&rival.hp>0&&!rival.ground&&rival.form<.05,hit:d=>this.damageEnemy(rival,d,u.card.id)});
  if(side===-1&&this.playerAirborne)targets.push({position:()=>this.playerAirPosition.clone(),alive:()=>this.playerAirborne&&this.hp>0,hit:d=>this.damagePlayer(d,false,u.card.id)});
  const dist=(t:AirTarget)=>{const q=t.position(),p=u.root.position;return Math.hypot(q.x-p.x,q.z-p.z);};
  const target=targets.filter(t=>dist(t)<HEAVY_AA.range).sort((a,b)=>dist(a)-dist(b))[0];if(!target)return;
  const origin=heavyAAMuzzle(u.root),q=target.position(),heading=Math.atan2(q.x-origin.x,q.z-origin.z);this.heavyAACooldowns.set(u,HEAVY_AA.interval);
  this.fx.salvo(origin,heading,[target],side===-1,()=>origin.clone(),false,{targets:1,perTarget:1,damage:HEAVY_AA.damage},()=>new T.Vector3(),true);
 }
 fireWeapon(a:T.Vector3,b:T.Vector3,enemy:boolean,id:WeaponId,audible=true){const p=weaponPresentation(id);if(!p.previewOnly&&p.visual){if(id==='bastionGatling'||id==='bastionSalvo')this.fx.shot(a,b,enemy,p.visual,p.sound,id,id==='bastionSalvo',audible);else this.fx.shot(a,b,enemy,p.visual,p.sound,id);}}
 blast(pos:T.Vector3,large=false){this.fx.burst(pos,large);}
 salvo(origin:T.Vector3,heading:number,targets:(Enemy|Rival)[],launchOrigin=()=>origin.clone(),profile?:import('./war').SalvoProfile,launchOffset?:(side:number,heading:number)=>T.Vector3){this.fx.salvo(origin,heading,targets.map(e=>({position:()=>e.root.position.clone().add(new T.Vector3(0,1,0)),alive:()=>e.hp>0&&('hero' in e?e===this.rival:this.enemies.includes(e)),hit:damage=>this.playerHit(e,damage,'missile')})),false,launchOrigin,false,profile,launchOffset);}
 damageHQ(match:Match,team:'blue'|'orange',damage:number,source:HQDamageSource,role:Role){const before=match[team];match.damage(team,damage,source);this.report.add(team==='blue'?'orange':'blue',role,'hq',before-match[team]);}
 damageEnemy(target:Enemy|Rival,damage:number,role?:Role){this.deal(()=>this.applyEnemyDamage(target,damage,role));}
 private applyEnemyDamage(target:Enemy|Rival,damage:number,role?:Role){if(target.hp<=0||'card' in target&&target.carried)return;if('hero' in target){const before=target.hp;target.hp=Math.max(0,target.hp-damage);this.report.hit('blue',role,before,target.hp,0,0,!target.ground,false);if(target.hp===0){this.kills++;this.rivalKills++;if(this.onHeroDown)this.onHeroDown('rival');else this.blast(target.root.position,true);}return;}damage*=target.squad?.damageTaken??1;const before=target.hp,shield=target.shield;const absorb=Math.min(target.shield,damage);target.shield-=absorb;target.hp-=damage-absorb;this.report.hit('blue',role,before,target.hp,shield,target.shield,isAir(target.card.id));const actual=Math.max(0,before-Math.max(0,target.hp))+Math.max(0,shield-target.shield);if(actual>0)this.onEnemyDamageResolved?.({target:target.card.id,source:role,amount:actual,killed:target.hp<=0});if(target.hp<=0){this.report.add('orange',target.card.id,'lost');this.blast(target.root.position,true);this.fx.wreck(target.root.position,target.heading,target.card.id);this.remove(target);this.enemies=this.enemies.filter(e=>e!==target);this.kills++;}}
 private readonly salvoAllocation=new SalvoAllocation<Enemy|Rival>();
 beginBastionSalvo(){this.salvoAllocation.reset();}
 private salvoAlive(e:Enemy|Rival){return e.hp>0&&('card' in e?!e.carried&&!e.fall&&this.enemies.includes(e):this.rival===e);}
 private salvoAir(e:Enemy|Rival){return 'card' in e?isAir(e.card.id):!e.ground;}
 private bastionSector(p:{x:number;z:number},heading:number,air:boolean){
  const all:(Enemy|Rival)[]=this.rival?[...this.enemies,this.rival]:this.enemies;
  return all.filter(e=>this.salvoAlive(e)&&(air||!this.salvoAir(e))&&inSalvoSector(p,heading,e.root.position));
 }
 bastionAreaDamage(p:{x:number;z:number},heading:number,ticks:number,damage:number){
  // Equal suppression per eligible ground target, independent of cosmetic
  // tracer angles and target count, with a lower cap for opposing heroes.
  for(let i=0;i<ticks;i++)for(const target of this.bastionSector(p,heading,false))this.playerHit(target,fullSalvoGroundDamage(damage,'hero' in target),'rifle');
 }
 bastionSweep(p:{x:number;z:number},heading:number,angles:readonly number[]){
  for(const angle of angles){
   // Ground-raking spectacle only: small deterministic spread and varying
   // impact depth create a dense row of debris without steering at units.
   const n=this.heroShots.length/2,range=FULL_SALVO_RANGE*(.51+.45*(.5+.5*Math.sin(angle*13+n*1.73)));
   const left=salvoPoint(p,heading,angle-.025,range),right=salvoPoint(p,heading,angle+.025,Math.min(FULL_SALVO_RANGE,range+1.5));
   this.heroShots.push({target:new T.Vector3(left.x,.32,left.z),weapon:'bastionSalvo',secondary:false},{target:new T.Vector3(right.x,.32,right.z),weapon:'bastionSalvo',secondary:true});
  }
 }
 bastionWave(p:{x:number;z:number},heading:number,wave:number,ports:readonly T.Vector3[]){
  const candidates=this.bastionSector(p,heading,true);
  for(const [i,origin] of ports.entries()){
   const side=i===0?-1:1,lane=wave*2+i,spread=.14+.84*((wave%6)/5);
   const q=salvoPoint(p,heading,side*FULL_SALVO_HALF_ANGLE*spread,FULL_SALVO_RANGE*(.49+.46*((wave*5%12)/11)));
   const chosen=this.salvoAllocation.take(candidates.filter(e=>this.salvoAlive(e)));
   const last=chosen?chosen.root.position.clone().add(new T.Vector3(0,this.salvoAir(chosen)?.3:1,0)):new T.Vector3(q.x,.4,q.z);
   // Follow a live target in 3D, including aircraft. If it dies, the
   // already launched round finishes at its last known point, without damage.
   this.fx.microSalvo(origin,heading,side,lane,{position:()=>{
    if(chosen&&this.salvoAlive(chosen)){last.copy(chosen.root.position);last.y+=this.salvoAir(chosen)?.3:1;}
    return last;
   },alive:()=>!!chosen&&this.salvoAlive(chosen),hit:power=>{if(chosen&&this.salvoAlive(chosen))this.playerHit(chosen,fullSalvoMissileDamage('hero' in chosen,power),'missile');}},FULL_SALVO_MISSILE_DAMAGE,!!chosen&&this.salvoAir(chosen));
  }
 }
 update(dt:number,x:number,z:number,ground:boolean,damage:number,range:number,friends:Soldier[]=[],twin=false,match?:Match,territory?:Territory,pierce=false,training=false,bastionTuning?:Pick<Hero,'bastionGatlingScale'|'bastionSpinup'>){
  this.playerAirPosition.set(x,cityFlightHeight(x,z,5),z);this.playerAirborne=!ground&&this.hp>0;
  this.heroShots=[];this.cd=Math.max(0,this.cd-dt);if(!ground||this.cd===0)this.heroAim=null;this.hit=Math.max(0,this.hit-dt);
  const target=ground&&this.hp>0?this.nearest(x,z,range):null;
  const hq=ground&&this.hp>0&&match&&hqFireFactor(Math.hypot(x-HQ_X,z),range)>0;
  const heavyBash=this.frame==='bastion'&&this.heroGatling;
  const meleeTarget=(e:Enemy|Rival)=>({key:e,position:()=>e.root.position,alive:()=>e.hp>0&&('hero' in e?e===this.rival&&e.ground&&e.form>.95:this.enemies.includes(e)&&!e.carried&&e.fall===0&&!isAir(e.card.id)),hit:(d:number)=>this.playerHit(e,d,'saber')});
  // A nearby grounded body forces the heavy chassis into close defense, even
  // if its weighted ranged target would otherwise be farther away.
  let bashTarget:Enemy|Rival|null=null;
  if(heavyBash&&ground&&this.hp>0&&!this.bastionOverride){
   let nearest=bastionMelee.range+1e-8;
   for(const e of [...this.enemies,...(this.rival?[this.rival]:[])]){const d=Math.hypot(e.root.position.x-x,e.root.position.z-z);if(d<=nearest&&meleeTarget(e).alive()){nearest=d;bashTarget=e;}}
  }
  const close=!this.rangedOnly&&target&&Math.hypot(target.root.position.x-x,target.root.position.z-z)<=this.melee.profile.range&&(!('hero' in target)||target.form>.95);
  this.equipment.update(dt,ground&&this.hp>0,heavyBash?'rifle':close?'saber':target||hq?'rifle':null,this.melee.active);
  const meleeBusy=heavyBash?
   this.melee.update(dt,ground&&this.hp>0&&!this.bastionOverride,x,z,bashTarget?meleeTarget(bashTarget):null,true,()=>{},undefined,point=>this.fx.bastionMeleeHit(point.x,point.z)):
   this.melee.update(dt,!this.rangedOnly&&ground&&this.hp>0,x,z,target?meleeTarget(target):null,this.cd===0&&this.equipment.ready('saber'),(angle,hit)=>this.fx.slash(x,z,angle,false,hit),()=>[...this.enemies,...(this.rival?[this.rival]:[])].map(meleeTarget),(point,secondary)=>this.fx.saberHit(point.x,point.z,false,secondary));
  if(this.heroGatling){
   const active=!this.bastionOverride&&!!(target||hq)&&ground&&this.hp>0&&!meleeBusy&&!bashTarget&&this.equipment.ready('rifle');
   const pairs=this.gatling.update(dt,active,bastionTuning?.bastionSpinup);
   if(active){
    const p=target?target.root.position.clone().add(new T.Vector3(0,1,0)):new T.Vector3(HQ_X,2,0);this.heroAim=p;
    for(let i=0;i<pairs&&(target?target.hp>0:!!match&&match.orange>0);i++){
     this.heroShots.push({target:p,weapon:'bastionGatling',secondary:false},{target:p,weapon:'bastionGatling',secondary:true});
     if(target)this.playerHit(target,gatlingPairDamage(damage,'hero' in target,bastionTuning?.bastionGatlingScale),'rifle');else match?.damage('orange',gatlingPairDamage(damage,false,bastionTuning?.bastionGatlingScale)*.65,'hero');
    }
   }else this.heroAim=null;
  }else if(target&&this.cd===0&&!meleeBusy&&this.equipment.ready('rifle')&&!close){this.cd=.24;const p=target.root.position.clone().add(new T.Vector3(0,1,0));const angle=Math.atan2(p.x-x,p.z-z),dx=Math.cos(angle)*.95,dz=-Math.sin(angle)*.95,penetrate=pierce&&'card' in target&&isFrontArmor(target.card.id),power=damage*(penetrate?1.3:1);this.heroAim=p;this.heroShots.push({target:p,weapon:selectWeapon(this.equipment.rangedWeapon,penetrate),secondary:false});this.playerHit(target,power,'rifle');if(twin){this.heroShots.push({target:p,weapon:selectWeapon(this.equipment.rangedWeapon,penetrate),secondary:true});this.playerHit(target,power*.6,'rifle');}}
  if(!this.heroGatling&&!meleeBusy&&!target&&hq&&match&&this.cd===0&&this.equipment.ready('rifle')){this.cd=.24;this.heroAim=new T.Vector3(HQ_X,2,0);this.heroShots.push({target:this.heroAim,weapon:this.equipment.rangedWeapon,secondary:false});match.damage('orange',damage*(twin?1.6:1)*.65,'hero');}
  if(training){for(const e of this.enemies){updateUnitVisual(e.root,dt,e.fall===0);}this.fx.update(dt);return target&&target.hp>0?target:null;}
  const groundHero=ground&&this.hp>0?{x,z}:undefined;if(match)this.groundCommand.update(dt,this.enemies,friends,territory?.posts??[],-1,this.report.ai.orange,groundHero,this.rival?.cards.map(c=>c.id));
   const lines=fronts(this.enemies,friends,territory?.posts??[],-1);
  const hqRelief=match?defenseGoal(friends,ground&&this.hp>0?{x,z}:null):null;
  const repairOrders=match&&territory?territory.repairs.orders(this.enemies,'orange',territory.posts):undefined;
  for(const e of this.enemies){try{
   if(isAir(e.card.id)){this.updateHelicopter(e,this.enemies,friends,ground&&this.hp>0?{position:new T.Vector3(x,0,z),hit:d=>this.damagePlayer(d,false,e.card.id),alive:()=>this.hp>0}:undefined,-1,dt,territory?.posts??[],match);continue;}
   if(e.hp<=0||e.carried)continue;
   e.phase+=dt*.45;e.fall=Math.max(0,e.fall-dt*12);e.root.position.y=e.fall+groundY(e.root.position.x,e.root.position.z);e.shieldTime=Math.max(0,e.shieldTime-dt);if(!e.shieldTime)e.shield=0;if(e.fall>0)continue;const p=e.root.position,d=Math.hypot(x-p.x,z-p.z);const range=e.card.range;const canHitHero=canTarget(e.card.id,!ground);
   if(e.card.id==='heavyTank')this.updateHeavyAA(e,friends,-1,dt);
   const line=lines.find(f=>f.lane===nearestLane(e.lane))!,repairOrder=repairOrders?.get(e),repair=match&&e.card.id==='repair'?this.groundCommand.repair(e,this.enemies,friends,territory?.posts??[],-1,groundHero):undefined,relief=localHQRelief(e,hqRelief,1)&&hqRelief,rally=match&&!relief&&!repairOrder?this.groundCommand.counterOrder(e,-1):undefined,post=(territory?.posts??[]).find(v=>v.z===line.lane),center={x:POST_X,z:line.lane},hostile=canCapture(e.card.id)&&(friends.some(v=>v.hp>0&&v.fall===0&&!v.carried&&!isAir(v.card.id)&&Math.hypot(v.root.position.x-center.x,v.root.position.z-center.z)<9)||!!groundHero&&Math.hypot(groundHero.x-center.x,groundHero.z-center.z)<9),capturing=!relief&&!repairOrder&&!!post&&captureOpportunity(e,center,line.owned,hostile,!!rally,!!e.assault),captureCenter=this.fieldOrder?undefined:repairOrder??(capturing?center:undefined),captureGoal=captureCenter?this.groundCommand.captureNav.goal(e,captureCenter,repairOrder?CAPTURE_RADIUS:OUTPOST_CAPTURE_RADIUS,dt,-1,this.enemies.filter(v=>v.hp>0&&!v.carried&&!v.fall)):undefined,order=this.fieldOrder?{...this.fieldOrder(e),guard:true,assault:false}:repair??(relief?{...relief,guard:true,assault:false}:captureCenter?{...(captureGoal??p),guard:true,assault:false}:rally??frontGoal(e,line,-1));e.frontGuard=order.guard&&!repair&&!relief&&!captureCenter;if(match){const task:GroundTask=repair?.task??(relief?'hq-defense':repairOrder?'repair-site':capturing?'capture':rally?'rally':this.groundCommand.transferring(e)?'reinforce':order.guard?'guard':order.assault?'siege':line.owned?'advance':'capture');this.groundCommand.task(e,task,this.report.ai.orange,repair?.exposed);}e.homeX=order.x;e.homeZ=order.z;e.assault=order.assault;
   if(e.card.id==='repair'){e.cd=Math.max(0,e.cd-dt*(e.squad?.repairRate??1));const a=this.enemies.filter(a=>a!==e&&!isAir(a.card.id)&&a.hp<a.card.hp&&a.hp>0&&a.fall===0&&Math.hypot(a.root.position.x-p.x,a.root.position.z-p.z)<range).sort((a,b)=>a.hp/a.card.hp-b.hp/b.card.hp)[0];if(a){const aim=a.root.position.clone().add(new T.Vector3(0,1,0));aimUnit(e.root,aim);if(!e.cd){const before=a.hp;a.hp=Math.min(a.card.hp,a.hp+8);this.report.add('orange',e.card.id,'healing',a.hp-before);e.cd=e.card.interval;this.fireArmyWeapon(e,aim,true);}if(!repair||repair.task!=='evade'&&Math.hypot(p.x-repair.x,p.z-repair.z)<2.5)continue;}}
   let victim:Soldier|undefined;let closest=canHitHero&&this.hp>0?d:Infinity;
   let rank=closest<range?targetRank(closest,range,e.card.id,!ground,'hero'):Infinity;
   for(const a of friends){if(a.hp<=0||a.fall>0||a.carried||!canTarget(e.card.id,isAir(a.card.id)))continue;const dist=Math.hypot(a.root.position.x-p.x,a.root.position.z-p.z),score=targetRank(dist,range,e.card.id,isAir(a.card.id),a.card.id);if(dist<range&&score<rank){rank=score;closest=dist;victim=a;}}
   const hqFactor=hqFireFactor(Math.hypot(p.x+HQ_X,p.z),range,e.card.id==='artillery');const baseTarget=!!match&&e.card.damage>0&&hqFactor>0&&closest>=range;const engaging=e.card.damage>0&&(closest<range||baseTarget),aimX=baseTarget?-HQ_X:victim?victim.root.position.x:x,aimZ=baseTarget?0:victim?victim.root.position.z:z;
   const movingCapture=engaging&&!baseTarget&&(captureCenter?Math.hypot(p.x-captureCenter.x,p.z-captureCenter.z)>(repairOrder?CAPTURE_RADIUS:OUTPOST_CAPTURE_RADIUS)-.25&&closest>3.8:captureAdvance(e,line,closest));const canMove=!engaging||movingCapture;
   const formation=order.guard?order:groupGoal(e,this.enemies,-1,e.homeX,e.homeZ,order.assault,walkable);
   const goal=!canMove||this.fieldOrder&&Math.hypot(p.x-formation.x,p.z-formation.z)<.08||captureCenter&&(!captureGoal||Math.hypot(p.x-captureGoal.x,p.z-captureGoal.z)<.08)?null:waypoint(e.nav,p.x,p.z,formation.x,formation.z,dt);const dx=(goal?.x??p.x)-p.x,dz=(goal?.z??p.z)-p.z;let ax=0,az=0;
   for(const other of this.enemies){if(other===e||isAir(other.card.id))continue;const sx=p.x-other.root.position.x,sz=p.z-other.root.position.z,d=Math.hypot(sx,sz),spacing=unitSpacing(e.card.id,other.card.id);if(d>.05&&d<spacing){ax+=sx/d*(spacing-d)*.45;az+=sz/d*(spacing-d)*.45;}}
   if(goal){const next=routeStep(e.nav,p.x,p.z,goal,dt*(repair?.speed??(captureCenter?e.card.speed:groupSpeed(e,this.enemies,-1)))*terrainSpeed(p.x,p.z,e.card.id)*(e.squad?.speed??1),captureCenter?0:ax,captureCenter?0:az);if(Math.hypot(next.x-p.x,next.z-p.z)>.001){p.x=next.x;p.z=next.z;this.fx.march(e.root,dt,e.card.id!=='infantry'&&e.card.id!=='rocket');}}
   const heading=engaging?Math.atan2(aimX-p.x,aimZ-p.z):this.fieldOrder&&!goal?e.heading:Math.atan2(dx,dz);
   e.heading+=Math.atan2(Math.sin(heading-e.heading),Math.cos(heading-e.heading))*(1-Math.exp(-6*dt));e.root.rotation.y=e.heading;
   if(e.card.id!=='repair')e.cd=Math.max(0,e.cd-dt*(e.squad?.rate??1));const aim=new T.Vector3(aimX,victim&&isAir(victim.card.id)?victim.root.position.y:!victim&&!baseTarget&&!ground?5+groundY(x,z):groundY(aimX,aimZ)+1.7,aimZ);if(engaging)aimUnit(e.root,aim);
   if(engaging&&e.cd===0){e.cd=e.card.interval/(this.rival?.hero.has('aura')&&Math.hypot(p.x-this.rival.root.position.x,p.z-this.rival.root.position.z)<12?1.15:1);this.fireArmyWeapon(e,aim,true);if(baseTarget){if(match)this.damageHQ(match,'blue',e.card.damage*hqFactor,'ground',e.card.id);}else if(victim){this.damageFriend(victim,unitDamage(e.card.damage,e.card.id,isAir(victim.card.id),victim.card.id),e.card.id);}else{this.damagePlayer(unitDamage(e.card.damage,e.card.id,!ground,'hero'),false,e.card.id);}}
  }finally{updateUnitVisual(e.root,dt,e.fall===0);}}
  // Limited independent HQ air defense against ordinary helicopters. Hero and ground defense unchanged.
  if(match){
   this.blueAirDefense=Math.max(0,this.blueAirDefense-dt);this.orangeAirDefense=Math.max(0,this.orangeAirDefense-dt);
   const nearestHel=(units:readonly (Enemy|Soldier)[],x:number)=>units.filter(u=>u.hp>0&&!u.carried&&isAir(u.card.id)&&Math.hypot(u.root.position.x-x,u.root.position.z)<HELICOPTER_SIEGE.hqDefenseRange).sort((a,b)=>Math.hypot(a.root.position.x-x,a.root.position.z)-Math.hypot(b.root.position.x-x,b.root.position.z))[0];
   const orangeHel=nearestHel(this.enemies,-HQ_X),blueHel=nearestHel(friends,HQ_X);
   if(match.blue>0&&orangeHel&&this.blueAirDefense===0){this.blueAirDefense=HELICOPTER_SIEGE.hqDefenseInterval;this.fireWeapon(new T.Vector3(-HQ_X,4.7,0),orangeHel.root.position.clone(),false,'rapidAACannon');this.damageEnemy(orangeHel as Enemy,HELICOPTER_SIEGE.hqDefenseDamage);}
   if(match.orange>0&&blueHel&&this.orangeAirDefense===0){this.orangeAirDefense=HELICOPTER_SIEGE.hqDefenseInterval;this.fireWeapon(new T.Vector3(HQ_X,4.7,0),blueHel.root.position.clone(),true,'rapidAACannon');this.damageFriend(blueHel as Soldier,HELICOPTER_SIEGE.hqDefenseDamage);}
   this.blueDefense=Math.max(0,this.blueDefense-dt);this.orangeDefense=Math.max(0,this.orangeDefense-dt);
   // Same selection, radius and cadence on both sides. Independent from airborne AA.
   const nearestGround=(units:readonly (Enemy|Soldier)[],hx:number,hero:{position:T.Vector3;hit:(d:number)=>void}|null)=>{
    const range=HQ_GROUND_DEFENSE.range;const candidates=units.filter(u=>u.hp>0&&!u.carried&&u.fall===0&&!isAir(u.card.id)).map(u=>({position:u.root.position.clone().add(new T.Vector3(0,1,0)),hit:(d:number)=>hx<0?this.damageEnemy(u as Enemy,d):this.damageFriend(u as Soldier,d)}));
    if(hero)candidates.push(hero);
    return candidates.filter(t=>Math.hypot(t.position.x-hx,t.position.z)<range).sort((a,b)=>Math.hypot(a.position.x-hx,a.position.z)-Math.hypot(b.position.x-hx,b.position.z))[0];
   };
   const redHero=this.rival&&this.rival.hp>0&&this.rival.ground?{position:this.rival.root.position.clone().add(new T.Vector3(0,1,0)),hit:(d:number)=>this.damageEnemy(this.rival!,d)}:null;
   const blueHero=ground&&this.hp>0?{position:new T.Vector3(x,2,z),hit:(d:number)=>this.damagePlayer(d)}:null;
   const redThreat=nearestGround(this.enemies,-HQ_X,redHero),blueThreat=nearestGround(friends,HQ_X,blueHero);
   if(match.blue>0&&redThreat&&this.blueDefense===0){this.blueDefense=HQ_GROUND_DEFENSE.interval;this.fireWeapon(new T.Vector3(-HQ_X,4.7,0),redThreat.position,false,'battleCannon');redThreat.hit(HQ_GROUND_DEFENSE.damage);}
   if(match.orange>0&&blueThreat&&this.orangeDefense===0){this.orangeDefense=HQ_GROUND_DEFENSE.interval;this.fireWeapon(new T.Vector3(HQ_X,4.7,0),blueThreat.position,true,'battleCannon');blueThreat.hit(HQ_GROUND_DEFENSE.damage);}

  }
  this.fx.update(dt);
  return target&&target.hp>0?target:null;
 }
}
