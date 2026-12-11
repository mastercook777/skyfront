import {test,expect} from '@playwright/test';
function wav(duration:number){const rate=8000,n=Math.round(rate*duration),b=Buffer.alloc(44+n*2);b.write('RIFF',0);b.writeUInt32LE(b.length-8,4);b.write('WAVEfmt ',8);b.writeUInt32LE(16,16);b.writeUInt16LE(1,20);b.writeUInt16LE(1,22);b.writeUInt32LE(rate,24);b.writeUInt32LE(rate*2,28);b.writeUInt16LE(2,32);b.writeUInt16LE(16,34);b.write('data',36);b.writeUInt32LE(n*2,40);return b;}
test('hybrid opening renders all shots and actual alpha overlays',async({page})=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/op.html');await expect(page.locator('#play')).toBeEnabled({timeout:25000});
 for(const [time,id] of [[0,'hangar'],[2,'operator'],[4,'pilot'],[5.5,'formation'],[7,'wing'],[9,'shift'],[11,'mech'],[12,'armor'],[14,'strike'],[16,'frontline'],[19,'title']] as const){
  await page.locator('#seek').evaluate((el,value)=>{const input=el as HTMLInputElement;input.value=String(value);input.dispatchEvent(new Event('input'));},time);
  await expect(page.locator('#stage')).toHaveAttribute('data-shot',id);
  await expect(page.locator('#viewport canvas')).toBeVisible();
  if(id==='hangar')await expect(page.locator('#hangar-art')).toBeVisible();
  if(id==='operator')await expect(page.locator('#operator-art')).toBeVisible();
  if(id==='pilot'){await expect(page.locator('#pilot-art')).toBeVisible();await expect(page.locator('#cockpit-art')).toBeVisible();}
  if(id==='formation')await expect(page.locator('#skyplate')).toBeVisible();
  await page.screenshot({path:'test-results/op-'+test.info().project.name+'-'+id+'.png'});
 }
 await page.locator('#restart').click();await expect(page.locator('#play')).toHaveText('Ⅱ PAUSE');await page.locator('#play').click();await expect(page.locator('#play')).toHaveText('▶ PLAY');
 expect(errors).toEqual([]);
});
test('decoded local full track, playback clock, seek, storage and short cut',async({page})=>{
 await page.goto('/op.html');await expect(page.locator('#play')).toBeEnabled({timeout:25000});
 await page.locator('#file').setInputFiles({name:'clock.wav',mimeType:'audio/wav',buffer:wav(104.712)});
 await expect(page.locator('#status')).toContainText('Saved on this device',{timeout:20000});
 await page.locator('#play').click();await expect(page.locator('#play')).toHaveText('Ⅱ PAUSE');
 await expect.poll(async()=>Number(await page.locator('#stage').getAttribute('data-audio-time'))).toBeGreaterThan(.15);
 await page.locator('#seek').evaluate(el=>{const input=el as HTMLInputElement;input.value='8';input.dispatchEvent(new Event('input'));});
 await expect.poll(async()=>Number(await page.locator('#stage').getAttribute('data-audio-time'))).toBeGreaterThan(8.1);
 await page.locator('#play').click();await page.reload();await expect(page.locator('#status')).toContainText('TAKE 1 READY',{timeout:25000});
 await page.locator('#clear').click();await expect(page.locator('#stage')).toHaveAttribute('data-audio','silent');
 await page.locator('#file').setInputFiles({name:'cut.wav',mimeType:'audio/wav',buffer:wav(20.088)});
 await expect(page.locator('#stage')).toHaveAttribute('data-audio','loaded',{timeout:15000});
 await page.locator('#play').click();await expect(page.locator('#play')).toHaveText('Ⅱ PAUSE');
 await expect.poll(async()=>Number(await page.locator('#stage').getAttribute('data-audio-time'))).toBeGreaterThan(.15);
});
