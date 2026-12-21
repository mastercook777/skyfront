// Replay the original camera, acting, sound cues and edit from source.
// Only data and code blobs are read from the pins. No checkout or old build
// scripts, no copied art/audio, and no archive payload on the normal route.
import {execFileSync} from 'node:child_process';
import {posix,basename} from 'node:path';
import {mkdirSync,readdirSync,unlinkSync,writeFileSync} from 'node:fs';
import {build} from 'esbuild';

const pins=[
 'd16fd7fde456fb5f23d53a869cb8cd8818a4a280',
 'a929dad8c290400af1f36f3b22add0d71e5c0f57',
 '0934655c94f5bfe643379da17283b11bf672af77',
 '736a40ea00143c127eb120d2090e0865e06f15e3',
 'f0d25c85f750d96fd3cce3bc6d029d443ee6c260',
 'd3f9d33556a68d6acfafd0c953d2650825de55c0',
 'a9f8955a574f4a9839b1997c5cd7c3660f4b438f',
 'a33f7598747ce29614c871f65d42d724ab0760fe',
 'eec83d25f099c5fa004122ffacd8a49709058a8d',
 '4ce9eb7114e75186f9bce6532223184e40b3a036'
];
const git=(args,input)=>execFileSync('git',args,{input,maxBuffer:128*1024*1024,stdio:['pipe','pipe','pipe']});
const files=new Map(),objects=new Set();
for(const [i,pin] of pins.entries()){
 let tree;
 try{tree=git(['ls-tree','-r',pin,'--','src','package.json']).toString()}
 catch(e){
  if(process.env.GITHUB_WORKFLOW==='Build and deploy')throw e;
  console.warn('PV archive needs full Git history. Current Studio remains available.');
  process.exit(0);
 }
 for(const row of tree.trim().split('\n')){
  const [,sha,path]=row.match(/ blob (\w+)\t(.+)/)??[];
  if(!sha||!/\.(ts|json|css)$/.test(path)||path.includes('.test.'))continue;
  files.set('p'+(i+1)+'/'+path,sha);
  objects.add(sha);
 }
}
const batch=git(['cat-file','--batch'],[...objects].join('\n')+'\n');
const blobs=new Map();
for(let offset=0;offset<batch.length;){
 const at=batch.indexOf(10,offset);
 const [id,type,len]=batch.toString('ascii',offset,at).split(' ');
 if(type!=='blob')throw Error('Missing PV history blob '+id);
 blobs.set(id,batch.subarray(at+1,at+1+Number(len)));
 offset=at+2+Number(len);
}
const text=path=>blobs.get(files.get(path)).toString();
const entries=Object.fromEntries(pins.map((_,i)=>['p'+(i+1),'p'+(i+1)+'/src/pv/studio.ts']));
entries.listening='p4/listening';
const result=await build({
 write:false,
 entryPoints:entries,outdir:'public/pv-archive',bundle:true,splitting:true,format:'esm',target:'es2022',
 minify:true,legalComments:'inline',define:{'import.meta.env':'{}'},
 plugins:[{name:'pv-source',setup(b){
  b.onResolve({filter:/^p\d+\//},a=>({path:a.path,namespace:'pv'}));
  b.onResolve({filter:/^\./,namespace:'pv'},a=>{
   if(a.kind==='url-token')return {path:a.path,external:true};
   const path=posix.join(posix.dirname(a.importer),a.path);
   return {path:files.has(path)?path:path+'.ts',namespace:'pv'};
  });
  b.onLoad({filter:/.*/,namespace:'pv'},({path})=>{
   if(path===entries.listening)return {contents:[
    'export {Picture} from "./src/pv/picture";',
    'export {PlateReview} from "./src/pv/plate-review";',
    'export {at,en,studioLines,validate} from "./src/pv/edit";'
   ].join('\n')};
   const edition=path.split('/')[0];
   let contents=text(path);
   const loader=posix.extname(path).slice(1);
   if(loader==='css')contents=contents.replaceAll("url('/op/","url('../op/");
   if(path.endsWith('/studio.ts')){
    const version=JSON.parse(text(edition+'/package.json')).version;
    contents=contents.replace(/<small>.*?v\$\{build\}<\/small>/,'<small>'+edition.toUpperCase()+' · 历史回看 · v${build}</small>').replace('const build=__SKYFRONT_VERSION__;', 'const build='+JSON.stringify(version)+';')
     .replace(/\.\/pv-review\/[^'"]+\.mp4/g,'./campaign-pv-studio.html?plates=1&lang=en&archive='+edition+'&listen=foley');
   }
   return {contents,loader,resolveDir:process.cwd()};
  });
  b.onResolve({filter:/.*/,namespace:'pv'},a=>a.kind==='url-token'?{path:a.path,external:true}:undefined);
 }}],metafile:true
});
const out='public/pv-archive';
mkdirSync(out,{recursive:true});
const current=new Set();
for(const f of result.outputFiles){
 current.add(basename(f.path));
 writeFileSync(f.path,f.contents);
}
for(const name of readdirSync(out)){
 if(/^(?:chunk|rig)-[A-Z0-9]{8}\.js$/.test(name)&&!current.has(name))unlinkSync(out+'/'+name);
}
console.log('PV history: 10 cuts + listening picture,',Object.values(result.metafile.outputs).reduce((n,f)=>n+f.bytes,0),'bytes');
