import {expect,it,vi} from 'vitest';
import {studioLines,pictureCut,railIn,project,acts,shots,at,end,byId,validate,en,zh,once} from './edit';
import {ReviewStems,ashReview,selectedScore,stemPaths} from './stems';
import {cues} from './mix';
import {setup} from './registry';
import {Journal,PV_KEY,LIFE_KEY,fresh} from '../lifeline-save';
it('limits both grounded alternatives to the Studio opt-in and the fourth score stem',()=>{
 for(const score of ['ace-a','ace-b'] as const){
  const query='?lab=grounded&score='+score;
  const studio='https://example.org/skyfront/campaign-pv-studio.html';
  expect(selectedScore(new URL(studio+query))).toBe(score);
  expect(selectedScore(new URL(studio+'?score='+score))).toBe('r3');
  expect(selectedScore(new URL(studio+query+'&cut=165'))).toBe('r3');
  expect(selectedScore(new URL('https://example.org/skyfront/'+query))).toBe('r3');
  for(const [i,act] of acts.entries()){
   const expected=stemPaths(i,'r3',true);
   if(i===3){
    expect(act.shots[0].start).toBe(75);
    expected.find(s=>s.bus==='music')!.path='./pv-review/'+score+'/music-04.mp3';
   }
   expect(stemPaths(i,score,true)).toEqual(expected);
  }
 }
});
it('covers the edit exactly and keeps the final picture addressable',()=>{
 expect(acts.length).toBe(7);expect(shots.length).toBe(28);
 expect(shots[0].start).toBe(0);expect(end).toBe(175);
 shots.forEach((s,i)=>{
  expect(+s.id).toBe(i+1);expect(at(s.start)).toBe(s);expect(at(s.end-.001)).toBe(s);
  if(i)expect(s.start).toBe(shots[i-1].end);
  expect(setup(s).axis).toBeTruthy();
  for(const a of setup(s).assets)expect(a.shots).toContain(s.id);
 });
 expect(at(end).id).toBe('28');expect(byId('99')).toBeUndefined();
 expect(new Set(shots.flatMap(s=>s.ids)).size).toBe(30);
});
it('preserves all text, pauses, stable cues and the radio handoff',()=>{
 expect(validate(en).map(l=>l.text)).toEqual(acts.flatMap(a=>a.en.map(l=>l.text)));
 expect(en.slice(-6).map(l=>l.track)).toEqual([0,1,1,1,2,2]);
 expect(validate(zh).map(l=>l.text)).toEqual(acts.flatMap(a=>a.lines.map(l=>l.text)));
 expect(zh.slice(-6).map(l=>l.track)).toEqual([0,1,1,1,2,2]);
 expect(zh.every(l=>l.end-l.start>1&&l.text.length/(l.end-l.start)<8.4)).toBe(true);
 expect(zh.at(-1)!.end).toBeLessThan(end);
 expect(()=>validate([...zh,zh[0]])).toThrow();
 for(const items of [cues,zh])expect(new Set(items.map(e=>e.id)).size).toBe(items.length);
 expect(cues.every(c=>c.start>=0&&c.start<end)).toBe(true);
});
it('isolates story writes and ignores duplicate completion',()=>{
 const db=new Map([[LIFE_KEY,'prior']]);let writes=0;
 const j=new Journal(()=>({getItem:k=>db.get(k)??null,setItem:(k,v)=>{writes++;db.set(k,v)}}),PV_KEY);
 const save=j.read()!;expect(save).toEqual(fresh());
 const done=once(()=>j.write({...save,step:'launch'}));done();done();
 expect(writes).toBe(1);expect(j.read()?.step).toBe('launch');expect(db.get(LIFE_KEY)).toBe('prior');
});

it('retains the original 165s cut and shot identities at all 28 recovery points',()=>{
 const old=project(true).flatMap(a=>a.shots);
 expect(old.map(s=>s.id)).toEqual(shots.map(s=>s.id));
 expect(old.map(s=>s.end)).toEqual([4,9,14,18,23,28,34,40,45,51,57,63,68,73,78,83,88,92,98,103,108,111,117,125,132,145,155,165]);
 expect(acts.map(a=>a.shots.at(-1)!.end)).toEqual([18,43,75,95,119,153,175]);
 expect(en).toHaveLength(61);
 expect(en.at(-5)!.start-en.at(-6)!.end).toBeGreaterThan(1);
 expect(end-en.at(-1)!.end).toBeGreaterThan(2);
 expect(en.filter(l=>l.id.startsWith('en.03.')).at(-1)!.end).toBeLessThan(75);
});

it('changes only the score on the 175 second cut and leaves the opening unscored',()=>{
 acts.forEach(({id},i)=>{
  const a=stemPaths(i),b=stemPaths(i,'r2');
  expect(a.filter(s=>s.bus!=='music')).toEqual(b.filter(s=>s.bus!=='music'));
  for(const [paths,v] of [[a,'r3'],[b,'r2']] as const){
   expect(paths.filter(s=>s.bus==='music').map(s=>s.path)).toEqual(i?['./pv-review/'+v+'/music-'+id+'.mp3']:[]);
  }
 });
});

it('keeps voices through one delayed drawing frame and realigns lasting drift',async()=>{
 const start=vi.fn(),stop=vi.fn();
 const ctx={
  currentTime:0,
  decodeAudioData:async()=>({duration:34.25}),
  createBufferSource:()=>({start,stop,connect:(node:GainNode)=>node}),
  createGain:()=>({connect:vi.fn(),gain:{
   setValueAtTime:vi.fn(),linearRampToValueAtTime:vi.fn(),
   cancelScheduledValues:vi.fn(),setTargetAtTime:vi.fn()
  }})
 };
 vi.stubGlobal('location',{search:''});
 vi.stubGlobal('fetch',async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(0)}));
 const stems=new ReviewStems(ctx as unknown as AudioContext,new Map(),vi.fn());
 try{
  await stems.ready(at(119));
  const tick=(audio:number,time:number)=>{
   ctx.currentTime=audio;
   stems.update(at(time),time,new Map());
  };
  tick(0,119);tick(6.25,125.026);tick(6.29,125.276);
  expect(start).toHaveBeenCalledTimes(3);expect(stop).not.toHaveBeenCalled();
  tick(7.5,126);tick(7.64,126.14);
  expect(start).toHaveBeenCalledTimes(6);expect(stop).toHaveBeenCalledTimes(3);
  stems.pause();
  expect(stems.primed(at(18))).toBe(false);
  await stems.ready(at(17.9));
  await Promise.resolve();
  expect(stems.primed(at(18))).toBe(true);
  tick(9,17.9);
  start.mockClear();
  tick(9.14,18.01);
  // The picture advanced 110 ms while audio ran for 140 ms.
  expect(start).toHaveBeenCalledTimes(3);
  for(const [,position] of start.mock.calls)expect(position).toBeCloseTo(.04,5);
 }finally{stems.dispose();vi.unstubAllGlobals()}
});

it('keeps the war title, rescue and weapon cut distinct before the final takes',()=>{
 for(const [lines,title,rescue,weapon] of [[en,3,6,7],[zh,3,5,6]] as const){
  const act=lines.filter(l=>l.id.includes('.05.'));
  expect(act[title-1].end).toBeLessThanOrEqual(100);
  expect(act[title].start).toBeGreaterThanOrEqual(100);
  expect(act[rescue-1].end).toBeLessThan(105.5);
  expect(act[weapon-1].start).toBeLessThan(106);
 }
});

it('cues the three approved masters only in Studio and matches both caption tracks',()=>{
 const voice=(i:number,studio:boolean)=>stemPaths(i,'r3',studio).filter(s=>s.bus==='voice');
 expect(voice(0,true)).toEqual([{bus:'voice',path:'./pv-review/voice/ash-01-r6b.mp3',start:4.08}]);
 expect(voice(0,false)).toEqual([]);
 expect(voice(1,true)).toEqual([{bus:'voice',path:'./pv-review/voice/ash-02-r9.mp3',start:.08}]);
 expect(voice(1,false)).toEqual([]);
 expect(voice(2,true)).toEqual([{bus:'voice',path:'./pv-review/voice/ash-03-r10.mp3',start:5.36}]);
 expect(voice(2,false)).toEqual([]);
 for(let i=3;i<acts.length;i++)expect(voice(i,true)).toEqual([]);
 const a=validate(studioLines(en)),b=validate(studioLines(zh));
 expect(a.slice(0,5).map(x=>x.start.toFixed(2))).toEqual(['4.08','6.02','9.08','11.37','13.15']);
 expect(b.slice(0,4).map(x=>x.start)).toEqual([a[0].start,a[1].start,a[2].start,a[4].start]);
 expect(a[4].end).toBeGreaterThan(14.77);
 expect(a[4].end).toBeLessThan(15.5);
 expect(a.slice(5,14).map(x=>+x.start.toFixed(2))).toEqual([18.08,21.93,23.82,26.16,28.66,30.54,32.79,38.04,39.57]);
 expect(b.slice(4,10).map(x=>+x.start.toFixed(2))).toEqual([18.08,19.6,23.82,26.16,32.79,38.04]);
 expect(a[13].end).toBeCloseTo(42.2);
 expect(a.slice(14,24).map(x=>+x.start.toFixed(2))).toEqual([48.36,50.22,53.9,56.93,60.32,62.62,64.85,67.52,70.53,72.22]);
 expect(b.slice(10,18).map(x=>+x.start.toFixed(2))).toEqual([48.36,50.22,53.9,56.93,60.32,62.62,67.52,70.53]);
 expect(a[23].end).toBeCloseTo(74.2);
 expect(b[17].end).toBeCloseTo(a[23].end);
 const war=a.filter(l=>l.id.startsWith('en.05.'));
 expect(war[0].end-war[0].start).toBeGreaterThan(2.5);
 expect(war[2].start).toBeLessThan(100);
 expect(war[2].end).toBeGreaterThan(100);
 expect(war[5].end).toBeLessThan(106);
 expect(war[6].start).toBeGreaterThanOrEqual(106);
 expect(war[8].start-war[7].end).toBeGreaterThan(1.5);
 expect(a.slice(24).filter(l=>!l.id.startsWith('en.05.'))).toEqual(en.slice(24).filter(l=>!l.id.startsWith('en.05.')));expect(b.slice(18)).toEqual(zh.slice(18));
});

it('does not retrigger the final syllable when the narration ends just before its picture out point',async()=>{
 const sources:{onended?:()=>void}[]=[];
 const ctx={
  currentTime:0,decodeAudioData:async()=>({duration:10.69}),
  createBufferSource:()=>{
   const source={onended:undefined,start:vi.fn(),stop:vi.fn(),disconnect:vi.fn(),connect:(node:GainNode)=>node};
   sources.push(source);return source;
  },
  createGain:()=>({connect:vi.fn(),disconnect:vi.fn(),gain:{
   setValueAtTime:vi.fn(),linearRampToValueAtTime:vi.fn(),
   cancelScheduledValues:vi.fn(),setTargetAtTime:vi.fn()
  }})
 };
 vi.stubGlobal('location',{search:''});
 vi.stubGlobal('fetch',async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(0)}));
 const stems=new ReviewStems(ctx as unknown as AudioContext,new Map(),vi.fn(),true);
 try{
  await stems.ready(at(14.7));
  stems.update(at(12),12,new Map());
  ctx.currentTime=.45;
  stems.update(at(12.2),12.2,new Map());
  ctx.currentTime=.6;
  stems.update(at(12.35),12.35,new Map());
  expect(sources).toHaveLength(1);
  sources[0].onended!();
  ctx.currentTime=2.77;
  stems.update(at(14.755),14.755,new Map());
  expect(sources).toHaveLength(1);
  await stems.ready(at(18.1));
  stems.update(at(18.1),18.1,new Map());
  // The natural end of Act I must never suppress the next recorded act.
  expect(sources).toHaveLength(5);
  stems.pause();
  await stems.ready(at(4.1));
  stems.update(at(4.1),4.1,new Map());
  expect(sources).toHaveLength(8);
 }finally{stems.dispose();vi.unstubAllGlobals()}
});

it('leads the four Act II anchors by four frames without shifting the regional reveal',()=>{
 const revised=pictureCut();
 const shotList=revised.flatMap(a=>a.shots);
 expect(shotList.map(s=>s.id)).toEqual(shots.map(s=>s.id));
 expect(revised.map(a=>a.shots.at(-1)!.end)).toEqual(acts.map(a=>a.shots.at(-1)!.end));
 expect(shotList.slice(1).map(s=>s.start)).toEqual(shotList.slice(0,-1).map(s=>s.end));
 expect(project(false)[1].shots.map(s=>s.start)).toEqual([18,23,28,35]);
 const entrances=[railIn,...revised[1].shots.slice(1).map(s=>s.start)];
 for(const [i,start] of entrances.entries()){
  expect(Number.isInteger(start*24)).toBe(true);
  const gap=studioLines(en)[[7,8,11,12][i]].start-start;
  expect(Math.round(gap*24)).toBe(4);
 }
});

it('holds the P7 flash and pressure front clear in both languages, only on the Ash review',()=>{
 const review={pathname:'/skyfront/campaign-pv-studio.html',search:'?plates=1&ash=r14'};
 expect(ashReview(review)).toBe(4);
 for(const search of ['?plates=1','?ash=r14',review.search+'&cut=165',review.search+'&lab=grounded'])
  expect(ashReview({...review,search})).toBe(0);
 expect(ashReview({...review,pathname:'/skyfront/'})).toBe(0);
 expect(stemPaths(3,'r4',true,'p5',4).filter(p=>p.bus==='voice')).toEqual([
  {bus:'voice',path:'./pv-review/voice/ash-04-r14.mp3',start:.24}
 ]);
 expect(stemPaths(3,'r4',false,'p5',4).some(p=>p.bus==='voice')).toBe(false);
 expect(stemPaths(3,'r4',true,'p5').some(p=>p.bus==='voice')).toBe(false);
 for(const lines of [en,zh]){
  const timed=validate(studioLines(lines,4));
  expect(timed.filter(t=>t.start<75||t.start>=95)).toEqual(studioLines(lines).filter(t=>t.start<75||t.start>=95));
  const act=timed.filter(t=>t.start>=75&&t.start<95);
  expect(act).toHaveLength(lines===en?8:5);
  expect(act[0].start).toBeCloseTo(75.24);
  expect(act[lines===en?5:3].start).toBeCloseTo(88.20);
  expect(act.at(-2)!.end).toBeLessThan(91.4);
  expect(act.at(-1)!.start).toBeGreaterThan(91.4);
  expect(act.at(-1)!.end).toBeLessThan(93.51);
 }
});

it('R16 keeps the selected fourth act and follows the rescue, rifle and admission in both languages',()=>{
 const url={pathname:'/skyfront/campaign-pv-studio.html',search:'?plates=1&ash=r16'};
 expect(ashReview(url)).toBe(5);
 for(const search of ['?ash=r16',url.search+'&lab=grounded',url.search+'&cut=165'])
  expect(ashReview({...url,search})).toBe(0);
 expect(ashReview({...url,pathname:'/skyfront/'})).toBe(0);
 expect(stemPaths(3,'r4',true,'p5',5)).toEqual(stemPaths(3,'r4',true,'p5',4));
 expect(stemPaths(4,'r4',true,'p5',4).some(p=>p.bus==='voice')).toBe(false);
 expect(stemPaths(4,'r4',true,'p5',5).filter(p=>p.bus==='voice')).toEqual([
  {bus:'voice',path:'./pv-review/voice/ash-05-r16.mp3',start:.14}
 ]);
 for(const lines of [en,zh]){
  const timed=validate(studioLines(lines,5));
  const other=(t:{start:number})=>t.start<95||t.start>=119;
  expect(timed.filter(other)).toEqual(studioLines(lines,4).filter(other));
  const act=timed.filter(t=>!other(t));
  expect(act).toHaveLength(lines===en?10:8);
  expect(act[0].start).toBeCloseTo(95.14);
  expect(act[lines===en?5:4].end).toBeLessThan(106);
  expect(act[lines===en?6:5].start).toBeGreaterThanOrEqual(106);
  expect(act.at(-1)!.start-act.at(-2)!.end).toBeGreaterThan(.2);
  expect(act.at(-1)!.end).toBeLessThan(119);
 }
});
it('keeps the complete voice conform isolated and separates both radio calls',()=>{
 const url='https://example.org/skyfront/campaign-pv-studio.html?plates=1&ash=r23';
 expect(ashReview(new URL(url))).toBe(7);
 for(const path of [url+'&cut=165',url.replace('plates=1',''),url.replace('campaign-pv-studio.html','')])
  expect(ashReview(new URL(path))).toBe(0);
 for(const lines of [zh,en]){
  const timed=studioLines(lines,7);
  expect(timed.map(l=>l.id)).toEqual(lines.map(l=>l.id));
  expect(timed.every((l,i)=>l.start<l.end&&(!i||timed[i-1].end<=l.start))).toBe(true);
  expect(timed.at(-1)?.end).toBeCloseTo(172.43);
 }
 const parts=stemPaths(6,'b3',true,'p10',7);
 expect(parts.some(p=>p.bus==='music')).toBe(false);
 expect(parts.filter(p=>p.bus==='radio').map(p=>p.start)).toEqual([9.06,16.54]);
});
