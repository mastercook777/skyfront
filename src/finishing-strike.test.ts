import {it,expect} from 'vitest';
import {finishingStrike,type FinishInput} from './finishing-strike';
const base:FinishInput={enemyHp:344,enemyMaxHp:800,homeHp:713,incomingHomeDps:0,defenseDps:5/1.2,forces:Array.from({length:3},()=>({hp:65,dps:13/1.8,travel:0})),active:false,exposed:true};
it('commits feasible finishing fire, not a full HQ or exposed solo raid',()=>{expect(finishingStrike(base).commit).toBe(true);expect(finishingStrike({...base,enemyHp:800}).commit).toBe(false);expect(finishingStrike({...base,exposed:false}).commit).toBe(false);expect(finishingStrike({...base,forces:base.forces.slice(0,1)}).commit).toBe(false);});
it('rejects strong local AA, wounded groups, or a losing HQ race',()=>{expect(finishingStrike({...base,defenseDps:24}).reason).toBe('risk');expect(finishingStrike({...base,forces:base.forces.map(f=>({...f,hp:10}))}).reason).toBe('risk');expect(finishingStrike({...base,homeHp:30,incomingHomeDps:10}).reason).toBe('defend');});
it('retains a viable strike after attrition instead of reverting to distant support',()=>{expect(finishingStrike({...base,enemyHp:100,active:true,forces:[{hp:65,dps:13/1.8,travel:0}]}).commit).toBe(true);});
