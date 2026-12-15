import {it,expect} from 'vitest';
import {exposure,framing,count,poseIndex,rest,start} from './exposures';
import {layers} from './locks';
import {RAID_HIT} from '../sortie-raid';
import {RAID_GROUND_START} from '../sortie-timeline';

it('stages eye then grip in one sustained shot and clears the impact',()=>{
 expect(start).toBe(RAID_GROUND_START);
 expect(exposure(23.4)).toEqual({eye:1,grip:0});
 expect(exposure(23.49).grip).toBe(0);
 for(let i=2363;i<=2433;i++)expect(exposure(i/100)).toEqual({eye:1,grip:1});
 expect(exposure(RAID_HIT-.1)).toEqual({eye:0,grip:0});
 expect(framing(RAID_HIT+.06)).toBe(0);
});

it.each([false,true])('registers separate locks with rest, lift and recoil (operator %s)',rose=>{
 const parts=layers(rose);
 expect(parts).toHaveLength(rose?3:4);
 for(const [i,{rect:[x,y,w,h]}] of parts.entries()){
  for(const {rect:[a,b,c,d]} of parts.slice(i+1)){
   expect(x+w<=a||a+c<=x||y+h<=b||b+d<=y).toBe(true);
  }
  expect(poseIndex(0,rose,i)).toBe(rest);
  const poses=Array.from({length:750},(_,k)=>poseIndex(k*.016,rose,i));
  expect(Math.min(...poses)).toBe(0);
  expect(Math.max(...poses)).toBe(count-1);
  expect(new Set(poses).size).toBe(count);
 }
});
