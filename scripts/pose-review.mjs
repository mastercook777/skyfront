import {labControl} from './lab-control.mjs';
import {chromium} from '@playwright/test';
import {spawn,execSync} from 'node:child_process';
import {mkdirSync} from 'node:fs';
const server=spawn('npm',['run','preview','--','--host','127.0.0.1','--port','4173'],{stdio:'ignore'});
let browser;
try{
 for(let i=0;i<60;i++){try{if((await fetch('http://127.0.0.1:4173/')).ok)break;}catch{}await new Promise(r=>setTimeout(r,250));}
 const executablePath=execSync('command -v google-chrome || command -v chromium || command -v chromium-browser').toString().trim();
 browser=await chromium.launch({executablePath,headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:{width:1120,height:640},deviceScaleFactor:1});
 await page.goto('http://127.0.0.1:4173/game.html');
 await page.locator('#game[data-vanguard-model="vf01-r43"][data-airframe="astra-07"]').waitFor({timeout:20000});
 await page.locator('#lab').click();await page.locator('#clear').click();await (await labControl(page,'#inspectAngle')).selectOption('front');await (await labControl(page,'#inspectMech')).check();
 await page.locator('#transform').evaluate(el=>el.click());await page.waitForFunction(()=>document.querySelector('#practiceMode')?.textContent==='MECH',{},{timeout:15000});await page.waitForTimeout(1200);
 mkdirSync('visual-review',{recursive:true});
 async function capture(name){await page.screenshot({path:'visual-review/pose-'+name+'.jpg',type:'jpeg',quality:80,clip:{x:300,y:35,width:520,height:570}});console.log('SKYFRONT_POSE_'+name+' captured');}
 await capture('front');
 for(const angle of ['three','rear']){await page.locator('#lab').click();await (await labControl(page,'#inspectAngle')).selectOption(angle);if(await page.locator('#close').isVisible())await page.locator('#close').click();await page.waitForTimeout(1000);await capture(angle);}
 await page.locator('#lab').click();await (await labControl(page,'#inspectMech')).uncheck();if(await page.locator('#close').isVisible())await page.locator('#close').click();await page.waitForTimeout(1200);await capture('normal');
 console.log('SKYFRONT_POSE_CAPTURED');
}finally{if(browser)await browser.close();server.kill();}
