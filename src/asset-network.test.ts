import {describe,it,expect} from 'vitest';
import {jsdMirrorCandidates,firstAsset} from './asset-network';
const ref='a'.repeat(40);
describe('immutable public CDN route',()=>{
 it('uses both verified JSD origins and an exact source tag',()=>expect(jsdMirrorCandidates('op/title/pilot-motion-p3.10.json',ref)).toEqual(['https://cdn.jsdmirror.cn/cnb/heimdall-assistant/skyfront@assets-'+ref+'/op/title/pilot-motion-p3.10.json','https://cdn.jsdmirror.com/cnb/heimdall-assistant/skyfront@assets-'+ref+'/op/title/pilot-motion-p3.10.json']));
 it('rejects mutable refs, unsafe paths and executable assets',()=>{for(const p of ['../op/a.png','op/../secret','op//a','op/%2e%2e/a','assets/app.js','https://evil.test/a','op/a.png?x=1','op/a#b','op/./a'])expect(jsdMirrorCandidates(p,ref)).toEqual([]);expect(jsdMirrorCandidates('op/a.png','runtime')).toEqual([]);});
});

it('accepts the first successful source without Promise.any',async()=>{await expect(firstAsset([Promise.reject(Error('primary')),Promise.resolve('mirror')])).resolves.toBe('mirror');await expect(firstAsset([Promise.reject(Error('primary')),Promise.reject(Error('mirror'))])).rejects.toThrow();});

it('allows only runtime voice report and radio files, never clean or review assets',()=>{expect(jsdMirrorCandidates('voice-lab/rehearsal-r12/report.json',ref)).toHaveLength(2);expect(jsdMirrorCandidates('voice-lab/p01-r11/pilot.takedown.c1-radio.mp3',ref)).toHaveLength(2);for(const path of ['voice-lab/catalog.json','voice-lab/p01-r11/report.json','voice-lab/p01-r11/a-clean.mp3','voice-lab/p01-r11/../x-radio.mp3'])expect(jsdMirrorCandidates(path,ref)).toEqual([]);});

it('limits C02 mirror candidates to radio takes and production portraits',()=>{
 for(const path of ['comms/front-c01.webp','comms/win-c02.webp','comms/danger-c02.webp','voice-review/p02-r7/radio/14-pilot.takedown.a.mp3'])
  expect(jsdMirrorCandidates(path,ref)).toHaveLength(2);
 for(const path of ['comms/win-c01.webp','voice-review/p02-r7/playlist.json','voice-review/p02-r7/clean/14-pilot.takedown.a.mp3'])
  expect(jsdMirrorCandidates(path,ref)).toEqual([]);
});
