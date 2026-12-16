import {expect,it} from 'vitest';
import {RAID_HIT} from '../sortie-raid';
import {vanguardMelee} from '../melee';
import {createField,fieldBeat} from './field';

it('aligns the R4.3 action and D4 run to the fixed raid cut',()=>{
 expect(fieldBeat(RAID_HIT).p).toBeCloseTo(vanguardMelee.windup/vanguardMelee.duration,10);
 expect(fieldBeat(24.19).speed).toBeCloseTo(4.8);
 expect(fieldBeat(24.30).phase).toBeLessThan(fieldBeat(24.47).phase);
 expect(fieldBeat(RAID_HIT-.05).p).toBeLessThan(fieldBeat(RAID_HIT+.05).p);
});
it('returns to the same R4.3 pose on a backwards seek with no second trail',()=>{
 const field=createField(),m=field.create();
 expect(m.root.userData.vanguardModel).toBe('vf01-r43');
 function read(t:number,form=1){
  m.equipment.reset();
  field.pose(m,t,form);
  m.root.updateMatrixWorld(true);
  expect(m.bladeTrail.ribbon.visible).toBe(false);
  return [m.head,m.body,m.blade,...m.hands,...m.feet].flatMap(p=>p.matrixWorld.toArray());
 }
 const first=read(RAID_HIT);
 expect(read(24.25)).not.toEqual(first);
 read(25.7,.37);read(23.4,.12);read(24.83);
 const last=read(RAID_HIT);
 expect(Math.max(...last.map((v,i)=>Math.abs(v-first[i])))).toBeLessThan(1e-6);
});
