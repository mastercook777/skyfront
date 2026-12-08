import {describe,it,expect} from 'vitest';
import {createMech,poseMech} from './mech';
describe('ground propulsion visibility',()=>{
 it('keeps backpack and calf exhaust off during all normal locomotion and combat poses for both teams',()=>{
  for(const enemy of [false,true]){
   const m=createMech(enemy);
   for(const speed of [0,2,5,8,16])for(const form of [0,.5,1])for(const [aim,melee] of [[null,-1],[.4,-1],[.4,.35]] as [number|null,number][]){
    // Verify pose clears stale visible exhaust too.
    for(const jet of [...m.runJets,...m.legJets])jet.visible=true;
    poseMech(m,1.2,speed,form,aim,melee,8,.24,false);
    expect([...m.runJets,...m.legJets].every(j=>!j.visible)).toBe(true);
   }
  }
 });
});
