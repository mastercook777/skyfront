import {it,expect,vi} from 'vitest';
import {directorRoute,changes,directorGain,cabinGain} from './director';

it('isolates the new edit to explicit Studio and Lifeline PV review links',()=>{
 const url='https://example.org/skyfront/';
 const q='?edition=p13&plates=1&ash=r23&score=b3';
 const studio=url+'campaign-pv-studio.html'+q;
 expect(directorRoute(new URL(studio))).toBe(true);
 expect(directorRoute(new URL(url+q+'&preview=lifeline-pv'))).toBe(true);
 for(const s of [url+q,url+q+'&preview=lifeline',studio+'&cut=165',studio+'&lab=grounded',
  studio.replace('r23','r16'),studio.replace('plates=1','')])expect(directorRoute(new URL(s))).toBe(false);
});
it('preserves the complete performances, picture and live departure at every edit point',async()=>{
 vi.stubGlobal('location',new URL('https://example.org/?preview=lifeline-pv&edition=p13&plates=1&ash=r23&score=b3'));
 try{
  vi.resetModules();
  const {at,shots,acts,studioLines,en,zh,validate}=await import('./edit');
  const {stemPaths,ashReview,selectedScore}=await import('./stems');
  const {reviewIDs}=await import('./plate-ids');
  const {reel}=await import('./voice-edit');
  expect(ashReview(location)).toBe(7);
  expect(selectedScore()).toBe('b3');
  expect(shots).toHaveLength(28);
  expect(acts.map(a=>a.shots[0].start)).toEqual([0,18,43,75,95,119,153]);
  for(const [id,t] of Object.entries(changes)){
   expect(at(t).id).toBe(id);
   expect(at(t-.001).end).toBe(t);
  }
  expect(at(151).ids).toContain('AIR');
  expect(reviewIDs(26)).toContain('dawn');
  expect(at(174.999).end).toBe(175);
  for(const track of [en,zh]){
   const lines=validate(studioLines(track,7));
   expect(lines.map(l=>l.text)).toEqual(track.map(l=>l.text));
   expect(lines.filter(l=>l.start<93.51&&l.end>93.51)).toHaveLength(0);
   expect(lines.find(l=>l.start>114)?.start).toBeCloseTo(115.28);
   expect(lines.at(-1)?.end).toBeLessThan(172.6);
  }
  const cuts=reel['ash-05-r19b'];
  expect(cuts.at(-2)![2]+19.4-cuts.at(-2)![0]+95).toBeCloseTo(115.32);
  expect(cuts.at(-1)![2]+23.09-cuts.at(-1)![0]+95).toBeCloseTo(118.59);
  const parts=acts.flatMap((_,i)=>stemPaths(i,'b3',true,'p10',7));
  expect(parts.filter(x=>x.bus==='music')).toHaveLength(6);
  expect(parts.filter(x=>x.bus==='radio')).toHaveLength(2);
  expect(parts.filter(x=>x.callback)).toHaveLength(1);
  expect(parts.filter(x=>x.bus==='voice')).toHaveLength(7);
 }finally{vi.unstubAllGlobals();vi.resetModules()}
});
it('clears the score for the confession and recalls the window only once',()=>{
 expect(directorGain('music',115.6)).toBeLessThan(.12);
 expect(directorGain('music',112.3)).toBeGreaterThan(1);
 expect(directorGain('voice',115.6)).toBeGreaterThan(1);
 expect(cabinGain(146)).toBe(0);
 expect(cabinGain(151.5)).toBeGreaterThan(.7);
 expect(cabinGain(153)).toBe(0);
});
