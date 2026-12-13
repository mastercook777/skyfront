import {describe,it,expect} from 'vitest';
import {BATTLE_GO,BATTLE_END,BATTLE_SHOTS,battleShot,battleMusicTime} from './battle-sortie-timeline';
describe('battle sortie preview clock',()=>{
 it('maps each boundary and clamps seeks',()=>{for(const s of BATTLE_SHOTS)expect(battleShot(s.at).shot.id).toBe(s.id);expect(battleShot(-3).shot.id).toBe('standby');expect(battleShot(Infinity).shot.id).toBe('standby');expect(battleShot(BATTLE_END+2).progress).toBeCloseTo(1);});
 it('starts music exactly at clearance and retains one clock',()=>{expect(battleMusicTime(BATTLE_GO-.01)).toBe(0);expect(battleMusicTime(BATTLE_GO)).toBe(0);expect(battleMusicTime(BATTLE_GO+1)).toBeCloseTo(1);});
});
