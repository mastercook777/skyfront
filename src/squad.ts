import type {Card} from './army';
import {captureWeight} from './capture';

export const SQUAD_SECONDS=15;
type Group='armor'|'assault'|'fire'|'repair';
type Core=Exclude<Group,'repair'>|'combined';
const group:Record<Card['id'],Group|null>={
 tank:'armor',heavyTank:'armor',infantry:'assault',rocket:'assault',
 artillery:'fire',aa:'fire',repair:'repair',helicopter:null
};
const names={armor:'ARMOR',assault:'RAID',fire:'FIRE',combined:'COMBINED',repair:'REPAIR'};
const effects={armor:'20% less damage taken',assault:'+20% speed, +25% capture',fire:'+25% fire rate',combined:'10% less damage taken, +10% fire rate'};
const support={armor:'10% less damage taken',assault:'+15% speed',fire:'+12% fire rate',repair:'+40% repair rate'};
export type SquadPlan={
 core:Core;aux:Group|null;slots:number[];name:string;detail:string;
 damageTaken:number;speed:number;rate:number;repairRate:number;
};
export type SquadState={squadUsed?:boolean;squad?:SquadPlan};
type Member=SquadState&{card:Card;hp:number;fall:number;carried?:boolean};

function formation(ids:Group[],slots:number[]):SquadPlan|null{
 const pair=ids.find(g=>g!=='repair'&&ids.filter(id=>id===g).length>=2);
 // A balanced mechanized column also works with one tank, one gun and one repair truck.
 const core=pair&&pair!=='repair'?pair:ids.includes('armor')&&ids.includes('fire')&&ids.includes('repair')?'combined':null;
 if(!core)return null;
 const aux=core==='combined'?'repair':ids.find(g=>g!==core)??null;
 return {
  core,aux,slots,name:names[core]+(aux&&core!=='combined'?' + '+names[aux]:''),
  detail:effects[core]+(aux?' · '+support[aux]:''),
  damageTaken:core==='armor'?.8:core==='combined'||aux==='armor'?.9:1,
  speed:core==='assault'?1.2:aux==='assault'?1.15:1,
  rate:core==='fire'?1.25:core==='combined'?1.1:aux==='fire'?1.12:1,
  repairRate:aux==='repair'?1.4:1
 };
}

// The expanded fourth slot can substitute for a spent unit. Never include more
// than the first legal trio, and keep their exact bay positions through a drop.
export function planSquad(cargo:readonly Card[],carried:ReadonlyMap<number,Member>){
 for(let i=0;i<cargo.length-2;i++)for(let j=i+1;j<cargo.length-1;j++)for(let k=j+1;k<cargo.length;k++){
  const slots=[i,j,k];
  if(slots.some(s=>carried.get(s)?.squadUsed))continue;
  const ids=slots.map(s=>group[cargo[s].id]);
  if(ids.some(g=>!g))continue;
  const plan=formation(ids as Group[],slots);
  if(plan)return plan;
 }
 return null;
}

export class SquadBay{
 private members:Member[]=[];
 private current:SquadPlan|null=null;
 private remaining=0;
 private clock=0;
 private activations:{at:number;core:Core;aux:Group|null;roles:string[]}[]=[];
 get active(){return this.current;}
 get seconds(){return this.remaining;}
 reset(){
  this.end();this.clock=0;this.activations=[];
 }
 private end(){
  for(const u of this.members)u.squad=undefined;
  this.members=[];this.current=null;this.remaining=0;
 }
 unload(plan:SquadPlan|null,deployed:ReadonlyMap<number,Member>){
  if(this.current||!plan)return;
  const trio=plan.slots.map(i=>deployed.get(i));
  if(!trio.every((u):u is Member=>!!u&&!u.squadUsed&&!u.carried&&u.hp>0)||new Set(trio).size!==3)return;
  this.members=trio;
  this.current=plan;
 }
 recover(u:Member){
  if(!this.members.includes(u))return;
  u.squad=undefined;
  this.members=this.members.filter(m=>m!==u);
  if(!this.members.length||!this.remaining)this.end();
 }
 tick(dt:number){
  this.clock+=dt;
  if(!this.current)return;
  for(const u of this.members)if(u.hp<=0||u.carried)this.recover(u);
  if(!this.current)return;
  if(!this.remaining){
   if(this.members.some(m=>m.fall>0))return;
   this.remaining=SQUAD_SECONDS;
   for(const u of this.members){u.squadUsed=true;u.squad=this.current;}
   const {core,aux}=this.current;
   this.activations.push({at:Math.round(this.clock*10)/10,core,aux,roles:this.members.map(m=>m.card.id)});
  }else{
   this.remaining-=dt;
   if(this.remaining<1e-8)this.end();
  }
 }
 report(){return this.activations.slice();}
}

// Apply the bonus only to the carriers of capture power, after the normal
// two-infantry cap. Ordinary troops sharing the circle get no extra power.
export function squadCapture(units:readonly (SquadState&{card:Card})[],power:number){
 const boosted=units.reduce((n,u)=>n+(u.squad?.core==='assault'?captureWeight(u.card.id):0),0);
 return Math.min(2,power)+.25*Math.min(2,boosted);
}
