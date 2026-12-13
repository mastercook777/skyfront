import {describe,it,expect} from 'vitest';import {mouthDefaults,validPreset,speakingCel,paintedSpeakingCel,aperture} from './dialogue-motion';
describe('dialogue preview',()=>{it('keeps presets bounded and states repeatable',()=>{for(const p of Object.values(mouthDefaults))expect(validPreset(p)).toEqual(p);expect(validPreset({...mouthDefaults.pilot,x:2})).toBeNull();expect(aperture(0)).toBe(0);expect(aperture(1)).toBeLessThan(aperture(2));const frames=Array.from({length:80},(_,i)=>speakingCel(i/8,8));expect(new Set(frames)).toEqual(new Set([0,1,2]));expect(frames).toEqual(Array.from({length:80},(_,i)=>speakingCel(i/8,8)));});});

 it('D02 offers all four independent states with silent holds',()=>{const frames=Array.from({length:88},(_,i)=>paintedSpeakingCel(i/8,8));expect(new Set(frames)).toEqual(new Set([0,1,2,3]));expect(frames[0]).toBe(0);expect(frames).toEqual(Array.from({length:88},(_,i)=>paintedSpeakingCel(i/8,8)));});

import {paintedCelAlpha} from './dialogue-painted-cels';
 it('D03 preserves lower painted lip and feathers only extended skin',()=>{for(const x of [12,42,70]){expect(paintedCelAlpha(x,44)).toBe(255);expect(paintedCelAlpha(x,47)).toBe(255);expect(paintedCelAlpha(x,49)).toBeGreaterThan(220);expect(paintedCelAlpha(x,55)).toBeLessThan(5);for(let y=48;y<55;y++)expect(paintedCelAlpha(x,y+1)).toBeLessThanOrEqual(paintedCelAlpha(x,y));}expect(paintedCelAlpha(0,44)).toBeLessThan(5);});

import {operatorLipShadow,lipShadowMotion} from './dialogue-painted-cels';
it('D06 moves only original sublabial paint by a few pixels; source stays exact',()=>{
 const width=100,height=100,x=50,y=30,span=40,data=new Uint8ClampedArray(width*height*4);
 for(let j=0;j<height;j++)for(let i=0;i<width;i++){
  const k=(j*width+i)*4,ink=35*Math.max(0,1-((i-53)/7)**2-((j-49)/3)**2);
  data.set([240-ink,186-ink,151-ink,255],k);
 }
 const source={width,height,data},before=data.slice();
 const center=(p:NonNullable<ReturnType<typeof operatorLipShadow>>)=>{
  let total=0,weighted=0;for(let j=0;j<p.height;j++)for(let i=0;i<p.width;i++){const d=Math.max(0,240-p.data[(j*p.width+i)*4]);total+=d;weighted+=d*(p.top+j);}
  return weighted/total;
 };
 const half=operatorLipShadow(source,1,x,y,span)!,open=operatorLipShadow(source,2,x,y,span)!,round=operatorLipShadow(source,3,x,y,span)!;
 expect(half.top).toBeGreaterThan(y+span*.25);expect(open.top+open.height).toBeLessThanOrEqual(y+span*.8);
 expect(center(half)).toBeGreaterThan(49.4);expect(center(open)).toBeGreaterThan(center(half)+1);
 expect(center(round)).toBeGreaterThan(center(half));expect(lipShadowMotion[3].width).toBeLessThan(1);
 expect(data).toEqual(before);expect(open.data[3]).toBe(255);
 expect(operatorLipShadow(source,2,1,y,span)).toBeNull();
});

import {pilotNeutralPatch,pilotShadowOffset,measurePilotLowerEdge} from './dialogue-pilot-cels';
it('D08 confines Pilot changes to the original mouth and sublabial paint',()=>{
 const width=200,height=200,x=100,y=100,span=80,data=new Uint8ClampedArray(width*height*4);
 for(let j=0;j<height;j++)for(let i=0;i<width;i++){const k=(j*width+i)*4,ink=(Math.abs(j-100)<2&&Math.abs(i-100)<35?90:0)+45*Math.max(0,1-((i-110)/13)**2-((j-126)/4)**2);data.set([190-ink,135-ink,103-ink,255],k);}
 const source={width,height,data},before=data.slice(),p=pilotNeutralPatch(source,2,x,y,span)!;
 expect(p.left).toBeGreaterThan(40);expect(p.top).toBeGreaterThan(75);expect(p.top+p.height).toBeLessThan(160);
 expect(p.data[((100-p.top)*p.width+100-p.left)*4]).toBeGreaterThan(175);
 expect(pilotShadowOffset(2,111)).toBeGreaterThan(20);expect(pilotShadowOffset(1,111)).toBeGreaterThan(5);expect(pilotShadowOffset(3,111)).toBeGreaterThan(14);expect(data).toEqual(before);expect(pilotNeutralPatch(source,1,1,y,span)).toBeNull();
});

it('D08 tracks the measured opening and clears the old shadow rather than duplicating it',()=>{
 const width=220,height=220,x=100,y=90,span=100,data=new Uint8ClampedArray(width*height*4);
 for(let j=0;j<height;j++)for(let i=0;i<width;i++){
  const k=(j*width+i)*4,ink=85*Math.max(0,1-((i-113)/20)**2-((j-122)/7)**2);data.set([190-ink,135-ink,103-ink,255],k);
 }
 const source={width,height,data},centers=[];for(const cel of [1,2,3] as const){const p=pilotNeutralPatch(source,cel,x,y,span)!;let total=0,weighted=0;for(let j=0;j<p.height;j++)for(let i=0;i<p.width;i++){const ink=Math.max(0,190-p.data[(j*p.width+i)*4]);total+=ink;weighted+=ink*(p.top+j);}centers.push(weighted/total);expect(centers.at(-1)).toBeCloseTo(122+pilotShadowOffset(cel,span),0);}
 expect(centers[1]-centers[0]).toBeGreaterThan(12);expect(centers[2]-centers[0]).toBeGreaterThan(6);
 const tile={width:120,height:63,data:new Uint8ClampedArray(120*63*4)};tile.data[(48*120+60)*4+3]=255;expect(measurePilotLowerEdge(tile,0)).toBeCloseTo(32/96-.06,5);
});
