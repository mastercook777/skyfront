import {describe,expect,it} from 'vitest';
import {clips,draftCommit,hashes} from './voice-rose-data';
import {commsProfile} from './comms-profile';

describe('Rose B listening room',()=>{
  it('keeps the selected reads within all five original time windows',()=>{
    expect(clips).toHaveLength(5);
    expect(new Set(clips.map(c=>c.text)).size).toBe(5);
    for(const [i,c] of clips.entries()){
      expect(c.Mix.seconds).toBeGreaterThan(0);
      expect(c.Mix.seconds).toBeLessThanOrEqual([2.5,3.4,3,3,3][i]);
      expect(c.Mix.fits).toBe(true);
      expect(c.Mix.radio).not.toMatch(/\.b2-/);
    }
  });
  it('pins draft audio and retains the R12 event catalog',()=>{
    expect(draftCommit).toMatch(/^[\da-f]{40}$/);
    for(const clip of clips){
      for(const voice of ['Mix','B1','B2','R12'] as const){
        const {clean,radio}=clip[voice];
        expect(clean.replace('-clean.mp3','-radio.mp3')).toBe(radio);
        for(const file of [clean,radio]){
          expect(hashes[file]).toMatch(/^[a-f0-9]{64}$/);
          if(voice==='R12')expect(file).toMatch(/^(p01-r4|rehearsal-r12)\//);
          else expect(file).toMatch(/^p02-r[12]\/[a-z0-9.-]+\.mp3$/);
        }
      }
    }
    expect(commsProfile(new URL('https://example.org/skyfront/'),true).pool).toBe('r12');
  });
});
