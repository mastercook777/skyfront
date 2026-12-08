export const vanguardMelee={range:3.8,hitRange:4.25,windup:.23,duration:.72,damage:34} as const;
export type MeleeProfile={range:number;hitRange:number;windup:number;duration:number;damage:number};
export type MeleeTarget={position:()=>{x:number;z:number};alive:()=>boolean;hit:(damage:number)=>void};
export class Melee{
 private target:MeleeTarget|null=null;private age=0;private struck=false;angle=0;
 constructor(readonly profile:MeleeProfile=vanguardMelee){}
 get active(){return this.target!==null;}
 get progress(){return this.active?Math.min(1,this.age/this.profile.duration):-1;}
 reset(){this.target=null;this.age=0;this.struck=false;}
 update(dt:number,enabled:boolean,x:number,z:number,candidate:MeleeTarget|null,ready:boolean,onSwing:(angle:number,hit:boolean)=>void){
  if(!enabled){this.reset();return false;}
  if(!this.target){
   if(!ready||!candidate?.alive())return false;
   const p=candidate.position();if(Math.hypot(p.x-x,p.z-z)>this.profile.range)return false;
   this.target=candidate;this.age=0;this.struck=false;this.angle=Math.atan2(p.x-x,p.z-z);return true;
  }
  this.age+=dt;const target=this.target;
  if(!this.struck){
   const p=target.position();this.angle=Math.atan2(p.x-x,p.z-z);
   if(this.age>=this.profile.windup){this.struck=true;const hit=target.alive()&&Math.hypot(p.x-x,p.z-z)<=this.profile.hitRange;onSwing(this.angle,hit);if(hit)target.hit(this.profile.damage);}
  }
  if(this.age>=this.profile.duration)this.reset();
  return true;
 }
}
