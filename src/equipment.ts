import type {WeaponId} from './weapons';
export type HeldWeapon='rifle'|'saber';
export const SWAP_SECONDS=.36;
// Shared combat/presentation state. No target means keep last weapon, not stow it.
export class Equipment{
 constructor(public rangedWeapon:WeaponId='heavyAutocannon'){}
 held:HeldWeapon='rifle';next:HeldWeapon|null=null;age=0;
 get progress(){return this.next?Math.min(1,this.age/SWAP_SECONDS):1;}
 get label(){return this.next?'SWAP → '+this.next.toUpperCase():this.held.toUpperCase();}
 ready(w:HeldWeapon){return !this.next&&this.held===w;}
 reset(){this.held='rifle';this.next=null;this.age=0;}
 update(dt:number,enabled:boolean,wanted:HeldWeapon|null,locked=false){
  if(!enabled){this.reset();return;}
  if(this.next){this.age+=dt;if(this.age>=SWAP_SECONDS){this.held=this.next;this.next=null;this.age=0;}return;}
  if(!locked&&wanted&&wanted!==this.held){this.next=wanted;this.age=0;}
 }
}
export function weaponMountWeights(e:Equipment){
 const smooth=(n:number)=>{const t=Math.max(0,Math.min(1,n));return t*t*(3-2*t);};
 const p=e.progress;
 if(e.next==='saber')return {rifleHand:1-smooth(p*2),saberHand:smooth(p*2-1),lit:smooth(p*2-1)>.85};
 if(e.next==='rifle')return {rifleHand:smooth(p*2-1),saberHand:1-smooth(p*2),lit:false};
 return {rifleHand:e.held==='rifle'?1:0,saberHand:e.held==='saber'?1:0,lit:e.held==='saber'};
}
