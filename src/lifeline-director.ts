import type {Army,Soldier} from './army';
import {unitCatalog} from './army';
import type {Combat} from './combat';
import type {Territory} from './territory';
import type {Point} from './map';
import {contact,hub,dist,rally} from './lifeline-map';
import {checkpoint, type Phase,type Stats} from './lifeline-save';
import type {UnitId} from './campaign-progress';
import {OUTPOST_CAPTURE_RADIUS} from './capture';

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
     if(this.wave<assaults.length)this.wave++;
     else if(f.secured&&f.linked&&f.garrison&&f.alive)this.outcome='won';
    }
  }
 }
}
export class Director extends Mission{
 readonly waves=assaults.length;
 private loaded=new Set<Soldier>();
 private landed=new Set<Soldier>();
 private counted=new Set<Soldier>();
 private reserveClock=0;
 private prior:Stats;
 elapsed=0;delivered=0;garrison=false;
 constructor(private army:Army,private combat:Combat,private supply:Territory,
  point:ReturnType<typeof checkpoint>,private save:(p:ReturnType<typeof checkpoint>)=>void){
  super(point.phase);
  this.prior={...point.stats};
  combat.incomingScale=.42;
  army.auto.clear();army.unitCap=combat.unitCap=24;
  army.fieldOrder=u=>u.card.id==='tank'?{x:4,z:-2}:this.landed.has(u)?{x:0,z:-1.7}:u.root.position;
  combat.fieldOrder=e=>this.phase==='hold'?{x:0,z:0}:{x:contact.x+1,z:0};
  if(this.phase==='hold'){
   this.wave=1;Object.assign(this.post,{owner:'blue',progress:1,supplyTime:12});
   this.deployGuard();this.spawn(assaults[0]);
  }else if(this.phase!=='airlift')this.spawn(initial);
  this.refill();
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
  for(const z of [0,-1.45,1.45]){
   if(this.army.spawnFormationUnit(card('infantry'),rally.x,z,0))this.army.units.at(-1)!.trainingWait=true;
  }
 }
 pickup(){
  for(const u of this.army.passengers){
   if(dist(u.root.position,rally)<3&&u.card.id==='infantry')this.loaded.add(u);
   this.landed.delete(u);
  }
 }
 drop(p:Point){
  for(const u of this.army.units)if(u.fall>0 &&this.loaded.has(u)&&dist(p,hub)<=4.4&&dist(u.root.position,hub)<OUTPOST_CAPTURE_RADIUS){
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
   this.garrison=true;
  }
  const prev=this.phase,wave=this.wave;
  this.advance({near:dist(p,contact)<6,remaining:this.threats.length,secured:this.post.owner==='blue',
   linked:this.linked,garrison:this.garrison,alive:this.combat.hp>0},dt);
  if(prev!==this.phase){this.refill();this.save(checkpoint(this.phase,this.stats));}
  if(wave!==this.wave)this.spawn(assaults[this.wave-1]);
 }
}
