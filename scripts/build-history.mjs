// Immutable demo snapshots. Build with the already installed, matching dependencies.
import {execFileSync} from 'node:child_process';
import {existsSync,readFileSync,writeFileSync,mkdirSync,mkdtempSync,cpSync,rmSync,symlinkSync,readdirSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {tmpdir} from 'node:os';
import assert from 'node:assert/strict';
const root=process.cwd(),cache=resolve('.history-cache'),out=resolve('dist/history');
const snapshots=[
  {
    "id": "match-010",
    "version": "0.1.0",
    "sha": "8653101e4005e63b29160ad1d6f1d68ee0a4a19b",
    "entry": "index.html"
  },
  {
    "id": "opening-052",
    "version": "0.5.2",
    "sha": "3d1dfd9a140dbc837b62d0f6ffa7129116705400",
    "entry": "op.html"
  },
  {
    "id": "sortie-057",
    "version": "0.5.7",
    "sha": "48bd63809199c503b65283c2217c75b48d5ffa14",
    "entry": "sortie.html"
  },
  {
    "id": "animatic-0524",
    "version": "0.5.24",
    "sha": "ed5d62ad0285df2521ed5e79a3ea28df865d8ebd",
    "entry": "sortie.html"
  },
  {
    "id": "vanguard-016",
    "version": "0.1.6",
    "sha": "df0417e94655676f82d373b27a5faae0b9a00599",
    "entry": "index.html"
  },
  {
    "id": "vanguard-017",
    "version": "0.1.7",
    "sha": "a72a84bedf2f911158acc04ab2d8d8b2ec203c36",
    "entry": "index.html"
  },
  {
    "id": "vanguard-0199",
    "version": "0.1.99",
    "sha": "de02a9c6de1f4f887b1bb0ea8f7ea49c41b9909f",
    "entry": "index.html"
  },
  {
    "id": "title-0561",
    "version": "0.5.61",
    "sha": "b0b5f562ed09ca45c818f3d33c079c205e5f5ea6",
    "entry": "sortie.html"
  },
  {
    "id": "hub-0588",
    "version": "0.5.88",
    "sha": "cdb2bdf2184ae31f5ddec3221beff005acab070b",
    "entry": "hangar.html"
  },
  {
    "id": "hub-05101",
    "version": "0.5.101",
    "sha": "f42aff30da7a7303686de396293ee661c7f08ec3",
    "entry": "hangar.html"
  },
  {
    "id": "hub-05107",
    "version": "0.5.107",
    "sha": "4581e20c2b8fdfac1aa59d4f6297225b5867240b",
    "entry": "hangar.html"
  },
  {
    "id": "hub-05143",
    "version": "0.5.143",
    "sha": "6486877daa0fc876212a138c27663795ba4cb7f8",
    "entry": "hangar.html"
  },
  {
    "id": "pre-astra-05190",
    "version": "0.5.190",
    "sha": "80c5867d21727f022588fd0c7946ecde240eef5a",
    "entry": "index.html",
    "routes": [
      "sortie.html",
      "hangar.html",
      "game.html",
      "battle-sortie.html"
    ]
  }
];
const run=(cmd,args,cwd=root)=>execFileSync(cmd,args,{cwd,stdio:'inherit'});
const pkg=JSON.parse(readFileSync('package.json','utf8'));
const scope=(id)=>`// Storage isolation only; historical art, gameplay and timeline remain untouched.
(()=>{const prefix='skyfront.history.${id}:';const p=Storage.prototype,g=p.getItem,s=p.setItem,r=p.removeItem,k=p.key; 
p.getItem=function(key){return g.call(this,prefix+key)};p.setItem=function(key,value){return s.call(this,prefix+key,value)};p.removeItem=function(key){return r.call(this,prefix+key)};p.clear=function(){for(let i=this.length-1;i>=0;i--){const name=k.call(this,i);if(name&&name.startsWith(prefix))r.call(this,name)}};
if(typeof IDBFactory!=='undefined'){const p=IDBFactory.prototype,o=p.open,d=p.deleteDatabase;p.open=function(name,...args){return o.call(this,prefix+name,...args)};p.deleteDatabase=function(name){return d.call(this,prefix+name)};}
})();`;
function verify(dir,s){
 const meta=JSON.parse(readFileSync(join(dir,'archive.json'),'utf8'));
 assert.equal(meta.sha,s.sha);assert.equal(meta.version,s.version);
 for(const entry of [s.entry,...(s.routes??[])]){
  const html=readFileSync(join(dir,entry),'utf8');
  assert.ok(html.includes('./archive-storage.js'),'Missing isolated storage '+entry);
  const assets=[...html.matchAll(/src="\.\/assets\/([^"]+\.js)"/g)];
  assert.ok(assets.length,'Missing built entry script '+s.id+'/'+entry);
  for(const [,asset] of assets)assert.ok(existsSync(join(dir,'assets',asset)),'Missing built script '+asset);
 }
 if(s.routes)assert.equal(JSON.parse(readFileSync(join(dir,'version.json'),'utf8')).version,s.version,'Frozen version manifest');
}
mkdirSync(cache,{recursive:true});mkdirSync(out,{recursive:true});
const history=readFileSync('public/history.html','utf8');
for(const s of snapshots){
 assert.ok(history.includes('./history/'+s.id+'/'+s.entry));
 const saved=join(cache,s.id);
 let valid=false;
 try{verify(saved,s);valid=true;}catch{}
 if(!valid){
  rmSync(saved,{recursive:true,force:true});
  const temp=mkdtempSync(join(tmpdir(),'skyfront-history-')),checkout=join(temp,'checkout');
  try{
   // Full-history Pages checkout already contains these commits. A depth=1
   // fetch would mark the complete repository shallow and truncate stats.
   try{execFileSync('git',['cat-file','-e',s.sha+'^{commit}'],{cwd:root,stdio:'ignore'});}
   catch{run('git',['fetch','--no-tags','--depth=1','origin',s.sha]);}
   run('git',['worktree','add','--detach',checkout,s.sha]);
   const old=JSON.parse(readFileSync(join(checkout,'package.json'),'utf8'));
   assert.equal(old.version,s.version);
   for(const [name,version] of Object.entries({...old.dependencies,...old.devDependencies}))assert.equal(pkg.dependencies?.[name]??pkg.devDependencies?.[name],version,'Dependency mismatch '+name);
   symlinkSync(join(root,'node_modules'),join(checkout,'node_modules'),'dir');
   // Old control-flow narrowing treats match.outcome as never after update().
   // A type-only assertion emits identical JavaScript; keep original gameplay.
   const mainPath=join(checkout,'src/main.ts'),main=readFileSync(mainPath,'utf8');
   const typed=main.replaceAll('match.outcome.toUpperCase()','(match.outcome as string).toUpperCase()');
   if(typed!==main)writeFileSync(mainPath,typed);
   run('npm',['run','build'],checkout);
   const dist=join(checkout,'dist');
   writeFileSync(join(dist,'archive-storage.js'),scope(s.id));
   for(const name of readdirSync(dist).filter(n=>n.endsWith('.html'))){
    const path=join(dist,name);let html=readFileSync(path,'utf8');
    assert.ok(html.includes('<head>'),'Missing head '+name);
    html=html.replace('<head>','<head><script src="./archive-storage.js"></script>');
    writeFileSync(path,html);
   }
   writeFileSync(join(dist,'archive.json'),JSON.stringify(s));
   verify(dist,s);cpSync(dist,saved,{recursive:true});
  }finally{
   if(existsSync(checkout))run('git',['worktree','remove','--force',checkout]);
   rmSync(temp,{recursive:true,force:true});
  }
 }
 verify(saved,s);cpSync(saved,join(out,s.id),{recursive:true});
 console.log('SKYFRONT_ARCHIVE_BUILT',s.id,s.sha);
}
