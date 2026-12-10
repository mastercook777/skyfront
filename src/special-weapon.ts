// Chassis-specific behavior behind shared press/hold/release/cancel input ownership.
export interface SpecialWeapon{press():boolean;hold(dt:number):void;release():void;cancel():void}
export class SpecialWeaponInput{
 private owner:string|null=null;
 constructor(private weapon:SpecialWeapon){}
 get held(){return this.owner!==null;}
 press(source:string){if(this.held||!this.weapon.press())return false;this.owner=source;return true;}
 hold(dt:number){if(this.held)this.weapon.hold(dt);}
 release(source:string){if(this.owner!==source)return;this.owner=null;this.weapon.release();}
 cancel(source?:string){if(!this.held||source!==undefined&&this.owner!==source)return;this.owner=null;this.weapon.cancel();}
}
export const LOCK_SECONDS=.2,LOCK_RANGE=18;
export type LockState<T>={locked:readonly T[];acquiring:T|null;progress:number;capacity:number;active:boolean};
type Options<T>={ready:()=>boolean;candidates:()=>T[];capacity:()=>number;fire:(targets:T[])=>void;cue:(kind:'scan'|'lock'|'full')=>void;empty:()=>void};
export class LockOnWeapon<T> implements SpecialWeapon{
 private locked:T[]=[];private acquiring:T|null=null;private elapsed=0;private active=false;private full=false;
 constructor(private options:Options<T>){}
 get state():LockState<T>{return {locked:this.locked,acquiring:this.acquiring,progress:Math.min(1,this.elapsed/LOCK_SECONDS),capacity:this.options.capacity(),active:this.active};}
 press(){if(!this.options.ready())return false;this.cancel();this.active=true;this.options.cue('scan');this.hold(0);return true;}
 hold(dt:number){if(!this.active)return;if(!this.options.ready()){this.cancel();return;}
  const candidates=this.options.candidates(),valid=new Set(candidates),cap=Math.max(0,this.options.capacity());
  this.locked=this.locked.filter(t=>valid.has(t)).slice(0,cap);
  if(this.locked.length<cap)this.full=false;
  if(this.acquiring!==null&&(!valid.has(this.acquiring)||this.locked.includes(this.acquiring))){this.acquiring=null;this.elapsed=0;}
  let left=Math.max(0,dt);
  while(this.locked.length<cap){
   if(this.acquiring===null){this.acquiring=candidates.find(t=>!this.locked.includes(t))??null;this.elapsed=0;}
   if(this.acquiring===null)break;
   const take=Math.min(left,LOCK_SECONDS-this.elapsed);this.elapsed+=take;left-=take;
   if(this.elapsed+1e-9<LOCK_SECONDS)break;
   this.locked.push(this.acquiring);this.acquiring=null;this.elapsed=0;
   if(this.locked.length===cap&&!this.full){this.full=true;this.options.cue('full');}else this.options.cue('lock');
  }
  if(this.locked.length>=cap){this.acquiring=null;this.elapsed=0;}
 }
 release(){if(!this.active)return;const valid=new Set(this.options.candidates()),targets=this.locked.filter(t=>valid.has(t)).slice(0,this.options.capacity()),ready=this.options.ready();this.cancel();if(!ready)return;if(targets.length)this.options.fire(targets);else this.options.empty();}
 cancel(){this.active=false;this.locked=[];this.acquiring=null;this.elapsed=0;this.full=false;}
}
