import {describe,it,expect} from 'vitest';
import {battleVoicePool,BattleVoicePicker} from './battle-voice-pool';
const variants=['a','b','c'].map(id=>({id:'kill.'+id,eventId:'kill',phase:'battle'}));
describe('battle voice pools',()=>{
 it('selects only event variants and preserves legacy ids',()=>{
  expect(battleVoicePool([...variants,{id:'hq',phase:'battle'},{id:'kill',phase:'result'}],'kill')).toEqual(variants);
  expect(battleVoicePool([{id:'hq',phase:'battle'}],'hq')).toEqual([{id:'hq',phase:'battle'}]);
 });
 it('randomizes without immediate same-event repetition',()=>{
  const p=new BattleVoicePicker(()=>0);
  expect(p.pick('kill',variants)?.id).toBe('kill.a');p.played('kill','kill.a');
  expect(p.pick('kill',variants)?.id).toBe('kill.b');p.played('kill','kill.b');
  expect(p.pick('kill',variants)?.id).toBe('kill.a');
  expect(p.pick('other',variants)?.id).toBe('kill.a');
  p.reset();expect(p.pick('kill',variants)?.id).toBe('kill.a');
 });
 it('covers the last random choice and handles single or missing clips',()=>{
  const p=new BattleVoicePicker(()=>.999);
  expect(p.pick('kill',variants)?.id).toBe('kill.c');p.played('kill','kill.c');
  expect(p.pick('kill',variants)?.id).toBe('kill.b');
  expect(p.pick('kill',[variants[2]])?.id).toBe('kill.c');expect(p.pick('none',[])).toBeUndefined();
 });
});

import {productionCommsProfile} from './comms-profile';
describe('production comms profile',()=>{const profile=(path:string)=>productionCommsProfile(new URL(path,'https://mastercook777.github.io'));
 it('defaults the formal root and direct match to the R12 event catalog',()=>{expect(profile('/skyfront/')).toEqual({enabled:true,pool:'r12'});expect(profile('/skyfront/index.html')).toEqual({enabled:true,pool:'r12'});expect(profile('/skyfront/game.html?prepare=1')).toEqual({enabled:true,pool:'r12'});expect(profile('/skyfront/game.html')).toEqual({enabled:false,pool:'r4'});});
 it('preserves explicit lab comparisons and opt-out',()=>{expect(profile('/skyfront/?comms=1')).toEqual({enabled:true,pool:'r4'});expect(profile('/skyfront/?comms=1&voicePool=r8')).toEqual({enabled:true,pool:'r8'});expect(profile('/skyfront/?comms=1&voicePool=r12')).toEqual({enabled:true,pool:'r12'});expect(profile('/skyfront/?comms=0')).toEqual({enabled:false,pool:'r12'});});
});
