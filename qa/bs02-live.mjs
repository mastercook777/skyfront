import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
const root='https://mastercook777.github.io/skyfront/';
for(let i=0;i<40;i++){try{const r=await fetch(root+'version.json?review='+Date.now());if(r.ok&&Number((await r.json()).version.split('.').at(-1))>=135)break;}catch{}if(i===39)throw Error('Expected Pages version unavailable');await new Promise(r=>setTimeout(r,3000));}
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
for(const [name,opts] of [['desktop',{viewport:{width:1280,height:720}}],['mobile',{viewport:{width:844,height:390},isMobile:true,hasTouch:true}]]){
 const page=await browser.newPage(opts);const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(root+'battle-sortie.html',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>document.querySelector('#stage')?.dataset.audioSource==='bundled'&&!document.querySelector('#play').disabled,null,{timeout:60000});
 const stage=page.locator('#stage');const seek=async t=>page.locator('#seek').evaluate((el,t)=>{el.value=String(t);el.dispatchEvent(new Event('input'));},t);
 for(const [t,id] of [[0,'menu'],[.74,'standby'],[1.45,'standby'],[2.42,'clearance'],[2.85,'throttle'],[3.3,'launch'],[5.15,'flight'],[6.7,'dive'],[8.4,'entry']]){
 await seek(t);assert.equal(await stage.getAttribute('data-shot'),id);await page.screenshot({path:'test-results/bs02-'+name+'-'+t+'.png'});}
 await seek(.74);assert.equal(Number(await stage.getAttribute('data-red')),0);
 await seek(1.45);assert(Number(await stage.getAttribute('data-red'))>0);
 await seek(5.15);const mix=Number(await stage.getAttribute('data-blend'));assert(mix>0&&mix<1);
 await seek(0);await page.locator('#play').click();
 await page.waitForFunction(()=>{const s=document.querySelector('#stage')?.dataset;return s?.alarm==='true'&&s.music==='ready';},null,{timeout:20000});
 await page.waitForFunction(()=>{const s=document.querySelector('#stage')?.dataset;return s?.music==='playing'&&s.alarm==='false'&&Number(s.time)>=2.4;},null,{timeout:25000});
 await page.locator('#play').click();assert.equal(await stage.getAttribute('data-alarm'),'false');
 assert.deepEqual(errors,[]);console.log('BS02_LIVE_BROWSER_PASS',name,await page.locator('#audio-state').textContent());
 await page.close();
}
}finally{await browser.close();}
