import {describe,it,expect} from 'vitest';
import {formationSlot,groupGoal,groupSpeed,openingDelay,type Role} from './formation';
const member=(id:Role,x:number,z=0,lane=0,speed=id==='tank'?3.4:5)=>({card:{id,speed},root:{position:{x,z}},lane,hp:50,fall:0});
describe('combined arms formation',()=>{
 it('mirrors support depth and keeps infantry within capture radius',()=>{expect(formationSlot('artillery',0,1,-3.8,0,0,false).x).toBeLessThan(-3.8);expect(formationSlot('artillery',0,-1,3.8,0,0,false).x).toBeGreaterThan(3.8);for(let i=0;i<9;i++){const p=formationSlot('infantry',i,1,-3.8,0,0,false);expect(Math.hypot(p.x,p.z)).toBeLessThan(5.7);}});
 it('respects blocked goals and distinct slot offsets',()=>{const a=member('tank',-8),b=member('tank',-9);expect(groupGoal(a,[a,b],1,-4,0,false,()=>true)).not.toEqual(groupGoal(b,[a,b],1,-4,0,false,()=>true));expect(groupGoal(b,[a,b],1,-4,0,false,()=>false)).toEqual({x:-4,z:0});});
 it('paces nearby armor but never waits for distant armor or another lane',()=>{const a=member('infantry',-3),b=member('tank',-7),c=member('tank',-30);expect(groupSpeed(a,[a,b],1)).toBeLessThan(5);expect(groupSpeed(a,[a,c],1)).toBe(5);b.lane=28;expect(groupSpeed(a,[a,b],1)).toBe(5);});
 it('staggers opening shots without changing sustained intervals',()=>{expect(new Set(Array.from({length:5},(_,i)=>openingDelay(i))).size).toBe(5);});
});
