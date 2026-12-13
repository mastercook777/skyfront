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

describe('BS05 three synchronized power banks',()=>{
 it('advances one third of the red sequence per shared warning cue',()=>{
  expect(battleOptics(WARNING_BEATS[0]-.001).red).toBe(0);
  WARNING_BEATS.forEach((at,i)=>{expect(battleOptics(at+.4).red).toBeCloseTo((i+1)/3);});
  expect(battleOptics(BATTLE_GO-.2).red).toBe(1);
 });
});
