import {chromium} from '@playwright/test';
import {spawn,execSync} from 'node:child_process';
import {mkdirSync} from 'node:fs';
const server=spawn('npm',['run','preview','--','--host','127.0.0.1','--port','4173'],{stdio:'ignore'});
let browser;
try{
 for(let i=0;i<60;i++){try{if((await fetch('http://127.0.0.1:4173/')).ok)break;}catch{}await new Promise(r=>setTimeout(r,250));}
 const executablePath=execSync('command -v google-chrome || command -v chromium || command -v chromium-browser').toString().trim();
 browser=await chromium.launch({executablePath,headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:{width:1120,height:640},deviceScaleFactor:1});page.on('pageerror',e=>console.error(e.message));
 await page.goto('http://127.0.0.1:4173/');
 await page.locator('#lab').click();await page.locator('#clear').click();await page.locator('#inspectAngle').selectOption('front');await page.locator('#inspectMech').check();
 await page.locator('#transform').evaluate(el=>el.click());await page.waitForTimeout(2400);await page.waitForFunction(()=>document.querySelector('#practiceMode')?.textContent==='MECH',{},{timeout:15000});
 mkdirSync('visual-review',{recursive:true});
 const capture=async(name)=>{const img=await page.screenshot({path:'visual-review/'+name+'.jpg',type:'jpeg',quality:75,clip:{x:400,y:30,width:320,height:580}});if(name==='front'||name==='head')console.log('SKYFRONT_IMAGE_'+name+'='+img.toString('base64'));};
 await capture('front');
 for(const angle of ['head','side','rear','three']){await page.locator('#lab').click();await page.locator('#inspectAngle').selectOption(angle);await page.locator('#close').click();await page.waitForTimeout(1400);await capture(angle);}
}finally{await browser?.close();server.kill();}
