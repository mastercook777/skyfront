import * as T from 'three';
import {DEFAULT_AIRLIFT_RESERVE,START_CREDITS,STOCK_LIMIT,ROLE_STOCK_LIMIT,incomeFor,inDock,stableDock,advanceDock,tickProduction,balancedChoice,ROLE_WEIGHT} from './operations';
import {groupGoal,groupSpeed,openingDelay} from './formation';
import {fronts,frontGoal,captureAdvance,openSpawn} from './frontline';
import {createUnitModel,disposeUnit,unitMuzzle,updateUnitVisual,aimUnit} from './unit-art';
import {createUnitHealth} from './unit-health';
import {createSupplyPad} from './facilities';
import type {Combat} from './combat';
import type {Territory} from './territory';
import type {Match} from './match';
import {dispatchSpawn,dispatchable,selectPost} from './logistics';
import {homePads,frontPads,isWater,POST_X,HQ_X,LANES,LIMIT_X,LIMIT_Z,walkable,safeStep,navigator,waypoint,type Navigator} from './map';

export const deck=[
 {id:'infantry',weapon:'serviceRifle',name:'Infantry',icon:'INF',cost:40,time:2,hp:35,speed:5,range:7,damage:5,interval:.65,slots:1,desc:'Fast light squad'},
 {id:'tank',weapon:'battleCannon',name:'Tank',icon:'TNK',cost:80,time:3.5,hp:100,speed:3.4,range:11,damage:15,interval:1.1,slots:1,desc:'Armored frontline'},
 {id:'artillery',weapon:'howitzer',name:'Artillery',icon:'ART',cost:120,time:5,hp:55,speed:2.6,range:18,damage:25,interval:2.1,slots:1,desc:'Long-range fire'},
 {id:'aa',weapon:'rapidAACannon',name:'Anti-air',icon:'AA',cost:100,time:4,hp:70,speed:3.6,range:10,damage:7,interval:.9,slots:1,desc:'Targets airborne rival as well'},
 {id:'repair',weapon:'repairEmitter',name:'Repair',icon:'REP',cost:60,time:3,hp:65,speed:3.5,range:8,damage:0,interval:.7,slots:1,desc:'Heals nearby allied troops'}
] as const;
export type Card=typeof deck[number];
export type Pad={id:string;card:Card;x:number;z:number;post:string|null;root:T.Group;display:T.Group;enemyDisplay:T.Group;ring:T.Mesh<T.RingGeometry,T.MeshBasicMaterial>;plate:T.Mesh<T.BoxGeometry,T.MeshStandardMaterial>;active:boolean;};
export type Soldier={card:Card;root:T.Group;hp:number;cd:number;lane:number;goalX:number;goalZ:number;heading:number;bar:T.Mesh;fall:number;nav:Navigator;shield:number;shieldTime:number;carried?:boolean;};
const team=new T.MeshStandardMaterial({color:0x409ec9,roughness:.72}),dark=new T.MeshStandardMaterial({color:0x293b45}),white=new T.MeshStandardMaterial({color:0xe5e5db}),green=new T.MeshStandardMaterial({color:0x70cda1});
const orange=new T.MeshStandardMaterial({color:0xd77b45,roughness:.72});
function box(g:T.Group,w:number,h:number,d:number,m:T.Material,x=0,y=0,z=0){const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;g.add(o);return o;}
export function model(card:Card,enemy=false){return createUnitModel(card.id,enemy);}
function dispose(g:T.Group){disposeUnit(g);}
const laneFor=(z:number)=>LANES.reduce((a,b)=>Math.abs(z-a)<=Math.abs(z-b)?a:b);
export class Army {
 credits=START_CREDITS;income=incomeFor(0);capacity=3;queue:{card:Card;remaining:number}[]=[];ready:Card[]=[];cargo:Card[]=[];private carried=new Map<number,Soldier>();freshDeployed=0;groundLosses=0;units:Soldier[]=[];private cargoModels:T.Group[]=[];pads:Pad[]=[];auto=new Set<Card['id']>(['infantry','tank','artillery','aa','repair']);reserve:boolean=DEFAULT_AIRLIFT_RESERVE;dispatchClock=1.5;autoDeployed=0;unitCap=36;dispatchInterval=1.5;productionBays=2;loadPause=0;loadProgress=0;loadingPad:Pad|null=null;nearPad:Pad|null=null;message='Automatic production and dispatch enabled.';loaded=0;deployed=0;
 constructor(private scene:T.Scene,private plane:T.Group){
  for(const spec of [...homePads.map(h=>({...h,post:null})),...frontPads]){
   const card=deck.find(c=>c.id===spec.card)!;
   const {root,plate,ring}=createSupplyPad(card.id);root.position.set(spec.x,.31,spec.z);
   const display=model(card);display.position.y=.24;display.scale.setScalar(.85);root.add(display);display.visible=false;const enemyDisplay=model(card,true);enemyDisplay.position.y=.24;enemyDisplay.scale.setScalar(.85);enemyDisplay.visible=false;root.add(enemyDisplay);
   scene.add(root);this.pads.push({id:(spec.post??'HQ')+'-'+card.id,card,x:spec.x,z:spec.z,post:spec.post,root,display,enemyDisplay,ring,plate,active:spec.post===null});
  }
 }
 get total(){return this.units.length+this.cargo.length+this.ready.length+this.queue.length;}
 stock(card:Card){return this.ready.filter(c=>c.id===card.id).length;}
 pending(card:Card){return this.queue.filter(q=>q.card.id===card.id).length;}
 canOrder(card:Card){return this.credits>=card.cost&&this.total<this.unitCap&&this.queue.length+this.ready.length<STOCK_LIMIT&&this.stock(card)+this.pending(card)<ROLE_STOCK_LIMIT;}
 order(card:Card,silent=false){if(!this.canOrder(card)){if(!silent)this.message='Not enough credits or inventory capacity.';return false;}this.credits-=card.cost;this.queue.push({card,remaining:card.time});if(!silent)this.message=card.name+' ordered.';return true;}
 toggleAuto(card:Card){if(this.auto.has(card.id)){this.auto.delete(card.id);this.message=card.name+' production & dispatch OFF';}else{this.auto.add(card.id);this.message=card.name+' production & dispatch ON';}}
 private dispatch(dt:number,territory:Territory,combat:Combat){
  this.dispatchClock=Math.max(0,this.dispatchClock-dt);if(this.dispatchClock>0)return;
  const candidates=deck.filter(c=>this.auto.has(c.id)&&dispatchable(this.stock(c),this.reserve)&&!(this.loadingPad?.card.id===c.id&&this.loadProgress>0)).sort((a,b)=>this.fieldCount(a)/ROLE_WEIGHT[a.id]-this.fieldCount(b)/ROLE_WEIGHT[b.id]);
  for(const c of candidates){
   const post=selectPost(territory.posts,'blue',this.units,c,combat.enemies),pos=dispatchSpawn(c,'blue',territory,post.z,p=>openSpawn(p,[...this.units,...combat.enemies],walkable));if(!pos)continue;
   const root=model(c);root.position.set(pos.x,0,pos.z);this.ready.splice(this.ready.findIndex(r=>r.id===c.id),1);this.addUnit(c,root,post.z,POST_X-3.8,0,false);this.autoDeployed++;this.dispatchClock=this.dispatchInterval;combat.fx.pulse(root.position,0x7dcfef,2.5);this.message=c.name+' dispatched toward '+post.name;return;
  }
 }
 fieldCount(card:Card){return this.units.filter(u=>u.hp>0&&u.card.id===card.id).length;}
 private autoOrder(){
  if(this.queue.length>=this.productionBays||this.total>=this.unitCap||this.ready.length+this.queue.length>=STOCK_LIMIT)return;
  const c=balancedChoice(deck.filter(c=>this.auto.has(c.id)&&this.stock(c)+this.pending(c)<3),c=>this.fieldCount(c)+this.stock(c)+this.pending(c)+this.cargo.filter(q=>q.id===c.id).length);
  // Wait for the selected missing role rather than spending its budget on cheap infantry.
  if(c)this.order(c,true);
 }
 padAt(x:number,z:number){return this.pads.filter(p=>inDock(x,z,p)).sort((a,b)=>Math.hypot(a.x-x,a.z-z)-Math.hypot(b.x-x,b.z-z))[0]??null;}
 dockTarget(x:number,z:number){const p=this.loadingPad&&inDock(x,z,this.loadingPad,true)?this.loadingPad:this.padAt(x,z);return p&&p.active&&this.stock(p.card)>0&&this.cargo.length<this.capacity?p:null;}
 nearestAvailable(x:number,z:number){return this.pads.filter(p=>p.active&&this.stock(p.card)>0).sort((a,b)=>Math.hypot(a.x-x,a.z-z)-Math.hypot(b.x-x,b.z-z))[0]??null;}
 loseCargo(){for(const u of this.carried.values())dispose(u.root);this.carried.clear();this.cargo=[];this.syncCargo();this.loadProgress=0;this.loadPause=0;this.loadingPad=null;}
 private syncCargo(){for(const m of this.cargoModels){this.plane.remove(m);dispose(m);}this.cargoModels=this.cargo.map((card,i)=>{const m=model(card);m.scale.setScalar(.45);m.position.set((i-(this.cargo.length-1)/2)*1.1,-1.05,-.55);this.plane.add(m);return m;});}
 reset(){for(const u of this.units){this.scene.remove(u.root);dispose(u.root);}this.units=[];this.queue=[];this.ready=[];this.loseCargo();this.freshDeployed=0;this.groundLosses=0;this.loadProgress=0;this.loadPause=0;this.loadingPad=null;this.nearPad=null;this.auto=new Set<Card['id']>(['infantry','tank','artillery','aa','repair']);this.reserve=DEFAULT_AIRLIFT_RESERVE;this.dispatchClock=1.5;this.autoDeployed=0;this.unitCap=36;this.dispatchInterval=1.5;this.productionBays=2;for(const p of this.pads){p.active=p.post===null;p.display.visible=false;p.enemyDisplay.visible=false;}this.capacity=3;this.income=incomeFor(0);this.credits=START_CREDITS;this.loaded=0;this.deployed=0;this.message='Automatic production and dispatch enabled.';}
 pickup(x:number,z:number,flight:boolean){
  if(!flight||this.cargo.length>=this.capacity)return false;
  const u=this.units.filter(u=>u.hp>0&&u.fall===0&&Math.hypot(u.root.position.x-x,u.root.position.z-z)<=3.1).sort((a,b)=>Math.hypot(a.root.position.x-x,a.root.position.z-z)-Math.hypot(b.root.position.x-x,b.root.position.z-z))[0];
  if(u){this.units=this.units.filter(a=>a!==u);this.scene.remove(u.root);u.carried=true;u.bar.parent!.visible=false;this.carried.set(this.cargo.length,u);this.cargo.push(u.card);this.message=u.card.name+' recovered.';}
  else{const pad=this.pads.filter(p=>p.active&&this.stock(p.card)>0&&inDock(x,z,p)).sort((a,b)=>Math.hypot(a.x-x,a.z-z)-Math.hypot(b.x-x,b.z-z))[0];if(!pad)return false;const idx=this.ready.findIndex(c=>c.id===pad.card.id);this.cargo.push(this.ready.splice(idx,1)[0]);this.message=pad.card.name+' loaded from stock.';}
  this.loaded++;this.syncCargo();return true;
 }
 canDrop(x:number,z:number,flight:boolean){return flight&&this.cargo.length>0&&walkable(x,z);}
 drop(x:number,z:number,flight:boolean,altitude:number,shield=false){
  if(!this.canDrop(x,z,flight)){this.message=!flight?'Switch to flight mode to deploy.':!this.cargo.length?'Cargo is empty.':'Cannot deploy onto blocked terrain.';return false;}
  const lane=laneFor(z), nearPost=Math.hypot(x-POST_X,z-lane)<9;
  const remaining:Card[]=[],retained=new Map<number,Soldier>();let dropped=0;
  for(const [i,card] of this.cargo.entries()){
   const u=this.carried.get(i),px=T.MathUtils.clamp(x+(i-(this.cargo.length-1)/2)*2,-LIMIT_X+1,LIMIT_X-1),pz=T.MathUtils.clamp(z+(i%2)*1.2,-LIMIT_Z+1,LIMIT_Z-1);
   const pos=openSpawn({x:px,z:pz},this.units,walkable)??openSpawn({x,z},this.units,walkable);
   if(!pos){if(u)retained.set(remaining.length,u);remaining.push(card);continue;}
   const fall=Math.max(.5,altitude-1);
   if(u){u.carried=false;u.root.position.set(pos.x,fall,pos.z);u.fall=fall;u.lane=lane;u.goalX=nearPost?4:HQ_X-7;u.goalZ=lane;u.nav=navigator();this.scene.add(u.root);this.units.push(u);}
   else{const root=model(card);root.position.set(pos.x,fall,pos.z);this.addUnit(card,root,lane,nearPost?4:HQ_X-7,fall,shield);this.freshDeployed++;}
   dropped++;
  }
  this.deployed+=dropped;this.message=dropped?'Squad deployed':'No clear landing space';this.cargo=remaining;this.carried=retained;this.syncCargo();return dropped>0;
 }
 private addUnit(card:Card,root:T.Group,lane:number,goalX:number,fall:number,shield:boolean){
  const bar=createUnitHealth(root,card.id);this.scene.add(root);
  this.units.push({card,root,hp:card.hp,cd:openingDelay(this.units.length),lane,goalX,goalZ:lane,heading:Math.PI/2,bar,fall,nav:navigator(),shield:shield?25:0,shieldTime:shield?5:0});
 }
 spawnFormationUnit(card:Card,x:number,z:number,lane:number){if(this.total>=this.unitCap||!walkable(x,z))return false;const root=model(card);root.position.set(x,0,z);this.addUnit(card,root,lane,POST_X-3.8,0,false);return true;}
 reinforceAt(x:number,z:number){if(this.total>=this.unitCap||!walkable(x,z))return false;const root=model(deck[0]);root.position.set(x,0,z);this.addUnit(deck[0],root,laneFor(z),4,0,false);return true;}
 update(dt:number,x:number,z:number,flight:boolean,combat:Combat,territory:Territory,speed=0,input=0,aura=false,match?:Match){
  this.credits=Math.min(999,this.credits+this.income*dt);
  for(const card of tickProduction(this.queue,dt,this.productionBays)){this.ready.push(card);this.message=card.name+' ready in shared stock.';}
  for(let i=0;i<this.productionBays;i++)this.autoOrder();
  for(const p of this.pads){p.active=p.post===null||territory.supplyReady(p.post);const stock=this.stock(p.card);
   const enemyActive=!!p.post&&territory.supplyReady(p.post,'orange'),enemyStock=combat.rival?.stock(p.card)??0;p.display.visible=p.active&&stock>0;p.enemyDisplay.visible=enemyActive&&enemyStock>0;
   p.plate.material.color.setHex(enemyActive?0x935b41:!p.active?0x3f4748:stock?0x3b7c83:0x526a70);
   p.ring.material.color.setHex(enemyActive?0xffb78a:!p.active?0x7a7770:stock?0x8cebd1:0x72929a);
  }
  this.nearPad=this.padAt(x,z);this.loadingPad=null;this.loadProgress=0;this.loadPause=0;
  for(const u of this.carried.values()){u.cd=Math.max(0,u.cd-dt);u.shieldTime=Math.max(0,u.shieldTime-dt);if(!u.shieldTime)u.shield=0;}
  this.dispatch(dt,territory,combat);
  const lines=fronts(this.units,combat.enemies,territory.posts,1);
  for(const u of this.units){try{
   const p=u.root.position;u.shieldTime=Math.max(0,u.shieldTime-dt);if(!u.shieldTime)u.shield=0;const falling=u.fall>0;u.fall=Math.max(0,u.fall-dt*12);p.y=u.fall;if(falling&&u.fall===0)combat.fx.pulse(p,0xb5e9fa,3.5);if(u.fall>0)continue;
   u.cd=Math.max(0,u.cd-dt);
   if(u.hp<=0)continue;
   const target=combat.nearest(p.x,p.z,u.card.range,u.card.id==='aa');
   const line=lines.find(f=>f.lane===laneFor(u.lane))!;const order=frontGoal(u,line,1);let tx=order.x,tz=order.z;
   if(u.card.id==='repair'){
    const ally=this.units.filter(a=>a!==u&&a.hp>0&&a.fall===0&&a.hp<a.card.hp&&Math.hypot(a.root.position.x-p.x,a.root.position.z-p.z)<u.card.range).sort((a,b)=>a.hp/a.card.hp-b.hp/b.card.hp)[0];
    if(ally){const aim=ally.root.position.clone().add(new T.Vector3(0,1,0));aimUnit(u.root,aim);if(u.cd===0){ally.hp=Math.min(ally.card.hp,ally.hp+8);u.cd=u.card.interval;combat.fireWeapon(unitMuzzle(u.root,aim),aim,false,u.card.weapon);}continue;}
   }else if(target){
    const q=target.root.position;u.heading=Math.atan2(q.x-p.x,q.z-p.z);u.root.rotation.y=u.heading;const aim=q.clone().add(new T.Vector3(0,'hero' in target&&!target.ground?0:1,0));aimUnit(u.root,aim);
    if(u.cd===0){u.cd=u.card.interval/(aura&&Math.hypot(x-p.x,z-p.z)<12?1.15:1);combat.fireWeapon(unitMuzzle(u.root,aim),aim,false,u.card.weapon);combat.damageEnemy(target,u.card.id==='aa'&&'hero' in target&&!target.ground?u.card.damage*2:u.card.damage);}
    if(!captureAdvance(u,line,Math.hypot(q.x-p.x,q.z-p.z)))continue;
   }
   if(match&&u.card.damage>0&&Math.hypot(p.x-HQ_X,p.z)<u.card.range+3){const aim=new T.Vector3(HQ_X,2,0);aimUnit(u.root,aim);if(u.cd===0){u.cd=u.card.interval;combat.fireWeapon(unitMuzzle(u.root,aim),aim,false,u.card.weapon);match.damage('orange',u.card.damage);}continue;}
   const formation=order.guard?order:groupGoal(u,this.units,1,tx,tz,order.assault,walkable);tx=formation.x;tz=formation.z;
   // Route west-bank units to a bridge before advancing east.
   const wp=waypoint(u.nav,p.x,p.z,tx,tz,dt);if(!wp)continue;tx=wp.x;tz=wp.z;
   // Local spacing prevents a stack of overlapping deployed units.
   let dx=tx-p.x,dz=tz-p.z,len=Math.hypot(dx,dz);if(len<.2)continue;
   for(const a of this.units){if(a===u||a.hp<=0)continue;const ax=p.x-a.root.position.x,az=p.z-a.root.position.z,d=Math.hypot(ax,az);if(d>.05&&d<1.5){dx+=ax/d*(1.5-d)*.45;dz+=az/d*(1.5-d)*.45;}}
   len=Math.hypot(dx,dz);if(len>.01){const v=Math.min(len,groupSpeed(u,this.units,1)*dt);const next=safeStep(p.x,p.z,dx/len*v,dz/len*v);const mx=next.x-p.x,mz=next.z-p.z;p.x=next.x;p.z=next.z;if(Math.hypot(mx,mz)>.001){combat.fx.march(u.root,dt,u.card.id!=='infantry');const heading=Math.atan2(mx,mz);u.heading+=Math.atan2(Math.sin(heading-u.heading),Math.cos(heading-u.heading))*(1-Math.exp(-10*dt));u.root.rotation.y=u.heading;}}
  }finally{updateUnitVisual(u.root,dt,u.fall===0);}}
  this.pruneLosses(combat);
 }
 pruneLosses(combat:Combat){this.units=this.units.filter(u=>{if(u.hp>0)return true;this.groundLosses++;if(combat.rival)combat.rival.kills++;combat.blast(u.root.position,true);combat.fx.wreck(u.root.position,u.heading,u.card.id);this.scene.remove(u.root);dispose(u.root);return false;});
 }
}
