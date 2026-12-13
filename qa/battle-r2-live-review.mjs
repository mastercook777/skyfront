import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
const root='https://mastercook777.github.io/skyfront/';
for(let i=0;i<25;i++){try{const r=await fetch(root+'version.json?review='+Date.now());if(r.ok&&(await r.json()).version==='0.5.130')break;}catch{}if(i===24)throw Error('Expected Pages version unavailable');await new Promise(r=>setTimeout(r,3000));}
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
try{
for(const [name,opts] of [['desktop',{viewport:{width:1280,height:720}}],['mobile',{viewport:{width:844,height:390},isMobile:true,hasTouch:true}]]){
 const page=await browser.newPage(opts);const errors=[];page.on('pageerror',e=>errors.push(e.message));
 const responses=[];page.on('response',r=>{if(r.url().includes('break-through-r2-take1.mp3'))responses.push([r.status(),r.url()]);});
 await page.goto(root+'battle-sortie.html',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>document.querySelector('#stage')?.dataset.audioSource==='bundled'&&!document.querySelector('#play').disabled,{timeout:60000});
 assert(responses.some(([s])=>s===200||s===206),JSON.stringify(responses));
 const text=await page.locator('#audio-state').textContent();assert(text.includes('Official R2 Take 1'),text);
 await page.locator('#play').click();
 await page.waitForFunction(()=>{const s=document.querySelector('#stage')?.dataset;return s?.music==='playing'&&Number(s.time)>=1.2;},null,{timeout:20000});
 await page.waitForFunction(()=>Number(document.querySelector('#stage')?.dataset.time)>2.1,null,{timeout:20000});
 await page.locator('#play').click();
 for(const [t,id] of [[0,'standby'],[1.25,'clearance'],[1.8,'throttle'],[4.2,'flight'],[5.8,'dive'],[7.4,'entry']]){
 await page.locator('#seek').evaluate((el,t)=>{el.value=String(t);el.dispatchEvent(new Event('input'));},t);
 assert.equal(await page.locator('#stage').getAttribute('data-shot'),id);}
 assert.deepEqual(errors,[]);console.log('BATTLE_R2_LIVE_BROWSER_PASS',name,text,JSON.stringify(responses));
 await page.close();
}
}finally{await browser.close();}
