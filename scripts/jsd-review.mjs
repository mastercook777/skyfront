// Live CDN reads (never mocked except the intentional corrupt-response regression).
import { chromium, webkit } from '@playwright/test';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
const ref=process.env.GITHUB_SHA;if(!/^[a-f0-9]{40}$/.test(ref??''))throw Error('Missing source SHA');
const origin='https://mastercook777.github.io',root=origin+'/skyfront/';
const bases=['https://cdn.jsdmirror.cn','https://cdn.jsdmirror.com'].map(host=>host+'/cnb/heimdall-assistant/skyfront@assets-'+ref);
const samples=['version.json','op/sortie/fortress-bow.webp','op/title/pilot-motion-p3.10.json','op/audio/beyond-the-skyfront-take1.mp3','hub/bridge-foreground-p10.webp','hub/projector-p19.webp','hub/audio/ready-room-take2.mp3','voice-lab/rehearsal-r12/report.json','voice-lab/rehearsal-r12/op.launch-b-radio.mp3'];
const failed=new Set(samples.slice(1));
failed.add('hub/service-bay-p5.webp');
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.webp':'image/webp','.svg':'image/svg+xml','.mp3':'audio/mpeg','.png':'image/png','.jpg':'image/jpeg'};
const expectAttr=async(page,selector,name,value,timeout=35000)=>page.locator(selector+'['+name+'="'+value+'"]').waitFor({state:'attached',timeout});
const results=[];
for(const engine of [chromium,webkit]){
 const browser=await engine.launch({headless:true});
 try{
  const page=await browser.newPage();
  await page.route(root+'jsd-probe',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><title>JSD CORS probe</title>'}));
  await page.goto(root+'jsd-probe');
  const checks=await Promise.all(bases.map(async base=>{
   const passed=await Promise.all(samples.map(async path=>{
    try{
     const expected=createHash('sha256').update(await readFile(resolve('dist',path))).digest('hex');
     const hash=await page.evaluate(async url=>{const r=await fetch(url,{credentials:'omit',signal:AbortSignal.timeout(20000),referrerPolicy:'no-referrer'});if(!r.ok)throw Error('HTTP '+r.status);return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await r.arrayBuffer())),v=>v.toString(16).padStart(2,'0')).join('');},base+'/'+path);
     if(hash!==expected)throw Error('SHA-256 mismatch');
     console.log(engine.name()+' VERIFIED '+base+'/'+path);return true;
    }catch(e){console.log(engine.name()+' FAILED '+base+'/'+path+' '+e);return false;}
   }));return {base,passed:passed.every(Boolean)};
  }));
  results.push({engine:engine.name(),checks});await page.close();
  if(engine.name()!=='chromium'||process.argv.includes('--samples-only'))continue;
  const app=await browser.newPage({viewport:{width:1280,height:720}});
  app.on('pageerror',e=>console.log('APP ERROR '+e.message));
  const hits=new Set();
  app.on('response',r=>{for(const base of bases)if(r.url().startsWith(base+'/')&&r.ok())hits.add(r.url().slice(base.length+1));});
  // The first CDN's image is intentionally wrong. The alternate must supply the real bytes.
  const corrupt='op/sortie/fortress-bow.webp';let corruptCount=0,alternateHit=false;
  await app.route(bases[0]+'/'+corrupt,async route=>{corruptCount++;await route.fulfill({status:200,headers:{'access-control-allow-origin':'*','content-type':'image/webp'},body:await readFile(resolve('dist/op/sortie/gate-bow.webp'))});});
  app.on('response',r=>{if(r.url()===bases[1]+'/'+corrupt&&r.ok())alternateHit=true;});
  async function serve(route,blocked){
   const path=new URL(route.request().url()).pathname.slice('/skyfront/'.length)||'index.html';
   if(blocked(path)){await route.abort('failed');return;}
   try{await route.fulfill({body:await readFile(resolve('dist',path)),contentType:mime[path.slice(path.lastIndexOf('.'))]||'application/octet-stream'});}
   catch{await route.fulfill({status:404,body:'Missing fixture'});}
  }
  await app.route(root+'**',route=>serve(route,p=>failed.has(p)));
  await app.goto(root+'sortie.html?mode=game');
  await app.locator('#skip-op').waitFor({state:'visible',timeout:55000});
  await expectAttr(app,'#stage','data-audio-source','bundled',55000);
  await expectAttr(app,'#stage','data-audio','loaded');
  for(const p of samples.slice(1,4))if(!hits.has(p))throw Error('Missing real CDN recovery: '+p);
  if(!corruptCount||!alternateHit)throw Error('Integrity rejection did not exercise alternate CDN');
  await app.locator('#skip-op').click();await app.locator('#title-start').waitFor({state:'visible',timeout:15000});
  await app.locator('#title-start').click();await app.waitForURL('**/hangar.html');
  await expectAttr(app,'#hangar','data-ready','true');
  await expectAttr(app,'#hangar','data-room','painted-p10');await expectAttr(app,'#hangar','data-plate','painted-p5');
  await app.locator('#hub-projector[data-registration]:not([data-registration$="-fallback"])').waitFor({state:'attached',timeout:35000});
  for(const p of ['hub/bridge-foreground-p10.webp','hub/service-bay-p5.webp','hub/projector-p19.webp'])if(!hits.has(p))throw Error('Missing Hub CDN recovery: '+p);
  await app.locator('#mission').click();
  await expectAttr(app,'#hangar','data-hub-music','playing',45000);
  if(!hits.has('hub/audio/ready-room-take2.mp3'))throw Error('Missing real Hub music CDN recovery');
  await app.locator('#sortie').click();await app.waitForURL('**/game.html**');
  await expectAttr(app,'#game','data-session','match',30000);
  await app.locator('#deckDialog').waitFor({state:'hidden',timeout:30000});
  console.log('JSD_APP_VERIFIED: real CDN recovered blocked opening image/manifest/music, integrity mismatch, Hub artwork, and playable deck entry');
  await app.close();
  const broken=await browser.newPage();
  await broken.route(root+'**',route=>serve(route,p=>p.endsWith('.js')));
  await broken.goto(root+'sortie.html?mode=game');
  await broken.locator('#entry-fallback').waitFor({state:'visible',timeout:16000});
  if(await broken.locator('#entry-fallback').getAttribute('href')!=='./hangar.html')throw Error('Invalid public escape route');
  console.log('JSD_STATIC_ESCAPE_VERIFIED');await broken.close();
 }finally{await browser.close();}
}
console.log('JSD_ENDPOINT_RESULTS '+JSON.stringify(results));
if(!results.every(r=>r.checks.some(c=>c.passed)))throw Error('No fully verified CDN endpoint in one or more browser engines');
