import {describe,it,expect} from 'vitest';
import {BATTLE_GO,BATTLE_END,BATTLE_SHOTS,battleShot,battleMusicTime,battleOptics,BATTLE_BEAT,WARNING_BEATS} from './battle-sortie-timeline';
describe('battle sortie preview clock',()=>{
 it('maps each boundary and clamps seeks',()=>{for(const s of BATTLE_SHOTS)expect(battleShot(s.at).shot.id).toBe(s.id);expect(battleShot(-3).shot.id).toBe('menu');expect(battleShot(Infinity).shot.id).toBe('menu');expect(battleShot(BATTLE_END+2).progress).toBeCloseTo(1);});
 it('starts music exactly at clearance and retains one clock',()=>{expect(battleMusicTime(BATTLE_GO-.01)).toBe(0);expect(battleMusicTime(BATTLE_GO)).toBe(0);expect(battleMusicTime(BATTLE_GO+1)).toBeCloseTo(1);});
});

describe('BS02 optical continuity',()=>{
 it('starts on the hub, reveals a dormant tunnel, then powers all red lamps before clearance',()=>{
  expect(battleOptics(0).menu).toBe(1);expect(battleOptics(.72).red).toBe(0);
  expect(battleOptics(1.15).red).toBeGreaterThan(0);expect(battleOptics(3.2).red).toBe(1);
  expect(battleOptics(BATTLE_GO).alarm).toBe(false);
 });
 it('continues launch travel at the overlapping 3D boundary',()=>{
  const f=BATTLE_GO+6*BATTLE_BEAT;
  expect(battleOptics(f-.00001).launch).toBeCloseTo(.9,4);
  expect(battleOptics(f).launch).toBeCloseTo(.9);expect(battleOptics(f).blend).toBe(0);
  expect(battleOptics(f+.3).blend).toBeGreaterThan(0);expect(battleOptics(f+.3).cloud).toBeGreaterThan(0);
  expect(battleOptics(f+.9).blend).toBe(1);
 });
});

describe('BS06 independent camera and lighting',()=>{
 it('lights continuously across warning calls and intervals',()=>{
  expect(battleOptics(.76).red).toBe(0);
  for(let i=0;i<224;i++){const at=.76+i*.01;expect(battleOptics(at+.01).red).toBeGreaterThan(battleOptics(at).red);}
  expect(battleOptics(3.02).red).toBe(1);
  expect(battleOptics(BATTLE_GO-.2).red).toBe(1);
 });
 it('moves the camera continuously even after lamps are fully lit and through clearance',()=>{
  for(let i=0;i<380;i++){const at=.2+i*.01;expect(battleOptics(at+.01).guideCamera).toBeGreaterThan(battleOptics(at).guideCamera);}
  expect(battleOptics(BATTLE_GO+.0001).guideCamera-battleOptics(BATTLE_GO-.0001).guideCamera).toBeLessThan(.001);
  expect(battleOptics(BATTLE_GO+BATTLE_BEAT).guideCamera).toBe(1);
 });
 it('retains approved audio timing and match preview duration',()=>{
  expect(WARNING_BEATS).toEqual([.78,1.65,2.52]);expect(BATTLE_GO).toBe(3.7);expect(BATTLE_END).toBeCloseTo(11.0469388);
 });
});
