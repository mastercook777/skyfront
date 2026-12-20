import type {UnitId} from '../campaign-progress';
import type {Point} from '../map';
import {battleAudio} from '../audio';

export type Arrival=Point&{
 role:UnitId; via:'bridge'|'road'|'north'; age:number; released:boolean;
};
export const touchdown=4.2;
export const gate={x:3,z:50};
export const garage={x:8.15,z:-3.32};
export const serviceTime=26;

export class Dispatch {
 traffic:Arrival[]=[];
 constructor(private arrive:(unit:UnitId,x:number,z:number)=>void){}
 get incoming(){return this.traffic.find(t=>!t.released);}
 bridge(units:UnitId[],first:number,delay=0){
  units.forEach((role,i)=>this.plan(role,'bridge',first-i*5.46,.55*(i%2?1:-1),delay+i*.84));
 }
 north(){
  this.plan('aa','north',-1,-39,0);
  this.plan('infantry','north',-1,-43,1.06);
  this.plan('rocket','north',-1,-55,1.62);
 }
 road(units:UnitId[],delay:number){
  units.forEach((role,i)=>this.plan(role,'road',gate.x,gate.z,delay+1.27*i));
 }
 private plan(role:UnitId,via:Arrival['via'],x:number,z:number,wait:number){
  this.traffic.push({role,via,x,z,age:-wait,released:false});
 }
 advance(dt:number){
  for(const t of this.traffic){
   const prev=t.age;t.age+=dt;
   const road=t.via==='road';
   if(!road&&prev<2.05&&t.age>=2.05)battleAudio.play('transformRelease',t,.59,.7);
   if(t.released||t.age<(road?0:touchdown))continue;
   this.arrive(t.role,t.x,t.z);
   t.released=true;
   battleAudio.play(road?'mechStepHard':'land',t,.64,.82);
  }
  this.traffic=this.traffic.filter(t=>!t.released||t.via!=='road'&&t.age<touchdown+3.35);
 }
}
