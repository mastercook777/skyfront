import {describe,it,expect} from 'vitest';
import {boardAt} from './departure-board';
import {departureAt} from './departure-time';

describe.each([false,true])('cut-in board flight=%s',flight=>{
 const {release}=departureAt(0,flight);
 const at=(delta:number)=>boardAt(release+delta,release);
 it('finds every cut from the audio clock even when seeking backward',()=>{
  expect(at(-.6).shot).toBe('grip');
  expect(at(-4.071).shot).toBe('clear');
  expect(at(-4.07).shot).toBe('rose');
  expect(at(-2.88).shot).toBe('clear');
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
it('leaves the complete mid-fold silhouette uncovered',()=>{
 for(let t=6.22;t<7.25;t+=1/120)expect(boardAt(t,9.1).shot).toBe('clear');
});
