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
 const capture=async(name)=>{const img=await page.screenshot({path:'visual-review/'+name+'.jpg',type:'jpeg',quality:75,clip:{x:/saber|rifle/.test(name)?300:400,y:30,width:/saber|rifle/.test(name)?520:320,height:580}});if(['front','head','saber-ready','rifle-return','saber-run-a','rifle-run-a'].includes(name))console.log('SKYFRONT_IMAGE_'+name+'='+img.toString('base64'));};
 await capture('front');
 for(const angle of ['head','side','rear','three']){await page.locator('#lab').click();await page.locator('#inspectAngle').selectOption(angle);await page.locator('#close').click();await page.waitForTimeout(1400);await capture(angle);}
 const assert=(ok,msg)=>{if(!ok)throw Error(msg);};
 const runCapture=async(weapon,key)=>{await page.keyboard.down(key);try{await page.waitForFunction(()=>document.querySelector('#practiceMode')?.textContent==='MECH · RUN',{},{timeout:12000});assert(await page.locator('#practiceWeapon').textContent()===weapon.toUpperCase(),weapon+' retained while moving');await capture(weapon+'-run-a');await page.waitForTimeout(180);await capture(weapon+'-run-b');}finally{await page.keyboard.up(key);}await page.waitForFunction(()=>Number(document.querySelector('#practiceSpeed')?.textContent)<.5,{},{timeout:12000});await page.waitForTimeout(500);assert(await page.locator('#practiceWeapon').textContent()===weapon.toUpperCase(),weapon+' retained after stop');await capture(weapon+'-stop');};
 await page.locator('#lab').click();await page.locator('#spawnClose').click();await page.waitForFunction(()=>document.querySelector('#practiceWeapon')?.textContent==='SABER',{},{timeout:15000});await page.waitForFunction(()=>document.querySelector('#practiceNotice')?.textContent?.startsWith('Range clear'),{},{timeout:20000});await page.waitForTimeout(1800);assert(await page.locator('#practiceWeapon').textContent()==='SABER','saber retained after clear');await capture('saber-ready');await runCapture('saber','w');await page.locator('#lab').click();await page.locator('#spawn').click();await page.locator('#close').click();await page.waitForFunction(()=>document.querySelector('#practiceWeapon')?.textContent==='RIFLE',{},{timeout:15000});await capture('rifle-return');await page.waitForFunction(()=>document.querySelector('#practiceNotice')?.textContent?.startsWith('Range clear'),{},{timeout:20000});await runCapture('rifle','s');console.log('SKYFRONT_WEAPON_CHECKS_PASSED');console.log('SKYFRONT_ARMED_LOCOMOTION_CHECKS_PASSED');
 await page.locator('#lab').click();await page.locator('#inspectMech').uncheck();await page.waitForTimeout(800);
 assert(await page.locator('#game').getAttribute('data-layout')==='desktop','desktop auto layout');assert(!(await page.locator('#stick').isVisible()),'desktop joystick hidden');assert(await page.locator('#desktopHint').isVisible(),'desktop hints');
 await page.screenshot({path:'visual-review/desktop-ui.jpg',type:'jpeg',quality:75});
 await page.locator('#startBattle').click();await page.waitForTimeout(800);assert(await page.locator('#heroHud').isVisible(),'desktop hero hud');await page.screenshot({path:'visual-review/desktop-battle.jpg',type:'jpeg',quality:75});
 const phone=await browser.newPage({viewport:{width:844,height:390},deviceScaleFactor:1,hasTouch:true,isMobile:true});await phone.goto('http://127.0.0.1:4173/');await phone.waitForTimeout(800);assert(await phone.locator('#game').getAttribute('data-layout')==='touch','phone auto layout');assert(await phone.locator('#stick').isVisible(),'phone joystick');assert(!(await phone.locator('#desktopHint').isVisible()),'phone keyboard hints hidden');await phone.screenshot({path:'visual-review/mobile-ui.jpg',type:'jpeg',quality:75});
 await phone.locator('#startBattle').click();await phone.waitForTimeout(800);await phone.screenshot({path:'visual-review/mobile-battle.jpg',type:'jpeg',quality:75});
 await phone.locator('#lab').click();await phone.locator('#layoutMode').selectOption('desktop');assert(await phone.locator('#game').getAttribute('data-layout')==='desktop','manual override');assert(!(await phone.locator('#stick').isVisible()),'manual desktop hides joystick');await phone.reload();assert(await phone.locator('#game').getAttribute('data-layout')==='desktop','persisted override');console.log('SKYFRONT_UI_CHECKS_PASSED');await phone.close();
}finally{await browser?.close();server.kill();}
