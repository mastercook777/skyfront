import {labControl} from './lab-control.mjs';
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
 const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error'&&/shader|WebGLProgram|VALIDATE_STATUS/i.test(m.text()))errors.push(m.text());});await page.goto('http://127.0.0.1:4173/game.html');await page.waitForFunction(()=>document.querySelector('#practiceFps')?.textContent!=='--');
 const capture=async name=>{const img=await page.screenshot({path:'warfield-review/'+name+'.jpg',type:'jpeg',quality:68});console.log('SKYFRONT_WARFIELD_'+name+'='+img.byteLength+' bytes (saved to artifact)');};
 await capture('hq-normal');
 // Cosmetic trajectory preview runs the same weapon profile and muzzle event.
 await page.locator('#lab').click();await (await labControl(page,'#trajectoryKind')).selectOption('battleCannon');await (await labControl(page,'#trajectoryDemo')).click();await page.waitForFunction(()=>document.querySelector('#practiceNotice').textContent.includes('LAB trajectory · battleCannon'));await capture('cannon-fire');await page.locator('#reset').click();
 const salvo=page.locator('#practiceSalvo'),box=await salvo.boundingBox();if(!box)throw Error('missing salvo');
 await page.mouse.move(box.x+box.width/2,box.y+box.height/2);await page.mouse.down();
 await page.waitForFunction(()=>Array.from(document.querySelectorAll('#lockOverlay .missileLockReticle[data-locked=false]')).some(n=>!n.hidden&&Math.abs(new DOMMatrix(getComputedStyle(n.querySelector('b')).transform).m12)>.4&&getComputedStyle(n.querySelector('.lockConfirmation')).display==='none'));
 await page.waitForFunction(()=>document.querySelector('#practiceSalvo').dataset.lockState==='full');
 if((await page.locator('#practiceNotice').textContent()).includes('MISSILE SALVO'))throw Error('fired before release');await page.waitForFunction(()=>Array.from(document.querySelectorAll('#lockOverlay .missileLockReticle[data-locked=true]')).filter(n=>!n.hidden&&n.getBoundingClientRect().width>0).length===3);if(await page.locator('#lockOverlay').getAttribute('data-searching')!=='true')throw Error('Radar not active');if(await page.locator('#lockOverlay .missileLockReticle span').count())throw Error('Legacy lock text');
 await page.waitForFunction(()=>Array.from(document.querySelectorAll('#lockOverlay .missileLockReticle[data-locked=true]:not([hidden])')).length===3&&Array.from(document.querySelectorAll('#lockOverlay .missileLockReticle[data-locked=true]:not([hidden])')).every(n=>Math.abs(new DOMMatrix(getComputedStyle(n.querySelector('b')).transform).m12)<.015&&n.querySelector('.lockConfirmation').textContent==='LOCKED'&&getComputedStyle(n.querySelector('.lockConfirmation')).display!=='none'&&getComputedStyle(n.querySelector('i')).display==='none'));
 await capture('missile-lock');await page.mouse.up();if(await page.locator('#lockOverlay').getAttribute('data-searching')!=='false')throw Error('Radar remained active');if(await page.locator('#lockOverlay .missileLockReticle:visible').count())throw Error('Lock reticles remained after release');
 await page.waitForFunction(()=>document.querySelector('#practiceNotice').textContent.includes('SALVO #1'));
 await page.keyboard.down('f');await page.waitForFunction(()=>Number(document.querySelector('#practiceSalvo').dataset.lockCount)>=1);await page.keyboard.up('f');
 if(await salvo.isDisabled())throw Error('Playground salvo cooldown remains');if(!(await page.locator('#practiceNotice').textContent()).includes('SALVO #2'))throw Error('Second practice salvo was blocked');await page.waitForTimeout(260);await capture('missile-fan');await page.waitForTimeout(360);await capture('missile-circus');await page.locator('#reset').click();await page.mouse.move(500,245);await page.mouse.down({button:'right'});await page.waitForFunction(()=>Number(document.querySelector('#practiceSalvo').dataset.lockCount)>=1);await page.mouse.up({button:'right'});await page.waitForFunction(()=>document.querySelector('#practiceNotice').textContent.includes('SALVO #1'));await page.locator('#reset').click();await page.locator('#overview').click();await page.waitForTimeout(850);await capture('overview');await page.locator('#overview').click();
 // Explicit Playground inspection uses the real scene and normal perspective, independent of software GPU simulation speed.
 for(const key of ['hq','enemy','a','b','c','r','forest','north','eastcity','river','ruins']){await page.locator('#lab').click();await (await labControl(page,'#facilityView')).selectOption(key);await page.waitForTimeout(1100);await capture('facility-'+key);}
 await page.locator('#startBattle').click();if(await page.locator('#deckLaunch').isVisible())await page.locator('#deckLaunch').click();if(await page.locator('#facilityViewRow').isVisible())throw Error('inspection leaked into battle');await page.locator('#playerHealth').waitFor({state:'visible'});await capture('hero-health');await page.locator('#overview').click();await page.locator('#rivalHealth').waitFor({state:'visible'});if(await page.locator('#rivalLabel').count())throw Error('old rival text remains');await capture('hero-health-overview');
 const v=await page.locator('#version').textContent();if(v!=='v'+version||errors.length)throw Error('Warfield runtime: '+v+' '+errors.join('; '));
 console.log('SKYFRONT_WARFIELD_RUNTIME_PASSED');
}finally{await browser?.close();server.kill();}
