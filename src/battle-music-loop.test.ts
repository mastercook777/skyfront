import {describe,it,expect} from 'vitest';
import {BATTLE_MUSIC_TRACKS,buildLoopAudition,prepareBattleLoop,loopFrames} from './battle-music-loop';
function fixture(length=200000){
 const channels=[0,1].map(c=>Float32Array.from({length},(_,i)=>Math.sin(i*.017+c)*.55));
 return {sampleRate:1000,length,numberOfChannels:2,getChannelData:(ch:number)=>channels[ch]};
}
describe('battle music loop audition',()=>{
 for(const track of BATTLE_MUSIC_TRACKS)for(const [i,point] of track.choices.entries()){
  it(track.id+' choice '+i+' is sample-identical to the actual loop and keeps the source unchanged',()=>{
   const original=fixture(),copy=fixture(),sample=buildLoopAudition(original,point);
   const f=loopFrames(original,point),cue=prepareBattleLoop(copy,point);
   expect(cue.loopStart).toBe(f.start/1000);
   expect(cue.loopEnd).toBe(f.end/1000);
   for(let c=0;c<2;c++){
    const a=original.getChannelData(c),b=copy.getChannelData(c),preview=sample.channels[c];
    expect(a[f.end-1]).toBe(fixture().getChannelData(c)[f.end-1]);
    expect(b[f.end-1]).toBe(a[f.start-1]);
    expect(b[f.end-f.fade]).toBe(a[f.end-f.fade]);
    expect(preview.slice(0,8000)).toEqual(b.slice(f.end-8000,f.end));
    expect(preview.slice(8000)).toEqual(b.slice(f.start,f.start+8000));
    expect(preview.every(x=>Number.isFinite(x)&&Math.abs(x)<=1)).toBe(true);
   }
  });
 }
 it('keeps an exact raw whole-track wrap as baseline',()=>{
  const source=fixture(),p=buildLoopAudition(source,null);
  expect(p.channels[0].slice(0,8000)).toEqual(source.getChannelData(0).slice(-8000));
  expect(p.channels[0].slice(8000)).toEqual(source.getChannelData(0).slice(0,8000));
 });
 it('rejects invalid loop frames',()=>{
  expect(()=>loopFrames(fixture(),{start:.1,end:20,fade:.4})).toThrow();
  expect(()=>loopFrames(fixture(),{start:5,end:205,fade:.4})).toThrow();
 });
});
