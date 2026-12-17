import {beforeEach,describe,expect,it,vi} from 'vitest';
import {DepartureLink} from './departure-link';

const state=vi.hoisted(()=>({now:0,starts:[] as number[],stops:0}));
vi.mock('./runtime-audio',()=>({
 audioContext:()=>({
  get currentTime(){return state.now;},state:'running',destination:{},
  createGain:()=>({connect(){},disconnect(){},gain:{cancelScheduledValues(){},setValueAtTime(){},setTargetAtTime(){}}}),
  createBufferSource:()=>({connect(){},disconnect(){},start(at:number){state.starts.push(at);},stop(){state.stops++;}})
 })
}));
const song={duration:178.774,sampleRate:10,getChannelData:()=>Float32Array.of(0,1)} as unknown as AudioBuffer;
async function ready(release:number){
 const flight=new DepartureLink(release,Promise.resolve(song),false);
 await Promise.resolve();return flight;
}
beforeEach(()=>{state.now=0;state.starts=[];state.stops=0;});

describe.each([6.7,9.1])('flight-deck music, release %s',release=>{
 it('starts only once and keeps the loop across arrival and late skip',async()=>{
  const link=await ready(release);
  state.now=release-.55;link.cue();
  expect(state.starts[0]).toBeCloseTo(release-.1);
  state.now=release+1;link.skip();link.cue();link.mix(.27);
  expect(state.starts).toHaveLength(1);expect(state.stops).toBe(0);
  link.dispose();expect(state.stops).toBe(1);
 });
 it('skips early without waiting for clearance, even before decode',async()=>{
  const link=new DepartureLink(release,Promise.resolve(song),false);
  state.now=1;link.skip();await Promise.resolve();link.skip();
  expect(state.starts).toEqual([1]);link.dispose();
 });
 it('cancels a still silent scheduled start if skipped inside the preroll',async()=>{
  const link=await ready(release);
  state.now=release-.65;link.cue();state.now+=.1;link.skip();
  expect(state.stops).toBe(1);expect(state.starts[1]).toBe(state.now);
  link.dispose();
 });
 it('does not resurrect a disposed source on a late decode',async()=>{
  const link=new DepartureLink(release,Promise.resolve(song),false);
  link.skip();link.dispose();await Promise.resolve();expect(state.starts).toHaveLength(0);
 });
});

it('carries the actual VF-02 selection through normal and skipped departures',()=>{
 const link=new DepartureLink(9.1,undefined,false,'bastion');
 expect(link.frame).toBe('bastion');
 link.skip();
 expect(link.frame).toBe('bastion');
 expect(link.skipped).toBe(true);
 link.dispose();
 expect(new DepartureLink(6.7,undefined,false).frame).toBe('vanguard');
});
