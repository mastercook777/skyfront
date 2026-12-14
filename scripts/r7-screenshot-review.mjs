import {chromium} from '@playwright/test';
import {spawn,execSync} from 'node:child_process';
import {mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
const server=spawn('npm',['exec','--','vite','--host','127.0.0.1','--port','4179','--strictPort'],{stdio:'ignore'});let browser;
try{
 for(let i=0;i<100;i++){try{if((await fetch('http://127.0.0.1:4179/')).ok)break;}catch{}await new Promise(r=>setTimeout(r,250));}
 const executablePath=execSync('command -v google-chrome || command -v chromium || command -v chromium-browser').toString().trim();
 browser=await chromium.launch({executablePath,headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 mkdirSync('r7-frames',{recursive:true});
 const page=await browser.newPage({viewport:{width:640,height:500},deviceScaleFactor:1});const errors=[];page.on('pageerror',e=>errors.push(e.message));
 for(const study of ['original','r5','combined','r7'])for(const gray of [0,1]){
  await page.goto('http://127.0.0.1:4179/r7-review.html?study='+study+'&gray='+gray);
  await page.waitForFunction(()=>document.body.dataset.ready==='yes',{},{timeout:20000});
  for(const angle of ['top','three','front','rear']){await page.evaluate(a=>window.draw(a),angle);await page.screenshot({path:'r7-frames/'+study+'-'+gray+'-'+angle+'.png'});}
 }
 assert.deepEqual(errors,[]);await page.close();
 const p=await browser.newPage({viewport:{width:1120,height:640},deviceScaleFactor:1});p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>{localStorage.setItem('skyfront.autoImmersive','false');let seed=122026;Math.random=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;};});
 for(const [name,query] of [['r5','?airframe=r5'],['combined','?airframe=r6'],['r7','?airframe=r7']]){
  await p.goto('http://127.0.0.1:4179/game-astra.html'+query);await p.locator('#viewport canvas').waitFor({state:'visible',timeout:20000});
  await p.locator('#lab').click();await p.locator('#clear').click();if(await p.locator('#close').isVisible())await p.locator('#close').click();await p.waitForTimeout(1400);
  assert.equal(await p.locator('#game').getAttribute('data-airframe'),name==='combined'?'r6':name);
  await p.screenshot({path:'r7-frames/'+name+'-battle.png',clip:{x:300,y:35,width:520,height:570}});
 }
 assert.deepEqual(errors,[]);console.log('R7_COMPARE_COMPLETE');
}finally{await browser?.close();server.kill();}
