import {test,expect} from '@playwright/test';
test('startup tries a new release once, then offers a manual retry if the old shell persists',async({page})=>{
 await page.route('**/version.json?*',route=>route.fulfill({json:{version:'99.0.0'}}));
 await page.goto('/game.html');await page.waitForURL(/skyfront-update=99.0.0/);
 await expect(page.locator('#updateNotice')).toBeVisible();await page.locator('#updateLater').click();await expect(page.locator('#updateNotice')).toBeHidden();
});
test('update check during battle never refreshes, then prompts in Playground',async({page})=>{
 let remote='0.1.52';await page.route('**/version.json?*',route=>route.fulfill({json:{version:remote}}));
 await page.goto('/game.html');await expect(page.locator('#updateStatus')).toHaveText('Current version · v0.1.52');
 await page.locator('#startBattle').click();remote='99.0.0';
 await page.locator('#lab').click();await page.locator('#checkUpdates').click();
 await expect(page.locator('#updateStatus')).toHaveText('v99.0.0 available · after this battle');
 await expect(page.locator('#updateNotice')).toBeHidden();expect(page.url()).not.toContain('skyfront-update');
 await page.locator('#close').click();await page.locator('#startBattle').click();
 await expect(page.locator('#updateNotice')).toBeVisible();await page.locator('#updateLater').click();await expect(page.locator('#updateNotice')).toBeHidden();
});
