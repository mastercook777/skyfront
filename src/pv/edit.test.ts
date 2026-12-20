import {expect,it} from 'vitest';
import {acts,shots,at,end,byId,validate,en,zh,once} from './edit';
import {cues} from './mix';
import {setup} from './registry';
import {Journal,PV_KEY,LIFE_KEY,fresh} from '../lifeline-save';
it('covers the edit exactly and keeps the final picture addressable',()=>{
 expect(acts.length).toBe(7);expect(shots.length).toBe(28);
 expect(shots[0].start).toBe(0);expect(end).toBe(165);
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
