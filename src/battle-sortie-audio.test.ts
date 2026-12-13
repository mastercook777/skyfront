import {describe,it,expect} from 'vitest';import {warningDurationValid,WARNING_VARIANTS,APPROVED_WARNING} from './battle-sortie-audio';import {BATTLE_GO,BATTLE_END} from './battle-sortie-timeline';
describe('BS05 recorded warning candidates',()=>{it('requires matching complete pre-roll buffers',()=>{expect(WARNING_VARIANTS).toEqual(['a','b']);expect(warningDurationValid(3.7)).toBe(true);expect(warningDurationValid(2.951)).toBe(false);expect(warningDurationValid(15)).toBe(false);expect(BATTLE_GO).toBe(3.7);expect(BATTLE_END-BATTLE_GO).toBeCloseTo(18*60/147);});});

 it('keeps the producer-approved B as default',()=>{expect(APPROVED_WARNING).toBe('b');expect(WARNING_VARIANTS).toContain('a');});
