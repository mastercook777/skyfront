import {chromium} from '@playwright/test';
import {spawn,execSync} from 'node:child_process';
import {mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
const server=spawn('npm',['run','preview','--','--host','127.0.0.1','--port','4179','--strictPort'],{stdio:'ignore'});let browser;
try{
 for(let i=0;i<80;i++){try{if((await fetch('http://127.0.0.1:4179/')).ok)break;}catch{}await new Promise(r=>setTimeout(r,250));}
 const executablePath=execSync('command -v google-chrome || command -v chromium || command -v chromium-browser').toString().trim();
 browser=await chromium.launch({executablePath,headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 mkdirSync('lab-review',{recursive:true});
 for(const [width,height,mobile] of [[1120,640,false],[844,320,true],[390,844,true]]){
  const p=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,hasTouch:mobile,isMobile:mobile});const errors=[];p.on('pageerror',e=>errors.push(e.message));await p.addInitScript(()=>localStorage.setItem('skyfront.autoImmersive','false'));await p.goto('http://127.0.0.1:4179/game.html');
  await p.locator('#lab').click();assert(await p.locator('#panel').isVisible());assert.equal(await p.locator('#panel .labGroup').count(),7);assert.equal(await p.locator('#panel .labGroup[open]').count(),0);
  assert(await p.locator('#armyLineup').isVisible());assert(!(await p.locator('#transformSlot').isVisible()));assert(!(await p.locator('#param-speed').isVisible()));
  const duplicates=await p.locator('#panel').evaluate(n=>{const ids=[...n.querySelectorAll('[id]')].map(e=>e.id);return ids.filter((id,i)=>ids.indexOf(id)!==i);});assert.deepEqual(duplicates,[]);
  const fit=await p.locator('#panel').evaluate(n=>({width:n.clientWidth,scroll:n.scrollWidth}));assert(fit.scroll<=fit.width+1,'LAB horizontal overflow');
  await p.screenshot({path:'lab-review/'+width+'x'+height+'-quick.jpg',type:'jpeg',quality:78});
  // Programmatic scroll is used only for locating real controls on the rotated surface.
  await p.locator('#lab-setup > summary').click();assert(await p.locator('#deckPreset').isVisible());await p.locator('#deckPreset').selectOption('classic');assert((await p.locator('#notice').textContent()).includes('ART'));
  await p.locator('#lab-setup > summary').click();
  await p.locator('#lab-combat > summary').click();assert(await p.locator('#spawn').isVisible());await p.locator('#lab-combat > summary').click();
  await p.locator('#lab-settings > summary').click();assert(await p.locator('#soundEnabled').isVisible());const sound=await p.locator('#soundEnabled').isChecked();await p.locator('#soundEnabled').setChecked(!sound);assert.equal(await p.locator('#soundEnabled').isChecked(),!sound);await p.locator('#soundEnabled').setChecked(sound);
  await p.locator('#lab-settings > summary').click();await p.locator('#lab-legacy > summary').click();assert(await p.locator('#transformSlot').isVisible());await p.locator('#lab-legacy > summary').click();
  await p.locator('#clear').click();assert.equal(await p.locator('#notice').textContent(),'Targets cleared.');await p.locator('#labTargets').click();assert(!(await p.locator('#panel').isVisible()));
  await p.locator('#lab').click();await p.locator('#labStart').click();await p.locator('#deckChoices [data-unit="tank"]').click();assert(await p.locator('#deckLaunch').isDisabled());await p.locator('#deckChoices [data-unit="rocket"]').click();assert(!(await p.locator('#deckLaunch').isDisabled()));await p.locator('#deckCancel').click();assert.equal(await p.locator('#game').getAttribute('data-session'),'playground');await p.locator('#startBattle').click();assert.equal(await p.locator('#deckChoices [data-unit="tank"]').getAttribute('aria-pressed'),'true');await p.locator('#deckChoices [data-unit="tank"]').click();await p.locator('#deckChoices [data-unit="rocket"]').click();await p.locator('#opponentDeck').selectOption('mirror');await p.locator('#deckLaunch').click();assert.equal(await p.locator('#game').getAttribute('data-session'),'match');
  assert.equal(await p.locator('#cards .unitCard').count(),5);assert.equal(await p.locator('#cards .unitCard[data-card="artillery"]').count(),1);assert.equal(await p.locator('#cards .unitCard[data-card="rocket"]').count(),1);assert.equal(await p.locator('#cards .unitCard[data-card="tank"]').count(),0);assert((await p.evaluate(()=>localStorage.getItem('skyfront.armyDeck'))).includes('rocket'));
  await p.locator('#lab').click();assert.equal(await p.locator('#labMode').textContent(),'LIVE BATTLE');assert(!(await p.locator('#lab-combat').isVisible()));assert(!(await p.locator('#armyLineup').isVisible()));assert(!(await p.locator('#lab-tuning').isVisible()));assert(await p.locator('#lab-settings').isVisible());assert(await p.locator('#lab-overlays').isVisible());
  await p.screenshot({path:'lab-review/'+width+'x'+height+'-match.jpg',type:'jpeg',quality:78});await p.locator('#labStart').click();assert.equal(await p.locator('#game').getAttribute('data-session'),'playground');assert.deepEqual(errors,[]);console.log('SKYFRONT_LAB_VERIFIED '+width+'x'+height);await p.close();
 }
}finally{await browser?.close();server.kill();}
