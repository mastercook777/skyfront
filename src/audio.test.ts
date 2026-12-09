import {describe,it,expect} from 'vitest';
import {soundDesign,spatialMix} from './audio';
describe('battle audio recipes',()=>{
 it('uses distinct recorded gunfire, cannon and explosion layers',()=>{expect(soundDesign.bullet[0].id).toBe('rifle');expect(soundDesign.shell[0].id).toBe('tank');expect(soundDesign.artillery[0].id).toBe('cannon');expect(soundDesign.explosion[0].id).toBe('boom');expect(soundDesign.impact[0].id).toBe('impact');});
 it('transformation is an ordered mechanical sequence, not a tone sweep',()=>{const a=soundDesign.transform;expect(a.map(x=>x.id)).toEqual(['clank','servo','clank']);expect(a.map(x=>x.delay??0)).toEqual([0,.08,.48]);});
 it('attenuates and filters distant sound without eliminating near sound',()=>{expect(spatialMix(0).gain).toBe(1);expect(spatialMix(30).gain).toBeLessThan(spatialMix(10).gain);expect(spatialMix(30).cutoff).toBeLessThan(spatialMix(10).cutoff);expect(spatialMix(100).gain).toBeGreaterThan(0);});
 it('keeps all layers bounded and playable',()=>{for(const layers of Object.values(soundDesign))for(const l of layers){expect(l.gain).toBeGreaterThan(0);expect(l.gain).toBeLessThanOrEqual(1);expect(l.rate).toBeGreaterThan(0);expect(l.delay??0).toBeGreaterThanOrEqual(0);if(l.duration!==undefined)expect(l.duration).toBeGreaterThan(0);}});
});
