import {describe,it,expect} from 'vitest';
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
