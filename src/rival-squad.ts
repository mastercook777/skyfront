import type {Card} from './army';
import {canTransport,isFrontArmor} from './air';
import type {RivalStrategy} from './rival-strategy';
import {planSquad} from './squad';
import type {Enemy} from './combat';
import type {Soldier} from './army';
import type {LiftGoal} from './tactical-airlift';
import {HQ_X,type Point} from './map';
import {canCapture} from './capture';

type Id=Card['id'];

// Rank a small set of role combinations against the actual deck. The same
// recognizer used on DROP has final say, including on unusual custom decks.
export function chooseSquad(cards:readonly Card[],strategy:RivalStrategy,budget=Infinity,paid:readonly Card[]=[]){
 const pick=(...ids:Id[])=>ids.map(id=>cards.find(c=>c.id===id)).find(c=>c);
 const {task,response}=strategy.order;
 const armor=pick('tank','heavyTank'),repair=pick('repair');
 const scout=pick('infantry','rocket'),rocket=pick('rocket','infantry');
 const gun=pick('artillery','aa'),aa=pick('aa','artillery');
 const support=pick('tank','repair','aa','artillery','infantry','rocket','heavyTank');
 const raid=[scout,rocket,support];
 const push=[armor,armor,repair??rocket??gun??armor];
 const combined=[armor,gun,repair];
 const battery=[gun,aa,armor??repair??scout??gun];
 const missiles=[rocket,rocket,support];
 const intercept=gun?battery:missiles;
 const preferred=task==='flank'?raid:
  response==='air'&&pick('aa','rocket')?(pick('aa')?[aa,aa,armor??rocket??repair]:missiles):
  response==='armor'?(pick('rocket')?missiles:pick('artillery')?[gun,gun,armor??repair??scout]:push):
  task==='relief'?combined:
  task==='advance'?push:
  strategy.style==='airlift'?raid:strategy.style==='escort'?push:intercept;
 const empty=new Map<number,never>();
 for(const trio of [preferred, ...(task==='relief'?[push]:[]),raid,push,combined,battery]){
  if(!trio.every((c):c is Card=>!!c&&canTransport(c.id)))continue;
  // A paid copy covers only one slot. Avoid tying up the entire economy
  // waiting for two heavy tanks when a lighter team can deploy in time.
  const available=[...paid];
  let cost=0;
  for(const card of trio){
   const i=available.findIndex(c=>c.id===card.id);
   if(i<0)cost+=card.cost;else available.splice(i,1);
  }
  if(cost<=budget&&planSquad(trio,empty))return trio;
 }
 return null;
}


const distance=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.z-b.z);
export function fieldCandidate(u:Enemy,friends:Soldier[]){
 const p=u.root.position;
 return u.hp>=u.card.hp*.4&&!u.fall&&!u.carried&&!u.squad&&!u.squadUsed&&canTransport(u.card.id)
  &&p.x>8&&!friends.some(v=>v.hp>0&&!v.carried&&distance(v.root.position,p)<9);
}
export type Sortie={units:Enemy[];goal:LiftGoal;expires:number};
// Rank nearby trios once per planning pass. No reservation, healing or remote pickup.
export function fieldSortie(p:Point,available:Enemy[],friends:Soldier[],strategy:RivalStrategy,
 lane:number,capture:boolean,attack:boolean,now:number):Sortie|null{
 const pool=available.filter(u=>fieldCandidate(u,friends)).sort((a,b)=>distance(p,a.root.position)-distance(p,b.root.position)).slice(0,9);
 if(pool.length<3)return null;
 const desired=chooseSquad(pool.map(u=>u.card),strategy);
 const empty=new Map<number,never>();
 let best:Sortie|null=null,score=-Infinity;
 for(let i=0;i<pool.length;i++)for(let j=i+1;j<pool.length;j++)for(let k=j+1;k<pool.length;k++){
  const units=[pool[i],pool[j],pool[k]],cards=units.map(u=>u.card);
  const squad=planSquad(cards,empty);if(!squad)continue;
  const armor=cards.filter(c=>isFrontArmor(c.id)).length;
  const raid=cards.some(c=>canCapture(c.id));
  const siege=attack&&armor>0;
  const goal:LiftGoal=siege?{x:-HQ_X+10,z:lane<0?-5:5,lane:0,id:'siege',kind:'reinforce'}:
   {x:raid&&capture?2:5,z:lane,lane,id:'field',kind:raid&&capture?'capture':'reinforce'};
  const [a,b,c]=units.map(u=>u.root.position);
  const extra=distance(a,b)+distance(b,c);
  if(extra>38||distance(p,a)+extra>82||distance(c,goal)<10)continue;
  const ids=cards.map(c=>c.id);
  let match=0;
  for(const card of desired??[]){const idx=ids.indexOf(card.id);if(idx>=0){match++;ids.splice(idx,1);}}
  const value=match*4+(siege?24+armor*3:capture&&raid?14:0)+(squad.aux==='repair'?3:0)
   -extra*.32-distance(p,a)*.18;
  if(value>score){
   // Collect the unit most likely to reach the contested line first.
   const lead=(u:Enemy)=>u.root.position.x-u.card.speed*1.5;
   score=value;best={units:units.sort((l,r)=>lead(l)-lead(r)),goal,expires:now+6};
  }
 }
 return best;
}
