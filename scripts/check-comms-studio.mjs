import {chromium} from 'playwright';
import {mkdir} from 'node:fs/promises';
const browser=await chromium.launch({headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
await mkdir('/tmp/comms-review',{recursive:true});
try{
 for(const [name,viewport] of [['phone',{width:844,height:390}],['desktop',{width:1440,height:900}]]){
  const p=await browser.newPage({viewport,hasTouch:name==='phone',isMobile:name==='phone'});
  const errors=[];p.on('pageerror',e=>errors.push(String(e)));
  await p.goto('http://127.0.0.1:4173/comms.html');
  await p.waitForFunction(()=>!document.querySelector('#play').disabled&&document.querySelector('#bgstate').hidden);
  await p.locator('button[data-size='+name+']').click();
  const seek=async t=>{await p.locator('#seek').evaluate((e,t)=>{e.value=String(t);e.dispatchEvent(new Event('input',{bubbles:true}));},t);await p.waitForFunction(()=>document.querySelector('#bgstate').hidden);await p.waitForTimeout(220);};
  const screenshot=async label=>{await p.locator('#stage').screenshot({path:'/tmp/comms-review/'+name+'-'+label+'.png'});};
  await seek(1.5);if(await p.locator('#stage').getAttribute('data-active')!=='true')throw Error('operator absent');await screenshot('sortie-operator');
  await seek(4.2);if(await p.locator('#stage').getAttribute('data-role')!=='pilot')throw Error('pilot absent');await screenshot('sortie-pilot');
  await seek(6.5);if(await p.locator('#stage').getAttribute('data-active')!=='false')throw Error('unexpected midflight dialogue');
  await seek(9.0);if(!(await p.locator('#subtitle').textContent()).includes('enemy HQ'))throw Error('briefing missing');await screenshot('sortie-briefing');
  await p.locator('button[data-mode=battle]').click();await p.getByRole('button',{name:/HQ CRITICAL/}).click();await p.waitForFunction(()=>document.querySelector('#bgstate').hidden);if(await p.locator('#stage').getAttribute('data-tone')!=='urgent')throw Error('urgent missing');await screenshot('battle-urgent');
  await p.getByRole('button',{name:/OUTPOST SECURED/}).click();if(await p.locator('#stage').getAttribute('data-tone')!=='normal')throw Error('normal missing');await screenshot('battle-normal');
  await p.locator('button[data-mode=result]').click();await seek(1);await screenshot('result-operator');await seek(4.2);if(await p.locator('#stage').getAttribute('data-role')!=='pilot')throw Error('result pilot absent');await screenshot('result-pilot');
  await p.getByRole('button',{name:/DEFEAT/}).click();await seek(1);if(await p.locator('#outcome').textContent()!=='DEFEAT')throw Error('defeat missing');
  await p.getByRole('button',{name:/DRAW/}).click();await seek(1);if(await p.locator('#outcome').textContent()!=='DRAW')throw Error('draw missing');
  await p.locator('#guides').check();if(await p.locator('.safe-guide').isHidden())throw Error('safe guide missing');
  if(errors.length)throw Error(errors.join('; '));
  console.log('PASS',name,'sortie, battle, result, seek, safe guide');
  await p.close();
 }
}finally{await browser.close();}
