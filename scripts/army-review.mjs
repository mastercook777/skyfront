import {chromium} from '@playwright/test';
import {spawn,execSync} from 'node:child_process';
import {mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
const server=spawn('npm',['run','dev','--','--host','127.0.0.1','--port','4178','--strictPort'],{stdio:'ignore'});let browser;
try{
 for(let i=0;i<80;i++){try{if((await fetch('http://127.0.0.1:4178/')).ok)break;}catch{}await new Promise(r=>setTimeout(r,250));}
 const executablePath=execSync('command -v google-chrome || command -v chromium || command -v chromium-browser').toString().trim();
 browser=await chromium.launch({executablePath,headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:{width:1120,height:640},deviceScaleFactor:1});const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&/shader|WebGLProgram/i.test(m.text()))errors.push(m.text());});
 await page.route('**/army-studio',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><html><head><style>body{margin:0;overflow:hidden;background:#27353c}</style></head><body><script type="module" src="/src/army-review.ts"></script></body></html>'}));
 await page.goto('http://127.0.0.1:4178/army-studio');await page.waitForFunction(()=>!!window.armyReview);
 mkdirSync('army-review',{recursive:true});
 for(const angle of ['three','top','side']){await page.evaluate(a=>window.armyReview.draw(a),angle);const shot=await page.screenshot({path:'army-review/'+angle+'.jpg',type:'jpeg',quality:80});if(angle==='three')console.log('SKYFRONT_ARMY_RENDER='+shot.byteLength+' bytes (saved to artifact)');}
 const metrics=await page.evaluate(()=>window.armyReview.measure());console.log('SKYFRONT_ARMY_METRICS='+JSON.stringify(metrics));assert.equal(metrics.length,8);for(const m of metrics){assert(m.meshes<100&&m.triangles<12000);assert(m.size.every(n=>Number.isFinite(n)&&n>0));assert(m.muzzle.every(Number.isFinite));}
 await page.evaluate(()=>window.armyReview.enemy());await page.screenshot({path:'army-review/orange.jpg',type:'jpeg',quality:80});await page.evaluate(()=>window.armyReview.motion());await page.screenshot({path:'army-review/motion.jpg',type:'jpeg',quality:80});
 assert.deepEqual(errors,[]);console.log('SKYFRONT_ARMY_RENDER_VERIFIED');
}finally{await browser?.close();server.kill();}
