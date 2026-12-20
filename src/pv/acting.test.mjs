import {it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {frame,exposures} from './acting';
import {platePath,reviewIDs} from './plate-ids';
import {grasp,motion,gripTiming} from './grip';

it('uses independent frames and retires the disconnected forearm on both sides of the cut',()=>{
 const manifest=JSON.parse(readFileSync('public/pv-review/acting/art.json','utf8'));
 expect(manifest).toHaveLength(8);
 for(const {id,reviewSha256,width,height,shot} of manifest){
  expect(reviewIDs(+shot)).toContain(id);
  const path=platePath(id);
  expect(path).toBe('./pv-review/acting/'+id+'.webp');
  expect(createHash('sha256').update(readFileSync('public/'+path)).digest('hex')).toEqual(reviewSha256);
  if(id in exposures)expect([width,height]).toEqual(id==='keys'?[1024,1535]:[1536,1024]);
 }
 expect(reviewIDs(25)).toEqual(['RoseConsole','keys','bridgeClean','turn']);
 for(const [key,track] of Object.entries(exposures)){
  expect(new Set(track.map(k=>k[1])).size).toBe(key==='keys'?4:6);
  for(const [t,i] of track.slice().reverse())expect(frame(key,t)).toBe(i);
 }
 expect(frame('keys',135.81)).toBe(1);
 expect(frame('turn',136.81)).toBe(2);
 expect(frame('turn',138)).toBe(5);
 expect(frame('lift',142.83)).toBe(3);
});
it('keeps the wrist fixed across the match cut, squeezes before lifting and recoils at the muzzle',()=>{
 const civil=motion(false,106),combat=motion(true,106);
 for(const key of ['near','x','y','z','roll','yaw','pitch','grip'])expect(civil[key]).toBeCloseTo(combat[key],6);
 expect(motion(false,gripTiming.debris).grip).toBe(1);
 expect(motion(false,gripTiming.raise).up).toBe(0);
 expect(motion(true,gripTiming.lock).grip).toBe(1);
 expect(motion(true,gripTiming.fire).recoil).toBe(0);
 expect(motion(true,gripTiming.fire+.08).recoil).toBeGreaterThan(.4);
 const s=grasp(true).bake();
 const sample=t=>{
  s.animate((t-106)/5);s.scene.updateMatrixWorld();s.eye.updateMatrixWorld();
  return s.scene.getObjectByName('muzzle').position.clone().setFromMatrixPosition(s.scene.getObjectByName('muzzle').matrixWorld).project(s.eye);
 };
 const a=sample(gripTiming.fire);
 expect(Math.abs(a.x)).toBeLessThan(.97);
 expect(Math.abs(a.y)).toBeLessThan(.97);
 expect(sample(gripTiming.fire+.11).x).toBeGreaterThan(a.x);
 expect(sample(gripTiming.fire)).toEqual(a);
 s.dispose();
});
