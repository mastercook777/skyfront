import {useDebrief} from './comms-profile';
import {describe,it,expect} from 'vitest';
import {radioCel,calls,arrivalCall} from './battle-radio';
import {bastionRadio,bastionResults,sharedRoseLine} from './bastion-radio';
import {resultLines} from './result-voice';

describe('P02 result dialogue',()=>{
 it('ships the approved report on live entries while keeping auditions isolated',()=>{
  const live=(path:string)=>useDebrief(new URL(path,'https://example.org/skyfront/'));
  for(const path of ['./','index.html','?comms=0','game.html?prepare=1','game.html?prepare=1&comms=0',
   'game.html?deploy=hub','game-astra.html?model=bastion&battle=1','game.html?resultReview=1','game.html?resultReview=match'])
   expect(live(path),path).toBe(true);
  for(const path of ['game.html','game.html?sim=1&resultReview=1','?voicePool=r12','?comms=1','game.html?prepare=1&battleRadio=c01'])
   expect(live(path),path).toBe(false);
 });
 it('uses the approved order and never announces a timeout on simultaneous destruction',()=>{
  expect(resultLines('victory',false).map(l=>l.take)).toEqual(['op.victory.r5c','pilot.victory']);
  expect(resultLines('defeat',true).map(l=>l.take)).toEqual(['op.defeat.d3','pilot.defeat']);
  expect(resultLines('draw',true).map(l=>l.take)).toEqual(['op.draw.r5d']);
  expect(resultLines('draw',false)).toEqual([]);
 });
 it('holds a closed mouth in the recorded pauses and after every phrase',()=>{
  const lines=(['victory','defeat','draw'] as const).flatMap(r=>resultLines(r,true));
  lines.forEach((line,i)=>{
   expect(line.path).toMatch(/^voice-review\/p02-r7\/radio\/\d+-[\w.]+\.mp3$/);
   expect(line.text.length).toBeGreaterThan(0);
   expect(radioCel(line,0)).toBe(0);
   expect(radioCel(line,[1.25,1.36,.95,1.04,.75][i])).toBe(0);
   expect(radioCel(line,[2.428,2.24,1.971,2.4,1.831][i])).toBe(0);
   expect(line.keys.every(([t,cel],j)=>cel>=0&&cel<=4&&(!j||t>line.keys[j-1][0]))).toBe(true);
  });
 });
});

describe('VF-02 P03 production dialogue',()=>{
 it('uses only the neutral low-HP warning and never names another pilot',()=>{
  const allowed=[...calls,arrivalCall].filter(sharedRoseLine);
  expect(allowed.filter(l=>l.id.startsWith('op.hero.critical')).map(l=>l.take)).toEqual(['op.hero.critical.original.r5l']);
  expect(allowed).toContain(arrivalCall);
  expect(allowed.every(l=>l.role==='operator')).toBe(true);
  expect(calls.some(l=>l.take==='op.hero.critical.alt.r5m')).toBe(true);
 });
 it('keeps Rose and substitutes only the approved pilot replies',()=>{
  expect(resultLines('victory',false,true).map(l=>l.take)).toEqual(['op.victory.r5c','bastion.victory.r7']);
  expect(resultLines('defeat',false,true).map(l=>l.take)).toEqual(['op.defeat.d3','bastion.defeat.r7']);
  expect(resultLines('draw',true,true).map(l=>l.take)).toEqual(['op.draw.r5d']);
  expect(resultLines('draw',false,true)).toEqual([]);
  expect(resultLines('defeat',true)[1].take).toBe('pilot.defeat');
 });
 it('uses the approved battle pool and closes on pauses and at clip end',()=>{
  expect(bastionRadio.map(l=>l.take)).toEqual(['bastion.takedown.a.r9','bastion.takedown.b.r8','bastion.takedown.c1.r7','bastion.shotdown.r5a']);
  for(const line of [...bastionRadio,...bastionResults]){
   expect(line.path).toBe('comms/vf02/'+line.take+'-radio.mp3');
   expect(radioCel(line,3)).toBe(0);
   line.keys.forEach(([tick,id],i)=>{expect(id).toBeGreaterThanOrEqual(0);expect(id).toBeLessThanOrEqual(4);if(i)expect(tick).toBeGreaterThan(line.keys[i-1][0]);});
  }
  for(const line of [bastionRadio[2],...bastionResults])expect(radioCel(line,1.1)).toBe(0);
 });
});
