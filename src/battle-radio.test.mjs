import {describe,it,expect} from 'vitest';
import {useBattleRadio} from './comms-profile';
import {calls,radioCel} from './battle-radio';
import {readFileSync} from 'node:fs';

describe('battle radio C02',()=>{
  it('ships C02 on formal entry and direct match, preserving opt-out and comparison labs',()=>{
    const active=route=>useBattleRadio(new URL(route,'https://example.org/skyfront/'));
    for(const route of ['./','index.html','game.html?prepare=1','game.html?prepare=1&comms=1&voicePool=r12&battleRadio=c02'])
      expect(active(route)).toBe(true);
    for(const route of ['game.html','game.html?prepare=1&comms=0','?comms=0','?comms=1','?voicePool=r4','?voicePool=r8','?voicePool=r12'])
      expect(active(route)).toBe(false);
  });
  it('maps only the 15 match calls to approved takes, with no event or role changes',()=>{
    const pool=JSON.parse(readFileSync('public/voice-lab/rehearsal-r12/report.json','utf8')).filter(t=>t.phase==='battle');
    expect(calls.map(c=>c.id).sort()).toEqual(pool.map(c=>c.id).sort());
    for(const {id,role} of pool){
      const line=calls.find(c=>c.id===id);
      expect(line.role).toBe(role);
      expect(line.url).toMatch(/^voice-review\/p02-r7\/radio\//);
      expect(line.keys[0]).toEqual([0,0]);
      expect(line.keys.at(-1)[1]).toBe(0);
      expect(radioCel(line,100)).toBe(0);
      for(const [i,[tick,cel]] of line.keys.entries()){
        expect(tick).toBeGreaterThan(i?line.keys[i-1][0]:-1);
        expect([0,1,2,3,4]).toContain(cel);
        expect(radioCel(line,tick*.04)).toBe(cel);
      }
    }
  });
  it('holds room tone, respects the HQ pause and seeks back to the right drawing',()=>{
    const hq=calls.find(c=>c.id==='op.hq.critical.original');
    expect(radioCel(hq,1.52)).toBe(4);
    expect(radioCel(hq,1.51)).toBe(0);
    expect(radioCel(hq,.92)).toBe(0);
    expect(radioCel(calls.find(c=>c.id==='pilot.takedown.a'),.60)).toBe(0);
  });
  it('reserves the new performances for urgent calls and two confident takedowns',()=>{
    const ids=(role,mood)=>calls.filter(c=>c.role===role&&c.mood===mood).map(c=>c.id).sort();
    expect(ids('operator','danger')).toEqual(['op.hero.critical.alt','op.hero.critical.original','op.hq.critical.alt','op.hq.critical.original']);
    expect(ids('pilot','win')).toEqual(['pilot.takedown.a','pilot.takedown.c1']);
    expect(ids('pilot','focus')).toEqual(['pilot.takedown.b']);
  });
  it('gives each speaker all three expressions',()=>{
    for(const role of ['pilot','operator'])
      expect(new Set(calls.filter(c=>c.role===role).map(c=>c.mood))).toEqual(new Set(['focus','danger','win']));
  });
});
