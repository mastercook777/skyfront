import type {Card} from './army';
import {canTransport} from './air';
import type {RivalStrategy} from './rival-strategy';
import {planSquad} from './squad';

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

// Reserve counts, never spawn or remove units. Unused stock remains available
// to the normal dispatcher, including extra copies of the same card.
export class SquadRequest{
 loading=false;
 constructor(readonly cards:Card[],public expires:number){}
 reserved(id:Id){return this.cards.filter(c=>c.id===id).length;}
 missing(count:(c:Card)=>number){
  return this.cards.find(c=>count(c)<this.reserved(c.id));
 }
}
