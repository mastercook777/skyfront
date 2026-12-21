import type {Director} from '../lifeline-director';
import type {Line} from './dialogue';

export type Moment={
 beat:NonNullable<Director['battle']>['beat']; elapsed:number; moving:boolean; remaining:number;
 team:boolean; powered:boolean; rescued:number; seats:number; distance:number; empty:boolean;
 blocked:boolean; wave:number; bridgeAge?:number;
};

// Only completed lines can unlock a later reply.
// All clocks here belong to their scene. Nothing schedules a later playback.
export class Exchanges{
 private sent=new Set<Line>();
 private heard=new Set<Line>();
 private after=0;
 private firstCrew=false;
 private started=false;
 private leftHill=false;
 private north=false;

 private take(line:Line){
  if(this.sent.has(line))return;
  this.sent.add(line);
  return line;
 }
 finish(line:Line,t:number){
  this.heard.add(line);
  this.after=t+(line==='hear'?1.05:line==='call'?.92:line==='escort'?.23:.42);
 }
 // Give the first team the channel before the northern cutaway. A new
 // checkpoint flight has no unfinished exchange. Never block the simulation.
 holdWreck(elapsed:number){
  return this.firstCrew&&!this.north&&(!this.heard.has('hear')||elapsed<this.after);
 }
 insert(site:'guns'|'wreck',t:number){
  if(site==='wreck')this.north=true;
  if(site==='guns'&&t>=2.28)return this.take('stranded');
  if(site==='wreck'&&t>=.48)return this.take('mayday');
 }
 resume(site:'guns'|'wreck',elapsed:number){
  this.after=elapsed+.64;
  if(site==='guns')this.leftHill=true;
 }
 field(f:Moment){
  if(!this.started){
   // A restore at the wreck already includes the first rescue.
   this.started=true;
   this.firstCrew=f.rescued<3;
  }
  if(f.blocked||f.elapsed<this.after)return;
  if(f.beat==='convoy'){
   if(f.elapsed>=.68&&f.elapsed<3)return this.take('escort');
   if(this.heard.has('escort')&&f.elapsed<7)return this.take('cabs');
  }
  if((f.beat==='guns'||f.beat==='ridge')&&this.leftHill&&f.empty&&f.team){
   if(!this.sent.has('call'))return this.take('call');
   if(this.heard.has('call'))return this.take('lift');
  }
  if(f.beat==='wreck'||f.beat==='evac'||f.beat==='relay'){
   if(f.beat!=='relay'&&f.distance<15){
    if(f.team&&f.empty&&f.seats>=3&&this.heard.has('mayday'))return this.take('sight');
    return;
   }
   if(this.firstCrew&&!this.north&&f.powered&&f.rescued===3&&f.empty){
    if(!this.sent.has('answer'))return this.take('answer');
    if(this.heard.has('answer'))return this.take('hear');
   }
  }
  // Follow the aircraft, including any delayed launch. Leave time for
  // the 3.28 s warning before touchdown at 4.2 s. Never queue it late.
  if(f.beat==='stand'&&f.wave===1&&f.powered&&f.rescued>=6&&
     f.bridgeAge!==undefined&&f.bridgeAge>=.30&&f.bridgeAge<=.65){
   return this.take('defense');
  }
  // At 3.65 m/s the leader has 4–6 s left after the ambush. A stopped
  // convoy, an unresolved ambush or a late recovery cannot open this call.
  if(f.beat==='exit'&&f.moving&&f.powered&&f.remaining<=21&&f.remaining>=15){
   return this.take('trucks');
  }
 }
 finale(t:number){
  if(t>=2.72&&t<3.25&&this.heard.has('trucks'))return this.take('through');
  if(t>=5.02&&t<5.55)return this.take('wave');
 }
}
