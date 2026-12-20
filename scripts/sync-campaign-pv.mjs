import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const read=p=>readFileSync(p,'utf8').replace(/\r\n/g,'\n');
const rows=s=>s.split('\n').filter(l=>/^\| (?!ID )(?:\d\d|[A-Z0-9]+) \|/.test(l)).map(l=>l.slice(1,-1).split('|').map(v=>v.trim()));
const time=s=>{assert.match(s,/^\d\d:[0-5]\d$/);return +s.slice(0,2)*60 + +s.slice(-2)};
const assets=rows(read('docs/modules/campaign-pv.md')).map(r=>{assert.equal(r.length,4);const [id,name,type,detail]=r;return {id,name,type,detail}});
const keys=new Set(assets.map(a=>a.id));assert.equal(keys.size,assets.length);
const used=new Set();let end=0,count=0;
function script(s,i){
 const [title,note]=s.split('\n');
 assert.equal(+title.slice(0,2),i+1);assert.ok(note?.trim());
 const voice=[];
 for(const line of s.split('\n').filter(l=>l.startsWith('> '))){
  const t=line.slice(2),pos=t.indexOf('｜');
  if(pos>=0)voice.push({speaker:t.slice(0,pos),lines:[]});
  assert.ok(voice.length&&t.slice(pos+1).trim(),title);
  voice.at(-1).lines.push(t.slice(pos+1));
 }
 assert.ok(voice.length);
 return {title,note,voice};
}
const chapters=path=>read(path).split(/^## /m).filter(s=>/^\d\d · /.test(s));
const english=chapters('docs/narrative/PV-EN.md').map(script);
assert.equal(english.length,7);
const acts=chapters('docs/narrative/PV.md').map((s,i)=>{
 const {title,note,voice}=script(s,i);
 const en=english[i],speakers=items=>items.map(v=>v.speaker);
 assert.deepEqual(speakers(voice),i===6?['多年后的 Ash','Rose','年轻的 Ash']:['多年后的 Ash']);
 assert.deepEqual(speakers(en.voice),i===6?['ASH — NARRATION','ROSE — RADIO','ASH — RADIO · PART I']:['ASH — NARRATION']);
 const shots=rows(s).map(r=>{
  assert.equal(r.length,7);const [id,tc,mode,name,view,sound,refs]=r;
  assert.equal(+id,++count);const [a,b]=tc.split('–').map(time);
  assert.equal(a,end);assert.ok(b>a);end=b;
  const ids=refs.split(' ');for(const k of ids){assert.ok(keys.has(k),k);used.add(k)}
  return {id,tc,mode,name,view,sound,ids};
 });
 assert.ok(shots.length);return {title,note,voice,english:en,shots};
});
assert.equal(acts.length,7);assert.equal(count,28);assert.equal(assets.filter(a=>/^CG\d\d$/.test(a.id)).length,15);assert.deepEqual(used,keys);
const dest='public/campaign-pv-data.json',json=JSON.stringify({acts,assets,duration:end},null,2)+'\n';
if(process.argv.includes('--check'))assert.ok(read(dest)===json,'Refresh PV data with node scripts/sync-campaign-pv.mjs');
else writeFileSync(dest,json);
console.log('PV:',acts.length,'acts,',count,'shots,',end,'seconds,',assets.length,'assets');
// A compact edit for playback. Production identities and performance notes stay on the board.
const phrases=voice=>voice.flatMap(({lines},track)=>lines.map(text=>({text,track})));
const cut=acts.map(({title,shots,voice,english})=>({
 id:title.slice(0,2),title,
 shots:shots.map(({id,tc,name,ids})=>{
  const [start,end]=tc.split('–').map(time);
  return {id,start,end,name,ids};
 }),
 lines:phrases(voice),en:phrases(english.voice)
}));
const file='src/pv/cut.json',content=JSON.stringify(cut,null,2)+'\n';
if(process.argv.includes('--check'))assert.equal(read(file),content,'Regenerate the PV edit');
else writeFileSync(file,content);
