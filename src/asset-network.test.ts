import {describe,it,expect} from 'vitest';
import {jsdMirrorCandidates,firstAsset} from './asset-network';
const ref='a'.repeat(40);
describe('immutable public CDN route',()=>{
 it('uses both verified JSD origins and an exact source tag',()=>expect(jsdMirrorCandidates('op/title/pilot-motion-p3.10.json',ref)).toEqual(['https://cdn.jsdmirror.cn/cnb/heimdall-assistant/skyfront@assets-'+ref+'/op/title/pilot-motion-p3.10.json','https://cdn.jsdmirror.com/cnb/heimdall-assistant/skyfront@assets-'+ref+'/op/title/pilot-motion-p3.10.json']));
 it('rejects mutable refs, unsafe paths and executable assets',()=>{for(const p of ['../op/a.png','op/../secret','op//a','op/%2e%2e/a','assets/app.js','https://evil.test/a','op/a.png?x=1','op/a#b','op/./a'])expect(jsdMirrorCandidates(p,ref)).toEqual([]);expect(jsdMirrorCandidates('op/a.png','runtime')).toEqual([]);});
});

it('accepts the first successful source without Promise.any',async()=>{await expect(firstAsset([Promise.reject(Error('primary')),Promise.resolve('mirror')])).resolves.toBe('mirror');await expect(firstAsset([Promise.reject(Error('primary')),Promise.reject(Error('mirror'))])).rejects.toThrow();});
