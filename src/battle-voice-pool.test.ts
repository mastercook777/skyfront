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

import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {LAST_STAND_ROSE} from './last-stand-radio';
import {sharedRoseLine} from './bastion-radio';
describe('approved Last Stand Rose recordings',()=>{
 it('binds exactly the two producer-selected A takes, shared across Vanguard and Bastion',()=>{
  expect(LAST_STAND_ROSE.map(({id,take})=>[id,take])).toEqual([
   ['op.rally','op.rally.r8a'],['op.charge','op.charge.r8a']
  ]);
  for(const cue of LAST_STAND_ROSE){
   expect(sharedRoseLine({...cue,role:'operator'})).toBe(true);
   expect(cue.url).toContain('?voice=P02-R8-LAST-STAND');
   const path=cue.url.split('?')[0];
   expect(createHash('sha256').update(readFileSync('public/'+path)).digest('hex')).toBe(cue.sha256);
  }
 });
 it('keeps the formal voice lock in the non-public source archive',()=>{
  expect(createHash('sha256').update(readFileSync('tools/voice-lab/references/p02/op.hq.critical.original.b3.wav')).digest('hex')).toBe('c93d69a8a90c66462c323026cdac6154d69f6837ad52dca25995be228f479202');
 });
});
