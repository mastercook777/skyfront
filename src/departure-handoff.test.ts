import {describe,expect,it} from 'vitest';
import {bakeField,bakeHorizon,terrainTexture,peripheralTexture} from './terrain-art';
import {arrivalCall,calls,radioCel} from './battle-radio';

describe('V4 battle handoff',()=>{
 for(const [label,bake,texture] of [
  ['field',bakeField,terrainTexture],
  ['horizon',bakeHorizon,peripheralTexture]
 ] as const){
  it('uses the prepared '+label+' buffer without changing battle colors',()=>{
   const pixels=bake(32,24,true);
   const prepared=texture(32,24,true,pixels),regular=texture(32,24,true);
   expect(prepared.image.data).toBe(pixels);
   expect(prepared.image.data).toEqual(regular.image.data);
   prepared.dispose();regular.dispose();
  });
 }
 it('keeps the brief out of random reports and closes Rose’s mouth in the pause and at the end',()=>{
  expect(arrivalCall).toMatchObject({id:'op.arrival',role:'operator',mood:'focus'});
  expect(calls.some(c=>c.id===arrivalCall.id)).toBe(false);
  expect([0,.6,1.4,1.6,3.016].map(t=>radioCel(arrivalCall,t))).toEqual([0,3,0,4,0]);
 });
});
