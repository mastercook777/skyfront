import {VANGUARD_SALVO} from './war';
import {GATLING_SPINUP} from './bastion/gatling';
import {BASTION_TEST_RELOAD} from './bastion/full-salvo';
// Chassis durability is shared by live combat, AI, training and Balance Lab.
// HP is independent of transform state; armor is still a separate +25 upgrade.
export const HERO_BASE_HP={vanguard:150,bastion:175} as const;
export type HeroFrame=keyof typeof HERO_BASE_HP;
export function baseHeroHP(frame:HeroFrame='vanguard'):number{return HERO_BASE_HP[frame];}
export type Branch='assault'|'logistics'|'commander';
export type Kind='active'|'passive'|'stat';
export const heroDeck=[
 {id:'twin',name:'Twin Cannons',branch:'assault',kind:'passive',desc:'Fire a second shot for 60% damage.'},
 {id:'armor',name:'Heavy Armor',branch:'assault',kind:'stat',desc:'+25 max HP and heal 25 HP.'},
 {id:'pierce',name:'Armor Piercing',branch:'assault',kind:'passive',desc:'+30% damage against enemy tanks.'},
 {id:'missiles',name:'Expanded Missile Rack',branch:'assault',kind:'passive',desc:'+1 locked target and +1 missile per target.'},
 {id:'missileCycle',name:'Rapid Reload',branch:'assault',kind:'passive',desc:'Missile reload 6s → 4s.'},
 {id:'engine',name:'Overdrive Engine',branch:'logistics',kind:'stat',desc:'+20% flight speed.'},
 {id:'cargo',name:'Expanded Bay',branch:'logistics',kind:'stat',desc:'+1 cargo slot.'},
 {id:'takeoff',name:'Quick Launch',branch:'logistics',kind:'passive',desc:'Takeoff time reduced from 0.65s to 0.4s.'},
 {id:'shield',name:'Tactical Airdrop',branch:'logistics',kind:'passive',desc:'Dropped units gain 25 shield for 5s.'},
 {id:'aura',name:'Command Link',branch:'commander',kind:'passive',desc:'Allied units within 12m attack 15% faster.'},
 {id:'shock',name:'Shock Landing',branch:'commander',kind:'passive',desc:'Mech landing damages enemies within 7m by 18.'},
 {id:'repair',name:'Nano Repair',branch:'commander',kind:'active',desc:'Heal self 30 HP and nearby allies 25 HP. 20s cooldown.'},
 {id:'reinforce',name:'Emergency Squad',branch:'commander',kind:'active',desc:'Deploy one free infantry squad on open ground. 24s cooldown.'}
] as const;
export const bastionExclusiveDeck=[
 {id:'gatlingBoost',name:'High-Output Gatlings',branch:'assault',kind:'passive',desc:'+10% standard Gatling damage. Full Salvo unchanged.'},
 {id:'gatlingSpinup',name:'Quick Spool',branch:'assault',kind:'passive',desc:'Gatling spin-up 0.16s → 0.08s.'},
 {id:'salvoReload',name:'Rapid Resupply',branch:'assault',kind:'passive',desc:'Full Salvo reload 12s → 10s.'},
 {id:'salvoMobility',name:'Stabilized Traverse',branch:'logistics',kind:'passive',desc:'Move at 70% instead of 50% speed while aiming. Firing stays stationary.'}
] as const;
export type Upgrade=typeof heroDeck[number]|typeof bastionExclusiveDeck[number];
export type UpgradeId=Upgrade['id'];
// Shared equipment plus four chassis-specific effects; Vanguard keeps its original pool.
export const bastionHeroDeck:readonly Upgrade[]=[...heroDeck.filter(c=>!['twin','pierce','missiles','missileCycle'].includes(c.id)),...bastionExclusiveDeck];
export const heroDeckForFrame=(frame:HeroFrame):readonly Upgrade[]=>frame==='bastion'?bastionHeroDeck:heroDeck;
export const milestones=[25,85,160,250,340] as const;
export class Hero{
 private fixed=false;
 xp=0;chosen:Upgrade[]=[];offers:Upgrade[]=[];active:Upgrade|null=null;cooldown=0;missileCooldown=0;bonusBudget=10;
 private seenPosts=new Set<string>();private kills=0;private drops=0;
 constructor(private random:()=>number=Math.random,private deck:readonly Upgrade[]=heroDeck){}
 get bastionGatlingScale(){return this.has('gatlingBoost')?1.1:1;}
 get bastionSpinup(){return GATLING_SPINUP*(this.has('gatlingSpinup')?.5:1);}
 get bastionSalvoInterval(){return this.has('salvoReload')?10:BASTION_TEST_RELOAD;}
 get bastionAimScale(){return this.has('salvoMobility')?.7:.5;}
 get missileInterval(){return this.has('missileCycle')?4:6;}
 get missileProfile(){return {...VANGUARD_SALVO,targets:VANGUARD_SALVO.targets+(this.has('missiles')?1:0),perTarget:VANGUARD_SALVO.perTarget+(this.has('missiles')?1:0)};}
 get level(){return 1+this.chosen.length;}
 get next(){return milestones[this.chosen.length]??null;}
 get progress(){const next=this.next;if(next===null)return 1;const start=milestones[this.chosen.length-1]??0;return Math.max(0,Math.min(1,(this.xp-start)/(next-start)));}
 has(id:UpgradeId){return this.chosen.some(c=>c.id===id);}
 reset(){this.fixed=false;this.xp=0;this.chosen=[];this.offers=[];this.active=null;this.cooldown=0;this.missileCooldown=0;this.bonusBudget=10;this.seenPosts.clear();this.kills=0;this.drops=0;}
 configureLoadout(ids:readonly UpgradeId[]){
  this.reset();this.fixed=true;
  for(const id of new Set(ids)){const card=this.deck.find(c=>c.id===id);if(card&&(card.kind!=='active'||!this.active)){this.chosen.push(card);if(card.kind==='active')this.active=card;}}
 }
 private draw(){
  if(this.fixed||this.offers.length||this.next===null||this.xp<this.next)return;
  const pool=this.deck.filter(c=>!this.has(c.id)&&(!this.active||c.kind!=='active'));
  const picks:Upgrade[]=[];
  for(const branch of ['assault','logistics','commander'] as Branch[]){
   const candidates=pool.filter(c=>c.branch===branch);
   if(candidates.length)picks.push(candidates[Math.floor(this.random()*candidates.length)]);
  }
  while(picks.length<3){const remaining=pool.filter(c=>!picks.includes(c));if(!remaining.length)break;picks.push(remaining[Math.floor(this.random()*remaining.length)]);}
  this.offers=picks;
 }
 update(dt:number,kills:number,drops:number,owned:string[],alive=true){
  this.cooldown=Math.max(0,this.cooldown-dt);this.missileCooldown=Math.max(0,this.missileCooldown-dt);
  if(this.fixed)return;
  if(!alive){this.kills=kills;this.drops=drops;return;}
  this.bonusBudget=Math.min(10,this.bonusBudget+dt*.5);
  const bonus=Math.min(this.bonusBudget,Math.max(0,kills-this.kills)*5+Math.max(0,drops-this.drops)*2);
  this.bonusBudget-=bonus;this.kills=kills;this.drops=drops;
  this.xp+=dt+bonus;
  for(const post of owned)if(!this.seenPosts.has(post)){this.seenPosts.add(post);this.xp+=12;}
  this.xp=Math.min(milestones[milestones.length-1],this.xp);this.draw();
 }
 grantDebug(){if(this.fixed)return;if(this.next!==null){this.xp=Math.max(this.xp,this.next);this.draw();}}
 choose(id:UpgradeId){const card=this.offers.find(c=>c.id===id);if(!card)return null;this.chosen.push(card);if(card.kind==='active')this.active=card;this.offers=[];this.draw();return card;}
}
