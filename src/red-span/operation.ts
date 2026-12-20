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
 private rearGuard=new Set<Enemy>();
 private nextRound=0;
 private patrol=false;
 private probe=false;
 private salvo=0;
 round?:{from:Vector3;to:Vector3;age:number};
 constructor(private d:Director,private combat:Combat,private spawn:Spawn,
   private support:(x:number,z:number)=>void){}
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
   case 'relay':case 'stand':case 'pursuit':return hub;
   case 'intercept':return {x:-66,z:0};
   default:return e.root.position;
  }
 }
 opening(){
  this.support(-112,-.85);
  this.spawn('tank',-101,-.6);this.spawn('infantry',-98,-.4);
  this.spawn('rocket',-96,.4);this.spawn('aa',-93,-.5);
 }
 battery(){
  this.enter('guns');
  this.spawn('artillery',-133.5,-15);this.spawn('artillery',-133.5,-11);
  this.spawn('aa',-133.5,-8);this.spawn('infantry',-132,-5);
 }
 crash(){
  this.enter('wreck');
  this.spawn('aa',-10,-85);this.spawn('rocket',-11.3,-82);
  this.spawn('tank',-10,-79);this.spawn('infantry',-13,-76);
 }
 warn(){
  this.enter('stand');
  this.delay=this.combat.hp<this.combat.maxHp*.5?9:5;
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
  const d=this.d,foes=this.live;
  if(this.beat==='guns'||this.round)this.barrage(dt,p);
  if(this.beat==='convoy'&&d.phase==='intervention'&&!foes.length){
   this.enter('counter');
   this.spawn('tank',-83,-.6);this.spawn('rocket',-80,.55);this.spawn('infantry',-77,-.55);
  }else if(this.beat==='guns'&&!foes.length)this.enter('ridge');
  else if(this.beat==='ridge'&&d.rescued===3){
   this.enter('relay');
  }else if(this.beat==='relay'&&!this.probe&&this.seconds>=3.6){
   this.probe=true;
   this.spawn('infantry',-45,.6);this.spawn('rocket',-48,-.6);this.spawn('infantry',-51,.5);
  }else if(this.beat==='wreck'&&!this.patrol&&dist(p,d.pad)<35){
   // Let the pilot see the escort fight while closing on the wreck.
   this.patrol=true;this.support(-19,-76);
  }else if(this.beat==='wreck'&&(!foes.length||dist(p,d.pad)<9)){
   // A low pass behind the fuselage is an alternative to destroying the cordon.
   this.enter('evac');
  }else if(this.beat==='evac'&&cargo){
   for(const e of foes)this.rearGuard.add(e);
   this.enter('pursuit');
   this.spawn('aa',-1,-39);this.spawn('infantry',-1,-43);this.spawn('rocket',-1,-55);
  }
  if(this.beat==='relay'&&!this.probe)return true;
  if(this.escort){
   this.moving=false;
   if(this.beat==='intercept'){
    if(!foes.length)this.enter('exit');
   }else if(d.linked&&d.garrison&&this.combat.hp>0&&dist(p,this.leader)<17){
    this.moving=true;this.lead=Math.min(escortEnd,this.lead+dt*3.65);
    if(this.beat==='column'&&this.lead>=-83){
     this.enter('intercept');this.moving=false;
     this.spawn('tank',-48,-.6);this.spawn('rocket',-45,.4);this.spawn('aa',-42,-.65);
    }
    if(this.lead>=escortEnd)d.outcome='won';
   }
   return true;
  }
  if(d.phase==='hold'){
   if(this.delay>0){
    if(this.combat.hp>0)this.delay=Math.max(0,this.delay-dt);
    if(!this.delay)d.sendWave();
    return true;
   }
   if(!foes.length&&d.wave===d.waves&&d.garrison&&d.linked&&this.combat.hp>0){
    this.enter('column');return true;
   }
  }
  return false;
 }
}
