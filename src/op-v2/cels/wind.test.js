import {it,expect} from 'vitest';
import {windFor} from './motion.js';

it('gives both actors three distinct strong gusts per loop, including the visible reveal',()=>{
 for(const rose of [false,true]){
  const wind=windFor(true,rose);
  let rises=0;
  for(let n=0;n<360;n++){
   const t=n/30;
   if(wind(t)>.8&&wind(t-1/30)<=.8)rises++;
   for(const channel of [1,2,3])expect(wind(t,channel)).toBeCloseTo(wind(t+12,channel),9);
  }
  expect(rises).toBe(3);
  expect(wind(2.12)).toBeGreaterThan(.85);
  expect(wind(4.15)).toBeLessThan(.35);
 }
 expect(windFor(true,true)(2.105)).toBeCloseTo(windFor(true,false)(2),8);
 expect(windFor(false,false)(1.72)).toBeCloseTo(.96);
});
