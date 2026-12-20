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
  combat.incomingScale=.42;
  army.auto.clear();army.unitCap=combat.unitCap=24;
  if(valley){
   this.waves=fronts.length;
   // Sandbagged firing positions cover the range of a tank on the road.
   army.fieldRange=u=>this.inCover(u)?12:u.card.range;
   army.fieldOrder=u=>this.assignments.get(u)??u.root.position;
   combat.fieldOrder=e=>this.phase==='hold'?hub:e.root.position;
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
 get pad(){return this.valley?(this.phase==='hold'?relief:this.valley.pickups[this.second?1:0]):rally;}
 get waiting(){return this.army.units.filter(u=>u.trainingWait&&u.hp>0);}
 private assignments=new Map<Soldier,Point>();
 private place(x:number,z:number,slot?:Point){
  if(!this.army.spawnFormationUnit(card('infantry'),x,z,0))throw Error('Blocked pickup '+x+','+z);
  const u=this.army.units.at(-1)!;
  u.root.position.y=groundY(x,z);
  if(slot){this.assignments.set(u,slot);this.landed.add(u);this.counted.add(u);}
  else u.trainingWait=true;
 }
 private restoreValley(){
  const v=this.valley!;
  if(this.phase==='hold'||this.second){
   Object.assign(this.post,{owner:'blue',progress:1,supplyTime:12});
   for(const slot of v.slots.flat().slice(0,this.phase==='hold'?6:3))this.place(slot.x,slot.z,slot);
  }
  if(this.phase==='hold'){this.wave=1;this.sendWave();}
  else if(this.phase==='airlift'){
   if(this.second)this.roadblock();else this.refill();
  }else initial.forEach((id,i)=>this.hostile(id,-100+i*2.6,i%2?-.7:.65));
 }
 private hostile(role:UnitId,x:number,z:number){
  if(!this.combat.spawnUnit(card(role),x,z,0))throw Error('Blocked approach '+x+','+z);
 }
 private roadblock(){
  this.hostile('aa',-10,-85);this.hostile('infantry',-11.3,-82);this.hostile('tank',-10,-79);
 }
 private covered=new WeakMap<Soldier,number>();
 private inCover(u:Soldier){
  const slot=this.assignments.get(u);
  return !!slot&&this.landed.has(u)&&dist(u.root.position,slot)<=1.1;
 }
 private protect(u:Soldier){
  if(this.covered.get(u)===this.wave||!this.inCover(u))return;
  // Repair the barricade once per wave. Only a soldier who reached it benefits.
  this.covered.set(u,this.wave);u.shield=50;u.shieldTime=60;
 }
 private sendWave(){
  const wave=fronts[this.wave-1];
  if((this.wave===2||this.wave===4)&&this.army.fieldCount(card('tank'))<2){
   if(this.army.spawnFormationUnit(card('tank'),11,0,0)){
    this.assignments.set(this.army.units.at(-1)!,this.wave===2?{x:5,z:3.6}:{x:-6,z:0});
   }
  }
  wave.west.forEach((id,i)=>this.hostile(id,-29-i*3,i%2?.72:-.72));
  // Stagger the column on the winding road from Kiln Works.
  const lane=[[11.5,19],[11.5,22],[11.8,25],[10.6,28]];
  wave.south.forEach((id,i)=>this.hostile(id,lane[i][0],lane[i][1]));
 }
 private rescueTeam(){
  if(this.army.cargo.length||this.army.units.some(u=>u.fall>0))return;
  if(this.phase==='hold'){
   if(this.army.units.some(u=>this.landed.has(u)&&u.hp>0))return;
  }else if(this.threats.length||this.rescued===6||this.second&&this.prior.delivered<3)return;
  const count=this.phase==='hold'?3:3-this.rescued%3;
  for(let i=0;i<count;i++)this.place(this.pad.x+(i-1)*1.25,this.pad.z);
 }
 get post(){return this.supply.posts[0];}
 get threats(){return this.combat.enemies.filter(e=>e.hp>0);}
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
    const slots=this.valley.slots.flat();
    const slot=slots.find(s=>!this.army.units.some(a=>a.hp>0&&this.landed.has(a)&&this.assignments.get(a)===s));
    if(slot)this.assignments.set(u,slot);
   }
   this.landed.add(u);
  }
 }
 tick(dt:number,p:Point,deaths:number){
  if(this.outcome!=='playing')return;
  if(this.linked&&this.combat.hp>0&&dist(p,hub)<7)this.combat.hp=Math.min(this.combat.maxHp,this.combat.hp+dt*4);
  this.losses=deaths;this.elapsed+=dt;
  this.reserveClock-=dt;
  if(this.reserveClock<=0){this.reserveClock=5;this.refill();}
  this.garrison=false;
  for(const u of this.army.units){
   if(!this.landed.has(u)||u.hp<=0||u.carried||u.fall||dist(u.root.position,hub)>=OUTPOST_CAPTURE_RADIUS)continue;
   if(!this.counted.has(u)){this.counted.add(u);this.delivered++;}
   if(this.valley)this.protect(u);
   this.garrison=true;
  }
  if(this.valley&&this.phase==='airlift'){
   if(this.rescued===3&&this.prior.delivered<3&&this.linked&&this.garrison){
    const point=checkpoint('airlift',this.stats);
    this.save(point);
    this.prior.delivered=3;this.delivered=0;this.roadblock();
   }
   this.refill();
  }
  const prev=this.phase,wave=this.wave;
  this.advance({near:dist(p,this.valley?.contact??contact)<6,remaining:this.threats.length,secured:this.post.owner==='blue',
   linked:this.linked,garrison:this.garrison&&(!this.valley||this.rescued>=6),alive:this.combat.hp>0},dt);
  if(prev!==this.phase){this.refill();this.save(checkpoint(this.phase,this.stats));}
  if(wave!==this.wave){if(this.valley)this.sendWave();else this.spawn(assaults[this.wave-1]);}
 }
}
