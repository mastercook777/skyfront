import {describe,it,expect} from 'vitest';
import {tracks,voiceCel} from './rose-mouth-track';
import {clips} from './voice-rose-data';

describe('Rose V4 audition',()=>{
  it('keeps all three review lines registered to their own R12 audio',()=>{
    for(const [i,{clip,keys}] of tracks.entries()){
      expect(voiceCel(i,0)).toBe(0);
      expect(voiceCel(i,clips[clip].R12.seconds-.01)).toBe(0);
      let previous=-1;
      for(const [tick,cel] of keys){
        expect(tick).toBeGreaterThan(previous);
        expect(tick*.04).toBeLessThan(clips[clip].R12.seconds);
        expect(voiceCel(i,tick*.04)).toBe(cel);
        previous=tick;
      }
    }
  });
  it('rests between clauses and can seek backwards',()=>{
    expect(voiceCel(0,1.13)).toBe(4);
    expect(voiceCel(0,.88)).toBe(0);
    expect(voiceCel(1,1.55)).toBe(0);
    expect(voiceCel(2,1.20)).toBe(0);
  });
});
