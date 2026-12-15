// Generate source-grounded statistics for the published archive, not a live API dependency.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync,writeFileSync,readdirSync,existsSync} from 'node:fs';
import {join} from 'node:path';
const git=(...args)=>execFileSync('git',args,{encoding:'utf8',maxBuffer:64*1024*1024}).trim();
assert.equal(git('rev-parse','--is-shallow-repository'),'false','Archive statistics require complete Git ancestry');
const release=JSON.parse(readFileSync('package.json','utf8')).version;
const roots=git('rev-list','--max-parents=0','HEAD').split(/\s+/);
const start=Math.min(...roots.map(sha=>Number(git('show','-s','--format=%ct',sha))));
const end=Number(git('show','-s','--format=%ct','HEAD'));
const day=timestamp=>new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Singapore',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(timestamp*1000));
const from=day(start),to=day(end);
const days=Math.round((Date.parse(to)-Date.parse(from))/86400000)+1;
assert.ok(days>=1&&Number.isFinite(days));
const commits=Number(git('rev-list','--count','HEAD'));
const patch=git('log','--first-parent','--diff-merges=first-parent','--format=','--no-ext-diff','--no-textconv','-p','HEAD','--','package.json');
const versions=new Set([release]);
for(const line of patch.split('\n'))if(line.startsWith('+')&&!line.startsWith('+++'))for(const match of line.matchAll(/"version"\s*:\s*"([^"]+)"/g))versions.add(match[1]);
assert.ok(versions.size>1&&versions.size<=commits);
const workspace=readFileSync('dist/workspace.html','utf8');
const workspaces=new Set([...workspace.matchAll(/data-id="([^"]+)"/g)].map(m=>m[1])).size;
const snapshots=readdirSync('dist/history',{withFileTypes:true}).filter(d=>d.isDirectory()&&existsSync(join('dist/history',d.name,'archive.json'))).length;
assert.ok(workspaces>0&&snapshots>0);
const stats={days,versions:versions.size,commits,workspaces,snapshots,release};
let html=readFileSync('dist/history.html','utf8');
for(const [id,value] of Object.entries(stats)){
 const marker='data-stat="'+id+'">—</strong>';
 assert.ok(html.includes(marker),'Missing stat marker '+id);
 html=html.replace(marker,'data-stat="'+id+'">'+(typeof value==='number'?value.toLocaleString('en-US'):'v'+value)+'</strong>');
}
html=html.replace('统计随线上发布更新',from+' 至 '+to+'（UTC+8，按本次发布提交日期统计）');
assert.ok(!html.includes('>—</strong>'));
writeFileSync('dist/history.html',html);
console.log('SKYFRONT_ARCHIVE_STATS',JSON.stringify({from,to,...stats}));
