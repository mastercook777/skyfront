import {describe,it,expect} from 'vitest';
import {tracks,voiceCel} from './rose-mouth-track';

describe('Rose V4 audition',()=>{
  it('keeps each exposure within its P02 clip',()=>{
    for(const [i,{keys,seconds}] of tracks.entries()){
      expect(voiceCel(i,0)).toBe(0);
      expect(voiceCel(i,seconds-.01)).toBe(0);
      let previous=-1;
      for(const [tick,cel] of keys){
        expect(tick).toBeGreaterThan(previous);
        expect(tick*.04).toBeLessThan(seconds);
        expect(voiceCel(i,tick*.04)).toBe(cel);
        previous=tick;
      }
    }
  });
  it('rests between clauses and can seek backwards',()=>{
    expect(voiceCel(0,1.04)).toBe(4);
    expect(voiceCel(0,.88)).toBe(0);
    expect(voiceCel(1,1.40)).toBe(0);
    expect(voiceCel(2,1.20)).toBe(0);
  });
});
