import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
for(const [path,limit] of [['AGENTS.md',3072],['docs/CURRENT.md',1536]])test(path+' mandatory context budget',()=>{
 const bytes=readFileSync(new URL('../'+path,import.meta.url)).byteLength;
 assert.ok(bytes<=limit,path+' '+bytes+' bytes exceeds '+limit+'; archive or move detail into the owning module');
});
