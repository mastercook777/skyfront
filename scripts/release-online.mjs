import { chromium } from '@playwright/test';
import {readFile,mkdir,writeFile} from 'node:fs/promises';
const root='https://mastercook777.github.io/skyfront/';
const sha=process.env.GITHUB_SHA;
const level=process.env.RELEASE_LEVEL||'L3';
if(!['L1','L2','L3'].includes(level))throw Error('Invalid release tier');
const version=JSON.parse(await readFile('package.json','utf8')).version;
if(!/^[0-9a-f]{40}$/.test(sha??''))throw Error('Missing deployment identity');
const manifest=await fetch(root+'release.json?verify='+Date.now(),{cache:'no-store',signal:AbortSignal.timeout(20000)});
if(!manifest.ok)throw Error('Release manifest HTTP '+manifest.status);
const identity=await manifest.json();
if(identity.sha!==sha||identity.version!==version)throw Error('Deployed identity mismatch: '+JSON.stringify(identity));
await mkdir('release-online-results',{recursive:true});
const browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const checks=[];
const attr=async(page,selector,name,value,timeout=60000)=>page.locator(selector+'['+name+'="'+value+'"]').waitFor({state:'attached',timeout});
try{
 for(const mode of level==='L1'?['desktop']:['desktop','mobile']){
  const context=await browser.newContext(mode==='mobile'?{viewport:{width:844,height:390},isMobile:true,hasTouch:true}:{viewport:{width:1280,height:720}});
  const page=await context.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
  try{
   await page.goto(root+'?preview=title&verify='+sha,{timeout:60000});
   await page.locator('#title-start').click({timeout:60000});
   await attr(page,'#hangar','data-ready','true');
   await page.locator('#mission').click();await page.locator('#sortie').click();
   await attr(page,'#game','data-session','match');
   if(level!=='L1'){
    await attr(page,'#game','data-comms-experiment','ready');
    await attr(page,'#game','data-comms-voices','23');
   }
   await page.locator('.live-sortie-skip').click({timeout:12000}).catch(async()=>{if(await page.locator('#game').getAttribute('data-sortie-phase')!=='playing')throw Error('Cannot enter live battle');});
   await attr(page,'#game','data-sortie-phase','playing');
   await attr(page,'#lockOverlay','data-warm','ready');
   await page.screenshot({path:'release-online-results/'+mode+'-battle.png'});
   if(level!=='L1'){
   await page.goto(root+'game.html?sim=1&course=weapons&verify='+sha,{timeout:60000});
   await attr(page,'#game','data-sim-build','ready');
   await attr(page,'#lockOverlay','data-warm','ready');
   await page.keyboard.down('f');
   try{await attr(page,'#lockOverlay','data-searching','true');}
   finally{await page.evaluate(()=>window.dispatchEvent(new Event('blur')));await page.keyboard.up('f');}
   await attr(page,'#lockOverlay','data-searching','false');
   await page.screenshot({path:'release-online-results/'+mode+'-sim.png'});
   }
   if(errors.length)throw Error(errors.join('; '));
   checks.push({mode,battle:true,sim:level!=='L1'?'passed':'not-required'});
  }finally{await context.close();}
 }
 const end=await fetch(root+'release.json?verify='+Date.now(),{cache:'no-store',signal:AbortSignal.timeout(20000)}).then(r=>r.json());
 if(end.sha!==sha)throw Error('Release superseded during online verification');
 await writeFile('release-online-results/verified.json',JSON.stringify({sha,version,level,checks},null,2));
 console.log('ONLINE_RELEASE_VERIFIED',sha,version,JSON.stringify(checks));
}finally{await browser.close();}
