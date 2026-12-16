import {describe,it,expect} from 'vitest';
import {tracks} from './rose-mouth-track';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';

describe('Rose V4 audition',()=>{
  const root='public/voice-review/p02-r7/';
  const playlist=JSON.parse(readFileSync(root+'playlist.json','utf8'));
  it('checks both signals of the 23 selected lines against the pinned digests',()=>{
    expect(new Set(playlist.tracks.map((t)=>t.runtimeId)).size).toBe(23);
    for(const row of playlist.tracks)for(const mode of ['clean','radio']){
      const file=row.files[mode];
      expect(createHash('sha256').update(readFileSync(root+file.path)).digest('hex')).toBe(file.sha256);
    }
  });
  it('keeps the mouth tracks registered to the P02 selection',()=>{
    for(const {file,take,text} of tracks){
      const row=playlist.tracks.find((r)=>r.take===take);
      expect(row.text).toBe(text);
      expect(row.files.radio.path).toBe('radio/'+file);
    }
  });
});
