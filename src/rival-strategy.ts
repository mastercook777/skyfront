import {LANES,nearestLane,type Point} from './map';
import {canCapture} from './capture';
import {isAir,isFrontArmor} from './air';

const styles=['airlift','escort','intercept'] as const;
type Style=typeof styles[number];
const timing={
 relaxed:{think:3,hold:11},
 standard:{think:1.5,hold:8},
 veteran:{think:.8,hold:6}
};
type Difficulty=keyof typeof timing;
type Options={seed:number;style?:Style;difficulty?:Difficulty};
type Unit={hp:number;fall:number;carried?:boolean;card:{id:string};root:{position:Point}};
type Objective={z:number;owner:string;orangeThreatened?:boolean};
type Response='balanced'|'armor'|'air';
type Task=Style|'flank'|'relief'|'advance'|'contest';
type Order={at:number;task:Task;lane:number;response:Response};

export function strategyOptions(query:URLSearchParams):Options{
 const id=query.get('aiSeed'),style=styles.find(s=>s===query.get('aiStyle'));
 const difficulty=query.get('aiDifficulty');
 return {
  seed:id&&/^\d{1,10}$/.test(id)?Number(id)>>>0:Math.floor(Math.random()*4294967296),
  style,difficulty:difficulty==='relaxed'||difficulty==='veteran'?difficulty:'standard'
 };
}

const active=(u:Unit)=>u.hp>0&&!u.carried&&u.fall===0;
const weight=(u:Unit)=>u.card.id==='heavyTank'?3:isFrontArmor(u.card.id)?2:u.card.id==='repair'?.5:1;
const column=(units:Unit[])=>units.some(u=>u.card.id==='repair'&&units.some(v=>
 v.card.id==='heavyTank'&&Math.hypot(u.root.position.x-v.root.position.x,u.root.position.z-v.root.position.z)<13));

export class RivalStrategy{
 readonly style:Style;
 readonly difficulty:Difficulty;
 readonly openingLane:number;
 private history:Order[]=[];
 private wave:{at:number;id:string;lane:number}[]=[];
 private firstLanding:{at:number;x:number;z:number}|null=null;
 private next=0;
 private hold=0;
 private clock=0;
 private side:number;
 get order(){return this.history[this.history.length-1];}
 get opening(){return this.clock<11;}
 get staging(){return this.style==='airlift'&&this.clock<4;}
 get lane(){return this.order.lane;}
 constructor(private options:Options={seed:0}){
  let state=options.seed;
  const roll=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
  const pick=roll();
  this.style=options.style??styles[Math.floor(pick*styles.length)];
  this.difficulty=options.difficulty??'standard';
  this.side=roll()<.5?LANES[0]:LANES[2];
  this.openingLane=roll()<(this.style==='intercept'?.55:.2)?0:this.side;
  this.history.push({at:0,task:this.style,lane:this.openingLane,response:'balanced'});
 }
 dispatched(lane:number,id:string){
  if(this.wave.length<3)this.wave.push({at:this.time(),lane,id});
 }
 landed(p:Point){
  this.firstLanding??={at:this.time(),x:Math.round(p.x),z:Math.round(p.z)};
 }
 private time(){return Math.round(this.clock*10)/10;}
 report(){
  return {seed:this.options.seed,style:this.style,difficulty:this.difficulty,openingLane:this.openingLane,
   wave:this.wave.map(u=>({...u})),firstLanding:this.firstLanding&&{...this.firstLanding},orders:this.history.map(o=>({...o}))};
 }
 // Decisions use live positions only. Production, inventory and enemy orders are private.
 update(dt:number,posts:readonly Objective[],own:readonly Unit[],opponents:readonly Unit[],pilot:Point|null){
  this.clock+=dt;
  if(this.clock<this.next)return;
  const pace=timing[this.difficulty];
  this.next=this.clock+pace.think;
  const visible=opponents.filter(active),allies=own.filter(active);
  const air=visible.filter(u=>isAir(u.card.id)).length;
  const response:Response=column(visible)?'armor':air>=2?'air':visible.filter(u=>isFrontArmor(u.card.id)).length>=2?'armor':'balanced';
  const approach=pilot&&pilot.x>-32&&pilot.x<28?nearestLane(pilot.z):null;
  let {task,lane}=this.order;
  if(this.opening){
   // Only redirect before the first paid wave commits.
   if(this.style==='intercept'&&this.clock<2&&approach!==null)lane=approach;
  }else{
   const ranked=posts.map(p=>{
    const near=(u:Unit)=>Math.abs(u.root.position.z-p.z)<12&&Math.abs(u.root.position.x)<29;
    const enemy=visible.filter(near),local=allies.filter(near);
    const power=(group:Unit[])=>group.reduce((sum,u)=>sum+weight(u),0);
    const margin=power(local)-power(enemy);
    const fortified=column(enemy)&&margin<1;
    const defense=p.owner==='orange'&&p.orangeThreatened&&margin>=-3;
    const push=local.some(u=>canCapture(u.card.id)||isFrontArmor(u.card.id))&&margin>0;
    const duel=approach===p.z;
    const score=(defense?8:p.owner==='orange'?0:p.owner==='blue'?4:3)
     +(push?(this.style==='escort'?5:2):0)+(duel?(this.style==='intercept'?3:-1):0)
     +(this.style==='airlift'&&!enemy.length&&p.owner!=='orange'?3:0)
     +Math.max(-4,Math.min(2,margin))-(fortified?6:0)+(p.z===lane?1:p.z===this.side?.25:0);
    return {z:p.z,score,defense,push,fortified};
   }).sort((a,b)=>b.score-a.score);
   const best=ranked[0];
   if(best&&(this.clock>=this.hold||best.defense||ranked.some(p=>p.z===lane&&p.fortified))){
    lane=best.z;
    task=best.defense?'relief':ranked.some(p=>p.fortified&&p.z!==lane)?'flank':best.push?'advance':'contest';
    if(lane!==this.lane||this.openingTask())this.hold=this.clock+pace.hold;
   }
  }
  if(task!==this.order.task||lane!==this.lane||response!==this.order.response){
   this.history.push({at:this.time(),task,lane,response});
   if(this.history.length>48)this.history.splice(1,1);
  }
 }
 private openingTask(){return this.order.task===this.style;}
 // Lower apparent field saturation for a needed role, without changing price,
 // queue, cargo, stock counts, or the emergency counterattack composition.
 demand(id:string){
  if(this.order.response==='armor'&&['rocket','artillery','helicopter'].includes(id))return 1.7;
  if(this.order.response==='air'&&(id==='aa'||id==='rocket'))return 2;
  if(this.style==='escort'&&isFrontArmor(id))return 1.25;
  if(this.style==='airlift'&&canCapture(id))return 1.2;
  return 1;
 }
}
