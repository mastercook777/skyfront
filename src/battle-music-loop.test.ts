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
    expect(b[f.end-1]).toBe(b[f.start-1]);
    expect(b[f.start-1]).toBe(Math.fround(a[f.start-1]*10**((point.level?.boostDb??0)/20)));
    expect(b[f.start]).toBe(Math.fround(a[f.start]*10**((point.level?.boostDb??0)/20)));
    expect(b[f.start-f.fade]).toBe(a[f.start-f.fade]);
    if(f.release){
     expect(b[f.start+f.release-1]).toBe(a[f.start+f.release-1]);
     expect(b[f.start+f.release]).toBe(a[f.start+f.release]);
     expect(a[f.start]).toBe(fixture().getChannelData(c)[f.start]);
    }
    expect(b[f.end-f.fade]).toBe(a[f.end-f.fade]);
    expect(preview.slice(0,8000)).toEqual(b.slice(f.end-8000,f.end));
    expect(preview.slice(8000)).toEqual(b.slice(f.start,f.start+8000));
    expect(preview.every(x=>Number.isFinite(x)&&Math.abs(x)<=1)).toBe(true);
   }
  });
 }
 it('A+ keeps A boundaries and untouched music outside the leveling and seam windows',()=>{
  for(const track of BATTLE_MUSIC_TRACKS){
   const [a,plus]=track.choices,original=fixture(),copy=fixture();
   expect({start:plus.start,end:plus.end,fade:plus.fade}).toEqual(a);
   expect(plus.level?.releaseSeconds).toBeCloseTo(16*60/track.bpm);
   prepareBattleLoop(copy,plus);const f=loopFrames(original,plus);
   for(let c=0;c<2;c++){
    const x=original.getChannelData(c),y=copy.getChannelData(c);
    expect(y.slice(0,f.start-f.fade)).toEqual(x.slice(0,f.start-f.fade));
    expect(y.slice(f.start+f.release,f.end-f.fade)).toEqual(x.slice(f.start+f.release,f.end-f.fade));
    expect(y.slice(f.end)).toEqual(x.slice(f.end));
   }
  }
 });
 it('compensates only the Breakwater A+ overlap and preserves its exact endpoints',()=>{
  const through=BATTLE_MUSIC_TRACKS[0].choices[1],point=BATTLE_MUSIC_TRACKS[1].choices[1];
  expect(through.overlap).toBeUndefined();
  expect(point.overlap).toBe('equal-power');
  const source=fixture(),f=loopFrames(source,point);
  const previous=buildLoopAudition(source,{...point,overlap:undefined});
  const balanced=buildLoopAudition(source,point);
  const offset=8000-f.fade;
  for(let c=0;c<2;c++){
   const a=previous.channels[c],b=balanced.channels[c];
   expect(b.slice(0,offset+1)).toEqual(a.slice(0,offset+1));
   expect(b.slice(7999)).toEqual(a.slice(7999));
   const center=offset+Math.floor((f.fade-1)/2);
   expect(b[center]).toBeCloseTo(a[center]*Math.SQRT2,5);
  }
 });
 it('keeps an exact raw whole-track wrap as baseline',()=>{
  const source=fixture(),p=buildLoopAudition(source,null);
  expect(p.channels[0].slice(0,8000)).toEqual(source.getChannelData(0).slice(-8000));
  expect(p.channels[0].slice(8000)).toEqual(source.getChannelData(0).slice(0,8000));
 });
 it('rejects invalid loop frames',()=>{
  expect(()=>loopFrames(fixture(),{start:.1,end:20,fade:.4})).toThrow();
  expect(()=>loopFrames(fixture(),{start:5,end:205,fade:.4})).toThrow();
  expect(()=>loopFrames(fixture(),{start:5,end:20,fade:.4,level:{boostDb:2,releaseSeconds:20}})).toThrow();
 });
});
