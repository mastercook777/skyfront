import assert from 'node:assert/strict';
import {existsSync,readFileSync,readdirSync,statSync} from 'node:fs';
import {Script} from 'node:vm';
const html=readFileSync('public/workspace.html','utf8');
new Script(readFileSync('public/workspace.js','utf8'));
const snapshots=JSON.parse(readFileSync('scripts/build-history.mjs','utf8').match(/const snapshots=(\[[\s\S]*?\]);/)[1]);
const builtRoutes=new Set(snapshots.flatMap(s=>[s.entry,...(s.routes??[])].map(entry=>'history/'+s.id+'/'+entry)));
const ids=[...html.matchAll(/data-id="([^"]+)"/g)].map(m=>m[1]);
assert.equal(new Set(ids).size,ids.length);
const navCount=(id)=>Number(html.match(new RegExp('data-filter="'+id+'"[^>]*>[^<]+<span>(\\d+)</span>'))?.[1]);
assert.equal(navCount('all'),ids.length,'All-workspaces count must match card count');
for(const m of html.matchAll(/<section class="group" id="([^"]+)">([\s\S]*?)<\/section>/g)) {const count=[...m[2].matchAll(/data-id="([^"]+)"/g)].length;assert.equal(navCount(m[1]),count,'Category count: '+m[1]);assert.ok(m[2].includes(count+' 个入口'),'Section count: '+m[1]);}
for(const m of html.matchAll(/data-demo="([^"]+)"/g))assert.ok(ids.includes(m[1]),'Unknown demo card: '+m[1]);
for(const id of ['campaign-development','campaign-f0','breakwater','departure','bastion-match','radio','result-review','down-review','sfx','development-history','pre-astra'])assert.ok(ids.includes(id),'Missing key workspace: '+id);
for(const match of html.matchAll(/href="\.\/([^"]*)"/g)){const path=match[1].split(/[?#]/)[0];if(!path)continue;if(builtRoutes.has(path))continue;assert.ok(existsSync(path)||existsSync('public/'+path),'Missing workspace destination: '+path);if(existsSync('public/'+path)&&statSync('public/'+path).isDirectory())assert.ok(existsSync('public/'+path+'/index.html'));}
for(const route of ['./breakwater.html?role=commander','./breakwater.html?role=pilot','./map-development.html','./campaign-development.html','./campaign-lab.html','./balance.html','./vanguard.html','./history.html','./op-v2u.html','./op-v2t.html','./op-v2s.html','./op-v2r.html','./op-v2.html','./sortie.html?cast=new','./battle-sortie.html?cast=new'])assert.ok(html.includes('href="'+route+'"'),'Missing review '+route);
for(const route of ['./hangar.html?departure=1&amp;board=1','./game-astra.html?model=bastion&amp;battle=1&amp;camera=battle','./game.html?prepare=1&amp;rival=bastion','./game.html?resultReview=1','./game.html?downReview=1','./radio.html','./sfx-lab/','./history.html#menu','./history/pre-astra-05190/index.html','./history/pre-astra-05190/game.html?prepare=1'])assert.ok(html.includes('href="'+route+'"'),'Missing current review '+route);
assert.ok(existsSync('public/workspace.css'));assert.ok(existsSync('public/history.css'));const campaign=readFileSync('public/campaign-development.html','utf8');
for(const id of ['baseline','foundation','art-quality','narrative-production','f0-evidence','pipeline','lifeline','acceptance','record'])assert.ok(campaign.includes('id="'+id+'"'),'Campaign missing section: '+id);
const campaignIds=new Set([...campaign.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]));
for(const m of campaign.matchAll(/href="#([^"]+)"/g))assert.ok(campaignIds.has(m[1]),'Missing campaign anchor: '+m[1]);
for(const m of campaign.matchAll(/href="\.\/([^"]+)"/g)){const path=m[1].split(/[?#]/)[0];assert.ok(existsSync('public/'+path)||existsSync(path),'Missing campaign destination: '+path);}
assert.ok(campaign.includes('href="./workspace.html#campaign"'),'Campaign return link missing');
console.log('Workspace destinations and JS syntax verified');

import {execFileSync} from 'node:child_process';
assert.ok(ids.includes('campaign-pv'));
for(const path of readdirSync('public/pv-review',{recursive:true})){
 assert.ok(!/\.mp4$/i.test(path),'Keep PV recordings out of public assets: '+path);
}
for(const path of ['campaign-pv.html',...['index','sky','ending'].map(name=>'pv-review/listening/'+name+'.html')]){
 assert.doesNotMatch(readFileSync('public/'+path,'utf8'),/\.mp4\b/i,'Use live playback in '+path);
}
for(const href of ['./campaign-pv-studio.html','./?preview=lifeline-pv']){
 assert.ok(html.includes('href="'+href+'"'));
 assert.ok(readFileSync('public/campaign-pv.html','utf8').includes('href="'+href+'"'));
}
assert.ok(campaign.includes('href="./campaign-pv.html"'));
new Script(readFileSync('public/campaign-pv.js','utf8'));
assert.ok(existsSync('docs/briefs/campaign-pv.md'));
execFileSync(process.execPath,['scripts/sync-campaign-pv.mjs','--check'],{stdio:'inherit'});
