import {describe,it,expect} from 'vitest';import {mouthDefaults,validPreset,speakingCel,paintedSpeakingCel,aperture} from './dialogue-motion';
describe('dialogue preview',()=>{it('keeps presets bounded and states repeatable',()=>{for(const p of Object.values(mouthDefaults))expect(validPreset(p)).toEqual(p);expect(validPreset({...mouthDefaults.pilot,x:2})).toBeNull();expect(aperture(0)).toBe(0);expect(aperture(1)).toBeLessThan(aperture(2));const frames=Array.from({length:80},(_,i)=>speakingCel(i/8,8));expect(new Set(frames)).toEqual(new Set([0,1,2]));expect(frames).toEqual(Array.from({length:80},(_,i)=>speakingCel(i/8,8)));});});

 it('D02 offers all four independent states with silent holds',()=>{const frames=Array.from({length:88},(_,i)=>paintedSpeakingCel(i/8,8));expect(new Set(frames)).toEqual(new Set([0,1,2,3]));expect(frames[0]).toBe(0);expect(frames).toEqual(Array.from({length:88},(_,i)=>paintedSpeakingCel(i/8,8)));});

import {paintedCelAlpha,paintedCelWidth,paintedCelHeight} from './dialogue-painted-cels';
it('D04 includes the full lower lip and shadow while protecting the lower-right edge',()=>{
 expect([paintedCelWidth,paintedCelHeight]).toEqual([92,82]);
 for(const y of [25,45,55,65,71])expect(paintedCelAlpha(46,y)).toBe(255);
 expect(paintedCelAlpha(46,81)).toBeLessThan(5);
 expect(paintedCelAlpha(85,65)).toBe(0);
 expect(paintedCelAlpha(0,45)).toBeLessThan(5);
 for(let y=72;y<81;y++)expect(paintedCelAlpha(46,y+1)).toBeLessThanOrEqual(paintedCelAlpha(46,y));
});
