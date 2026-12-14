import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
for(const [path,limit] of [['AGENTS.md',3072],['docs/CURRENT.md',1536]])test(path+' mandatory context budget',()=>{
 const bytes=readFileSync(new URL('../'+path,import.meta.url)).byteLength;
 assert.ok(bytes<=limit,path+' '+bytes+' bytes exceeds '+limit+'; archive or move detail into the owning module');
});

// Review screenshots are files uploaded by CI, never inline image payloads.
for(const name of readdirSync(new URL('.',import.meta.url)).filter(name=>name.endsWith('-review.mjs')))test(name+' artifact-only screenshots',()=>{
 const source=readFileSync(new URL(name,import.meta.url),'utf8');
 assert.doesNotMatch(source,/\.toString\(\s*['"]base64['"]\s*\)|data:image\/[^\s]+;base64,/i,'Do not encode screenshots into CI logs; save to review artifact directory');
});
