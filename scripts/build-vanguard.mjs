// Build an offline review file independently of the production entry list.
import {build} from 'vite'
import {readFile,mkdir,writeFile} from 'node:fs/promises'
const {version}=JSON.parse(await readFile('package.json','utf8'))
const result=await build({
 configFile:false,publicDir:false,
 define:{__SKYFRONT_VERSION__:JSON.stringify(version),__SKYFRONT_ASSET_HASHES__:'{}'},
 build:{write:false,lib:{entry:'src/astra/lab.ts',name:'VanguardLab',formats:['iife']}}
})
const js=result[0].output.find(item=>item.type==='chunk').code
const plate=await readFile('public/hub/service-bay-p5.webp')
const flight=process.argv.includes('--flight')
const html=(await readFile('vanguard.html','utf8'))
 .replace('<html lang=',flight?'<html data-flight lang=':'<html lang=')
 .replace('__SKYFRONT_BUILD_VERSION__',version)
 .replace('./hub/service-bay-p5.webp','data:image/webp;base64,'+plate.toString('base64'))
 .replace('<script type="module" src="/src/astra/lab.ts"></script>',()=>'<script>'+js.replaceAll('</script','<\\/script')+'</script>')
const dir='output/playwright/'+(flight?'flight':'r2')
await mkdir(dir,{recursive:true})
await writeFile(dir+'/vanguard.html',html)
console.log('Offline lab: '+dir+'/vanguard.html')
