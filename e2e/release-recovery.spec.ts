import {test,expect} from '@playwright/test';
test('legacy opening recovers from total JS loss without a blank loading trap',async({page})=>{
 await page.route('**/*.js',r=>r.abort());
 await page.goto('/sortie.html?mode=game');
 await expect(page.locator('#entry-fallback')).toBeVisible({timeout:16000});
 await expect(page.locator('#entry-fallback')).toHaveAttribute('href','./hangar.html');
});
test('root entry offers retry when the JavaScript graph fails',async({page})=>{
 await page.route('**/*.js',r=>r.abort());
 await page.goto('/');
 await expect(page.locator('#entry-retry')).toBeVisible({timeout:22000});
});
