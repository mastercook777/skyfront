import {bastionReview,bastionCall,veteranBeat} from './bastion-departure';
import {describe,it,expect} from 'vitest';
import {boardAt,roseReviewEnd} from './departure-board';
import {radioAct} from './departure-radio';
import {departureCues} from './departure-sound';
import {departureAt} from './departure-time';

describe.each([false,true])('cut-in board flight=%s',flight=>{
 const {release}=departureAt(0,flight);
 const at=(delta:number)=>boardAt(release+delta,release);
 it('finds every cut from the audio clock even when seeking backward',()=>{
  expect(at(-.6).shot).toBe('grip');
  expect(at(-4.181).shot).toBe('clear');
  expect(at(-4.07).shot).toBe('rose');
  expect(at(-2.88).shot).toBe('rose');
  expect(at(-1.85).shot).toBe('ash');
  expect(at(-1.6).lifted).toBe(false);
  expect(at(-1.37).lifted).toBe(true);
  expect(at(-.601).shot).toBe('ash');
 });
 it('holds the hand until the throw and clears the bore',()=>{
  expect(at(-.21).thrust).toBe(0);
  expect(at(-.001).green).toBe(false);
  expect(at(0)).toMatchObject({green:true,thrust:1,reveal:1});
  expect(at(.06).shot).toBe('clear');
  expect(at(.4).shot).toBe('clear');
 });
});
describe.each([false,true])('Rose clearance flight=%s',flight=>{
 const {release,finish}=departureAt(0,flight);
 const [call]=departureCues(release,finish,0);
 const frame=(age:number)=>boardAt(call.at+age,release);
 it('stays visible through the radio tail, including the solo replay',()=>{
  for(let i=0;i<call.duration;i+=1/120)expect(frame(i).shot).toBe('rose');
  expect(frame(call.duration).reveal).toBe(1);
  expect(release+roseReviewEnd).toBeGreaterThan(call.at+call.duration);
  expect(frame(2.22).shot).toBe('ash');
 });
 it('keeps the call sign pause, second phrase and closed finish on seek',()=>{
  expect(frame(2.10).clearance?.cel).toBe(0);
  expect(frame(1.76).clearance?.cel).toBe(3);
  expect(frame(1.61).clearance?.cel).toBe(4);
  expect(frame(1.33).clearance?.cel).toBe(2);
  expect(frame(.85).clearance?.cel).toBe(0);
  expect(frame(.18).clearance?.cel).toBe(3);
 });
 it('fixes the matte outside the central fold throughout the line',()=>{
  const scale=frame(1.0).clearance!.scale;
  expect(scale).toBeLessThanOrEqual(.78);
  expect(1-scale*(1-.618)).toBeGreaterThan(.70);
  for(let i=0;i<call.duration;i+=1/60)expect(frame(i).clearance!.scale).toBe(scale);
 });
 it('closes the lids only between phrases and opens before the push in',()=>{
  const pose=(t:number)=>radioAct(frame(t).clearance!.age);
  for(let t=0;t<call.duration;t+=1/120){
   if(pose(t).lid)expect(frame(t).clearance!.cel).toBe(0);
  }
  expect(pose(.96).lid).toBe(0);
  expect(pose(.96).focus).toBeLessThan(.5);
  expect(pose(.75).lid).toBe(2);
  expect(pose(.68).lid).toBe(1);
  expect(pose(.82).lid).toBe(1);
  expect(pose(.56).lid).toBe(0);
  expect(pose(1.35).focus).toBe(1);
});
 it('holds the framing through launch while the mouth finishes the line',()=>{
  const settled=radioAct(1.23);
  for(let tick=123;tick<=215;tick++){
   const portrait=frame(tick/100);
   expect(portrait.reveal).toBe(1);
   expect(radioAct(portrait.clearance!.age)).toEqual(settled);
  }
  expect(frame(1.77).clearance!.cel).toBe(3);
  expect(frame(2.12).clearance!.cel).toBe(0);
 });
});

describe('VF-02 departure review',()=>{
 it('selects VF-02 only on the standalone three-shot board',()=>{
  const url=new URL('https://test/hangar.html?departure=1&board=1&pilot=bastion');
  expect(bastionReview(url,false)).toBe(true);
  expect(bastionReview(url,true)).toBe(false);
  for(const key of ['departure','board','pilot']){
   const copy=new URL(url);copy.searchParams.delete(key);
   expect(bastionReview(copy,false)).toBe(false);
  }
  url.searchParams.set('fold','W2');
  expect(bastionReview(url,false)).toBe(false);
 });
 it('rests on the actual call sign pause and after the last syllable',()=>{
  expect([-.1,.13,.60,.76,.85,1.49,1.85,2.13].map(bastionCall)).toEqual([0,3,0,0,4,3,0,0]);
 });
 it('raises the gaze before the head, then preloads and throws at launch',()=>{
  expect(veteranBeat(-1.6).sight).toBe(0);
  expect(veteranBeat(-1.27).sight).toBeGreaterThan(veteranBeat(-1.27).chin);
  expect(veteranBeat(-.88)).toMatchObject({sight:1,chin:1,load:0});
  expect(veteranBeat(-.35)).toMatchObject({load:1,throw:0});
  expect(veteranBeat(0).throw).toBe(1);
 });
});
