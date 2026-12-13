import {test,expect} from '@playwright/test';
test('D06 painted Operator, D08 painted Pilot, exact neutral and voice preview',async({page})=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/dialogue.html');const studio=page.locator('#dialogue-studio');await expect(studio).toHaveAttribute('data-art','ready');await expect(studio).toHaveAttribute('data-cel','0');await expect(page.locator('#cue option')).toHaveCount(3);
 const snap=()=>page.locator('#portrait').evaluate((el:HTMLCanvasElement)=>{const c=el.getContext('2d')!,d=c.getImageData(0,0,el.width,el.height).data;let hash=0;for(let i=0;i<d.length;i++)hash=(hash*31+d[i])|0;return hash;});
 for(const role of ['pilot','operator']){
  await page.locator('#'+role).click();await expect(studio).toHaveAttribute('data-art','ready');await expect(studio).toHaveAttribute('data-cel','0');const closed=await snap();await expect(studio).toHaveAttribute('data-cel-source','painted');if(role==='operator'){await expect(page.locator('#asset-status')).toHaveText('D06 LINKED LIP SHADOW');await expect(page.locator('#slider-opening')).toBeDisabled();await page.locator('[data-pose="3"]').click();await expect(studio).toHaveAttribute('data-cel','3');expect(await snap()).not.toBe(closed);}else{await expect(page.locator('#asset-status')).toHaveText('D08 LINKED PILOT SHADOW');await expect(page.locator('#slider-opening')).toBeDisabled();await expect(page.locator('[data-pose="3"]')).toBeVisible();await page.locator('[data-pose="3"]').click();await expect(studio).toHaveAttribute('data-cel','3');expect(await snap()).not.toBe(closed);}
  await page.locator('[data-pose="2"]').click();await expect(studio).toHaveAttribute('data-cel','2');expect(await snap()).not.toBe(closed);
  await page.locator('[data-pose="0"]').click();await expect(studio).toHaveAttribute('data-cel','0');await expect.poll(snap).toBe(closed);
  await page.locator('#loop').click();await expect(studio).toHaveAttribute('data-cel',/[123]/);await page.locator('#stop').click();await expect(studio).toHaveAttribute('data-cel','0');
  await page.locator('#speak').click();await expect(page.locator('#mode-label')).toHaveText('VOICE',{timeout:10000});await expect(page.locator('#mode-label')).toHaveText('IDLE',{timeout:12000});await expect(studio).toHaveAttribute('data-cel','0');
 }
 await page.locator('#slider-tempo').fill('9.5');await expect(page.locator('#preset')).toHaveValue(/9.5/);await page.reload();await page.locator('#operator').click();await expect(page.locator('#preset')).toHaveValue(/9.5/);await page.locator('#reset').click();expect(errors).toEqual([]);
});
