import {expect,it} from 'vitest';
import {project,acts,shots,at,end,byId,validate,en,zh,once} from './edit';
import {stemPaths} from './stems';
import {cues} from './mix';
import {setup} from './registry';
import {Journal,PV_KEY,LIFE_KEY,fresh} from '../lifeline-save';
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
