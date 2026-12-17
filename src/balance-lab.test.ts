import {describe,it,expect} from 'vitest';
import {baseScenario,runBalance,normalizeScenario,baselineMatrix} from './balance-lab';
describe('Balance Lab shares production combat',()=>{
 it('reproduces deterministic baseline duel, no side ordering bias for identical frames',()=>{
  const s=baseScenario(),r=runBalance(s);
  expect(r.winner).toBe('left');expect(r.leftStart).toBe(175);expect(r.rightStart).toBe(150);expect(r.seconds).toBeCloseTo(3.6833);expect(r.leftHP).toBe(25);expect(r.rightHP).toBe(0);
  expect(runBalance(s)).toEqual(r);
  const same=runBalance({...s,left:{...s.right}});expect(same.winner).toBe('draw');
 });
 it('preserves Vanguard close-range advantage and the V1 ordinary tank TTK',()=>{
  const s=baseScenario(),close=runBalance({...s,distance:3});
  expect(close.winner).toBe('right');expect(close.rightHP).toBeCloseTo(84);
  expect(runBalance({...s,target:'tank',seconds:12}).seconds).toBeCloseTo(1.9333);
  expect(runBalance({...s,target:'heavyTank',seconds:12}).seconds).toBeCloseTo(3.1333);
 });
 it('measures actual Full Salvo flight and impact; a stationary hero survives',()=>{
  const s=baseScenario(),r=runBalance({...s,seconds:4,left:{...s.left,mode:'special'},right:{...s.right,mode:'idle'}});
  expect(r.leftCasts).toBe(1);expect(r.rightHP).toBeCloseTo(85.36);expect(r.leftHP).toBe(175);
 });
 it('ordinary ground fire cannot hit helicopter, missile skill can; stationary armor and infantry use actual cards',()=>{
  const s=baseScenario(),air=runBalance({...s,target:'helicopter',seconds:4});expect(air.rightHP).toBe(65);
  const salvo=(target:'helicopter'|'infantry'|'tank')=>runBalance({...s,target,count:6,seconds:4,left:{...s.left,mode:'special'}});
  expect(salvo('helicopter').rightHP).toBeLessThan(390);
  expect(salvo('infantry').targets.every(t=>t.hp===0)).toBe(true);
  expect(salvo('tank').targets.length).toBe(6);
 });
 it('uses armor, twin and missile upgrades, rejects invalid Bastion upgrades and caps the build',()=>{
  const s=baseScenario(),r=runBalance({...s,right:{...s.right,upgrades:['armor','twin']}});
  expect(r.rightStart).toBe(175);expect(r.winner).toBe('right');
  expect(normalizeScenario({...s,left:{...s.left,upgrades:['twin','armor','missiles']}}).left.upgrades).toEqual(['armor']);
  const missile=(upgrades:typeof s.right.upgrades)=>runBalance({...s,left:{...s.right,mode:'special',upgrades},right:{...s.left,mode:'idle'},seconds:4});
  expect(missile(['missiles']).rightHP).toBeLessThan(missile([]).rightHP);
 });
 it('produces all eight unit baselines',()=>{const m=baselineMatrix();expect(m.length).toBe(8);expect(m.every(row=>row.baSkill.points.length>1)).toBe(true);console.log('BALANCE_MATRIX',JSON.stringify(m.map(x=>({id:x.card.id,hp:x.card.hp,vgTTK:x.vg.winner==='left'?x.vg.seconds:null,baTTK:x.ba.winner==='left'?x.ba.seconds:null,vgKills:x.vgSkill.targets.filter(t=>t.hp===0).length,baKills:x.baSkill.targets.filter(t=>t.hp===0).length,baHP:x.baSkill.rightHP}))));});
});

it('Bastion upgrades affect real common combat but not a single Full Salvo damage event',()=>{
 const s=baseScenario(),test=(upgrades:typeof s.left.upgrades,mode:typeof s.left.mode,seconds:number)=>runBalance({...s,left:{...s.left,upgrades,mode},right:{...s.right,mode:'idle'},seconds});
 expect(test(['gatlingBoost'],'normal',3).rightHP).toBeLessThan(test([],'normal',3).rightHP);
 expect(test(['gatlingSpinup'],'normal',3).rightHP).toBeLessThan(test([],'normal',3).rightHP);
 expect(test(['gatlingBoost','gatlingSpinup'],'special',4).rightHP).toBeCloseTo(test([],'special',4).rightHP);
 expect(normalizeScenario({...s,right:{...s.right,upgrades:['salvoReload','gatlingBoost','armor']}}).right.upgrades).toEqual(['armor']);
});
