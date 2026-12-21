import {it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {plateIDs,platePath,pose,reviewIDs} from './plate-ids';
import {shots,acts,railIn} from './edit';
import {stemPaths,selectedScore} from './stems';

const data=(path)=>readFileSync('public/pv-review/'+path);
const hash=(path)=>createHash('sha256').update(data(path)).digest('hex');
it('isolates B3 to explicit 175 s plate screenings, with clean P10 and no act VII music',()=>{
 const studio='https://example.org/skyfront/campaign-pv-studio.html';
 const q='?plates=1&ash=r16&score=b3';
 expect(selectedScore(new URL(studio+q))).toBe('b3');
 expect(selectedScore(new URL(studio+'?score=b3'))).toBe('r3');
 expect(selectedScore(new URL(studio+q+'&cut=165'))).toBe('r3');
 expect(selectedScore(new URL(studio+q+'&lab=grounded'))).toBe('r3');
 expect(selectedScore(new URL('https://example.org/skyfront/'+q))).toBe('r4');
 for(const i of acts.keys()){
  const parts=stemPaths(i,'b3',true,'p10',5);
  const rest=parts=>parts.filter(p=>p.bus!=='music');
  expect(rest(parts)).toEqual(rest(stemPaths(i,'r4',true,'p10',5)));
  const path='b3/music-'+acts[i].id+'.mp3';
  expect(parts.filter(p=>p.bus==='music')).toEqual(i<6?[{bus:'music',path:'./pv-review/'+path}]:[]);
  if(i<6)expect(data(path).length).toBeGreaterThan(100000);
 }
});

it('binds every CG in the edit and resolves the three independent reactions',()=>{
 const files=new Map();
 for(const folder of ['r2','plates']){
  for(const {id,reviewSha256} of JSON.parse(data(folder+'/art.json').toString())){
   expect(hash(folder+'/'+id+'.webp')).toBe(reviewSha256);
   expect(platePath(id)).toBe('./pv-review/'+folder+'/'+id+'.webp');
   files.set(id,folder);
  }
 }
 for(const s of shots){
  const id=s.ids.find(k=>k.startsWith('CG'));
  if(s.ids.includes('FIELD'))expect(pose(+s.id,0)).toBe('FIELD');
  else expect(pose(+s.id,0)?.slice(0,4)).toEqual(id);
 }
 expect(new Set(Object.values(plateIDs).flat())).toEqual(new Set(files.keys()));
 expect(new Set([...files.keys()].filter(k=>k.startsWith('CG')).map(s=>s.slice(0,4))).size).toBe(15);
 for(const [n,t] of [[24,.54],[25,.47],[26,.227]]){
  expect(pose(n,t)).toBe(pose(n,t-.001)+'b');
 }
 expect(pose(28,.01)).toBe('CG15c');
});
it('changes only the eight opted-in air and fx files and leaves the narration and scores intact',()=>{
 const spots=JSON.parse(data('plates/spots.json').toString());
 const changed=new Set();
 for(const score of ['r2','r3','ace-a','ace-b'])for(const i of acts.keys()){
  const base=stemPaths(i,score,true);
  for(const s of stemPaths(i,score,true,true)){
   const previous=base.find(p=>p.bus===s.bus);
   if(s.path===previous.path)continue;
   expect(['air','fx']).toContain(s.bus);
   expect(s.path.replace('/plates/','/r2/')).toBe(previous.path);
   changed.add(s.path.split('/').pop());
  }
 }
 expect(changed).toEqual(new Set(Object.keys(spots.files)));
 for(const name of changed)expect(hash('plates/'+name)).toBe(spots.files[name]);
});

it('auditions R4 for the three middle cues without switching voice, other stems or historical routes',()=>{
 const select=q=>selectedScore(new URL('https://example.org/campaign-pv-studio.html?'+q));
 expect(select('plates=1')).toBe('r4');
 expect(select('plates=1&score=r3')).toBe('r3');
 expect(select('plates=1&cut=165')).toBe('r3');
 expect(select('plates=1&lab=grounded')).toBe('r3');
 expect(select('')).toBe('r3');
 for(const i of acts.keys()){
  const old=stemPaths(i,'r3',true,true);
  if(i>=3&&i<=5){
   const m=old.find(p=>p.bus==='music');
   m.path=m.path.replace('/r3/','/r4/');
  }
  expect(stemPaths(i,'r4',true,true)).toEqual(old);
 }
 const credits=JSON.parse(data('r4/credits.json'));
 for(const [file,digest] of Object.entries(credits.files))expect(hash('r4/'+file)).toBe(digest);
});

it('keeps the ore pass, arc and quayside within the spoken memory',()=>{
 const events=JSON.parse(data('plates/spots.json').toString()).events;
 const times=events.filter(e=>e.start>=18&&e.start<43);
 expect(times.map(e=>e.source)).toEqual(['ORE','ARC','PIER']);
 expect(times.map(e=>e.start)).toEqual([23.48,31.09,32.67]);
});

it('matches P5 art files with the shot cache including the escort and bridge inserts',()=>{
 const art=JSON.parse(data('p5/art.json'));
 expect(art.length).toBe(7);
 for(const {id,shots,width,height,reviewSha256} of art){
  expect(Math.min(width,height)).toBeGreaterThan(600);
  expect(platePath(id)).toBe('./pv-review/p5/'+id+'.webp');
  expect(hash('p5/'+id+'.webp')).toBe(reviewSha256);
  if(id==='liner')expect(reviewIDs(3)).not.toContain(id);
  else for(const n of shots)expect(reviewIDs(n)).toContain(id);
 }
});

it('archives both painted aircraft and binds the current terrain and reaction plates',()=>{
 const art=JSON.parse(data('p6/art.json'));
 expect(art.map(a=>a.id).sort()).toEqual(['afterglow','offer','passenger','terrain']);
 for(const {id,shots,reviewSha256} of art){
  expect(platePath(id)).toBe('./pv-review/p6/'+id+'.webp');
  expect(hash('p6/'+id+'.webp')).toBe(reviewSha256);
  for(const n of shots){
   if(id==='passenger')expect(reviewIDs(n)).not.toContain(id);
   else expect(reviewIDs(n)).toContain(id);
  }
  if(id==='terrain')expect(shots).toEqual([9,10,11,12,13,27]);
 }
});

it('replaces both diegetic buses and preserves the selected voice and music in each act',()=>{
 const {files,events}=JSON.parse(data('p5/foley.json'));
 expect(Object.keys(files)).toHaveLength(14);
 for(const [i] of acts.entries()){
  const old=stemPaths(i,'r4',true,true),parts=stemPaths(i,'r4',true,'p5');
  expect(parts).toHaveLength(old.length);
  for(const part of parts){
   if(part.bus==='fx'||part.bus==='air'){
    const name=part.path.split('/').pop();
    expect(part.path).toBe('./pv-review/p5/'+name);
    expect(hash('p5/'+name)).toBe(files[name]);
   }else expect(old).toContainEqual(part);
  }
 }
 expect(events.filter(e=>e.source==='KEYS')).toHaveLength(8);
 for(const {source,offset,seconds,start} of events){
  if(source==='GLOVE')expect(offset+seconds).toBeLessThan(.5);
  if(source==='HELMET')expect(offset+seconds).toBeLessThan(2.1);
  expect(start>=93.5||start+seconds<=90.5).toBe(true);
 }
});

it('keeps the freight on the viaduct and the voice and score on their existing clocks',()=>{
 const {files,events}=JSON.parse(data('p10/foley.json'));
 expect(Object.keys(files)).toHaveLength(14);
 for(const [i] of acts.entries()){
  const old=stemPaths(i,'r4',true,'p5',5);
  for(const part of stemPaths(i,'r4',true,'p10',5)){
   if(part.bus==='air'||part.bus==='fx'){
    const name=part.path.split('/').pop();
    expect(part.path).toBe('./pv-review/p10/'+name);
    expect(hash('p10/'+name)).toBe(files[name]);
   }else expect(old).toContainEqual(part);
  }
 }
 const freight=events.filter(e=>/RAIL|FREIGHT|BOGIE|BALLAST|ORE/.test(e.source));
 expect(freight.length).toBeGreaterThan(8);
 expect(Math.min(...freight.map(e=>e.start))).toBeCloseTo(railIn,5);
 expect(freight.every(e=>e.start+e.seconds<26.5)).toBe(true);
 expect(events.filter(e=>e.source==='KEYS')).toHaveLength(8);
 expect(events.every(e=>e.start>=100||e.start+e.seconds<=90.5)).toBe(true);
});
