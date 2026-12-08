import {test,expect} from '@playwright/test';
test('field loads and controls are usable',async({page},info)=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/');await expect(page.locator('canvas')).toBeVisible();await expect(page.locator('#version')).toHaveText('v0.0.1');
 await expect(page.locator('#fps')).not.toHaveText('--',{timeout:15000});
 if(info.project.name==='desktop'){await page.keyboard.down('d');await expect.poll(async()=>Number(await page.locator('#speed').textContent()),{timeout:12000}).toBeGreaterThan(2);await page.keyboard.up('d');}
 else {await expect(page.locator('#stick')).toBeVisible();await page.locator('#stick').dispatchEvent('pointerdown',{pointerId:1,pointerType:'touch',clientX:90,clientY:320}).catch(()=>{});}
 await page.locator('#lab').click();await expect(page.locator('#panel')).toBeVisible();
 await page.locator('#spawn').click();await expect(page.locator('#notice')).toHaveText('Training targets: 1');
 await page.locator('#clear').click();await expect(page.locator('#notice')).toHaveText('Targets cleared.');
 await page.locator('#close').click();await page.locator('#overview').click();await expect(page.locator('#overview')).toHaveAttribute('aria-pressed','true');await page.locator('#reset').click();
 await page.screenshot({path:'test-results/'+info.project.name+'.png'});expect(errors).toEqual([]);
});