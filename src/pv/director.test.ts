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

it('P14 leaves room for the consequences without slipping the flash, landing, cabin or launch',async()=>{
 vi.stubGlobal('location',new URL('https://example.org/campaign-pv-studio.html?edition=p14&plates=1&ash=r23&score=b3'));
 try{
  vi.resetModules();
  const {at,end,acts,studioLines,en,zh,validate}=await import('./edit');
  const {pictureTime,presentationTime,cabinGain}=await import('./director');
  const {stemPaths}=await import('./stems');
  const {reel}=await import('./voice-edit');
  expect(end).toBe(182);
  expect(acts.map(a=>a.shots[0].start)).toEqual([0,18,43,75,98,126,160]);
  for(let frame=0;frame<=4368;frame++){
   const t=frame/24;
   expect(presentationTime(pictureTime(t))).toBeCloseTo(t,8);
  }
  expect(pictureTime(96.51)).toBeCloseTo(93.51);
  expect(at(105.32).id).toBe('18');
  expect(at(105.34).id).toBe('19');
  expect(at(113).id).toBe('20');
  expect(at(122.54).id).toBe('22');
  expect(at(158).ids).toContain('AIR');
  expect(cabinGain(158.5)).toBeGreaterThan(.7);
  expect(cabinGain(151.5)).toBe(0);
  for(const track of [en,zh]){
   const lines=validate(studioLines(track,7));
   expect(lines.map(l=>l.text)).toEqual(track.map(l=>l.text));
   for(const t of [96.51,104.98,121.87])expect(lines.some(l=>l.start<t&&l.end>t)).toBe(false);
   expect(lines.at(-1)?.end).toBeLessThan(179.6);
  }
  const [,,title,rescue]=reel['ash-05-r19b'];
  expect(rescue[2]-(title[2]+title[1]-title[0])).toBeGreaterThan(1);
  for(const i of [3,4]){
   const parts=stemPaths(i,'b3',true,'p10',7);
   expect(parts.filter(x=>x.path.includes('/p14/'))).toHaveLength(2);
   expect(parts.find(x=>x.bus==='music')?.start).toBe(i);
  }
  expect(stemPaths(6,'b3',true,'p10',7).some(x=>x.bus==='music')).toBe(false);
 }finally{vi.unstubAllGlobals();vi.resetModules()}
});

it('P15 carries the shock, the admission and cabin air past the last spoken word',async()=>{
 vi.stubGlobal('location',new URL('https://example.org/?preview=lifeline-pv&edition=p15&plates=1&ash=r23&score=b3'));
 try{
  vi.resetModules();
  const {at,end,acts,studioLines,en,zh,validate}=await import('./edit');
  const {pictureTime,presentationTime,cabinGain,directorGain}=await import('./director');
  const {stemPaths,selectedScore}=await import('./stems');
  expect(end).toBe(187);
  expect(acts.map(a=>a.shots[0].start)).toEqual([0,18,43,75,99.5,129.25,165]);
  for(let f=0;f<=4488;f++)expect(presentationTime(pictureTime(f/24))).toBeCloseTo(f/24,8);
  for(const [a,b] of [[96.51,93.51],[124.04,115.54],[147.75,137.5],[154.77,144.52],[160.39,150.14],[175.68,163.68]]){
   expect(pictureTime(a)).toBeCloseTo(b);
  }
  for(const track of [zh,en]){
   const lines=validate(studioLines(track,7));
   expect(lines.map(l=>l.text)).toEqual(track.map(l=>l.text));
   for(const [start,end,id] of [[96.41,99.5,'17'],[127.38,129.25,'22'],[162.15,165,'26']] as const){
    expect(at(end-.01).id).toBe(id);
    expect(lines.some(l=>l.start<end&&l.end>start)).toBe(false);
   }
  }
  expect(selectedScore()).toBe('b3');
  expect(directorGain('music',124.1)).toBeLessThan(.01);
  expect(cabinGain(163.65)).toBeGreaterThan(.6);
  expect(cabinGain(164.6)).toBe(0);
  const parts=acts.flatMap((_,i)=>stemPaths(i,'b3',true,'p10',7));
  expect(parts.filter(x=>x.path.includes('/p15/'))).toHaveLength(3);
  expect(parts.filter(x=>x.bus==='music')).toHaveLength(6);
  expect(parts.filter(x=>x.bus==='radio')).toHaveLength(2);
  expect(parts.filter(x=>x.bus==='voice')).toHaveLength(7);
 }finally{vi.unstubAllGlobals();vi.resetModules()}
});

it('P16 keeps the P15 clock and closes the visor performance in both rests',async()=>{
 vi.stubGlobal('location',new URL('https://example.org/?preview=lifeline-pv&edition=p16&plates=1&ash=r23&score=b3'));
 try{
  vi.resetModules();
  const {responsePose}=await import('./response');
  const {calls}=await import('./voice-edit');
  const {end,at,studioLines,en,zh,validate}=await import('./edit');
  const {breathing,finalCut}=await import('./director');
  expect(breathing&&finalCut).toBe(true);
  expect(end).toBe(187);
  expect(at(165).id).toBe('27');
  const time=calls[2].start;
  expect(at(165+time).id).toBe('28');
  expect([-.08,.13,.22,.6,1,1.42,1.86,2,2.52,4].map(t=>responsePose(time+t)))
   .toEqual(['rest','open','rest','round','rest','open','rest','open','rest','rest']);
  for(const track of [en,zh])expect(validate(studioLines(track,7)).length).toBe(track.length);
 }finally{vi.unstubAllGlobals();vi.resetModules()}
});

it('binds the final film, valley and C-Lite to a clean player URL only',async()=>{
 vi.stubGlobal('location',new URL('https://example.org/skyfront/'));
 try{
  vi.resetModules();
  const {playerEntry,campaignRelease}=await import('../campaign-release');
  const {finalCut}=await import('./director');
  const {acts,shots,paintedCut}=await import('./edit');
  const {valleyReview,pvReview,radioCut,screening,CAMPAIGN_JOURNAL,PV_KEY,LIFE_KEY,VALLEY_KEY}=await import('../lifeline-save');
  expect([campaignRelease,finalCut,paintedCut,pvReview,valleyReview,radioCut]).toEqual(Array(6).fill(true));
  expect(screening).toBe(false);
  expect(acts).toHaveLength(7);expect(shots).toHaveLength(28);expect(shots.at(-1)?.end).toBe(187);
  expect(playerEntry(new URL('index.html?lang=zh',location.href))).toBe(true);
  for(const path of ['?preview=campaign','?preview=lifeline-pv','?preview=lifeline-valley&cut=clite','?preview=lifeline','campaign-pv-studio.html','game.html']){
   expect(playerEntry(new URL(path,location.href))).toBe(false);
  }
  expect([PV_KEY,LIFE_KEY,VALLEY_KEY+'.clite']).not.toContain(CAMPAIGN_JOURNAL);
 }finally{vi.unstubAllGlobals();vi.resetModules()}
});
