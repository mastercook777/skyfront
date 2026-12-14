import {test} from 'node:test';
import assert from 'node:assert/strict';
import {classify,FULL} from './release-scope.mjs';
test('L1 only known local presentation, docs and version',()=>{assert.deepEqual(classify(['src/hangar.css','package.json','docs/CURRENT.md']).suites,['unit']);assert.equal(classify(['src/hangar.css']).level,'L1');});
test('L2 missile lock gets required battle and SIM tests',()=>{assert.deepEqual(classify(['src/lock-display.ts']).suites,['unit','runtime','lock']);});
test('L2 combines distinct module suites, never drops requirements',()=>{assert.deepEqual(classify(['src/lock-display.ts','src/live-comms.ts']).suites,['unit','runtime','comms','lock','live-entry']);});
test('shared paths, unknown, dependency or CI changes require L3',()=>{for(const path of ['src/entry.ts','src/runtime-audio.ts','src/audio.ts','src/asset-network.ts','.github/workflows/ci.yml','scripts/release-online.mjs','src/unknown.ts','package-lock.json']){assert.deepEqual(classify([path]).suites,FULL,path);}assert.equal(classify(['package.json'],{packageVersionOnly:false}).level,'L3');});
test('requested tier can raise but never lower',()=>{assert.equal(classify(['src/hangar.css'],{raise:2}).level,'L2');assert.deepEqual(classify(['src/hangar.css'],{raise:3}).suites,FULL);assert.equal(classify(['src/entry.ts'],{raise:1}).level,'L3');assert.deepEqual(classify([],{full:true}).suites,FULL);});
