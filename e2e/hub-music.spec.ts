import {test,expect} from '@playwright/test';
test('Hub music real master persists across modes and loadout, then mutes without restarting',async({page})=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/hangar.html');const hub=page.locator('#hangar'),music=page.locator('#hub-music');
 await expect(hub).toHaveAttribute('data-ready','true',{timeout:18000});
 await page.locator('#mission').click();
 await expect(hub).toHaveAttribute('data-hub-music','playing',{timeout:35000});
 await expect(hub).toHaveAttribute('data-hub-music-starts','1');await expect(hub).toHaveAttribute('data-hub-music-loop','34.750:208.350');
 await page.locator('#hub-deck-edit').click();await expect(page.locator('#hub-deck')).toBeVisible();await page.locator('#hub-deck-cancel').click();
 await page.locator('#unit').click();await page.locator('#training').click();
 await expect(hub).toHaveAttribute('data-hub-music-starts','1');await expect(hub).toHaveAttribute('data-hub-music','playing');
 await music.click();await expect(hub).toHaveAttribute('data-hub-music','muted');
 await music.click();await expect(hub).toHaveAttribute('data-hub-music','playing');await expect(hub).toHaveAttribute('data-hub-music-starts','1');
 await music.click();await page.reload();await expect(hub).toHaveAttribute('data-hub-music','muted');await expect(hub).toHaveAttribute('data-hub-music-starts','0');
 expect(errors).toEqual([]);
});
test('Hub music missing asset is nonblocking and leaves training accessible',async({page})=>{
 await page.route('**/hub/audio/ready-room-take2.mp3',r=>r.abort());
 await page.goto('/hangar.html');const hub=page.locator('#hangar');
 await expect(hub).toHaveAttribute('data-ready','true',{timeout:18000});await expect(hub).toHaveAttribute('data-hub-music','unavailable',{timeout:35000});
 await page.locator('#training').click();await expect(page.locator('#sortie')).toBeVisible();await expect(hub).toHaveAttribute('data-hub-music-starts','0');
});
