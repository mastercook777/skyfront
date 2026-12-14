import {test,expect} from '@playwright/test';
test('professional launch R10 is independently reviewable, all earlier batches preserved',async({page})=>{
 await page.goto('/voice-lab/?version=P01-R10');
 await expect(page.locator('#counts')).toHaveText('0 通过 · 0 不通过 · 3 待审');
 await expect(page.locator('[data-item]')).toHaveCount(3);
 for(const id of ['a','b','c'])await expect(page.locator('[data-item="op.launch-'+id+'"]')).toContainText('Vanguard, cleared for launch.');
 await page.locator('[data-item="op.launch-b"]').getByRole('button',{name:'▶ 试听'}).click();
 await expect(page.locator('#audio')).toHaveAttribute('src',/p01-r10\/op.launch-b-clean.mp3$/);
 await page.locator('#version').selectOption('P01-R9');
 await expect(page.locator('#counts')).toHaveText('14 通过 · 1 不通过 · 0 待审');
 await page.locator('#version').selectOption('P01-R7');
 await expect(page.locator('[data-item]')).toHaveCount(3);
});
