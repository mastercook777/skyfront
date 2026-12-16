import {createR43} from '../vanguard-lab/rig';
import {closedHand} from '../vanguard-lab/arms';
import {createActionMotion} from '../vanguard-lab/action';
import {vanguardMelee} from '../melee';
import {RAID_HIT,raidGroundSpeed} from '../sortie-raid';
import {RAID_GROUND_START,clamp,ease} from '../sortie-timeline';
import type {Rig} from '../astra/armor';

export function fieldBeat(t:number){
 const age=t-RAID_HIT;
 const run=clamp((t-RAID_GROUND_START-.50)/(RAID_HIT-RAID_GROUND_START-.50));
 const contact=vanguardMelee.windup/vanguardMelee.duration;
 // Use the gameplay pose at contact, stretching anticipation and recovery
 // around the band's downbeat. Match velocity across the contact frame.
 const p=age<-.34||age>.49?-1:age<-.13?
  (contact-.13)*ease((age+.34)/.21):age<.15?contact+age:
  contact+.15+(1-contact-.15)*ease((age-.15)/.34);
 return {p,phase:Math.PI*2*(.11+3.2*ease(run)/9.6),speed:raidGroundSpeed(t)};
}

export function createField(){
 const motion=createActionMotion('opening');
 return {
  create(){
   const rig=createR43();
   closedHand(rig.hands[0],-1)('empty');
   return rig;
  },
  pose(m:Rig,t:number,form:number){
   const {p,phase,speed}=fieldBeat(t);
   m.equipment.held='saber';
   // A cinematic seek must not inherit brake, stride or breath state from
   // the previous camera sample. The moving trail is baked by Studio.
   m.bladeTrail.samples.length=0;
   // The dolly retimes the full D4 stride to 4.8 units/s. The gameplay
   // driver explicitly supports dt=0 for absolute pose sampling.
   motion.pose(m,phase,speed,form,null,p,4.8,0,false,0,m.equipment,null);
   m.bladeTrail.ribbon.visible=false;
  }
 };
}
