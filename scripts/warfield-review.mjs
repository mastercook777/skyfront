import {chromium} from '@playwright/test';
import {spawn,execSync} from 'node:child_process';
import {mkdirSync,readFileSync} from 'node:fs';
const version=JSON.parse(readFileSync(new URL('../package.json',import.meta.url),'utf8')).version;
const server=spawn('npm',['run','preview','--','--host','127.0.0.1','--port','4173'],{stdio:'ignore'});let browser;
try{
 for(let i=0;i<60;i++){try{if((await fetch('http://127.0.0.1:4173/')).ok)break;}catch{}await new Promise(r=>setTimeout(r,250));}
 const executablePath=execSync('command -v google-chrome || command -v chromium || command -v chromium-browser').toString().trim();
 browser=await chromium.launch({executablePath,headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 mkdirSync('warfield-review',{recursive:true});
 const page=await browser.newPage({viewport:{width:1000,height:500},deviceScaleFactor:1});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('http://127.0.0.1:4173/');await page.waitForFunction(()=>document.querySelector('#practiceFps')?.textContent!=='--');
 const capture=async name=>{const img=await page.screenshot({path:'warfield-review/'+name+'.jpg',type:'jpeg',quality:68});console.log('SKYFRONT_WARFIELD_'+name+'='+img.toString('base64'));};
 await capture('hq-normal');await page.locator('#overview').click();await page.waitForTimeout(850);await capture('overview');await page.locator('#overview').click();
 // Normal camera, actual input rather than a standalone asset renderer.
 await page.keyboard.down('d');await page.waitForTimeout(2350);await page.keyboard.up('d');await page.waitForTimeout(650);await capture('midfield');
 await page.keyboard.down('w');await page.waitForTimeout(1650);await page.keyboard.up('w');await page.waitForTimeout(650);await capture('north');
 await page.keyboard.down('s');await page.waitForTimeout(3300);await page.keyboard.up('s');await page.waitForTimeout(650);await capture('south');
 const v=await page.locator('#version').textContent();if(v!=='v'+version||errors.length)throw Error('Warfield runtime: '+v+' '+errors.join('; '));
 console.log('SKYFRONT_WARFIELD_RUNTIME_PASSED');
}finally{await browser?.close();server.kill();}
