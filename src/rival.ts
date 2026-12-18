import {SquadBay,planSquad} from './squad';
import {chooseSquad,SquadRequest} from './rival-squad';
import {RivalStrategy} from './rival-strategy';
import {canCapture} from './capture';
import {applyArmorUpgrade,countDownRespawn,respawnSeconds} from './match';
import {BattleReport,type Role} from './battle-report';
import {cargoScale} from './unit-scale';
import {AIR_GUN,isAir,canTransport,airGunTarget,isFrontArmor} from './air';
import * as T from 'three';
import {hqFireFactor} from './warfield-layout';
import {DEFAULT_AIRLIFT_RESERVE,START_CREDITS,STOCK_LIMIT,ROLE_STOCK_LIMIT,incomeFor,hqRepairZone,LOAD_SECONDS,tickProduction,AutoComposition,roleWeight} from './operations';
import {battleAudio} from './audio';
import {selectWeapon} from './weapons';
import {openSpawn} from './frontline';
import {aircraft} from './world';
import {disposeUnit} from './unit-art';
import {poseAircraft,aircraftMissileOffset} from './vehicle';
import {TransformationRig} from './transformation';
import {createMech,poseMech,aimRifle,rifleMuzzle} from './mech';
import {advanceGait,footContacts} from './gait';
import {GroundMotion,rivalStride} from './astra/ground-motion';
import {defaults} from './sim';
import {deck,model,type Card,type Soldier} from './army';
import {Hero,baseHeroHP,heroDeckForFrame,type HeroFrame} from './hero';
import {chooseVanguardUpgrade} from './vanguard-upgrades';
import {BASTION_GROUND_SPEED,BASTION_ESCAPE_COOLDOWN,BASTION_ESCAPE_RANGE,BASTION_ESCAPE_REACTION,chooseBastionEscape,BastionRivalCombat,type BastionTarget} from './bastion/ai';
import {GATLING_INTERVAL,gatlingPairDamage} from './bastion/gatling';
import {Melee,bastionMelee,vanguardMelee} from './melee';
import {warPhase} from './war';
import {HQ_X,POST_X,walkable,safeStep,navigator,waypoint,lineClear,cityFlightHeight,landingPoint,canLand,nearestLane,LIMIT_X,LIMIT_Z,type Point} from './map';
import {stockServiceAt,stockServicePoints,selectPost,counterattackPost,dispatchPoints,dispatchSpawn,dispatchable,TacticalDispatch,type Supply} from './logistics';
import {repairActive,REPAIR_HOLD_RADIUS,RECOVERY_TARGET_RATIO} from './repair-sites';
import type {Territory} from './territory';
import type {Combat,Enemy} from './combat';
import {airliftLanding,defenseGoal,planAirlift,FIELD_PICKUP_RADIUS,type LiftGoal,type LiftPlan} from './tactical-airlift';
import type {Match} from './match';
const bastionStats=()=>({groundSeconds:0,flightSeconds:0,takeoffs:0,landings:0,finishStarts:0,finishKills:0,groundRecoverySeconds:0,defensiveSalvos:0,meleeEscapeStarts:0,meleeEscapeLandings:0,meleeEscapeSafeLandings:0,meleeEscapeSeconds:0,meleeEscapeReplans:0});
const vanguardStats=()=>({rushStarts:0,airApproaches:0,diveLandings:0,rushSeconds:0,meleeStarts:0,meleeHits:0,heroMeleeHits:0,groundSeconds:0,flightSeconds:0,pressStarts:0,pressSeconds:0,pressLandings:0,objectiveStrikes:0,objectiveHits:0});
const VANGUARD_PRESS_SECONDS=5;
export class Rival{
 private composition=new AutoComposition();readonly vanguardAI=vanguardStats();private rushTime=0;private rushCooldown=0;private pressTime=0;private pressLane=0;
 readonly bastionAI=bastionStats();private finishTime=0;private finishCooldown=0;private finishAwaitKill=false;private defensiveSalvo=false;
 private escapeGoal:Point|null=null;private escapeAge=0;private escapeCooldown=0;private escapeReplan=0;private closeThreatAge=0;
 readonly hero:Hero;readonly melee=new Melee();readonly root=new T.Group();readonly plane:T.Group|null;readonly mech:ReturnType<typeof createMech>|null;readonly transformation:TransformationRig|null;readonly bastion:BastionRivalCombat|null;private readonly cargoMount:T.Group;private playerOnGround=false;
 cards:readonly Card[]=deck;private airCd=0;private airTrack:Soldier|null|undefined; hp=baseHeroHP();maxHp=baseHeroHP();ground=false;form=0;credits=START_CREDITS;capacity=3;queue:{card:Card;remaining:number}[]=[];ready:Card[]=[];cargo:Card[]=[];
 state='SUPPLY';lane=0;heading=-Math.PI/2;respawn=0;cd=0;dispatchClock=1.5;cursor=0;autoDeployed=0;readonly tactics=new TacticalDispatch();counterLane:number|null=null;counterTime=0;escortLane:number|null=null;escortTime=0;deployed=0;kills=0;decision=0;load=0;dock:Supply|null=null;nav=navigator();walk=0;formHold=0;lostContact=0;recoverySite:string|null=null;freshDeployed=0;fieldDeployed=0;fieldLoaded=0;private carried=new Map<number,Enemy>();private liftPlan:LiftPlan|null=null;private liftGoal:LiftGoal|null=null;private liftWait=0;private liftDeadline=0;private liftClock=0;private recentLift=new WeakMap<Enemy,number>();private playerX=0;private playerY=1.5;private playerZ=0;private cargoModels:T.Group[]=[];
 constructor(scene:T.Scene,readonly report=new BattleReport(),readonly frame:HeroFrame='vanguard'){
  this.hero=new Hero(Math.random,heroDeckForFrame(frame));
  this.bastion=frame==='bastion'?new BastionRivalCombat(this.hero,this.root):null;
  this.plane=this.bastion?null:aircraft(true);this.mech=this.bastion?null:createMech(true);
  if(this.plane&&this.mech){this.root.add(this.plane,this.mech.root);this.transformation=new TransformationRig(this.plane,this.mech,this.root);}else this.transformation=null;
  this.cargoMount=this.bastion?.cargo??this.plane!;scene.add(this.root);this.reset();
 }
 private sync(){for(const m of this.cargoModels){this.cargoMount.remove(m);disposeUnit(m);}this.cargoModels=this.cargo.map((c,i)=>{const m=model(c,true);m.userData.carriedUnit=true;m.scale.setScalar(cargoScale(c.id));m.position.set((i-(this.cargo.length-1)/2)*1.1,-1,-.55);this.cargoMount.add(m);return m;});}
 private loseCargo(){for(const c of this.cargo)this.report.add('orange',c.id,'cargoLost');for(const u of this.carried.values())disposeUnit(u.root);this.carried.clear();this.cargo=[];this.sync();this.liftPlan=null;this.liftGoal=null;this.liftWait=0;this.liftDeadline=0;}
 readonly squad=new SquadBay();
 private request:SquadRequest|null=null;
 private nextSquad=0;
 strategy=new RivalStrategy();
 reset(options?:ConstructorParameters<typeof RivalStrategy>[0]){
  this.squad.reset();this.request=null;this.nextSquad=0;
  this.strategy=new RivalStrategy(options);
  this.composition.reset();this.resetMeleeEscape();Object.assign(this.vanguardAI,vanguardStats());this.rushTime=this.rushCooldown=this.pressTime=0;this.pressLane=0;Object.assign(this.bastionAI,bastionStats());this.finishTime=this.finishCooldown=0;this.finishAwaitKill=this.defensiveSalvo=false;this.airCd=0;this.airTrack=undefined;this.loseCargo();this.freshDeployed=this.fieldDeployed=this.fieldLoaded=this.liftClock=0;this.recentLift=new WeakMap();this.hero.reset();this.melee.reset();this.mech?.equipment.reset();this.bastion?.reset();this.hp=this.maxHp=baseHeroHP(this.frame);this.ground=false;this.form=0;this.credits=START_CREDITS;this.capacity=3;this.queue=[];this.ready=[];this.cargo=[];this.sync();this.state='SUPPLY';this.lane=0;this.heading=-Math.PI/2;this.respawn=this.cd=this.cursor=this.deployed=this.kills=this.decision=this.load=this.walk=this.walkSpeed=0;this.dispatchClock=1.5;this.autoDeployed=0;this.tactics.reset();this.counterLane=null;this.counterTime=0;this.escortLane=null;this.escortTime=0;this.dock=null;this.nav=navigator();this.formHold=this.lostContact=0;this.recoverySite=null;this.root.position.set(HQ_X-13,5,0);this.root.visible=true;this.transformation?.update(0,true);if(this.bastion){this.root.rotation.y=this.heading;this.bastion.pose(0);}}
 stock(c:Card){return this.ready.filter(q=>q.id===c.id).length;}
 private total(combat:Combat){return combat.enemies.length+this.cargo.length+this.ready.length+this.queue.length;}
 // A scripted encounter or a pre-existing frontline can start without a paid wave.
 private get executing(){
  return this.cards.length>0&&(!this.strategy.opening||this.autoDeployed>0||this.queue.length>0);
 }
 private focus(combat:Combat){
  const tactical=this.tactics.plan;
  if(tactical?.reason==='airlift')return tactical.lane;
  if(combat.groundCommand.counterLane!==null)return combat.groundCommand.counterLane;
  if(tactical?.reason==='relief')return tactical.lane;
  if(this.strategy.opening&&this.counterLane!==null)return this.counterLane;
  if(this.executing&&(this.strategy.opening||this.strategy.order.task==='flank'))return this.strategy.lane;
  return tactical?.lane??this.counterLane??(this.executing?this.strategy.lane:null);
 }
 private produce(dt:number,territory:Territory,combat:Combat,elapsed:number,friends:Soldier[]){
  this.strategy.update(dt,territory.posts,combat.enemies,friends,combat.hp>0?{x:this.playerX,z:this.playerZ}:null);
  this.tactics.update(dt,territory.posts,'orange',combat.enemies,friends);
  this.credits=Math.min(999,this.credits+incomeFor(territory.orange)*dt);
  this.counterTime=Math.max(0,this.counterTime-dt);
  if(territory.blue<2){this.counterLane=null;this.counterTime=0;}else if(this.counterTime===0||!territory.posts.some(p=>p.z===this.counterLane&&p.owner==='blue')){this.counterLane=counterattackPost(territory.posts,'orange',combat.enemies,friends)?.z??null;this.counterTime=12;}
  const bays=warPhase(elapsed).bays;for(const c of tickProduction(this.queue,dt,bays)){this.ready.push(c);this.report.add('orange',c.id,'built');}
  const fieldCount=(c:Card)=>combat.enemies.filter(u=>u.hp>0&&u.card.id===c.id).length;
  for(let slot=0;slot<bays&&this.queue.length<bays&&this.total(combat)<combat.unitCap&&this.ready.length+this.queue.length<STOCK_LIMIT;slot++){
   const counter=territory.blue>=2&&territory.orange<territory.blue;
   const waiting=(c:Card)=>this.stock(c)+this.queue.filter(q=>q.card.id===c.id).length;
   const candidates=this.cards.filter(c=>waiting(c)<ROLE_STOCK_LIMIT-1);
   const first=this.strategy.opening&&!this.autoDeployed&&!this.queue.length&&!this.ready.length&&!counter;
   const opener=first&&(candidates.find(c=>c.id==='infantry')??candidates.find(c=>canCapture(c.id)));
   if(!counter&&this.strategy.order.response!=='balanced'){
    candidates.sort((a,b)=>this.strategy.demand(b.id)-this.strategy.demand(a.id));
   }
   const needed=this.request?.missing(waiting);
   const c=opener||(needed&&candidates.includes(needed)?needed:null)||this.composition.choose(candidates,c=>
    fieldCount(c)/(counter?1:this.strategy.demand(c.id))+waiting(c)+this.cargo.filter(q=>q.id===c.id).length,counter);
   if(!c||this.credits<c.cost)break;this.credits-=c.cost;this.queue.push({card:c,remaining:c.time});this.composition.paid(c.id);}
  this.dispatchClock=Math.max(0,this.dispatchClock-dt);if(this.dispatchClock>0)return;
  for(const c of [...this.cards].sort((a,b)=>fieldCount(a)/roleWeight(a.id)-fieldCount(b)/roleWeight(b.id))){
   if(!dispatchable(this.stock(c)-(this.request?.reserved(c.id)??0),DEFAULT_AIRLIFT_RESERVE)||this.dock?.card===c.id&&this.load>0)continue;
   for(const post of this.tactics.choices(territory.posts,this.autoDeployed,posts=>selectPost(posts,'orange',combat.enemies,c,friends),this.focus(combat))){
    const pos=dispatchSpawn(c,'orange',territory,post.z,p=>openSpawn(p,[...combat.enemies,...friends].filter(u=>isAir(u.card.id)===isAir(c.id)),walkable,c.id));
    if(pos&&combat.spawnUnit(c,pos.x,pos.z,post.z)){this.ready.splice(this.ready.findIndex(q=>q.id===c.id),1);this.dispatchClock=warPhase(elapsed).dispatch;this.autoDeployed++;this.strategy.dispatched(post.z,c.id);this.report.add('orange',c.id,'dispatch');if(this.tactics.plan?.reason==='airlift'&&this.tactics.plan.lane===post.z)this.report.add('orange',c.id,'support');this.tactics.dispatched(post.z);combat.fx.pulse(new T.Vector3(pos.x,0,pos.z),0xffa858,2.5);return;}
   }
  }
 }
 private requestForm(ground:boolean,urgent=false){
  if(ground===this.ground)return;
  // A transformation is a committed animation, never reversed mid-stroke.
  if(this.ground?this.form<1:this.form>0)return;
  if(!urgent&&this.formHold>0)return;
  if(this.bastion){if(ground)this.bastionAI.landings++;else this.bastionAI.takeoffs++;}
  this.ground=ground;this.nav=navigator();this.lostContact=0;
 }
 private walkSpeed=0;
 private readonly groundMotion=new GroundMotion();
 private move(dt:number,tx:number,tz:number,standOff=0){
  if(this.ground?this.form<1:this.form>0)return;
  const p=this.root.position;
  let target={x:tx,z:tz},approach=false;
  if(this.ground){
   // The last few meters track the actual moving point, not a rounded
   // navigation cell. Only bypass the path when the whole step is clear.
   const deltaX=tx-p.x,deltaZ=tz-p.z,range=Math.hypot(deltaX,deltaZ);
   if(range<=standOff+.002&&walkable(p.x,p.z))return;
   if(range-standOff<=5&&range>standOff){
    const fraction=1-standOff/range;
    target={x:p.x+deltaX*fraction,z:p.z+deltaZ*fraction};
    approach=lineClear(p,target);
   }
   if(approach){
    if(this.nav.path.length)this.nav=navigator();
   }else{
    const wp=waypoint(this.nav,p.x,p.z,tx,tz,dt);
    if(!wp)return;
    target=wp;
   }
  }
  const dx=target.x-p.x,dz=target.z-p.z,d=Math.hypot(dx,dz);
  if(d<(approach ? .002 : .06))return;
  const speed=this.ground?(this.bastion?BASTION_GROUND_SPEED:defaults.mechSpeed):18*(this.hero.has('engine')?1.2:1);
  const v=Math.min(approach?d*(1-Math.exp(-10*dt)):d,speed*dt*(this.bastion?.weapon.speedScale()??1));
  const next=this.ground?safeStep(p.x,p.z,dx/d*v,dz/d*v):{x:p.x+dx/d*v,z:p.z+dz/d*v};
  const mx=next.x-p.x,mz=next.z-p.z;
  p.x=next.x;p.z=next.z;
  if(Math.hypot(mx,mz)>.1*dt){
   const turn=Math.atan2(mx,mz)-this.heading;
   this.heading+=Math.atan2(Math.sin(turn),Math.cos(turn))*(1-Math.exp(-10*dt));
  }
 }
 private resetMeleeEscape(){this.escapeGoal=null;this.escapeAge=this.escapeCooldown=this.escapeReplan=this.closeThreatAge=0;}
 private meleeEscapePoint(px:number,pz:number,friends:readonly Soldier[]){
  const hazards=friends.filter(u=>u.hp>0&&!u.carried&&u.fall===0&&['aa','heavyTank','rocket'].includes(u.card.id))
   .map(u=>({x:u.root.position.x,z:u.root.position.z,range:u.card.range}));
  return chooseBastionEscape(this.root.position,{x:px,z:pz},hazards);
 }
 private runMeleeEscape(dt:number,combat:Combat,px:number,pz:number,friends:readonly Soldier[]){
  const p=this.root.position;
  if(!this.escapeGoal)return;
  this.escapeAge+=dt;this.escapeReplan=Math.max(0,this.escapeReplan-dt);
  this.bastionAI.meleeEscapeSeconds+=dt;
  this.liftPlan=null;this.dock=null;this.load=0;this.lostContact=0;
  this.state=this.ground?'EVADE LAND':'MELEE EVADE';
  if(this.ground){
   if(this.form===1){
    this.bastionAI.meleeEscapeLandings++;
    if(combat.hp<=0||Math.hypot(px-p.x,pz-p.z)>=BASTION_ESCAPE_RANGE)this.bastionAI.meleeEscapeSafeLandings++;
    this.escapeGoal=null;this.escapeCooldown=BASTION_ESCAPE_COOLDOWN;this.closeThreatAge=0;
   }
   return;
  }
  if(this.form!==0)return; // finish the standard takeoff animation
  const alive=combat.hp>0;
  // A moving enemy can invalidate the original landing. Replan a few times,
  // not indefinitely; after three seconds return to legal terrain.
  if(alive&&this.escapeAge<3&&this.escapeReplan===0&&Math.hypot(this.escapeGoal.x-px,this.escapeGoal.z-pz)<BASTION_ESCAPE_RANGE){
   this.escapeReplan=.35;
   const next=this.meleeEscapePoint(px,pz,friends);
   if(next){this.escapeGoal=next;this.bastionAI.meleeEscapeReplans++;}
  }
  const separated=!alive||Math.hypot(px-p.x,pz-p.z)>=BASTION_ESCAPE_RANGE;
  if(canLand(p.x,p.z)&&(this.escapeAge>=3.5||separated&&Math.hypot(p.x-this.escapeGoal.x,p.z-this.escapeGoal.z)<.4)){
   this.requestForm(true,true);return;
  }
  if(!canLand(this.escapeGoal.x,this.escapeGoal.z)){
   const next=landingPoint(this.escapeGoal.x,this.escapeGoal.z)??landingPoint(p.x,p.z);
   if(next)this.escapeGoal=next;
  }
  this.move(dt,this.escapeGoal.x,this.escapeGoal.z);
 }
 private bastionBackstep(dt:number,tx:number,tz:number){
  const p=this.root.position,dx=p.x-tx,dz=p.z-tz,d=Math.hypot(dx,dz);
  if(d<.01||!this.bastion||!this.ground||this.form<.985||this.bastion.weapon.active)return;
  const v=BASTION_GROUND_SPEED*dt*this.bastion.weapon.speedScale(),next=safeStep(p.x,p.z,dx/d*v,dz/d*v);
  p.x=next.x;p.z=next.z;
 }
  pickupField(combat:Combat,u:Enemy){
  if(this.hp<=0||this.ground||this.form>=.05||this.cargo.length>=this.capacity||Math.hypot(u.root.position.x-this.root.position.x,u.root.position.z-this.root.position.z)>FIELD_PICKUP_RADIUS||!combat.extractForAirlift(u))return false;
  this.squad.recover(u);
  this.carried.set(this.cargo.length,u);this.cargo.push(u.card);this.fieldLoaded++;this.report.add('orange',u.card.id,'loaded');this.sync();return true;
 }
 drop(combat:Combat,friends:Soldier[]=[]){
  const p=this.root.position;if(this.ground||this.form>=.05||!walkable(p.x,p.z))return 0;
  const plan=planSquad(this.cargo,this.carried),landed=new Map<number,Enemy>();
  const remaining:Card[]=[],retained=new Map<number,Enemy>();let n=0;
  for(const [i,c] of this.cargo.entries()){
   const u=this.carried.get(i),x=T.MathUtils.clamp(p.x+(i-(this.cargo.length-1)/2)*2,-LIMIT_X+1,LIMIT_X-1),z=T.MathUtils.clamp(p.z+(i%2)*1.2,-LIMIT_Z+1,LIMIT_Z-1);
   const units=[...combat.enemies,...friends].filter(u=>!isAir(u.card.id)),pos=openSpawn({x,z},units,walkable,c.id)??openSpawn(p,units,walkable,c.id),fall=Math.max(.5,p.y-1);
   const origin=u?{x:u.root.position.x,z:u.root.position.z}:undefined;
   const ok=!!pos&&(u?combat.restoreAirlift(u,pos.x,pos.z,this.lane,fall):combat.spawnUnit(c,pos.x,pos.z,this.lane,fall,this.hero.has('shield')));
   if(!ok){if(u)retained.set(remaining.length,u);remaining.push(c);continue;}
   landed.set(i,u??combat.enemies[combat.enemies.length-1]);
   if(u){this.fieldDeployed++;this.recentLift.set(u,this.liftClock+24);}else this.freshDeployed++;this.report.add('orange',c.id,u?'transfer':'freshDrop');this.tactics.noteDrop(u??combat.enemies[combat.enemies.length-1],'orange',origin);n++;
  }
  this.squad.unload(plan,landed);
  this.cargo=remaining;this.carried=retained;this.deployed+=n;this.sync();return n;
 }
 private releaseRequest(delay:number){
  if(this.request?.loading){this.load=0;this.dock=null;}
  this.request=null;this.nextSquad=this.liftClock+delay;
 }
 private planStockSquad(urgent:boolean,combat:Combat,territory:Territory){
  if(this.request&&(urgent||this.hp<=0||this.squad.active||this.liftClock>=this.request.expires)){
   this.releaseRequest(6);
  }
  if(this.request||urgent||this.liftClock<this.nextSquad||this.autoDeployed<3||
   this.hp<this.maxHp*.45||this.respawn||this.cargo.length||this.liftPlan||this.load>0||this.capacity<3||
   this.squad.active||this.total(combat)>combat.unitCap-3)return;
  const budget=this.credits+14*incomeFor(territory.orange);
  const cards=chooseSquad(this.cards,this.strategy,budget,[...this.ready,...this.queue.map(job=>job.card)]);
  if(cards)this.request=new SquadRequest(cards,this.liftClock+22);
  else this.nextSquad=this.liftClock+10;
 }
 // Do not recall the pilot until the full paid order has finished production.
 // During assembly it can still fight or ferry an individual field unit.
 private collectSquad(dt:number,territory:Territory,combat:Combat){
  const order=this.request;
  if(!order||this.liftPlan||this.liftGoal||(!order.loading&&this.cargo.length)||
   order.missing(c=>this.stock(c)))return false;
  if(!order.loading){
   order.loading=true;
   // Allow the trip home and three timed loads even on a late production finish.
   order.expires=this.liftClock+10;
  }
  const p=this.root.position,card=order.cards[0];
  const x=HQ_X-7.5;
  this.state='SUPPLY';this.requestForm(false);
  this.dock={card:card.id,x,z:0,post:null};
  this.move(dt,x,0);
  if(this.ground||this.form>=.05||Math.hypot(p.x-x,p.z)>.7||
   !stockServiceAt(p.x,p.z,'orange',territory,[card]))return true;
  this.load+=dt;
  if(this.load>=LOAD_SECONDS){
   const index=this.ready.findIndex(c=>c.id===card.id);
   this.cargo.push(this.ready.splice(index,1)[0]);
   this.report.add('orange',card.id,'loaded');this.sync();this.load=0;
   order.cards.shift();
   if(!order.cards.length){
    const lane=this.focus(combat)??this.strategy.lane;
    const post=territory.posts.find(p=>p.z===lane)!;
    this.liftGoal={x:4.3,z:lane,lane,kind:'reinforce',id:post.name};
    this.liftDeadline=this.liftClock+12;
    this.releaseRequest(this.strategy.style==='airlift'?22:30);
   }
  }
  return true;
 }
 private eligibleLift(u:Enemy){return canTransport(u.card.id)&&(this.recentLift.get(u)??0)<=this.liftClock;}
 private runLift(dt:number,combat:Combat,friends:Soldier[],territory:Territory,hq:LiftGoal|null){
  const plan=this.liftPlan;if(!plan)return false;
  const p=this.root.position,u=plan.unit;
  if(hq&&plan.goal.kind!=='defend'||plan.goal.kind==='capture'&&territory.owner(plan.goal.lane)==='orange'||plan.goal.kind==='repair'&&territory.repairs.sites.some(s=>s.id===plan.goal.id&&s.owner==='orange')){this.liftPlan=null;this.liftWait=1;return false;}
  if(!combat.enemies.includes(u)||u.hp<=0||u.fall>0||this.liftClock>=this.liftDeadline||friends.some(a=>a.hp>0&&a.fall===0&&Math.hypot(a.root.position.x-u.root.position.x,a.root.position.z-u.root.position.z)<9)){this.liftPlan=null;this.liftWait=3;return false;}
  this.state='PICKUP';this.requestForm(false);this.dock=null;this.load=0;this.move(dt,u.root.position.x,u.root.position.z);
  if(this.pickupField(combat,u)){
   this.liftGoal=plan.goal;this.lane=plan.goal.lane;this.liftPlan=null;this.liftDeadline=this.liftClock+12;this.state='DELIVER';
   // Load nearby surplus units without waiting for a full cargo hold. Protect
   // infantry assignments: capture missions carry infantry, other roles stay put
   // unless this is a threatened-HQ relief mission.
   if(plan.goal.kind==='defend')for(const a of [...combat.enemies])if(this.cargo.length<this.capacity&&!canCapture(a.card.id)&&a.hp/a.card.hp>=.45&&this.eligibleLift(a)&&Math.hypot(a.root.position.x-plan.goal.x,a.root.position.z-plan.goal.z)>10)this.pickupField(combat,a);
  }
  return true;
 }
 update(dt:number,territory:Territory,combat:Combat,match:Match,friends:Soldier[],px:number,pz:number,playerGround:boolean,playerAirborne=!playerGround,playerAltitude=5){
  this.squad.tick(dt);
  this.playerX=px;this.playerZ=pz;this.playerOnGround=playerGround;this.playerY=playerGround?1.5:this.bastion?playerAltitude:5;
  const hq=defenseGoal(friends,playerGround&&combat.hp>0?{x:px,z:pz}:null);
  this.planStockSquad(!!hq,combat,territory);
  this.produce(dt,territory,combat,match.elapsed,friends);
  const p=this.root.position;
  if(this.hp<=0||this.respawn>0){this.resetMeleeEscape();this.rushTime=this.rushCooldown=this.pressTime=0;this.pressLane=0;this.finishTime=this.finishCooldown=0;this.finishAwaitKill=this.defensiveSalvo=false;this.hp=0;this.melee.reset();this.mech?.equipment.reset();this.bastion?.reset(false);
   if(!this.respawn){this.respawn=respawnSeconds(this.hero.level);this.loseCargo();this.dock=null;this.load=0;}
   else this.respawn=countDownRespawn(this.respawn,dt);
   this.root.visible=false;this.state='RESPAWN';if(!this.respawn){this.hp=this.maxHp;p.set(HQ_X-13,5,0);this.ground=false;this.form=0;this.formHold=this.lostContact=0;this.recoverySite=null;this.nav=navigator();this.state='SUPPLY';}return;}
  this.root.visible=true;const formStats=this.bastion?this.bastionAI:this.vanguardAI;if(this.ground&&this.form>.985)formStats.groundSeconds+=dt;else if(!this.ground&&this.form<.05)formStats.flightSeconds+=dt;if(hqRepairZone(p.x,p.z,-1))this.hp=Math.min(this.maxHp,this.hp+dt*18);this.cd=Math.max(0,this.cd-dt);
  this.hero.update(dt,this.kills,this.freshDeployed,territory.posts.filter(q=>q.owner==='orange').map(q=>q.name));
  if(this.hero.offers.length){const priorities=['armor','repair','salvoReload','gatlingBoost','aura','salvoMobility','gatlingSpinup','takeoff','engine','shield','reinforce','shock','cargo'];
   const choice=this.bastion?[...this.hero.offers].sort((a,b)=>priorities.indexOf(a.id)-priorities.indexOf(b.id))[0]:chooseVanguardUpgrade(this.hero.offers,this.hero.chosen,(()=>{
    const enemies=friends.filter(u=>u.hp>0&&!u.carried&&u.fall===0);
    const allies=combat.enemies.filter(u=>u.hp>0&&!u.carried&&u.fall===0);
    const nearby=allies.filter(u=>Math.hypot(u.root.position.x-p.x,u.root.position.z-p.z)<=12);
    const stats=this.vanguardAI;
    return {opponent:combat.frame,health:this.hp/this.maxHp,enemyArmor:enemies.filter(u=>isFrontArmor(u.card.id)).length,
     enemyGround:enemies.filter(u=>!isAir(u.card.id)).length,nearbyAllies:nearby.length,
     damagedAllies:nearby.filter(u=>u.card.hp-u.hp>=15).length,alliedCapturers:allies.filter(u=>canCapture(u.card.id)).length,
     friendlyPosts:territory.orange,enemyPosts:territory.blue,diveLandings:stats.diveLandings,
     flightShare:stats.flightSeconds/Math.max(1,stats.flightSeconds+stats.groundSeconds),
     freshDrops:this.freshDeployed,fieldTransfers:this.fieldDeployed,cargoFull:this.cargo.length>=this.capacity,stockWaiting:this.ready.length>0};
   })())!;
   const c=this.hero.choose(choice.id);if(c?.id==='armor'){const next=applyArmorUpgrade(this.hp,this.maxHp,this.respawn>0);this.maxHp=next.maxHp;this.hp=next.hp;}if(c?.id==='cargo')this.capacity++;if(c)combat.fx.pulse(p,0xffae72,4.5);}
  const targets:{x:number;z:number;unit:Soldier|null}[]=friends.filter(a=>a.hp>0&&a.fall===0&&!isAir(a.card.id)&&(!this.bastion||!a.carried)).map(a=>({x:a.root.position.x,z:a.root.position.z,unit:a}));if(playerGround&&combat.hp>0)targets.push({x:px,z:pz,unit:null});
  targets.sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z));
  const target=targets[0],distance=target?Math.hypot(target.x-p.x,target.z-p.z):Infinity;
  let shotPoint:T.Vector3|null=null;
  const attack=(t:typeof target,damage:number,visual=true)=>{if(t.unit?.carried)return;if(visual&&this.mech)combat.fireWeapon(new T.Vector3(p.x,2.2,p.z),new T.Vector3(t.x,1.5,t.z),true,this.mech.equipment.rangedWeapon);if(t.unit)combat.damageFriend(t.unit,damage);else combat.damagePlayer(damage,true);};
  const bastionTargets:BastionTarget[]=this.bastion&&this.ground?friends.filter(u=>u.hp>0&&!u.carried&&u.fall===0).map(u=>({
   key:u,hero:false,position:()=>u.root.position.clone().add(new T.Vector3(0,isAir(u.card.id)?.3:1,0)),alive:()=>u.hp>0&&!u.carried&&u.fall===0,
   air:()=>isAir(u.card.id),hit:d=>combat.damageFriend(u,d)
  })):[];
  if(this.bastion&&this.ground&&combat.hp>0)bastionTargets.push({key:combat,hero:true,position:()=>new T.Vector3(this.playerX,this.playerY,this.playerZ),
   alive:()=>combat.hp>0,air:()=>!this.playerOnGround,hit:d=>combat.damagePlayer(d,true)});
  const beforeMoveX=p.x,beforeMoveZ=p.z;
  this.liftClock+=dt;this.liftWait=Math.max(0,this.liftWait-dt);for(const u of this.carried.values()){u.cd=Math.max(0,u.cd-dt);u.shieldTime=Math.max(0,u.shieldTime-dt);if(!u.shieldTime)u.shield=0;}
  this.decision-=dt;this.formHold=Math.max(0,this.formHold-dt);
  const recovering=this.state==='RECOVER'&&this.hp<this.maxHp*RECOVERY_TARGET_RATIO;
  // Both frames may take a short, safe field-repair break before critical HP.
  // Do not interrupt cargo delivery or urgent HQ relief for a discretionary stop.
  const localRepair=!recovering&&this.hp<this.maxHp*.70?territory.repairs.recoverySite(p,this.hp,this.maxHp,'orange'):undefined;
  const fieldDestination=recovering?territory.repairs.sites.find(s=>s.id===this.recoverySite&&repairActive(s,'orange')):localRepair;
  const wantsRecovery=this.hp<this.maxHp*.32||recovering||!!localRepair&&distance>9&&!this.cargo.length&&!hq;
  // VF-01 exploits its mobility to land directly inside blade range instead
  // of trading rifle damage at the old 10m standoff. Keep a bounded commitment:
  // cargo delivery, distant HQ emergencies and genuine recovery outrank a duel.
  const heroDistance=Math.hypot(px-p.x,pz-p.z);
  this.rushCooldown=Math.max(0,this.rushCooldown-dt);
  this.pressTime=Math.max(0,this.pressTime-dt);
  const rushAllowed=!this.bastion&&playerGround&&combat.hp>0&&!wantsRecovery&&!this.cargo.length&&
   (!hq||Math.hypot(px-hq.x,pz-hq.z)<14);
  if(this.rushTime>0){
   this.rushTime=Math.max(0,this.rushTime-dt);
   if(!rushAllowed||heroDistance>30||this.rushTime===0){
    // A displaced or defeated opponent is a tactical opening, not an air chase.
    // Commit to this lane while transport/recovery/HQ relief retain precedence.
    if((!playerGround||combat.hp<=0)&&heroDistance<22&&!wantsRecovery&&!this.cargo.length&&!hq&&
     combat.enemies.some(u=>u.hp>0&&!u.carried&&u.fall===0&&(canCapture(u.card.id)||isFrontArmor(u.card.id))&&Math.hypot(u.root.position.x-p.x,u.root.position.z-p.z)<15)){
     this.pressTime=VANGUARD_PRESS_SECONDS;this.pressLane=nearestLane(p.z);this.vanguardAI.pressStarts++;
    }
    this.rushTime=0;this.rushCooldown=2.5;
   }
  }
  if(rushAllowed&&!this.rushTime&&!this.rushCooldown&&this.hp>=this.maxHp*.42&&
   heroDistance<(combat.frame==='bastion'?this.pressTime>0?12:26:18)){
   this.rushTime=6;this.vanguardAI.rushStarts++;
   if(!this.ground)this.vanguardAI.airApproaches++;
  }
  const rushing=this.rushTime>0&&rushAllowed;
  if(rushing)this.vanguardAI.rushSeconds+=dt;
  if(hq||wantsRecovery||this.cargo.length)this.pressTime=0;
  const pressing=!this.bastion&&this.pressTime>0&&!rushing;
  // A nearby paid capture squad needs the enemy cleared off the point, not
  // another hero duel. Target actual vulnerable defenders on its objective.
  let objectiveTarget=!this.bastion&&!rushing&&!wantsRecovery&&!hq&&!this.cargo.length&&this.hp>=this.maxHp*.42&&
   (pressing||this.ground&&!playerGround)?targets.filter(t=>t.unit&&Math.hypot(t.x-p.x,t.z-p.z)<(pressing?19:9)&&
    territory.posts.some(post=>Math.hypot(t.x,t.z-post.z)<9&&
     combat.enemies.some(u=>u.hp>0&&!u.carried&&u.fall===0&&canCapture(u.card.id)&&Math.hypot(u.root.position.x,u.root.position.z-post.z)<13)))
    .sort((a,b)=>(Math.hypot(a.x-p.x,a.z-p.z)-(canCapture(a.unit!.card.id)?5:0))-(Math.hypot(b.x-p.x,b.z-p.z)-(canCapture(b.unit!.card.id)?5:0)))[0]:undefined;
  // Validate the actual landing point before diverting. If the defender is
  // on an unreachable footprint, retain the regular escort/combat policy.
  let objectiveLanding:Point|null=null;
  if(objectiveTarget){
   const dx=p.x-objectiveTarget.x,dz=p.z-objectiveTarget.z,d=Math.max(.01,Math.hypot(dx,dz));
   objectiveLanding=landingPoint(objectiveTarget.x+dx/d*2.4,objectiveTarget.z+dz/d*2.4);
   if(!this.ground&&(!objectiveLanding||Math.hypot(objectiveLanding.x-objectiveTarget.x,objectiveLanding.z-objectiveTarget.z)>5.5))objectiveTarget=undefined;
  }
  const objective=objectiveTarget?.unit;
  const striking=!!objective;
  if(striking&&this.state!=='OBJECTIVE STRIKE')this.vanguardAI.objectiveStrikes++;
  if(pressing)this.vanguardAI.pressSeconds+=dt;
  // VF-02 is a ground assault frame: contact and anti-air risk take
  // precedence over discretionary transport, lane switches and takeoff.
  const groundPressure=!!this.bastion&&distance<19;
  const airDanger=!!this.bastion&&friends.some(u=>u.hp>0&&!u.carried&&u.fall===0&&
   (u.card.id==='aa'||u.card.id==='heavyTank'||u.card.id==='rocket')&&
   Math.hypot(u.root.position.x-p.x,u.root.position.z-p.z)<Math.max(15,u.card.range+4));
  const contested=groundPressure||airDanger;
  const canLift=this.bastion?!this.ground&&!contested:!pressing&&!striking;
  const closeBash=!!this.bastion&&this.ground&&this.form>.95&&distance<=bastionMelee.range;
  const closeHero=!!this.bastion&&this.ground&&this.form>.95&&playerGround&&combat.hp>0&&Math.hypot(px-p.x,pz-p.z)<=bastionMelee.range;
  let finishing=false;
  if(this.bastion){
   const ai=this.bastion;
   // A local saber duel is the exception to the ground-first policy.
   // Do not preempt every landing: let a committed swing resolve or wait
   // for sustained close contact; critical HP reacts sooner.
   if(!this.escapeGoal)this.escapeCooldown=Math.max(0,this.escapeCooldown-dt);
   const bladeThreat=this.ground&&this.form>.95&&combat.frame==='vanguard'&&playerGround&&combat.hp>0&&
    (heroDistance<=vanguardMelee.range||combat.melee.active&&heroDistance<=vanguardMelee.hitRange);
   this.closeThreatAge=bladeThreat?this.closeThreatAge+dt:0;
   const swingCommitted=combat.melee.active&&combat.melee.progress>=vanguardMelee.windup/vanguardMelee.duration;
   const viableBashFinish=target?.unit===null&&combat.hp<=bastionMelee.damage&&this.hp>vanguardMelee.damage;
   const react=this.hp<=vanguardMelee.damage||this.closeThreatAge>=BASTION_ESCAPE_REACTION||swingCommitted;
   if(bladeThreat&&react&&!viableBashFinish&&!this.escapeGoal&&!this.escapeCooldown&&!ai.weapon.active&&!this.cargo.length&&this.form===1){
    const goal=this.meleeEscapePoint(px,pz,friends);
    if(goal){
     this.escapeGoal=goal;this.escapeAge=0;this.escapeReplan=.35;this.bastionAI.meleeEscapeStarts++;
     this.requestForm(false,true); // normal animation, no instant teleport or speed boost
    }
   }
   // Finish with the actual nearest Gatling target, never assume a future hit
   // or ignore intervening troops. A bounded window prevents endless pursuit.
   if(this.finishAwaitKill&&combat.hp<=0){this.bastionAI.finishKills++;this.finishAwaitKill=false;}
   this.finishTime=Math.max(0,this.finishTime-dt);this.finishCooldown=Math.max(0,this.finishCooldown-dt);
   const duel=this.ground&&this.form>.985&&!ai.weapon.active&&!closeBash&&!ai.melee.active&&target?.unit===null&&distance<defaults.range&&combat.hp>0;
   const window=.32;
   const spinup=(1-ai.gatling.spin)*this.hero.bastionSpinup;
   const pairs=Math.floor(Math.max(0,window-spinup)/GATLING_INTERVAL+1e-8);
   const finishable=duel&&combat.hp<=pairs*gatlingPairDamage(defaults.damage,true,this.hero.bastionGatlingScale)&&this.hp>=8;
   if(finishable&&!this.finishTime&&!this.finishCooldown){
    this.finishTime=window;this.finishCooldown=1.5;this.finishAwaitKill=true;this.bastionAI.finishStarts++;
   }
   finishing=!!duel&&this.finishTime>0;
   if(!finishing){this.finishTime=0;this.finishAwaitKill=false;}
   // Under a massed attack, allow one decisive defensive volley before
   // ground recovery, provided we aren't at the point of immediate collapse.
   const nearbyGround=targets.filter(a=>Math.hypot(a.x-p.x,a.z-p.z)<20).length;
   const defensive=wantsRecovery&&nearbyGround>=3&&this.hp>=this.maxHp*.24;
   const allowed=this.ground&&this.form>.985&&(!wantsRecovery||defensive)&&!finishing&&!this.cargo.length&&!closeHero&&!ai.melee.active&&!this.escapeGoal;
   const contacts=allowed&&this.hero.missileCooldown===0&&!ai.weapon.active?bastionTargets.map(t=>{const pos=t.position();return {x:pos.x,z:pos.z,hero:t.hero,air:t.air()};}):[];
   const casts=ai.casts;ai.plan(dt,p,this.heading,contacts,allowed);
   if(ai.phase==='aim')this.defensiveSalvo=defensive;
   if(ai.casts>casts&&this.defensiveSalvo)this.bastionAI.defensiveSalvos++;
   if(ai.phase==='idle')this.defensiveSalvo=false;
   if(!canLift)this.liftPlan=null;
  }
  if(this.bastion&&this.bastion.phase!=='idle'){
   this.state=this.bastion.weapon.active?'FULL SALVO':'SALVO AIM';
   this.heading=this.bastion.weapon.heading;this.liftPlan=null;this.dock=null;this.load=0;
   // Aiming moves at half speed. Release is fully planted.
   if(this.bastion.weapon.preparing&&target&&distance<6)this.bastionBackstep(dt,target.x,target.z);
  }else if(finishing){
   this.state='FINISH';this.liftPlan=null;this.dock=null;this.load=0;
   // Keep the firing solution instead of beginning a transformation or backstep.
  }else if(this.bastion&&this.escapeGoal){
   this.runMeleeEscape(dt,combat,px,pz,friends);
  }else if(this.bastion&&this.ground&&this.form>.95&&!wantsRecovery&&(closeBash||this.bastion.melee.active)){
   // Stand and use the weak physical attack instead of kiting a closing blade.
   this.state='CLOSE COMBAT';this.liftPlan=null;this.dock=null;this.load=0;this.lostContact=0;
  }else if(this.bastion&&!this.ground&&(contested||this.state==='LAND TO FIGHT'&&this.cargo.length>0)&&this.form===0&&!(wantsRecovery&&fieldDestination&&!airDanger)){
   this.liftPlan=null;this.dock=null;this.load=0;this.state='LAND TO FIGHT';
   if(canLand(p.x,p.z)){
    if(this.cargo.length&&this.drop(combat,friends)>0&&!this.cargo.length){
     this.liftGoal=null;this.liftWait=7;
    }
    if(!this.cargo.length)this.requestForm(true,true);
   }
   if(!this.ground){const approach=landingPoint(this.cargo.length&&canLand(p.x,p.z)?HQ_X-10:p.x,this.cargo.length&&canLand(p.x,p.z)?0:p.z)??landingPoint(HQ_X-10,0);if(approach)this.move(dt,approach.x,approach.z);}
  }else if(wantsRecovery){
   if(!recovering)this.recoverySite=localRepair?.id??null;
   const site=fieldDestination;
   if(!site)this.recoverySite=null;
   this.liftPlan=null;this.state='RECOVER';this.dock=null;this.load=0;
   const inService=!!site&&Math.hypot(p.x-site.x,p.z-site.z)<=REPAIR_HOLD_RADIUS;
   // Keep the current form while safely receiving service. Bastion still
   // avoids voluntary takeoff under ground/AA pressure while making its retreat.
   if(!inService&&(!this.bastion||!contested))this.requestForm(false,true);
   else if(this.bastion&&this.ground)this.bastionAI.groundRecoverySeconds+=dt;
   if(site){if(!inService)this.move(dt,site.x,site.z);}
   else this.move(dt,HQ_X-10,0);
  }
  else if(rushing){
   this.recoverySite=null;this.liftPlan=null;this.dock=null;this.load=0;this.lostContact=0;
   this.state=this.ground?'MELEE CHASE':'MELEE DIVE';
   if(!this.ground){
    // Prefer a point 2.4m from the enemy, not the enemy's exact center.
    // The shared landing/terrain checks still apply, even during urgency.
    const dx=p.x-px,dz=p.z-pz,d=Math.max(.001,heroDistance);
    const aim=landingPoint(px+dx/d*2.4,pz+dz/d*2.4);
    if(this.form===0&&heroDistance<=3.1&&canLand(p.x,p.z)){
     this.requestForm(true,true);this.vanguardAI.diveLandings++;
    }else if(aim&&Math.hypot(aim.x-px,aim.z-pz)<=5.5){
     this.move(dt,aim.x,aim.z);
     if(this.form===0&&Math.hypot(p.x-aim.x,p.z-aim.z)<.35&&canLand(p.x,p.z)){
      this.requestForm(true,true);this.vanguardAI.diveLandings++;
     }
    }else{
     // Never hover indefinitely over invalid terrain.
     this.rushTime=0;this.rushCooldown=2.5;
    }
   }else if(heroDistance>2.4){
    const dx=p.x-px,dz=p.z-pz;
    this.move(dt,px+dx/heroDistance*2.4,pz+dz/heroDistance*2.4);
   }
  }
  else if(objectiveTarget){
   this.state='OBJECTIVE STRIKE';this.liftPlan=null;this.dock=null;this.load=0;this.lostContact=0;
   this.lane=nearestLane(objectiveTarget.z);this.escortLane=this.lane;this.escortTime=6;
   const dx=p.x-objectiveTarget.x,dz=p.z-objectiveTarget.z,d=Math.max(.01,Math.hypot(dx,dz));
   const approach=objectiveLanding;
   if(!this.ground){
    if(this.form===0&&canLand(p.x,p.z)&&(d<=3.1||!!approach&&Math.hypot(p.x-approach.x,p.z-approach.z)<.35)){
     this.requestForm(true,true);if(pressing)this.vanguardAI.pressLandings++;
    }else if(approach&&Math.hypot(approach.x-objectiveTarget.x,approach.z-objectiveTarget.z)<5.5)this.move(dt,approach.x,approach.z);
   }else if(d>2.7&&approach)this.move(dt,approach.x,approach.z);
  }
  else if(!contested&&!pressing&&!this.melee.active&&
    (this.request?.loading||distance>11)&&this.collectSquad(dt,territory,combat)){
   this.recoverySite=null;
  }
  else if(this.cargo.length){
   this.recoverySite=null;
   if(hq&&this.liftGoal?.kind!=='defend'&&this.liftGoal?.id!=='fallback'){this.liftGoal=hq;this.liftDeadline=this.liftClock+12;}
   if(!this.liftGoal){const post=territory.posts.find(p=>p.z===this.counterLane)??selectPost(territory.posts,'orange',combat.enemies,this.cargo[0],friends);this.liftGoal={x:4.3,z:post.z,lane:post.z,kind:'reinforce',id:post.name};this.liftDeadline=this.liftClock+12;}
   // If the destination became impossible, return to safe ground instead of
   // circling a blocked drop indefinitely. Retain cargo until a real drop.
   if(this.liftClock>=this.liftDeadline){this.liftGoal={x:44,z:5,lane:0,kind:'reinforce',id:'fallback'};this.liftDeadline=this.liftClock+8;}
   const goal=this.liftGoal;this.lane=goal.lane;this.state='DELIVER';this.requestForm(false,true);this.dock=null;
   const pos=airliftLanding(goal,combat.enemies,friends);
   if(pos){this.move(dt,pos.x,pos.z);if(!this.ground&&this.form<.05&&Math.hypot(p.x-pos.x,p.z-pos.z)<.55&&this.drop(combat,friends)>0&&!this.cargo.length){this.liftGoal=null;this.liftWait=7;this.state='ENGAGE';this.decision=5;}}
   else this.move(dt,goal.x,goal.z);
  }else{
   this.recoverySite=null;
   if(!canLift&&!this.bastion)this.liftPlan=null;
   const focus=this.focus(combat);
   const opening=this.executing&&this.strategy.opening&&this.counterLane===null&&combat.groundCommand.counterLane===null&&this.tactics.plan?.reason!=='relief';
   const shuttle=opening&&this.strategy.style==='airlift'&&!this.fieldDeployed;
   if(canLift&&(hq||!opening||shuttle)&&!this.liftPlan&&this.liftWait===0&&this.hp>=this.maxHp*.55&&(hq||distance>10)){
    this.liftPlan=planAirlift(p,territory,combat.enemies,friends,hq,u=>(!!hq||!u.squad)&&this.eligibleLift(u),
     shuttle||this.strategy.order.task==='flank'?focus??undefined:undefined);
    this.liftDeadline=this.liftClock+7;
    this.liftWait=this.liftPlan?0:shuttle?.2:1;
   }
   if(this.liftPlan&&this.runLift(dt,combat,friends,territory,hq)){}else{
   // Combat first: commit to a lane alongside actual paid ground troops. Stock
   // is normally dispatched immediately, so do not chase a single transient stock.
   this.escortTime=Math.max(0,this.escortTime-dt);
   if(pressing){this.escortLane=this.pressLane;this.escortTime=8;}
   else if(focus!==null){this.escortLane=focus;this.escortTime=8;}
   else if(this.escortLane===null||this.escortTime===0){
    const ranked=territory.posts.map(post=>{
     const allies=combat.enemies.filter(u=>u.hp>0&&u.fall===0&&u.lane===post.z);
     const core=allies.filter(u=>canCapture(u.card.id)||isFrontArmor(u.card.id));
     const forward=core.filter(u=>Math.abs(u.root.position.z-post.z)<12&&u.root.position.x<30);
     const hostile=friends.filter(u=>u.hp>0&&u.fall===0&&Math.abs(u.root.position.z-post.z)<10&&Math.abs(u.root.position.x)<23);
     return {post,score:forward.length*3+core.length+Math.min(3,hostile.length)*.65+(post.owner==='orange'?0:2)-Math.abs(p.z-post.z)*.035};
    }).sort((a,b)=>b.score-a.score);
    this.escortLane=ranked[0].post.z;this.escortTime=8;
   }
   const lane=hq?hq.lane:this.escortLane??0;this.lane=lane;
   const local=combat.enemies.filter(u=>u.hp>0&&u.fall===0&&u.lane===lane&&Math.abs(u.root.position.z-lane)<12&&(canCapture(u.card.id)||isFrontArmor(u.card.id))).sort((a,b)=>a.root.position.x-b.root.position.x);
   const lead=local[0]?.root.position;
   const nearby=targets.find(t=>Math.abs(t.z-lane)<10&&Math.hypot(t.x-p.x,t.z-p.z)<14);
   const pads=stockServicePoints('orange',territory).filter(s=>this.ready.some(c=>canTransport(c.id)&&c.id===s.card));
   const dock=pads.sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z))[0];
   const canSupply=!this.request&&canLift&&!hq&&this.counterLane===null&&this.ready.length>=2&&distance>22&&!!dock&&Math.hypot(dock.x-p.x,dock.z-p.z)<9&&this.cargo.length<this.capacity;
   if(canSupply){
    this.state='SUPPLY';this.requestForm(false);if(this.dock?.card!==dock.card||this.dock.x!==dock.x||this.dock.z!==dock.z)this.load=0;this.dock=dock;this.move(dt,dock.x,dock.z);
    if(!this.ground&&this.form<.05&&Math.hypot(p.x-dock.x,p.z-dock.z)<.7){this.load+=dt;if(this.load>=LOAD_SECONDS){const i=this.ready.findIndex(c=>c.id===dock.card);if(i>=0){const c=this.ready.splice(i,1)[0];this.cargo.push(c);this.report.add('orange',c.id,'loaded');this.sync();}this.load=0;}}
   }else{
    this.state=hq?'DEFEND HQ':pressing?'PRESS FRONT':this.counterLane!==null?'COUNTERATTACK':'ESCORT';this.dock=null;this.load=0;
    const mission=!hq&&!pressing&&focus!==null&&this.executing;
    const screen=mission&&opening&&this.strategy.style==='escort';
    const infantry=mission&&!this.autoDeployed&&(screen||shuttle&&this.strategy.staging)&&this.cards.find(c=>canCapture(c.id));
    const exit=infantry?dispatchPoints(infantry,'orange',territory,lane)[0]:null;
    const pad=shuttle?exit:null;
    if(pad)this.state='PICKUP';
    // Meet the actual first squad on its approach, even before it reaches the lane.
    const column=screen&&combat.enemies.find(u=>u.hp>0&&!u.carried&&!u.fall&&u.lane===lane&&canCapture(u.card.id));
    const point=column?column.root.position:lead??exit;
    const intercept=mission&&opening&&this.strategy.style==='intercept';
    const anchorX=hq?.x??pad?.x??(intercept?3:screen?Math.max(4,Math.min(31,(point?.x??37)-6)):
     lead?T.MathUtils.clamp(lead.x+2,-HQ_X+12,HQ_X-10):8);
    const anchorZ=hq?.z??pad?.z??(screen&&point?point.z+T.MathUtils.clamp(lane-point.z,-6,6):
     lead&&!intercept?T.MathUtils.clamp(lead.z,lane-5,lane+5):lane);
    const guard=mission&&!pad&&(!screen||!!column||!!lead)&&Math.hypot(p.x-anchorX,p.z-anchorZ)<(this.ground?20:6);
    const onLane=hq?Math.abs(p.z-hq.z)<10:Math.abs(p.z-lane)<10,nearAnchor=Math.hypot(p.x-anchorX,p.z-anchorZ)<12;
    const inSiege=hqFireFactor(Math.hypot(p.x+HQ_X,p.z),14)>0;
    const contact=targets.find(t=>(this.bastion||hq||Math.abs(t.z-lane)<13)&&Math.hypot(t.x-p.x,t.z-p.z)<18);
    if(this.ground){
     // Short target losses, lane reassignment or an ally moving do not toggle form.
     const keep=!!contact||inSiege;
     this.lostContact=keep?0:this.lostContact+dt;
     if(this.bastion){
      // Walk between nearby engagements. Flight is for a genuinely distant,
      // uncontested relocation, not a new escort assignment or short lull.
      if(!contested&&!inSiege&&this.lostContact>=5&&Math.hypot(p.x-anchorX,p.z-anchorZ)>32)this.requestForm(false);
     }else if(hq&&!nearAnchor)this.requestForm(false,true);else if(!guard&&!pressing&&this.lostContact>=2)this.requestForm(false);
     if(this.ground){
      const d=contact?Math.hypot(contact.x-p.x,contact.z-p.z):Infinity;
      const standOff=this.bastion?11:10;
      if(contact&&d>standOff)this.move(dt,contact.x,contact.z,standOff);
      else if(!keep)this.move(dt,anchorX,anchorZ);
     }
    }else{
     const clear=canLand(p.x,p.z);
     const vanguardLanding=!this.bastion&&pressing&&Math.abs(p.z-lane)<13;
     if((onLane&&nearAnchor&&(!!this.bastion||!!(hq?contact:nearby))||inSiege||vanguardLanding||guard)&&clear){
      this.requestForm(true);
      if(pressing&&this.ground)this.vanguardAI.pressLandings++;
     }
     if(!this.ground){const approach=landingPoint(anchorX,anchorZ);this.move(dt,approach?.x??anchorX,approach?.z??anchorZ);}
    }
   }
   }
  }
  const prev=this.form;this.form=T.MathUtils.clamp(this.form+(this.ground?1:-1)*dt/(this.ground||!this.hero.has('takeoff')?.65:.4),0,1);battleAudio.playTransformation(prev,this.form,p,.65,!this.ground&&this.hero.has('takeoff')?.65/.4:1,.7);
  if(prev<1&&this.form===1){this.formHold=2.5;this.strategy.landed(p);}if(prev>0&&this.form===0)this.formHold=.8;
  if(prev<1&&this.form===1)combat.fx.landingDust(p.x,p.z);
  if(prev<1&&this.form===1&&this.hero.has('shock'))for(const t of targets)if(Math.hypot(t.x-p.x,t.z-p.z)<7)attack(t,18);
  const grounded=this.ground&&this.form>.95;
  if(!this.bastion&&this.mech){
  const heroClose=rushing&&Math.hypot(px-p.x,pz-p.z)<=this.melee.profile.range;
  const candidate=heroClose?targets.find(t=>t.unit===null)??target:objectiveTarget??target;
  const close=candidate&&Math.hypot(candidate.x-p.x,candidate.z-p.z)<=this.melee.profile.range;
  // Begin drawing as soon as the landing is complete, while closing the
  // remaining gap; preserve the real .36s equipment swap and saber windup.
  const draw=!!close||rushing&&Math.hypot(px-p.x,pz-p.z)<7||!!objectiveTarget&&!!objectiveLanding&&Math.hypot(objectiveLanding.x-objectiveTarget.x,objectiveLanding.z-objectiveTarget.z)<this.melee.profile.range&&Math.hypot(objectiveTarget.x-p.x,objectiveTarget.z-p.z)<7;
  this.mech.equipment.update(dt,grounded,draw?'saber':target&&distance<14||hqFireFactor(Math.hypot(p.x+HQ_X,p.z),14)>0?'rifle':null,this.melee.active);
  const meleeTarget=(t:typeof target)=>({key:t.unit??combat,position:()=>t.unit?t.unit.root.position:{x:this.playerX,z:this.playerZ},alive:()=>t.unit?t.unit.hp>0&&!t.unit.carried&&t.unit.fall===0:combat.hp>0&&this.playerOnGround,hit:(d:number)=>{if(!t.unit)this.vanguardAI.heroMeleeHits++;else if(t.unit===objective)this.vanguardAI.objectiveHits++;attack(t,d,false);}});
  const wasMelee=this.melee.active;
  const meleeBusy=this.melee.update(dt,grounded,p.x,p.z,candidate?meleeTarget(candidate):null,this.cd===0&&this.mech.equipment.ready('saber'),(angle,hit)=>{if(hit)this.vanguardAI.meleeHits++;combat.fx.slash(p.x,p.z,angle,true,hit);},()=>targets.map(meleeTarget),(point,secondary)=>combat.fx.saberHit(point.x,point.z,true,secondary));
  if(!wasMelee&&meleeBusy)this.vanguardAI.meleeStarts++;
  if(!meleeBusy&&grounded&&this.cd===0&&this.mech.equipment.ready('rifle')&&!close){if(target&&distance<14){
    const repair=this.strategy.order.response==='armor'&&targets.find(t=>t.unit?.card.id==='repair'&&!t.unit.carried&&Math.hypot(t.x-p.x,t.z-p.z)<14);
    const shot=repair||target;
    this.cd=.24;shotPoint=new T.Vector3(shot.x,1.5,shot.z);
    attack(shot,10*(this.hero.has('twin')?1.6:1)*(this.hero.has('pierce')&&isFrontArmor(shot.unit?.card.id??'')?1.3:1),false);
   }else if(hqFireFactor(Math.hypot(p.x+HQ_X,p.z),14)>0){this.cd=.24;shotPoint=new T.Vector3(-HQ_X,2,0);match.damage('blue',6.5*(this.hero.has('twin')?1.6:1),'hero');}}
  if(this.hero.missileCooldown===0&&this.hp>0){const pool=[...targets,...friends.filter(a=>a.hp>0&&!a.carried&&isAir(a.card.id)).map(a=>({x:a.root.position.x,z:a.root.position.z,unit:a}))];if(combat.hp>0&&!pool.some(t=>!t.unit))pool.push({x:px,z:pz,unit:null});const locked=pool.filter(t=>Math.hypot(t.x-p.x,t.z-p.z)<18).sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z)).slice(0,this.hero.missileProfile.targets);if(locked.length){combat.fx.salvo(p.clone().add(new T.Vector3(0,this.form<.025?0:1,0)),this.heading,locked.map(t=>({position:()=>t.unit?t.unit.root.position.clone().add(new T.Vector3(0,1,0)):new T.Vector3(this.playerX,this.playerY,this.playerZ),alive:()=>t.unit?t.unit.hp>0&&!t.unit.carried:combat.hp>0,hit:d=>attack(t,d,false)})),true,()=>this.root.position.clone().add(new T.Vector3(0,this.form<.025?0:1,0)),false,this.hero.missileProfile,this.form<.025?aircraftMissileOffset:undefined);this.hero.missileCooldown=this.hero.missileInterval;}}
  }
   let bastionAirFiring=false;
   this.airCd=Math.max(0,this.airCd-dt);if(!this.ground&&this.form<.05){const airTargets:{x:number;z:number;unit:Soldier|null}[]=friends.filter(a=>a.hp>0&&!a.carried&&isAir(a.card.id)).map(a=>({x:a.root.position.x,z:a.root.position.z,unit:a}));if(playerAirborne&&combat.hp>0)airTargets.push({x:px,z:pz,unit:null});const previous=airTargets.find(t=>t.unit===this.airTrack);const airTarget=airGunTarget(p,this.heading,airTargets,t=>t,previous);this.airTrack=airTarget?.unit;if(airTarget&&this.airCd===0){this.airCd=AIR_GUN.interval;const y=cityFlightHeight(p.x,p.z,5),point=new T.Vector3(airTarget.x,airTarget.unit?.root.position.y??playerAltitude,airTarget.z);
    if(this.bastion){bastionAirFiring=true;for(const [j,m] of this.bastion.rig.muzzles.entries())combat.fx.shot(m.getWorldPosition(new T.Vector3()),point,true,'bullet','aa','aircraftCannon',false,j===0);}
    else combat.fireAirGun(p,y,this.heading,point,true);attack(airTarget,AIR_GUN.damage,false);}}else this.airTrack=undefined;
  if(this.hero.active&&!this.hero.cooldown){const id=this.hero.active.id;
   if(id==='repair'&&this.hp<this.maxHp-25){this.hp=Math.min(this.maxHp,this.hp+30);for(const a of combat.enemies)if(Math.hypot(a.root.position.x-p.x,a.root.position.z-p.z)<12)a.hp=Math.min(a.card.hp,a.hp+25);this.hero.cooldown=20;}
   if(id==='reinforce'&&distance<18&&this.total(combat)<combat.unitCap&&walkable(p.x,p.z)&&combat.spawnUnit(deck[0],p.x,p.z,this.lane)){this.hero.cooldown=24;}
  }
  if(this.bastion){
   const aimTarget=targets.find(t=>Math.hypot(t.x-p.x,t.z-p.z)<defaults.range);
   if(grounded&&this.bastion.phase==='idle'&&(aimTarget||hqFireFactor(Math.hypot(p.x+HQ_X,p.z),defaults.range)>0)){
    const a=Math.atan2((aimTarget?.x??-HQ_X)-p.x,(aimTarget?.z??0)-p.z);
    this.heading+=Math.atan2(Math.sin(a-this.heading),Math.cos(a-this.heading))*(1-Math.exp(-15*dt));
   }
   p.y=cityFlightHeight(p.x,p.z,5)*(1-this.form);this.root.rotation.y=this.heading;
   this.bastion.update(dt,p,this.heading,this.form,grounded,p.x-beforeMoveX,p.z-beforeMoveZ,bastionTargets,combat,match,bastionAirFiring);
   return;
  }
  if(!this.plane||!this.mech||!this.transformation)return;
  const oldWalk=this.walk,distanceMoved=Math.hypot(p.x-beforeMoveX,p.z-beforeMoveZ),actualSpeed=distanceMoved/Math.max(dt,.001);
  // Use the same distance clock for leg targets and contact effects.
  let stride=0;
  if(this.ground&&this.form>.85){
   this.walkSpeed+=(actualSpeed-this.walkSpeed)*(1-Math.exp(-14*dt));
   stride=rivalStride(this.walkSpeed,defaults.mechSpeed);
   this.walk=advanceGait(this.walk,distanceMoved,stride);
  }else this.walk=this.walkSpeed=0;
  poseAircraft(this.plane,this.form,this.ground?0:actualSpeed,performance.now(),this.hero.has('engine'));p.y=cityFlightHeight(p.x,p.z,5)*(1-this.form);this.root.rotation.y=this.heading;this.plane.scale.setScalar(1);this.mech.root.scale.setScalar(1);const aimPoint=shotPoint??(target&&distance<14?new T.Vector3(target.x,1.5,target.z):null);
  poseMech(this.mech,this.walk,stride*defaults.mechSpeed,this.form,this.melee.active?this.melee.angle-this.heading:aimPoint?Math.atan2(aimPoint.x-p.x,aimPoint.z-p.z)-this.heading:null,this.melee.progress,defaults.mechSpeed,this.cd,this.hero.has('twin'),dt,this.mech.equipment,shotPoint?selectWeapon(this.mech.equipment.rangedWeapon,this.hero.has('pierce')):null,this.groundMotion.rivalWalk);
  if(this.ground&&prev>.98&&this.form>.98){for(const foot of footContacts(oldWalk,this.walk,distanceMoved,stride))combat.fx.footfall(this.mech.feet[foot].getWorldPosition(new T.Vector3()),this.heading,stride);}if(aimPoint&&this.mech.gun.visible)aimRifle(this.mech,aimPoint);this.transformation.update(this.form,this.hp>0);if(shotPoint){const weapon=selectWeapon(this.mech.equipment.rangedWeapon,this.hero.has('pierce'));combat.fireWeapon(rifleMuzzle(this.mech),shotPoint,true,weapon);if(this.hero.has('twin'))combat.fireWeapon(rifleMuzzle(this.mech,true),shotPoint,true,weapon);}
 }
}
