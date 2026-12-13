import {test,expect} from '@playwright/test';
test('WebKit Hub music decodes supplied MP3 and unlocks from a gesture',async({page})=>{
 await page.route('**/hub-music-probe.html',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><button id="hub-music">Music</button><button id="gesture">Interact</button><script type="module">import {installHubMusic} from "/src/hub-music.ts";installHubMusic(document.body,document.querySelector("#hub-music"));</script>'}));
 await page.goto('/hub-music-probe.html');const hub=page.locator('body');
 await expect(hub).toHaveAttribute('data-hub-music-starts','0');
 await page.locator('#gesture').click();
 await expect(hub).toHaveAttribute('data-hub-music','playing',{timeout:45000});await expect(hub).toHaveAttribute('data-hub-music-starts','1');
 await page.locator('#hub-music').click();await expect(hub).toHaveAttribute('data-hub-music','muted');
 await page.locator('#hub-music').click();await expect(hub).toHaveAttribute('data-hub-music','playing');await expect(hub).toHaveAttribute('data-hub-music-starts','1');
});
