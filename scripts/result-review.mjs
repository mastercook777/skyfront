import {chromium} from '@playwright/test';
import {spawn,execSync} from 'node:child_process';
import assert from 'node:assert/strict';
const server=spawn('npm',['run','preview','--','--host','127.0.0.1','--port','4173'],{stdio:'ignore'});let browser;
try{
 for(let i=0;i<60;i++){try{if((await fetch('http://127.0.0.1:4173/')).ok)break;}catch{}await new Promise(r=>setTimeout(r,250));}
 const executablePath=execSync('command -v google-chrome || command -v chromium || command -v chromium-browser').toString().trim();
 browser=await chromium.launch({executablePath,headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 for(const [width,height,touch] of [[844,320,true],[667,280,true],[1280,720,false]]){
  const page=await browser.newPage({viewport:{width,height},isMobile:touch,hasTouch:touch,deviceScaleFactor:1});
  await page.addInitScript(()=>localStorage.setItem('skyfront.autoImmersive','false'));
  await page.goto('http://127.0.0.1:4173/game.html');await page.locator('#startBattle').click();await page.locator('#deckLaunch').click();
  // Populate the real result DOM with a deliberately crowded report; no debug UI in game.
  await page.evaluate(()=>{document.querySelector('#matchResult').textContent='VICTORY';document.querySelector('#matchSummary').textContent='HQ 800 / 0 · Outposts 3 / 0 · LV 6 · Kills 127';document.querySelector('#matchStats').innerHTML=Array.from({length:9},(_,i)=>'<div><small>GROUND LOSSES · BLUE / RED '+i+'</small><b>100 / 120</b></div>').join('');document.querySelector('#matchBuild').innerHTML=['YOUR BUILD','RIVAL BUILD'].map(t=>'<small>'+t+'</small><div>'+Array.from({length:12},()=>'<span>Expanded Missile Rack</span>').join('')+'</div>').join('');document.querySelector('#matchEnd').hidden=false;document.querySelector('#resultDetails').open=true;});
  const layout=await page.evaluate(()=>{const rect=id=>{const b=document.querySelector(id).getBoundingClientRect();return {top:b.top,bottom:b.bottom,left:b.left,right:b.right,height:b.height};};const body=document.querySelector('.resultBody');return {viewport:rect('#game'),card:rect('.resultCard'),replay:rect('#replay'),back:rect('#returnPractice'),body:rect('.resultBody'),scroll:body.scrollHeight-body.clientHeight};});
  for(const b of [layout.card,layout.replay,layout.back]){assert(b.top>=layout.viewport.top-.5&&b.bottom<=layout.viewport.bottom+.5&&b.left>=layout.viewport.left-.5&&b.right<=layout.viewport.right+.5,'result clipped '+width+'x'+height+JSON.stringify(layout));}
  assert(layout.replay.height>=44&&layout.back.height>=44);
  if(touch){assert(layout.scroll>0,'short viewport should scroll body');await page.locator('.resultBody').evaluate(el=>el.scrollTop=el.scrollHeight);assert(await page.locator('.resultBody').evaluate(el=>el.scrollTop>0));assert((await page.locator('#replay').boundingBox()).y+44<=height);}
  await page.locator('#resultDetails').evaluate(el=>el.open=false);await page.locator('#changeDeck').click();assert(await page.locator('#deckDialog').isVisible());await page.locator('#deckCancel').click();assert(await page.locator('#matchEnd').isVisible());await page.locator('#replay').click();assert(await page.locator('#matchEnd').isHidden());assert.equal(await page.locator('#game').getAttribute('data-session'),'match');
  await page.locator('#matchEnd').evaluate(el=>el.hidden=false);await page.locator('#returnPractice').click();assert(await page.locator('#matchEnd').isHidden());assert.equal(await page.locator('#game').getAttribute('data-session'),'playground');
  console.log('SKYFRONT_RESULT_LAYOUT_PASSED '+width+'x'+height+' touch='+touch);await page.close();
 }
}finally{await browser?.close();server.kill();}
