import assert from 'node:assert/strict';
import {existsSync,readFileSync,statSync} from 'node:fs';
import {Script} from 'node:vm';
const html=readFileSync('public/workspace.html','utf8');
new Script(readFileSync('public/workspace.js','utf8'));
const ids=[...html.matchAll(/data-id="([^"]+)"/g)].map(m=>m[1]);
assert.equal(ids.length,29);assert.equal(new Set(ids).size,ids.length);
for(const match of html.matchAll(/href="\.\/([^"]*)"/g)){const path=match[1].split(/[?#]/)[0];if(!path)continue;assert.ok(existsSync(path)||existsSync('public/'+path),'Missing workspace destination: '+path);if(existsSync('public/'+path)&&statSync('public/'+path).isDirectory())assert.ok(existsSync('public/'+path+'/index.html'));}
for(const route of ['./balance.html','./vanguard.html','./history.html','./op-v2u.html','./op-v2t.html','./op-v2s.html','./op-v2r.html','./op-v2.html','./sortie.html?cast=new','./battle-sortie.html?cast=new'])assert.ok(html.includes('href="'+route+'"'),'Missing cast review '+route);
assert.ok(existsSync('public/workspace.css'));assert.ok(existsSync('public/history.css'));console.log('Workspace destinations and JS syntax verified');
