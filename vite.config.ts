import {defineConfig,type HtmlTagDescriptor} from 'vite';
import pkg from './package.json';
import {runtimeComms} from './scripts/runtime-comms.mjs';
import {createHash} from 'node:crypto';
import {existsSync,readdirSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
// Hash the actual public runtime files after prebuild; never trust foreign asset bytes.
const assetHashes:Record<string,string>={};
function hashAssets(path:string){const dir=join('public',path);if(!existsSync(dir))return;for(const entry of readdirSync(dir,{withFileTypes:true})){const name=path+'/'+entry.name;if(entry.isDirectory())hashAssets(name);else if(entry.isFile()&&/\.(webp|png|jpe?g|svg|json|mp3|wav|ogg|m4a)$/i.test(name))assetHashes[name]=createHash('sha256').update(readFileSync(join('public',name))).digest('hex');}}
for(const path of ['op','ui','hub','audio'])hashAssets(path);
// These flight-deck assets are served on the primary origin, not the CDN.
for(const path of ['bastion-departure','sfx-lab/r4'])hashAssets(path);
for(const path of ['sfx-lab/r3/W2.wav','sfx-lab/r5/K2.wav']){
 const file=join('public',path);
 if(existsSync(file))assetHashes[path]=createHash('sha256').update(readFileSync(file)).digest('hex');
}
for(const path of runtimeComms('public'))assetHashes[path]=createHash('sha256').update(readFileSync(join('public',path))).digest('hex');
const versionManifest=JSON.stringify({version:pkg.version});
export default defineConfig({
 base:'./',
 build:{rollupOptions:{input:{redSpan:'red-span.html',pv:'campaign-pv-studio.html',campaignLab:'campaign-lab.html',battleMusic:'battle-music.html',breakwater:'breakwater.html',main:'index.html',game:'game.html',balance:'balance.html',astraPlayground:'game-astra.html',bastion:'bastion.html',vanguard:'vanguard.html',motion:'motion.html',wingman:'wingman.html',hangar:'hangar.html',opening:'op.html',sortie:'sortie.html',opV2:'op-v2.html',opV2R:'op-v2r.html',opV2S:'op-v2s.html',opV2T:'op-v2t.html',opV2U:'op-v2u.html',battleSortie:'battle-sortie.html',dialogue:'dialogue.html',comms:'comms.html',voiceRose:'voice-rose.html',radio:'radio.html',roseMouth:'rose-mouth.html',hud:'hud.html'}}},
 define:{__SKYFRONT_VERSION__:JSON.stringify(pkg.version),__SKYFRONT_ASSET_HASHES__:JSON.stringify(assetHashes)},
 plugins:[{
  name:'opening-lab-markup',
  transformIndexHtml:{order:'pre',handler(html,ctx){
   if(!ctx.path.endsWith('/op-v2.html')&&!ctx.path.endsWith('/op-v2r.html')&&!ctx.path.endsWith('/op-v2s.html')&&!ctx.path.endsWith('/op-v2t.html')&&!ctx.path.endsWith('/op-v2u.html'))return html;
   // Reuse just the controls and stage. Never mount the production page script.
   const stage=readFileSync('sortie.html','utf8').match(/<section id="stage"[\s\S]*?<\/footer>(?=<\/main>)/);
   if(!stage)throw Error('Opening markup missing');
   return html.replace('<!-- opening -->',stage[0]);
  }}
 },{
  name:'skyfront-version',
  transformIndexHtml:{order:'post',handler(html,ctx){
   const versioned=html.replaceAll('__SKYFRONT_BUILD_VERSION__',pkg.version);
   if(!/\/(index|sortie|hangar|game|breakwater|campaign-lab)\.html$/.test(ctx.path)&&ctx.path!=='/')return versioned;
   const tags:HtmlTagDescriptor[]=[{tag:'meta',attrs:{name:'skyfront-release',content:pkg.version},injectTo:'head'},{tag:'style',attrs:{id:'scene-transit-style'},children:readFileSync('src/scene-transit.css','utf8'),injectTo:'head' as const},
    {tag:'script',attrs:{id:'scene-transit-boot'},children:readFileSync('src/scene-transit-boot.js','utf8'),injectTo:'head' as const}];
   if(ctx.path.endsWith('/index.html')||ctx.path==='/')tags.push({tag:'style',attrs:{id:'runtime-shell-style'},children:readFileSync('src/runtime-shell.css','utf8'),injectTo:'head'});
   if(ctx.path.endsWith('/sortie.html'))tags.push({tag:'style',attrs:{id:'title-release-style','data-release':pkg.version},children:readFileSync('src/sortie-title.css','utf8'),injectTo:'head'});
   return {html:versioned,tags};
  }},
  configureServer(server){server.middlewares.use('/version.json',(_req,res)=>{res.setHeader('Content-Type','application/json');res.setHeader('Cache-Control','no-store');res.end(versionManifest);});},
  generateBundle(){this.emitFile({type:'asset',fileName:'version.json',source:versionManifest});}
 }]
});
