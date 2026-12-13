import {defineConfig} from 'vite';
import pkg from './package.json';
import {createHash} from 'node:crypto';
import {existsSync,readdirSync,readFileSync} from 'node:fs';
import {join} from 'node:path';
// Hash the actual public runtime files after prebuild; never trust foreign asset bytes.
const assetHashes:Record<string,string>={};
function hashAssets(path:string){const dir=join('public',path);if(!existsSync(dir))return;for(const entry of readdirSync(dir,{withFileTypes:true})){const name=path+'/'+entry.name;if(entry.isDirectory())hashAssets(name);else if(entry.isFile()&&/\.(webp|png|jpe?g|svg|json|mp3|wav|ogg|m4a)$/i.test(name))assetHashes[name]=createHash('sha256').update(readFileSync(join('public',name))).digest('hex');}}
for(const path of ['op','ui','hub','audio'])hashAssets(path);
const versionManifest=JSON.stringify({version:pkg.version});
export default defineConfig({
 base:'./',
 build:{rollupOptions:{input:{main:'index.html',game:'game.html',hangar:'hangar.html',opening:'op.html',sortie:'sortie.html',battleSortie:'battle-sortie.html',hud:'hud.html'}}},
 define:{__SKYFRONT_VERSION__:JSON.stringify(pkg.version),__SKYFRONT_ASSET_HASHES__:JSON.stringify(assetHashes)},
 plugins:[{
  name:'skyfront-version',
  transformIndexHtml:{order:'post',handler(html,ctx){
   const versioned=html.replaceAll('__SKYFRONT_BUILD_VERSION__',pkg.version);
   if(!ctx.path.endsWith('/sortie.html'))return versioned;
   return {html:versioned,tags:[{tag:'style',attrs:{id:'title-release-style','data-release':pkg.version},children:readFileSync('src/sortie-title.css','utf8'),injectTo:'head'}]};
  }},
  configureServer(server){server.middlewares.use('/version.json',(_req,res)=>{res.setHeader('Content-Type','application/json');res.setHeader('Cache-Control','no-store');res.end(versionManifest);});},
  generateBundle(){this.emitFile({type:'asset',fileName:'version.json',source:versionManifest});}
 }]
});
