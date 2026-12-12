import {defineConfig} from 'vite';
import pkg from './package.json';
const versionManifest=JSON.stringify({version:pkg.version});
export default defineConfig({
 base:'./',
 build:{rollupOptions:{input:{main:'index.html',game:'game.html',hangar:'hangar.html',opening:'op.html',sortie:'sortie.html',hud:'hud.html'}}},
 define:{__SKYFRONT_VERSION__:JSON.stringify(pkg.version)},
 plugins:[{
  name:'skyfront-version',
  configureServer(server){server.middlewares.use('/version.json',(_req,res)=>{res.setHeader('Content-Type','application/json');res.setHeader('Cache-Control','no-store');res.end(versionManifest);});},
  generateBundle(){this.emitFile({type:'asset',fileName:'version.json',source:versionManifest});}
 }]
});
