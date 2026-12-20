import {Dispatch,garage} from './dispatch';
import {Vector3} from 'three';
import type {Combat,Enemy} from '../combat';
import type {Director} from '../lifeline-director';
import type {UnitId} from '../campaign-progress';
import {dist,hub} from '../lifeline-map';
import {groundY,type Point} from '../map';
import {battleAudio} from '../audio';

type Beat='convoy'|'counter'|'guns'|'ridge'|'relay'|'wreck'|'evac'|'pursuit'|'stand'|'column'|'intercept'|'exit';
type Spawn=(role:UnitId,x:number,z:number)=>Enemy;
export const leadStart=-583/6;
export const rallyPoint={x:leadStart,z:.75};
export const escortEnd=-51;
export class ValleyBattle {
 beat:Beat='convoy';
 seconds=0;
 delay=0;
 lead=leadStart;
 moving=false;
 braking=0;
 private skirmisher?:Enemy;
 private volley=0;
 private rounds=0;
 private rearGuard=new Set<Enemy>();
 private nextRound=0;
 readonly dispatch:Dispatch;
 private batteryLine:Enemy[]=[];
 private crashLine:Enemy[]=[];
 private screen:Enemy[]=[];
 private salvo=0;
 round?:{from:Vector3;to:Vector3;age:number};
 constructor(private d:Director,private combat:Combat,private spawn:Spawn,
   private support:(x:number,z:number)=>void){
  this.dispatch=new Dispatch(spawn);
  if(d.phase==='hold')return;
  // Defenders are already on the map on arrival. Striking early is legal.
  if(!d.second){
   this.batteryLine=[spawn('artillery',-133.5,-15),spawn('artillery',-133.5,-11),spawn('aa',-133.5,-8),spawn('infantry',-132,-5)];
   this.screen.push(spawn('infantry',-123,-53));
  }
  this.crashLine=[spawn('aa',-10,-85),spawn('rocket',-11.3,-82),spawn('tank',-10,-79),spawn('infantry',-13,-76)];
  this.screen.push(spawn('infantry',-16,-91));
  for(const e of [...this.batteryLine,...this.crashLine,...this.screen])this.rearGuard.add(e);
 }
 engine(){battleAudio.play('transformRelease',garage,.8,.64);}
 private enter(beat:Beat){
  this.beat=beat;this.seconds=0;
 }
 get escort(){return this.beat==='column'||this.beat==='intercept'||this.beat==='exit';}
 get leader(){return {x:this.lead,z:rallyPoint.z};}
 get locked(){return this.beat==='guns'||this.beat==='wreck';}
 get live(){return this.combat.enemies.filter(e=>e.hp>0&&!this.rearGuard.has(e));}
 order(e:Enemy){
  if(this.rearGuard.has(e))return e.root.position;
  switch(this.beat){
   case 'convoy':case 'counter':return {x:-110,z:-.6};
   case 'stand':{
    // Route the long Kiln column along the inside of the road. Pass each
    // turn before steering at the yard so the grid cannot strand the rear
    // file at the rock shelf on the west shoulder (10,26).
    const z=e.root.position.z;
    if(z>38)return {x:4,z:36};
    if(z>32)return {x:9,z:30};
    if(z>23)return {x:12,z:21};
    if(z>14)return {x:11,z:12};
    return hub;
   }
   case 'relay':case 'pursuit':return hub;
   case 'intercept':return {x:-66,z:0};
   default:return e.root.position;
  }
 }
 opening(){
  this.support(-112,-.85);
  this.spawn('tank',-101,-.6);this.spawn('infantry',-98,-.4);
  this.spawn('rocket',-96,.4);this.spawn('aa',-93,-.5);
 }
 // Harassing infantry on the ridge and along the wreck's exposed wing
 // are real targets. They never count as part of the remote gun battery.
 private flank(){
  this.skirmisher=this.screen.shift();
  this.volley=.36;this.rounds=0;
 }
 get flankContact(){return this.skirmisher&&this.skirmisher.hp>0&&this.combat.enemies.includes(this.skirmisher)?this.skirmisher:undefined;}
 private crossfire(dt:number){
  const e=this.flankContact;
  if(!e||!['guns','ridge','wreck','evac','pursuit'].includes(this.beat))return;
  const crew=this.d.waiting.filter(u=>dist(u.root.position,e.root.position)<12);
  if(!crew.length)return;
  const q=e.root.position;
  for(const u of crew){
   const p=u.root.position;
   u.heading=u.root.rotation.y=Math.atan2(q.x-p.x,q.z-p.z);
  }
  this.volley-=dt;if(this.volley>0)return;
  const i=this.rounds++,u=crew[i%crew.length],p=u.root.position;
  if(i%3!==2){
   // The patrol fires into the revetment. It can turn on the pilot via
   // normal Combat targeting, which takes precedence over suppression.
   if(!e.cd)this.combat.fireArmyWeapon(e,p.clone().add(new Vector3(1.85,.48,-.12)),true);
   this.volley=i%3===0?.19:.52;
  }else{
   this.combat.fireArmyWeapon(u,q.clone().add(new Vector3(0,1,0)),false);
   // Rounds exchanged while the guns are ranging in go into cover.
   if(this.beat!=='guns')this.combat.damageEnemy(e,u.card.damage,'infantry');
   this.volley=.86;
  }
 }
 battery(){
  this.enter('guns');this.flank();
  for(const e of this.batteryLine)this.rearGuard.delete(e);
 }
 crash(){
  this.enter('wreck');this.flank();
  for(const e of this.crashLine)this.rearGuard.delete(e);
 }
 warn(){
  this.enter('stand');
  this.delay=this.combat.hp<this.combat.maxHp*.5?9:5;
  this.d.sendWave(this.delay);
 }
 private barrage(dt:number,p:Point){
  // A spotted shell remains in flight if the gun is silenced. Its projected
  // impact is fixed at firing time, so the pilot can always evade it.
  const guns=this.live.filter(e=>e.card.id==='artillery');
  if(!this.round&&this.seconds>=this.nextRound&&guns.length){
   const from=guns[this.salvo%guns.length].root.position.clone();from.y+=1.4;
   const spot=this.salvo++%3===0||dist(p,from)>34?{x:-130,z:-55}:p;
   const to=new Vector3(spot.x,groundY(spot.x,spot.z)+.28,spot.z);
   this.round={from,to,age:0};this.nextRound=this.seconds+3.9;
   battleAudio.play('artillery',from,.74);
  }
  const shell=this.round;
  if(shell&&(shell.age+=dt)>=2.25){
   this.combat.blast(shell.to,true);
   if(dist(p,shell.to)<3.8)this.combat.damagePlayer(28,false,'artillery');
   this.round=undefined;
  }
 }
 // Advance only the local encounter. Phase saves, capture, cargo, supply,
 // reinforcement and the result are owned by the parent campaign director.
 step(dt:number,p:Point,cargo:number){
  this.seconds+=dt;
  if(this.braking>0){
   this.braking=Math.max(0,this.braking-dt);
   this.lead+=dt*3.65*this.braking/1.25;
  }
  const paused=this.delay>0&&this.combat.hp<=0;
  if(!paused)this.dispatch.advance(dt);
  this.crossfire(dt);
  const d=this.d,foes=this.live;
  if(this.beat==='guns'||this.round)this.barrage(dt,p);
  if(d.phase==='hold'&&this.delay>0){
   if(!paused)this.delay=Math.max(0,this.delay-dt);
   return true;
  }
  // Never close a phase while troops are still crossing the map.
  if(this.dispatch.incoming)return true;
  if(this.beat==='convoy'&&d.phase==='intervention'&&!foes.length){
   this.enter('counter');
   this.dispatch.bridge(['tank','rocket','infantry'],-82);return true;
  }else if(this.beat==='guns'&&!foes.length)this.enter('ridge');
  else if(this.beat==='ridge'&&d.rescued===3){
   this.enter('relay');
   this.dispatch.bridge(['infantry','rocket','infantry'],-25);
   return true;
  }else if(this.beat==='wreck'&&(!foes.length||dist(p,d.pad)<9)){
   // A low pass behind the fuselage is an alternative to destroying the cordon.
   this.enter('evac');
  }else if(this.beat==='evac'&&cargo){
   for(const e of foes)this.rearGuard.add(e);
   this.enter('pursuit');
   this.dispatch.north();return true;
  }
  if(this.escort){
   this.moving=false;
   if(this.beat==='intercept'){
    if(!foes.length)this.enter('exit');
   }else if(d.linked&&d.garrison&&this.combat.hp>0&&dist(p,this.leader)<17){
    this.moving=true;this.lead=Math.min(escortEnd,this.lead+dt*3.65);
    if(this.beat==='column'&&this.lead>=-83){
     this.enter('intercept');this.moving=false;this.braking=1.25;
     battleAudio.play('impact',this.leader,.42,.61);
     this.dispatch.bridge(['aa','rocket','tank'],-58);
    }
    if(this.lead>=escortEnd)d.outcome='won';
   }
   return true;
  }
  if(d.phase==='hold'){
   if(!foes.length&&d.wave===d.waves&&d.garrison&&d.linked&&this.combat.hp>0){
    this.enter('column');return true;
   }
  }
  return false;
 }
}
