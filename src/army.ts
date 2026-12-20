import {groundY} from './map';
import {LastStand} from './last-stand';
import {SquadBay,planSquad,type SquadState} from './squad';
import {BattleReport,type Role} from './battle-report';
import {GroundCommand,type GroundTask} from './ground-command';
import {canCapture,captureOpportunity,OUTPOST_CAPTURE_RADIUS} from './capture';
import {CAPTURE_RADIUS} from './repair-sites';
import {repairSites as tacticalRepairSites} from './warfield-layout';
import {cargoScale,unitSpacing} from './unit-scale';
import {isAir,canTransport,canTarget,unitDamage} from './air';
import * as T from 'three';
import {START_CREDITS,STOCK_LIMIT,ROLE_STOCK_LIMIT,incomeFor,tickProduction,AutoComposition,roleWeight} from './operations';
import {groupGoal,groupSpeed,openingDelay} from './formation';
import {defenseGoal,localHQRelief} from './tactical-airlift';
import {hqFireFactor,terrainSpeed} from './warfield-layout';
import {fronts,frontGoal,captureAdvance,openSpawn} from './frontline';
import {createBattleUnitModel,disposeUnit,unitMuzzle,updateUnitVisual,aimUnit} from './unit-art';
import {createUnitHealth} from './unit-health';
import type {Combat,Enemy} from './combat';
import type {Territory} from './territory';
import type {Match} from './match';
import {dispatchSpawn,selectPost,TacticalDispatch} from './logistics';
import {isWater,POST_X,HQ_X,LANES,deploymentBounds,walkable,lineClear,routeStep,navigator,waypoint,type Navigator} from './map';

export const deck=[
 {id:'infantry',weapon:'serviceRifle',name:'Infantry',icon:'INF',cost:40,time:2,hp:35,speed:5,range:7,damage:5,interval:.65,slots:1,desc:'Fast light squad'},
 {id:'tank',weapon:'battleCannon',name:'Tank',icon:'TNK',cost:80,time:3.5,hp:100,speed:3.4,range:11,damage:15,interval:1.1,slots:1,desc:'Armored frontline'},
 {id:'artillery',weapon:'howitzer',name:'Artillery',icon:'ART',cost:120,time:5,hp:55,speed:2.6,range:18,damage:25,interval:2.1,slots:1,desc:'Long-range fire'},
 {id:'aa',weapon:'rapidAACannon',name:'Anti-air',icon:'AA',cost:100,time:4,hp:70,speed:3.6,range:10,damage:7,interval:.9,slots:1,desc:'Targets airborne rival as well'},
 {id:'repair',weapon:'repairEmitter',name:'Repair',icon:'REP',cost:60,time:3,hp:65,speed:3.5,range:8,damage:0,interval:.7,slots:1,desc:'Heals nearby allied troops'}
] as const;
export const helicopter={id:'helicopter',weapon:'battleCannon',name:'Attack helicopter',icon:'HEL',cost:140,time:6,hp:65,speed:7.2,range:12,damage:20,interval:1.8,slots:1,desc:'Airborne anti-armor; cannot capture or be transported'} as const;
export const rocketInfantry={id:'rocket',weapon:'infantryRocket',name:'Rocket infantry',icon:'RKT',cost:65,time:3,hp:30,speed:4.5,range:9,damage:9,interval:1.2,slots:1,desc:'Light anti-armor and auxiliary anti-air; captures at half infantry speed'} as const;
export const heavyTank={id:'heavyTank',weapon:'battleCannon',name:'Heavy tank',icon:'HTK',cost:180,time:8,hp:170,speed:2.4,range:11,damage:22,interval:1.45,slots:1,desc:'Twin main guns and independent auxiliary AA missile'} as const;
export type Card=typeof deck[number]|typeof helicopter|typeof rocketInfantry|typeof heavyTank;
export const airDeck:readonly Card[]=[deck[0],deck[1],helicopter,deck[3],deck[4]];
export const rocketDeck:readonly Card[]=[deck[0],deck[1],helicopter,rocketInfantry,deck[4]];
export const combinedAirDeck:readonly Card[]=[deck[0],deck[1],helicopter,rocketInfantry,deck[3]];
export const heavyDeck:readonly Card[]=[deck[0],heavyTank,helicopter,rocketInfantry,deck[4]];
export const heavyMixedDeck:readonly Card[]=[deck[0],deck[1],heavyTank,deck[3],deck[4]];
export const unitCatalog:readonly Card[]=[...deck,helicopter,rocketInfantry,heavyTank];
export type Soldier=SquadState&{trainingWait?:boolean;card:Card;root:T.Group;hp:number;cd:number;lane:number;goalX:number;goalZ:number;heading:number;bar:T.Mesh;fall:number;nav:Navigator;shield:number;shieldTime:number;carried?:boolean;assault?:boolean;repairDrop?:boolean;frontGuard?:boolean;};
const team=new T.MeshStandardMaterial({color:0x409ec9,roughness:.72}),dark=new T.MeshStandardMaterial({color:0x293b45}),white=new T.MeshStandardMaterial({color:0xe5e5db}),green=new T.MeshStandardMaterial({color:0x70cda1});
const orange=new T.MeshStandardMaterial({color:0xd77b45,roughness:.72});
function box(g:T.Group,w:number,h:number,d:number,m:T.Material,x=0,y=0,z=0){const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;g.add(o);return o;}
export function model(card:Card,enemy=false){return createBattleUnitModel(card.id,enemy);}
function dispose(g:T.Group){disposeUnit(g);}
const laneFor=(z:number)=>LANES.reduce((a,b)=>Math.abs(z-a)<=Math.abs(z-b)?a:b);
export class Army {
 // A scripted sentry can finish its approach under fire, then hold a sector.
 fieldGuard?:(unit:Soldier)=>{face:number;target:Enemy|null}|undefined;
 fieldRange?:(unit:Soldier)=>number;
 fieldOrder?:(unit:Soldier)=>{x:number;z:number};
 get passengers(){return Array.from(this.carried.values());}
 readonly squad=new SquadBay();
 readonly stand=new LastStand();
 get squadPreview(){return planSquad(this.cargo,this.carried);}
 get spentSlots(){return Array.from(this.carried).filter(([,u])=>u.squadUsed).map(([slot])=>slot);}
 cards:readonly Card[]=deck; credits=START_CREDITS;income=incomeFor(0);capacity=3;queue:{card:Card;remaining:number}[]=[];ready:Card[]=[];cargo:Card[]=[];private carried=new Map<number,Soldier>();freshDeployed=0;fieldDeployed=0;groundLosses=0;units:Soldier[]=[];private cargoModels:T.Group[]=[];auto=new Set<Card['id']>(['infantry','tank','artillery','aa','repair']);dispatchClock=0;autoDeployed=0;readonly tactics=new TacticalDispatch();unitCap=36;dispatchInterval=1.5;productionBays=2;message='Automatic production enabled.';loaded=0;deployed=0;
 readonly groundCommand=new GroundCommand();private composition=new AutoComposition();
 constructor(private scene:T.Scene,private plane:T.Group,readonly report=new BattleReport()){}
 get total(){return this.units.length+this.cargo.length+this.ready.length+this.queue.length;}
 stock(card:Card){return this.ready.filter(c=>c.id===card.id).length;}
 pending(card:Card){return this.queue.filter(q=>q.card.id===card.id).length;}
 canOrder(card:Card){return this.credits>=card.cost&&this.total<this.unitCap&&this.queue.length+this.ready.length<STOCK_LIMIT&&this.stock(card)+this.pending(card)<ROLE_STOCK_LIMIT;}
 order(card:Card,silent=false){if(!this.canOrder(card)){if(!silent)this.message='Not enough credits or unit capacity.';return false;}this.credits-=card.cost;this.queue.push({card,remaining:card.time});if(!silent)this.message=card.name+' ordered.';return true;}
 toggleAuto(card:Card){if(this.auto.has(card.id)){this.auto.delete(card.id);this.message=card.name+' production OFF';}else{this.auto.add(card.id);this.message=card.name+' production ON';}}
 private dispatch(dt:number,territory:Territory,combat:Combat,match?:Match){
  this.tactics.update(dt,territory.posts,'blue',this.units,combat.enemies);
  const burst=!!match&&this.stand.update(dt,match.blue,-1,this.units,combat.enemies,this.ready.length,combat.rival&&combat.rival.hp>0?combat.rival.root.position:null);
  this.dispatchClock=Math.max(0,this.dispatchClock-dt);
  if(this.stand.holding||!this.ready.length||(!burst&&this.dispatchClock>0))return;
  const send=()=>{
  const candidates=this.cards.filter(c=>this.stock(c)>0).sort((a,b)=>this.fieldCount(a)/roleWeight(a.id)-this.fieldCount(b)/roleWeight(b.id));
  for(const c of candidates){
   const choices=burst?[territory.posts[1]]:this.tactics.choices(territory.posts,this.autoDeployed,posts=>selectPost(posts,'blue',this.units,c,combat.enemies),this.groundCommand.counterLane);
   for(const post of choices){
    const pos=dispatchSpawn(c,'blue',territory,post.z,p=>openSpawn(p,[...this.units,...combat.enemies].filter(u=>isAir(u.card.id)===isAir(c.id)),walkable,c.id),burst);if(!pos)continue;
    const root=model(c);root.position.set(pos.x,0,pos.z);this.ready.splice(this.ready.findIndex(r=>r.id===c.id),1);this.addUnit(c,root,post.z,POST_X-3.8,0,false);this.autoDeployed++;this.report.add('blue',c.id,'dispatch');if(this.tactics.plan?.reason==='airlift'&&this.tactics.plan.lane===post.z)this.report.add('blue',c.id,'support');this.tactics.dispatched(post.z);combat.fx.pulse(root.position,0x7dcfef,2.5);this.message=c.name+' dispatched toward '+post.name;return true;
   }
  }
   return false;
  };
  const limit=burst?Math.min(4,this.ready.length):this.ready.length;
  let sent=0;
  while(sent<limit&&send())sent++;
  if(sent<limit)this.dispatchClock=.1;
  if(burst)this.stand.released(sent);
 }
 fieldCount(card:Card){return this.units.filter(u=>u.hp>0&&u.card.id===card.id).length;}
 private autoOrder(counter=false){
  if(this.queue.length>=this.productionBays||this.total>=this.unitCap||this.ready.length+this.queue.length>=STOCK_LIMIT)return;
  const c=this.composition.choose(this.cards.filter(c=>this.auto.has(c.id)&&this.stock(c)+this.pending(c)<3),c=>this.fieldCount(c)+this.stock(c)+this.pending(c)+this.cargo.filter(q=>q.id===c.id).length,counter);
  // Wait for the selected missing role rather than spending its budget on cheap infantry.
  if(c&&this.order(c,true))this.composition.paid(c.id);
 }
 loseCargo(){for(const c of this.cargo)this.report.add('blue',c.id,'cargoLost');for(const u of this.carried.values())dispose(u.root);this.carried.clear();this.cargo=[];this.syncCargo();}
 private syncCargo(){for(const m of this.cargoModels){this.plane.remove(m);dispose(m);}this.cargoModels=this.cargo.map((card,i)=>{const m=model(card);m.userData.carriedUnit=true;m.scale.setScalar(cargoScale(card.id));m.position.set((i-(this.cargo.length-1)/2)*1.1,-1.05,-.55);this.plane.add(m);return m;});}
 reset(){this.stand.reset();this.squad.reset();this.composition.reset();this.groundCommand.reset();for(const u of this.units){this.scene.remove(u.root);dispose(u.root);}this.units=[];this.queue=[];this.ready=[];this.loseCargo();this.freshDeployed=0;this.fieldDeployed=0;this.groundLosses=0;this.auto=new Set<Card['id']>(this.cards.map(c=>c.id));this.dispatchClock=0;this.autoDeployed=0;this.tactics.reset();this.unitCap=36;this.dispatchInterval=1.5;this.productionBays=2;this.capacity=3;this.income=incomeFor(0);this.credits=START_CREDITS;this.loaded=0;this.deployed=0;this.message='Automatic production enabled.';}
 pickup(x:number,z:number,flight:boolean,territory?:Territory){
  if(!flight||this.cargo.length>=this.capacity)return false;
  const u=this.units.filter(u=>u.hp>0&&u.fall===0&&canTransport(u.card.id)&&Math.hypot(u.root.position.x-x,u.root.position.z-z)<=3.1).sort((a,b)=>Math.hypot(a.root.position.x-x,a.root.position.z-z)-Math.hypot(b.root.position.x-x,b.root.position.z-z))[0];
  if(u){u.trainingWait=false;this.squad.recover(u);this.units=this.units.filter(a=>a!==u);this.scene.remove(u.root);u.carried=true;u.bar.parent!.visible=false;this.carried.set(this.cargo.length,u);this.cargo.push(u.card);this.message=u.card.name+' recovered.';}
  else return false;
  this.loaded++;this.report.add('blue',this.cargo[this.cargo.length-1].id,'loaded');this.syncCargo();return true;
 }
 canDrop(x:number,z:number,flight:boolean){return flight&&this.cargo.length>0&&walkable(x,z);}
 drop(x:number,z:number,flight:boolean,altitude:number,shield=false){
  if(!this.canDrop(x,z,flight)){this.message=!flight?'Switch to flight mode to deploy.':!this.cargo.length?'Cargo is empty.':'Cannot deploy onto blocked terrain.';return false;}
  const lane=laneFor(z), nearPost=Math.hypot(x-POST_X,z-lane)<9;
  const plan=this.squadPreview,landed=new Map<number,Soldier>();
  const remaining:Card[]=[],retained=new Map<number,Soldier>();let dropped=0;
  for(const [i,card] of this.cargo.entries()){
   const {x:LIMIT_X,z:LIMIT_Z}=deploymentBounds();
   const u=this.carried.get(i),px=T.MathUtils.clamp(x+(i-(this.cargo.length-1)/2)*2,-LIMIT_X+1,LIMIT_X-1),pz=T.MathUtils.clamp(z+(i%2)*1.2,-LIMIT_Z+1,LIMIT_Z-1);
   const pos=openSpawn({x:px,z:pz},this.units.filter(u=>!isAir(u.card.id)),walkable,card.id)??openSpawn({x,z},this.units.filter(u=>!isAir(u.card.id)),walkable,card.id);
   if(!pos){if(u)retained.set(remaining.length,u);remaining.push(card);continue;}
   const origin=u?{x:u.root.position.x,z:u.root.position.z}:undefined;
   const fall=Math.max(.5,altitude-1);
   if(u){this.fieldDeployed++;u.carried=false;u.root.position.set(pos.x,fall,pos.z);u.fall=fall;u.lane=lane;u.goalX=nearPost?4:HQ_X-7;u.goalZ=lane;u.assault=false;u.nav=navigator();this.scene.add(u.root);this.units.push(u);}
   else{const root=model(card);root.position.set(pos.x,fall,pos.z);this.addUnit(card,root,lane,nearPost?4:HQ_X-7,fall,shield);this.freshDeployed++;}
   const droppedUnit=u??this.units[this.units.length-1];landed.set(i,droppedUnit);droppedUnit.repairDrop=tacticalRepairSites.some(s=>Math.hypot(s.x-pos.x,s.z-pos.z)<4.8);this.groundCommand.drop(droppedUnit);this.tactics.noteDrop(droppedUnit,'blue',origin);
   this.report.add('blue',card.id,u?'transfer':'freshDrop');dropped++;
  }
  this.squad.unload(plan,landed);
  this.deployed+=dropped;this.message=dropped?'Squad deployed':'No clear landing space';this.cargo=remaining;this.carried=retained;this.syncCargo();return dropped>0;
 }
 private addUnit(card:Card,root:T.Group,lane:number,goalX:number,fall:number,shield:boolean){
  if(isAir(card.id))root.position.y=4.6;const bar=createUnitHealth(root,card.id);this.scene.add(root);
  this.units.push({card,root,hp:card.hp,cd:openingDelay(this.units.length),lane,goalX,goalZ:lane,heading:Math.PI/2,bar,fall,nav:navigator(),shield:shield?25:0,shieldTime:shield?5:0});
 }
 spawnFormationUnit(card:Card,x:number,z:number,lane:number){if(this.total>=this.unitCap||!walkable(x,z))return false;const root=model(card);root.position.set(x,0,z);this.addUnit(card,root,lane,POST_X-3.8,0,false);return true;}
 reinforceAt(x:number,z:number){if(this.total>=this.unitCap||!walkable(x,z))return false;const root=model(deck[0]);root.position.set(x,0,z);this.addUnit(deck[0],root,laneFor(z),4,0,false);return true;}
 update(dt:number,x:number,z:number,flight:boolean,combat:Combat,territory:Territory,speed=0,input=0,aura=false,match?:Match){
  this.squad.tick(dt);
  this.credits=Math.min(999,this.credits+this.income*dt);
  for(const card of tickProduction(this.queue,dt,this.productionBays)){this.ready.push(card);this.report.add('blue',card.id,'built');this.message=card.name+' ready for dispatch.';}
  for(let i=0;i<this.productionBays;i++)this.autoOrder(this.stand.holding||!!match&&territory.orange>=2&&territory.blue<territory.orange);
  for(const u of this.carried.values()){u.cd=Math.max(0,u.cd-dt);u.shieldTime=Math.max(0,u.shieldTime-dt);if(!u.shieldTime)u.shield=0;}
  this.dispatch(dt,territory,combat,match);
  const groundHero=combat.rival&&combat.rival.hp>0&&combat.rival.ground?combat.rival.root.position:undefined;if(match)this.groundCommand.update(dt,this.units,combat.enemies,territory.posts,1,this.report.ai.blue,groundHero,this.cards.filter(c=>this.auto.has(c.id)).map(c=>c.id));
   const lines=fronts(this.units,combat.enemies,territory.posts,1);
  const hqRelief=match?defenseGoal(combat.enemies,combat.rival&&combat.rival.hp>0&&combat.rival.ground?combat.rival.root.position:null,-1):null;
  const repairOrders=match?territory.repairs.orders(this.units,'blue',territory.posts):undefined;
  for(const u of this.units){try{
   if(u.trainingWait)continue;
   if(isAir(u.card.id)){combat.updateHelicopter(u,this.units,combat.enemies,combat.rival&&combat.rival.hp>0&&combat.rival.ground?{position:combat.rival.root.position,hit:d=>combat.damageEnemy(combat.rival!,d,u.card.id),alive:()=>!!combat.rival&&combat.rival.hp>0&&combat.rival.ground}:undefined,1,dt,territory.posts,match);continue;}
   const p=u.root.position;u.shieldTime=Math.max(0,u.shieldTime-dt);if(!u.shieldTime)u.shield=0;const falling=u.fall>0;u.fall=Math.max(0,u.fall-dt*12);p.y=u.fall+groundY(p.x,p.z);if(falling&&u.fall===0)combat.fx.pulse(p,0xb5e9fa,3.5);if(u.fall>0)continue;
   u.cd=Math.max(0,u.cd-dt*(u.card.id==='repair'?u.squad?.repairRate??1:u.squad?.rate??1));
   if(u.hp<=0)continue;
   if(u.card.id==='heavyTank')combat.updateHeavyAA(u,combat.enemies,1,dt);
   const guard=this.fieldGuard?.(u);
   const target=guard?guard.target:combat.nearest(p.x,p.z,this.fieldRange?.(u)??u.card.range,canTarget(u.card.id,true),u.card.id);
   const line=lines.find(f=>f.lane===laneFor(u.lane))!;const repairOrder=repairOrders?.get(u);const repair=match&&u.card.id==='repair'?this.groundCommand.repair(u,this.units,combat.enemies,territory.posts,1,groundHero):undefined,relief=localHQRelief(u,hqRelief,-1)&&hqRelief,rally=match&&!relief&&!repairOrder?this.groundCommand.counterOrder(u,1):undefined,post=(territory.posts).find(v=>v.z===line.lane),center={x:POST_X,z:line.lane},hostile=canCapture(u.card.id)&&(combat.enemies.some(v=>v.hp>0&&v.fall===0&&!v.carried&&!isAir(v.card.id)&&Math.hypot(v.root.position.x-center.x,v.root.position.z-center.z)<9)||!!groundHero&&Math.hypot(groundHero.x-center.x,groundHero.z-center.z)<9),capturing=!relief&&!repairOrder&&!!post&&captureOpportunity(u,center,line.owned,hostile,!!rally,!!u.assault),captureCenter=this.fieldOrder?undefined:repairOrder??(capturing?center:undefined),captureGoal=captureCenter?this.groundCommand.captureNav.goal(u,captureCenter,repairOrder?CAPTURE_RADIUS:OUTPOST_CAPTURE_RADIUS,dt,1,this.units.filter(v=>v.hp>0&&!v.carried&&!v.fall)):undefined,order=this.fieldOrder?{...this.fieldOrder(u),guard:true,assault:false}:repair??(relief?{...relief,guard:true,assault:false}:captureCenter?{...(captureGoal??p),guard:true,assault:false}:rally??frontGoal(u,line,1));u.frontGuard=order.guard&&!repair&&!relief&&!captureCenter;if(match){const task:GroundTask=repair?.task??(relief?'hq-defense':repairOrder?'repair-site':capturing?'capture':rally?'rally':this.groundCommand.transferring(u)?'reinforce':order.guard?'guard':order.assault?'siege':line.owned?'advance':'capture');this.groundCommand.task(u,task,this.report.ai.blue,repair?.exposed);}u.assault=order.assault;let tx=order.x,tz=order.z;
   const stationed=guard&&Math.hypot(tx-p.x,tz-p.z)<.065;
   if(stationed){
    const face=target?Math.atan2(target.root.position.x-p.x,target.root.position.z-p.z):guard.face;
    const delta=Math.atan2(Math.sin(face-u.heading),Math.cos(face-u.heading));
    u.heading+=delta*(1-Math.exp(-9*dt));u.root.rotation.y=u.heading;
    if(!target){aimUnit(u.root,new T.Vector3(p.x+8*Math.sin(u.heading),p.y+1,p.z+8*Math.cos(u.heading)));continue;}
   }
   if(u.card.id==='repair'){
    const ally=this.units.filter(a=>a!==u&&a.hp>0&&a.fall===0&&!isAir(a.card.id)&&a.hp<a.card.hp&&Math.hypot(a.root.position.x-p.x,a.root.position.z-p.z)<u.card.range).sort((a,b)=>a.hp/a.card.hp-b.hp/b.card.hp)[0];
    if(ally){const aim=ally.root.position.clone().add(new T.Vector3(0,1,0));aimUnit(u.root,aim);if(u.cd===0){const before=ally.hp;ally.hp=Math.min(ally.card.hp,ally.hp+8);this.report.add('blue',u.card.id,'healing',ally.hp-before);u.cd=u.card.interval;combat.fireArmyWeapon(u,aim,false);}if(!repair||repair.task!=='evade'&&Math.hypot(p.x-repair.x,p.z-repair.z)<2.5)continue;}
   }else if(target){
    const q=target.root.position;
    if(!guard){u.heading=Math.atan2(q.x-p.x,q.z-p.z);u.root.rotation.y=u.heading;}
    const aim=q.clone().add(new T.Vector3(0,('hero' in target?!target.ground:isAir(target.card.id))?0:1,0));aimUnit(u.root,aim);
    if(u.cd===0){u.cd=u.card.interval/(aura&&Math.hypot(x-p.x,z-p.z)<12?1.15:1);combat.fireArmyWeapon(u,aim,false);combat.damageEnemy(target,unitDamage(u.card.damage,u.card.id,'hero' in target?!target.ground:isAir(target.card.id),'card' in target?target.card.id:'hero'),u.card.id);}
    if(stationed)continue;
    if(!guard&&!(captureCenter?Math.hypot(p.x-captureCenter.x,p.z-captureCenter.z)>(repairOrder?CAPTURE_RADIUS:OUTPOST_CAPTURE_RADIUS)-.25&&Math.hypot(q.x-p.x,q.z-p.z)>3.8:captureAdvance(u,line,Math.hypot(q.x-p.x,q.z-p.z))))continue;
   }
   const hqFactor=hqFireFactor(Math.hypot(p.x-HQ_X,p.z),u.card.range,u.card.id==='artillery');
   if(match&&u.card.damage>0&&hqFactor>0){const aim=new T.Vector3(HQ_X,2,0);aimUnit(u.root,aim);if(u.cd===0){u.cd=u.card.interval;combat.fireArmyWeapon(u,aim,false);combat.damageHQ(match,'orange',u.card.damage*hqFactor,'ground',u.card.id);}continue;}
   const formation=order.guard?order:groupGoal(u,this.units,1,tx,tz,order.assault,walkable);tx=formation.x;tz=formation.z;
   // Route west-bank units to a bridge before advancing east.
   // Do not reacquire a rounded navigation cell after reaching the actual post.
   const direct=guard&&Math.hypot(tx-p.x,tz-p.z)<9&&lineClear(p,order);
   const wp=direct?order:captureCenter&&(!captureGoal||Math.hypot(p.x-captureGoal.x,p.z-captureGoal.z)<.08)?null:waypoint(u.nav,p.x,p.z,tx,tz,dt);if(!wp)continue;tx=wp.x;tz=wp.z;
   // Local spacing prevents a stack of overlapping deployed units.
   let ax=0,az=0;
   for(const a of this.units){if(a===u||a.hp<=0||isAir(a.card.id))continue;const sx=p.x-a.root.position.x,sz=p.z-a.root.position.z,d=Math.hypot(sx,sz),spacing=unitSpacing(u.card.id,a.card.id);if(d>.05&&d<spacing){ax+=sx/d*(spacing-d)*.45;az+=sz/d*(spacing-d)*.45;}}
   {const next=routeStep(u.nav,p.x,p.z,wp,(repair?.speed??(captureCenter?u.card.speed:groupSpeed(u,this.units,1)))*terrainSpeed(p.x,p.z,u.card.id)*(u.squad?.speed??1)*dt,captureCenter||direct?0:ax,captureCenter||direct?0:az);const mx=next.x-p.x,mz=next.z-p.z;p.x=next.x;p.z=next.z;if(Math.hypot(mx,mz)>.001){combat.fx.march(u.root,dt,u.card.id!=='infantry'&&u.card.id!=='rocket');const heading=Math.atan2(mx,mz);u.heading+=Math.atan2(Math.sin(heading-u.heading),Math.cos(heading-u.heading))*(1-Math.exp(-10*dt));u.root.rotation.y=u.heading;}}
  }finally{updateUnitVisual(u.root,dt,u.fall===0);}}
  this.pruneLosses(combat);
 }
 pruneLosses(combat:Combat){this.units=this.units.filter(u=>{if(u.hp>0)return true;this.groundLosses++;this.report.add('blue',u.card.id,'lost');if(combat.rival)combat.rival.kills++;combat.blast(u.root.position,true);combat.fx.wreck(u.root.position,u.heading,u.card.id);this.scene.remove(u.root);dispose(u.root);return false;});
 }
}
