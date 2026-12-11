import {test,expect} from '@playwright/test';
test('C-Lite component art and interactive states',async({page})=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/hud.html');await expect(page.locator('.studio-cards .cl-card')).toHaveCount(8);await expect(page.locator('.studio-compact .cl-card')).toHaveCount(5);
 const images=await page.locator('.studio-board img').evaluateAll(async ns=>Promise.all(ns.map(async n=>{const i=n as HTMLImageElement;await i.decode();return i.naturalWidth>0&&i.naturalHeight>0})));expect(images.every(Boolean)).toBeTruthy();
 await expect(page.locator('.studio-front .cl-post')).toHaveCount(3);const shift=page.locator('[data-skill="transform"]');await expect(shift).toHaveAttribute('aria-label','Transform to mech ready');await shift.click();await expect(shift).toHaveAttribute('aria-label','Transform to fighter ready');
 await page.locator('[data-skill="load"]').click();await page.locator('[data-skill="load"]').click();await expect(page.locator('[data-skill="load"]')).toHaveAttribute('aria-disabled','true');await page.locator('[data-skill="drop"]').click();await expect(page.locator('[data-skill="load"]')).toHaveAttribute('aria-disabled','false');
 await page.locator('[data-skill="missile"]').click();await expect(page.locator('[data-skill="missile"]')).toHaveClass(/cooling/);await expect(page.locator('[data-skill="missile"] .cl-cooldown')).toBeVisible();
 const card=page.locator('.studio-cards [data-unit="tank"]');await card.click();await expect(card).toHaveAttribute('aria-pressed','false');await page.locator('#damage').click();await expect(page.locator('.cl-hq.blue .cl-hq-number b')).toHaveText('755');await page.locator('#resetStudio').click();await expect(card).toHaveAttribute('aria-pressed','true');
 await page.locator('#tone').click();await page.locator('#scale').click();await expect(page.locator('.studio-board')).toHaveClass(/bright phone/);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBeTruthy();expect(errors).toEqual([]);
 await page.screenshot({path:test.info().outputPath('phone-bright.jpg'),type:'jpeg',quality:82,fullPage:true});await page.locator('#tone').click();await page.locator('#scale').click();await page.screenshot({path:test.info().outputPath('component-board.jpg'),type:'jpeg',quality:85,fullPage:true});
});
