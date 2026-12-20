import type {Army,Soldier} from './army';
import {unitCatalog} from './army';
import type {Combat} from './combat';
import type {Territory} from './territory';
import type {Point} from './map';
import {contact,hub,dist,rally} from './lifeline-map';
import {checkpoint, type Phase,type Stats} from './lifeline-save';
import type {UnitId} from './campaign-progress';
import {OUTPOST_CAPTURE_RADIUS} from './capture';

import {groundY} from './map';
export type Valley=typeof import('./lifeline-valley');
const fronts:{west:UnitId[],south:UnitId[]}[]=[
 {west:['infantry','tank','infantry'],south:[]},
 {west:[],south:['tank','rocket','infantry','aa']},
 {west:['tank','infantry','rocket'],south:['infantry','aa','tank']},
 {west:['heavyTank','aa','infantry','tank'],south:['tank','rocket','heavyTank','infantry']}
];
const relief={x:-104,z:0};
export const retakeWindow=42;
// Cargo instructions stay visible throughout a resupply flight, including
// the last trip after the last hostile is gone.
export const showRepair=(hold:boolean,linked:boolean,airlift:boolean,hp:number)=>
 hold&&linked&&!airlift&&hp>0&&hp<120;
const assaults:UnitId[][]=[
 ['infantry','tank','infantry','aa'],
 ['rocket','infantry','tank','infantry','tank'],
 ['heavyTank','infantry','aa','infantry','rocket'],
 ['tank','tank','infantry','rocket','infantry','aa'],
 ['infantry','heavyTank','infantry','heavyTank','rocket'],
 ['tank','infantry','rocket','tank','aa','infantry'],
 ['heavyTank','infantry','tank','rocket','infantry','aa','tank']
];
const initial:UnitId[]=['tank','infantry','aa','infantry'];
const card=(role:UnitId)=>unitCatalog.find(c=>c.id===role)!;
export type Facts={near:boolean;remaining:number;secured:boolean;linked:boolean;garrison:boolean;alive:boolean};
export class Mission {
 outcome:'playing'|'won'|'lost'='playing';
 lost=0;wave=0;
 waves=assaults.length;
 constructor(public phase:Phase){}
 advance(f:Facts,dt:number){
  if(this.outcome!=='playing')return;
  switch(this.phase){
   case 'arrival':if(f.near&&f.alive)this.phase='intervention';break;
   case 'intervention':if(!f.remaining)this.phase='airlift';break;
   case 'airlift':if(f.linked&&f.secured&&f.garrison){this.phase='hold';this.wave=1;}break;
   case 'hold':
    // Armor can cut the road even without an enemy capture squad.
    // Clear the blockade or restore a garrison before the warning expires.
    this.lost=f.secured&&(f.garrison||f.linked)?0:this.lost+dt;
    if(this.lost>=retakeWindow){this.outcome='lost';break;}
    if(!f.remaining){
     if(this.wave<this.waves)this.wave++;
     else if(f.secured&&f.linked&&f.garrison&&f.alive)this.outcome='won';
    }
  }
 }
}
export class Director extends Mission{

 readonly battle?:InstanceType<Valley['ValleyBattle']>;
 private loaded=new Set<Soldier>();
 private landed=new Set<Soldier>();
 private counted=new Set<Soldier>();
 private reserveClock=0;
 private prior:Stats;
 elapsed=0;delivered=0;garrison=false;
 constructor(private army:Army,private combat:Combat,private supply:Territory,
  point:ReturnType<typeof checkpoint>,private save:(p:ReturnType<typeof checkpoint>)=>void,readonly valley?:Valley){
  super(point.phase);
  this.prior={...point.stats};
  combat.incomingScale=valley&&this.phase!=='hold'?.34:.42;
  army.auto.clear();army.unitCap=combat.unitCap=24;
  if(valley){
   this.waves=fronts.length;
   // Sandbagged firing positions cover the range of a tank on the road.
   const sentries=new valley.Sentries();
   army.fieldGuard=u=>{
    const slot=this.assignments.get(u);
    if(slot)return sentries.watch(u,slot,combat.enemies,army.fieldRange!(u));
   };
   army.fieldRange=u=>this.inCover(u)?12:u.card.range;
   army.fieldOrder=u=>this.assignments.get(u)??u.root.position;
   const battle=this.battle=new valley.ValleyBattle(this,combat,(role,x,z)=>this.hostile(role,x,z),(x,z)=>{
    if(army.spawnFormationUnit(card('tank'),x,z,0)){
     const u=army.units.at(-1)!;u.root.position.y=groundY(x,z);
     this.assignments.set(u,{x,z});
    }
   });
   combat.fieldOrder=e=>battle.order(e);
   this.restoreValley();return;
  }
  army.fieldOrder=u=>u.card.id==='tank'?{x:4,z:-2}:this.landed.has(u)?{x:0,z:-1.7}:u.root.position;
  combat.fieldOrder=e=>this.phase==='hold'?{x:0,z:0}:{x:contact.x+1,z:0};
  if(this.phase==='hold'){
   this.wave=1;Object.assign(this.post,{owner:'blue',progress:1,supplyTime:12});
   this.deployGuard();this.spawn(assaults[0]);
  }else if(this.phase!=='airlift')this.spawn(initial);
  this.refill();
 }
 get rescued(){return Math.min(6,this.prior.delivered+this.delivered);}
 get second(){return this.rescued>=3;}
 get relief(){return this.phase==='hold'||this.rescued===6||this.battle?.beat==='relay';}
 get pad(){return this.valley?(this.relief?relief:this.valley.pickups[this.second?1:0]):rally;}
 get waiting(){return this.army.units.filter(u=>u.trainingWait&&u.hp>0);}
 private assignments=new Map<Soldier,Point>();
 private place(x:number,z:number,slot?:Point){
  if(!this.army.spawnFormationUnit(card('infantry'),x,z,0))throw Error('Blocked pickup '+x+','+z);
  const u=this.army.units.at(-1)!;
  u.root.position.y=groundY(x,z);
  if(this.valley){
   const slotIndex=slot?this.valley.slots.flat().indexOf(slot):-1;
   this.valley.singleRifleman(u.root,slot?slotIndex>=3:this.second,slot?slotIndex%3===1:Math.abs(x-this.pad.x)<.1);
  }
  if(slot){this.assignments.set(u,slot);this.landed.add(u);this.counted.add(u);}
  else {
   u.trainingWait=true;
   if(this.valley)u.heading=u.root.rotation.y=this.second?1.42:.24;
  }
 }
 private restoreValley(){
  const v=this.valley!;
  if(this.phase==='hold'||this.second){
   Object.assign(this.post,{owner:'blue',progress:1,supplyTime:12});
   for(const slot of v.slots.flat().slice(0,this.phase==='hold'?6:3))this.place(slot.x,slot.z,slot);
  }
  if(this.phase==='hold'){this.wave=1;this.battle!.warn();}
  else if(this.phase==='airlift'){
   if(this.second)this.battle!.crash();else this.battle!.battery();
   this.refill();
  }else this.battle!.opening();
 }
 private hostile(role:UnitId,x:number,z:number){
  if(!this.combat.spawnUnit(card(role),x,z,0))throw Error('Blocked approach '+x+','+z);
  const unit=this.combat.enemies.at(-1)!;
  unit.root.position.y=groundY(x,z);return unit;
 }
 private covered=new WeakMap<Soldier,number>();
 defender(slot:Point){
  return this.army.units.find(u=>u.hp>0&&!u.fall&&!u.carried&&this.assignments.get(u)===slot&&this.inCover(u));
 }
 private inCover(u:Soldier){
  const slot=this.assignments.get(u);
  return !!slot&&this.landed.has(u)&&dist(u.root.position,slot)<=1.1;
 }
 private protect(u:Soldier){
  if(this.covered.get(u)===this.wave||!this.inCover(u))return;
  // Repair the barricade once per wave. Only a soldier who reached it benefits.
  this.covered.set(u,this.wave);u.shield=50;u.shieldTime=60;
 }
 // The first team restores the motor pool. The second crews the other bay.
 // Lose the link and the service clock stops. A full apron stores no credit.
 service=0;
 rolling=0;
 get armor(){
  return this.army.units.filter(u=>u.card.id==='tank'&&u.hp>0&&dist(u.root.position,hub)<20);
 }
 get bays(){return this.rescued>=6?2:this.rescued>=3?1:0;}
 get powered(){return !!this.bays&&this.garrison&&this.linked&&this.post.owner==='blue';}
 private workshop(dt:number){
  const {garage,serviceTime}=this.valley!;
  this.rolling=Math.max(0,this.rolling-dt);
  if(!this.powered||this.battle?.escort)return;
  const armor=this.armor;
  if(armor.length>=this.bays){this.service=0;return;}
  this.service=Math.min(serviceTime,this.service+dt);
  if(this.service<serviceTime||armor.some(u=>dist(u.root.position,garage)<3))return;
  if(!this.army.spawnFormationUnit(card('tank'),garage.x,garage.z,0))return;
  const u=this.army.units.at(-1)!;
  u.root.position.y=groundY(garage.x,garage.z);u.heading=u.root.rotation.y=0;
  const west=armor.some(a=>(this.assignments.get(a)?.x??0)<0);
  this.assignments.set(u,west?{x:5,z:3.6}:{x:-6,z:0});
  this.rolling=3;this.service=0;
  this.battle!.engine();
 }
 sendWave(delay:number){
  const wave=fronts[this.wave-1],dispatch=this.battle!.dispatch;
  dispatch.bridge(wave.west,-18.4,delay-this.valley!.touchdown);
  dispatch.road(wave.south,delay);
 }
 private rescueTeam(){
  if(this.army.cargo.length||this.army.units.some(u=>u.fall>0))return;
  if(this.relief){
   if(this.army.units.some(u=>this.landed.has(u)&&u.hp>0))return;
  }else if(this.second&&this.prior.delivered<3)return;
  const count=this.relief?3:3-this.rescued%3;
  for(let i=0;i<count;i++)this.place(this.pad.x+(i-1)*1.25,this.pad.z);
 }
 get post(){return this.supply.posts[0];}
 get threats(){return this.battle?.live??this.combat.enemies.filter(e=>e.hp>0);}
 get linked(){return this.supply.supplyReady('B');}
 get stats(){return {delivered:this.prior.delivered+this.delivered,seconds:this.prior.seconds+this.elapsed,
  kills:this.prior.kills+this.combat.kills,losses:this.prior.losses+this.losses};}
 losses=0;
 private spawn(roles:UnitId[]){
  const flank=this.wave%3;
  if(this.wave&&this.army.fieldCount(card('tank'))<2)this.army.spawnFormationUnit(card('tank'),-28,-1.7,0);
  roles.forEach((role,i)=>{
   const x=this.wave?flank===0?16+i*2:49+i%3*4:-23+i*2.1;
   const z=this.wave?flank===0?-32+i%2*3:(flank===1?-1:1)*(4+i*2.7):i%2?-2:2;
   if(!this.combat.spawnUnit(card(role),x,z,0))throw Error('Blocked approach '+x+','+z);
  });
 }
 private deployGuard(){
  if(this.army.spawnFormationUnit(card('infantry'),0,-1.7,0)){
   const u=this.army.units.at(-1)!;this.landed.add(u);this.counted.add(u);
  }
 }
 private refill(){
  if(this.phase==='arrival'||this.phase==='intervention'||this.army.units.some(u=>u.trainingWait&&u.hp>0))return;
  if(this.valley){this.rescueTeam();return;}
  for(const z of [0,-1.45,1.45]){
   if(this.army.spawnFormationUnit(card('infantry'),rally.x,z,0))this.army.units.at(-1)!.trainingWait=true;
  }
 }
 pickup(){
  for(const u of this.army.passengers){
   if(dist(u.root.position,this.pad)<3.2&&u.card.id==='infantry')this.loaded.add(u);
   this.landed.delete(u);
  }
 }
 drop(p:Point){
  for(const u of this.army.units)if(u.fall>0 &&this.loaded.has(u)&&dist(p,hub)<=4.4&&(this.valley||dist(u.root.position,hub)<OUTPOST_CAPTURE_RADIUS)){
   if(this.valley){
    // Fill the active front first. Choose the closest free bay within that row.
    const [west,south]=this.valley.slots;
    // A relief flight may be down to three rifles. Split the group across
    // both roads, weighting the approach with the most surviving armor.
    const wave=this.threats;
    const fromSouth=wave.filter(e=>e.root.position.z>6).length;
    const first=fromSouth>wave.length/2?south:west;
    const flank=first===west?south:west;
    const rows=this.relief&&this.phase==='hold'
     ?[[first[1],first[2]],[flank[1]],first,flank]
     :[west,south];
    const slot=rows.flatMap(row=>row.filter(s=>!this.army.units.some(a=>a.hp>0&&this.landed.has(a)&&this.assignments.get(a)===s))
     .sort((a,b)=>dist(a,u.root.position)-dist(b,u.root.position)))[0];
    if(slot)this.assignments.set(u,slot);
   }
   this.landed.add(u);
  }
 }
 tick(dt:number,p:Point,deaths:number){
  if(this.outcome!=='playing')return;
  // Highwatch mechanics can patch the pilot during the first radio link.
  const fieldRepair=this.battle?.beat==='relay'&&this.garrison;
  if((fieldRepair||this.linked)&&this.combat.hp>0&&dist(p,hub)<7)
   this.combat.hp=Math.min(this.combat.maxHp,this.combat.hp+dt*(fieldRepair?14:4));
  this.losses=deaths;this.elapsed+=dt;
  this.reserveClock-=dt;
  if(this.reserveClock<=0){this.reserveClock=5;this.refill();}
  this.garrison=false;
  for(const u of this.army.units){
   if(!this.landed.has(u)||u.hp<=0||u.carried||u.fall||dist(u.root.position,hub)>=OUTPOST_CAPTURE_RADIUS)continue;
   if(!this.counted.has(u)){this.counted.add(u);if(!this.valley||!this.relief)this.delivered++;}
   if(this.valley)this.protect(u);
   this.garrison=true;
  }
  if(this.battle){
   this.workshop(dt);
   if(this.phase==='hold')this.combat.incomingScale=.42;
   if(this.battle.step(dt,p,this.army.cargo.length))return;
  }
  if(this.valley&&this.phase==='airlift'){
   if(this.rescued===3&&this.prior.delivered<3&&this.linked&&this.garrison&&!this.threats.length){
    const point=checkpoint('airlift',this.stats);
    this.save(point);
    this.prior.delivered=3;this.delivered=0;this.battle!.crash();
   }
   this.refill();
  }
  const prev=this.phase,wave=this.wave;
  this.advance({near:dist(p,this.valley?.contact??contact)<6,remaining:this.threats.length,secured:this.post.owner==='blue',
   linked:this.linked,garrison:this.garrison&&(!this.valley||this.rescued>=6&&(this.phase==='hold'||!this.threats.length)),alive:this.combat.hp>0},dt);
  if(prev!==this.phase){if(this.phase==='airlift')this.battle?.battery();this.refill();this.save(checkpoint(this.phase,this.stats));}
  if(wave!==this.wave){if(this.battle)this.battle.warn();else this.spawn(assaults[this.wave-1]);}
 }
}
