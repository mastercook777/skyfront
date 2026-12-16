export const vanguardMelee={range:3.8,hitRange:4.25,windup:.23,duration:.72,damage:56,cleaveDamage:24,cleaveMax:2,cleaveHalfAngle:Math.PI*65/180} as const;
// Heavy gun-body bash: weak, single target; enter the old 5m retreat zone.
export const bastionMelee={range:5,hitRange:5.1,windup:.34,duration:1.08,damage:22} as const;
export type MeleeProfile={range:number;hitRange:number;windup:number;duration:number;damage:number;cleaveDamage?:number;cleaveMax?:number;cleaveHalfAngle?:number};
export type MeleeTarget={key?:object;position:()=>{x:number;z:number};alive:()=>boolean;hit:(damage:number)=>void};
export class Melee{
 private target:MeleeTarget|null=null;private age=0;private struck=false;angle=0;
 constructor(readonly profile:MeleeProfile=vanguardMelee){}
 get active(){return this.target!==null;}
 get progress(){return this.active?Math.min(1,this.age/this.profile.duration):-1;}
 reset(){this.target=null;this.age=0;this.struck=false;}
 update(dt:number,enabled:boolean,x:number,z:number,candidate:MeleeTarget|null,ready:boolean,onSwing:(angle:number,hit:boolean)=>void,nearby:()=>MeleeTarget[]=()=>[],onImpact:(p:{x:number;z:number},secondary:boolean)=>void=()=>{}){
  if(!enabled){this.reset();return false;}
  if(!this.target){
   if(!ready||!candidate?.alive())return false;
   const p=candidate.position();if(Math.hypot(p.x-x,p.z-z)>this.profile.range)return false;
   this.target=candidate;this.age=0;this.struck=false;this.angle=Math.atan2(p.x-x,p.z-z);return true;
  }
  this.age+=dt;const target=this.target;
  if(!this.struck){
   const p=target.position();this.angle=Math.atan2(p.x-x,p.z-z);
   if(this.age>=this.profile.windup){this.struck=true;const hit=target.alive()&&Math.hypot(p.x-x,p.z-z)<=this.profile.hitRange;onSwing(this.angle,hit);if(hit){
    const victims=nearby().filter(t=>t!==target&&(!target.key||t.key!==target.key)&&t.alive()).map(t=>{const q=t.position(),dx=q.x-x,dz=q.z-z,a=Math.atan2(dx,dz);return {t,d:Math.hypot(dx,dz),delta:Math.abs(Math.atan2(Math.sin(a-this.angle),Math.cos(a-this.angle)))};}).filter(v=>v.d<=this.profile.hitRange&&v.delta<=(this.profile.cleaveHalfAngle??0)).sort((a,b)=>a.d-b.d).slice(0,this.profile.cleaveMax??0);
    onImpact(p,false);target.hit(this.profile.damage);for(const v of victims)if(v.t.alive()){onImpact(v.t.position(),true);v.t.hit(this.profile.cleaveDamage??0);}
   }}
  }
  if(this.age>=this.profile.duration)this.reset();
  return true;
 }
}
