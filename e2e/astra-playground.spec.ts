import {test,expect} from '@playwright/test';
test('isolated Astra lab and legacy comparison use the same playable scene',async({page})=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/game-astra.html');
 const game=page.locator('#game');
 await expect(game).toHaveAttribute('data-vanguard-model','astra-06.1');
 await expect(game).toHaveAttribute('data-session','playground');
 await expect(page.locator('#viewport canvas')).toBeVisible();
 await page.locator('#transform').click();
 await expect(page.locator('#transform')).toHaveAttribute('aria-pressed','true');
 await page.locator('#transform').click();
 await expect(page.locator('#transform')).toHaveAttribute('aria-pressed','false');
 await page.locator('#lab').click();
 await page.locator('#vanguardModelSwitch').click();
 await expect(game).toHaveAttribute('data-vanguard-model','legacy');
 await expect(game).toHaveAttribute('data-session','playground');
 await page.goto('/game.html');
 await expect(game).toHaveAttribute('data-session','playground');
 await expect(game).not.toHaveAttribute('data-vanguard-model',/./);
 expect(errors).toEqual([]);
});

test('Astra flight preview is opt-in and keeps the accepted humanoid',async({page})=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/game-astra.html?airframe=astra');const game=page.locator('#game');
 await expect(game).toHaveAttribute('data-vanguard-model','astra-06.1');
 await expect(game).toHaveAttribute('data-airframe','astra');
 await expect(page.locator('#viewport canvas')).toBeVisible();
 await page.locator('#transform').click();await expect(page.locator('#transform')).toHaveAttribute('aria-pressed','true');
 await page.locator('#transform').click();await expect(page.locator('#transform')).toHaveAttribute('aria-pressed','false');
 await page.locator('#lab').click();await page.locator('#airframeSwitch').click();
 await expect(game).toHaveAttribute('data-airframe','legacy');await expect(game).toHaveAttribute('data-vanguard-model','astra-06.1');expect(errors).toEqual([]);
});

test('R2 flight candidate stays opt-in and can return to the baseline airframe',async({page})=>{
 await page.goto('/game-astra.html?airframe=r2');
 const game=page.locator('#game');await expect(game).toHaveAttribute('data-airframe','r2');
 await expect(game).toHaveAttribute('data-vanguard-model','astra-06.1');
 await expect(page.locator('#viewport canvas')).toBeVisible();
 await page.locator('#lab').click();await page.locator('#airframeR2Switch').click();
 await expect(game).toHaveAttribute('data-airframe','legacy');
});

test('Astra 07 paired flight and humanoid are playable and isolated from R7',async({page})=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/game-astra.html?airframe=07');
 const game=page.locator('#game');
 await expect(game).toHaveAttribute('data-airframe','07');
 await expect(game).toHaveAttribute('data-vanguard-model','astra-07');
 await expect(game).toHaveAttribute('data-session','playground');
 await expect(page.locator('#viewport canvas')).toBeVisible();
 for(const ground of [true,false]){
  await page.locator('#transform').click();
  await expect(page.locator('#transform')).toHaveAttribute('aria-pressed',String(ground));
  await page.waitForTimeout(1800);
 }
 await page.locator('#lab').click();await page.locator('#airframe07Switch').click();
 await expect(game).toHaveAttribute('data-airframe','r7');
 await expect(game).toHaveAttribute('data-vanguard-model','astra-06.1');
 expect(errors).toEqual([]);
});
