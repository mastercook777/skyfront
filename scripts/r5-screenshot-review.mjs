import {chromium} from '@playwright/test';
import {spawn,execSync} from 'node:child_process';
import {mkdirSync,writeFileSync} from 'node:fs';
import {labControl} from './lab-control.mjs';
import assert from 'node:assert/strict';
const server=spawn('npm',['run','preview','--','--host','127.0.0.1','--port','4179','--strictPort'],{stdio:'ignore'});
let browser;
try{
 for(let i=0;i<80;i++){try{if((await fetch('http://127.0.0.1:4179/')).ok)break;}catch{}await new Promise(r=>setTimeout(r,250));}
 const executablePath=execSync('command -v google-chrome || command -v chromium || command -v chromium-browser').toString().trim();
 browser=await chromium.launch({executablePath,headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 mkdirSync('r5-frames',{recursive:true});
 for(const [name,query] of [['original',''],['r5','?airframe=r5'],['original-gray','?gray=1'],['r5-gray','?airframe=r5&gray=1']]){
  const p=await browser.newPage({viewport:{width:1120,height:640},deviceScaleFactor:1});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>{localStorage.setItem('skyfront.autoImmersive','false');let seed=122026;Math.random=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;};});
  await p.goto('http://127.0.0.1:4179/game-astra.html'+query);
  await p.locator('#viewport canvas').waitFor({state:'visible',timeout:20000});
  await p.locator('#lab').click();await p.locator('#clear').click();
  if(await p.locator('#close').isVisible())await p.locator('#close').click();
  await p.waitForTimeout(1000);
  assert.equal(await p.locator('#game').getAttribute('data-airframe'),name.startsWith('r5')?'r5':'legacy');
  async function capture(angle){await p.waitForTimeout(700);await p.screenshot({path:'r5-frames/'+name+'-'+angle+'.png',clip:{x:300,y:35,width:520,height:570}});}
  await capture('battle');
  for(const angle of ['top','three','side','rear']){
   await p.locator('#lab').click();
   const select=await labControl(p,'#inspectAngle');await select.selectOption(angle);
   if(!(await p.locator('#inspectMech').isChecked()))await (await labControl(p,'#inspectMech')).check();
   if(await p.locator('#close').isVisible())await p.locator('#close').click();
   await p.waitForTimeout(1100);await capture(angle);
  }
  writeFileSync('r5-frames/'+name+'-errors.json',JSON.stringify(errors));
  assert.deepEqual(errors,[]);
  await p.close();
 }
}finally{await browser?.close();server.kill();}
