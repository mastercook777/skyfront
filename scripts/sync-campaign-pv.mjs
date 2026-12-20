import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const read=p=>readFileSync(p,'utf8').replace(/\r\n/g,'\n');
const rows=s=>s.split('\n').filter(l=>/^\| (?!ID )(?:\d\d|[A-Z0-9]+) \|/.test(l)).map(l=>l.slice(1,-1).split('|').map(v=>v.trim()));
const time=s=>{assert.match(s,/^\d\d:[0-5]\d$/);return +s.slice(0,2)*60 + +s.slice(-2)};
const assets=rows(read('docs/modules/campaign-pv.md')).map(r=>{assert.equal(r.length,4);const [id,name,type,detail]=r;return {id,name,type,detail}});
const keys=new Set(assets.map(a=>a.id));assert.equal(keys.size,assets.length);
const used=new Set();let end=0,count=0;
const acts=read('docs/narrative/PV.md').split(/^## /m).filter(s=>/^\d\d · /.test(s)).map((s,i)=>{
 const [title,note]=s.split('\n');assert.equal(+title.slice(0,2),i+1);
 const voice=[];
 for(const line of s.split('\n').filter(l=>l.startsWith('> '))){
  const t=line.slice(2),pos=t.indexOf('｜');
  if(pos>=0)voice.push({speaker:t.slice(0,pos),lines:[]});
  voice.at(-1).lines.push(t.slice(pos+1));
 }
 assert.ok(voice.length);
 const shots=rows(s).map(r=>{
  assert.equal(r.length,7);const [id,tc,mode,name,view,sound,refs]=r;
  assert.equal(+id,++count);const [a,b]=tc.split('–').map(time);
  assert.equal(a,end);assert.ok(b>a);end=b;
  const ids=refs.split(' ');for(const k of ids){assert.ok(keys.has(k),k);used.add(k)}
  return {id,tc,mode,name,view,sound,ids};
 });
 assert.ok(shots.length);return {title,note,voice,shots};
});
assert.equal(acts.length,7);assert.equal(count,28);assert.equal(assets.filter(a=>/^CG\d\d$/.test(a.id)).length,15);assert.deepEqual(used,keys);
const dest='public/campaign-pv-data.json',json=JSON.stringify({acts,assets,duration:end},null,2)+'\n';
if(process.argv.includes('--check'))assert.ok(read(dest)===json,'Refresh PV data with node scripts/sync-campaign-pv.mjs');
else writeFileSync(dest,json);
console.log('PV:',acts.length,'acts,',count,'shots,',end,'seconds,',assets.length,'assets');
