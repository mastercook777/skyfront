import {chromium} from 'playwright';
import sharp from 'sharp';
import {mkdir,writeFile} from 'node:fs/promises';
const root='http://127.0.0.1:4173',dir='public/comms/frames';
await mkdir(dir,{recursive:true});
const browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const manifest={source:'Actual current Skyfront browser render; static review captures, no new art',frames:{}};
async function save(name,buffer,info){const img=sharp(buffer);const meta=await img.metadata();await img.webp({quality:83}).toFile(dir+'/'+name+'.webp');manifest.frames[name]={width:meta.width,height:meta.height,...info};console.log('CAPTURE',name,meta.width,meta.height,info);}
try{
 const page=await browser.newPage({viewport:{width:1440,height:900}});
 await page.goto(root+'/battle-sortie.html');
 await page.waitForFunction(()=>{const b=document.querySelector('#battle-cues button');return b&&!b.disabled},{timeout:45000});
 await page.addStyleTag({content:'#cue-label{display:none!important}'});
 for(const [name,t] of [['standby',2.1],['clearance',3.86],['launch',5.25],['flight',6.9],['dive',8.3]]){
  await page.locator('#seek').evaluate((e,t)=>{e.value=String(t);e.dispatchEvent(new Event('input',{bubbles:true}));},t);
  await page.waitForTimeout(250);
  await save('sortie-'+name,await page.locator('#stage').screenshot({timeout:25000}),{route:'battle-sortie.html',seek:t});
 }
 await page.close();
 for(const [name,viewport,mobile] of [['phone',{width:844,height:390},true],['desktop',{width:1280,height:720},false]]){
  const p=await browser.newPage({viewport,isMobile:mobile,hasTouch:mobile});
  await p.addInitScript(()=>localStorage.setItem('skyfront.autoImmersive','false'));
  await p.goto(root+'/game.html');
  await p.locator('#startBattle').click({timeout:60000});
  await p.locator('#deckLaunch').click({timeout:45000});
  await p.locator('.live-sortie-skip').click({timeout:45000});
  await p.waitForFunction(()=>document.querySelector('#game')?.dataset.sortiePhase==='playing',{timeout:45000});
  await p.waitForTimeout(550);
  const hud=await p.locator('#heroHud').boundingBox();
  const joy=await p.locator('#joystick').boundingBox({timeout:800}).catch(()=>null);
  const metadata={route:'game.html',mode:'match after skipping sortie',heroHud:hud,joystick:joy};
  await save('battle-'+name,await p.screenshot({timeout:25000}),metadata);
  await p.close();
 }
 await writeFile(dir+'/manifest.json',JSON.stringify(manifest,null,2));
}finally{await browser.close();}
