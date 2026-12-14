import {chromium} from '@playwright/test';
import {spawn,execSync} from 'node:child_process';
import {mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
import {labControl} from './lab-control.mjs';
const server=spawn('npm',['run','preview','--','--host','127.0.0.1','--port','4179','--strictPort'],{stdio:'ignore'});let browser;
try{
 for(let i=0;i<100;i++){try{if((await fetch('http://127.0.0.1:4179/')).ok)break;}catch{}await new Promise(r=>setTimeout(r,250));}
 const executablePath=execSync('command -v google-chrome || command -v chromium || command -v chromium-browser').toString().trim();
 browser=await chromium.launch({executablePath,headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 mkdirSync('astra07-playable',{recursive:true});
 for(const [name,query] of [['r7','r7'],['astra07','07']]){
 const p=await browser.newPage({viewport:{width:1120,height:640},deviceScaleFactor:1});const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.addInitScript(()=>{localStorage.setItem('skyfront.autoImmersive','false');let seed=122026;Math.random=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;};});
 await p.goto('http://127.0.0.1:4179/game-astra.html?airframe='+query);await p.locator('#viewport canvas').waitFor({state:'visible',timeout:20000});
 assert.equal(await p.locator('#game').getAttribute('data-airframe'),query);
 assert.equal(await p.locator('#game').getAttribute('data-vanguard-model'),name==='r7'?'astra-06.1':'astra-07');
 await p.locator('#lab').click();await p.locator('#clear').click();if(await p.locator('#close').isVisible())await p.locator('#close').click();await p.waitForTimeout(1200);
 const capture=async(label)=>p.screenshot({path:'astra07-playable/'+name+'-'+label+'.png',clip:{x:300,y:35,width:520,height:570}});
 await capture('flight');
 for(const ground of [true,false]){
 await p.locator('#transform').click();await p.waitForSelector('#transform[aria-pressed="'+ground+'"]');await p.waitForTimeout(2200);await capture(ground?'ground':'return');
 }
 await p.locator('#lab').click();
 const select=await labControl(p,'#inspectAngle');await select.selectOption('three');
 const inspect=await labControl(p,'#inspectMech');if(!(await inspect.isChecked()))await inspect.check();
 if(await p.locator('#close').isVisible())await p.locator('#close').click();await p.waitForTimeout(900);await capture('flight-three');
 await p.locator('#lab').click();await (await labControl(p,'#inspectAngle')).selectOption('rear');if(await p.locator('#close').isVisible())await p.locator('#close').click();await p.waitForTimeout(900);await capture('flight-rear');
 assert.deepEqual(errors,[]);
 await p.close();
 }
 console.log('ASTRA07_PLAYABLE_OK');
}finally{await browser?.close();server.kill();}
