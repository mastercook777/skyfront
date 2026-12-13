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
  await seek(1.5);if(await p.locator('#stage').getAttribute('data-active')!=='true')throw Error('operator absent');if(await p.locator('#comms .transmission').count()||await p.locator('#comms #priority').count())throw Error('unwanted cinematic UI labels');await screenshot('sortie-operator');
  await seek(4.2);if(await p.locator('#stage').getAttribute('data-role')!=='pilot')throw Error('pilot absent');await screenshot('sortie-pilot');
  await seek(6.5);if(await p.locator('#stage').getAttribute('data-active')!=='false')throw Error('unexpected midflight dialogue');
  await seek(9.0);if(!(await p.locator('#subtitle').textContent()).includes('enemy HQ'))throw Error('briefing missing');await screenshot('sortie-briefing');
  await p.locator('button[data-mode=battle]').click();await p.getByRole('button',{name:/HQ CRITICAL/}).click();await p.waitForFunction(()=>document.querySelector('#bgstate').hidden);if(await p.locator('#stage').getAttribute('data-tone')!=='urgent')throw Error('urgent missing');await p.waitForTimeout(220);const rail=await p.locator('#comms').boundingBox(),stage=await p.locator('#stage').boundingBox();const expected=name==='phone'?{x:6/844,w:112/844,top:93/390,bottom:244/390}:{x:16/1280,w:174/1280,top:269/720,bottom:540/720};if(!rail||!stage||Math.abs((rail.x-stage.x)/stage.width-expected.x)>.005||rail.width/stage.width>expected.w+.002||(rail.y-stage.y)/stage.height<expected.top||(rail.y+rail.height-stage.y)/stage.height>expected.bottom)throw Error('outside hero rail '+JSON.stringify({rail,stage,expected}));if(await p.locator('#comms').innerText()!==await p.locator('#subtitle').innerText())throw Error('extra comms text');const clipped=await p.locator('#comms').evaluate(e=>e.scrollHeight>e.clientHeight+2);if(clipped)throw Error('clipped comms subtitle');await screenshot('battle-urgent');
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
