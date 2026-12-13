import {describe,it,expect} from 'vitest';
import {prepareHubLoop,HUB_LOOP_START,HUB_LOOP_END,HUB_LOOP_FADE,HUB_MUSIC_DURATION,HUB_MUSIC_GAIN} from './hub-music-loop';
function fixture(rate=100){
 const length=Math.round(HUB_MUSIC_DURATION*rate),channels=[new Float32Array(length),new Float32Array(length)];
 for(let c=0;c<2;c++)for(let i=0;i<length;i++)channels[c][i]=Math.sin(i*.043+c)*.7;
 return {duration:length/rate,length,sampleRate:rate,numberOfChannels:2,getChannelData:(i:number)=>channels[i],channels};
}
describe('Ready Room source-preserving loop',()=>{
 it('keeps the intro and blends to the exact preceding sample on both channels',()=>{
  const b=fixture(),before=b.channels.map(c=>c.slice()),p=prepareHubLoop(b);
  expect(p).toEqual({start:HUB_LOOP_START,end:HUB_LOOP_END});
  const s=Math.round(p.start*b.sampleRate),e=Math.round(p.end*b.sampleRate),f=Math.round(HUB_LOOP_FADE*b.sampleRate);
  for(let c=0;c<2;c++){const x=b.channels[c],y=before[c];expect(x.slice(0,e-f)).toEqual(y.slice(0,e-f));expect(x[e-1]).toBe(y[s-1]);expect(x[e-f]).toBe(y[e-f]);expect(x[e]).toBe(y[e]);expect(x[s]).toBe(y[s]);}
 });
 it('rejects wrong tracks and preserves a restrained gain',()=>{expect(()=>prepareHubLoop({...fixture(),duration:4})).toThrow();expect(()=>prepareHubLoop({...fixture(),numberOfChannels:1})).toThrow();expect(HUB_MUSIC_GAIN).toBeGreaterThan(.2);expect(HUB_MUSIC_GAIN).toBeLessThan(.5);});
});
