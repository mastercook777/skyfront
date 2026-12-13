import {test,expect} from '@playwright/test';
test('deck launch preserves frozen match, reveals real battlefield and hands off controls',async({page},info)=>{
 test.setTimeout(90000);
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{if(matchMedia('(pointer:coarse)').matches)Object.defineProperty(window,'devicePixelRatio',{configurable:true,get:()=>3});});
 await page.goto('/game.html?prepare=1');
 await expect(page.locator('#deckDialog')).toBeVisible();
 await page.locator('#deckLaunch').click();
 const game=page.locator('#game');
 await expect(game).toHaveAttribute('data-sortie-active','true');
 await expect(game).toHaveAttribute('data-sortie-phase','cinematic',{timeout:30000});
 await expect(game).toHaveAttribute('data-sortie-elapsed','0.000');
 await page.screenshot({path:'test-results/live-entry-'+info.project.name+'-cinematic.png'});
 await expect(game).toHaveAttribute('data-sortie-phase','live-entry',{timeout:25000});
 expect(await game.getAttribute('data-sortie-elapsed')).toBe('0.000');
 // While the cloud clears the actual viewport stays attached; screenshot
 // before handoff if the software GPU has sufficient frame time.
 await page.waitForFunction(()=>{const n=Number(document.getElementById('game')?.dataset.sortieCamera);return n>=.29&&n<.79;},{},{timeout:10000});
 await page.screenshot({path:'test-results/live-entry-'+info.project.name+'-reveal.png'});
 await expect(game).toHaveAttribute('data-sortie-phase','playing',{timeout:20000});
 await expect(page.locator('#live-sortie')).toBeHidden();
 await expect(page.locator('#viewport canvas')).toBeVisible();
 await expect(page.locator('#matchTime')).toHaveText(/^[67]:[0-5][0-9]$|^7:00$/);
 expect(await game.getAttribute('data-sortie-elapsed')).toBe('0.000');
 const perf=JSON.parse((await game.getAttribute('data-sortie-perf'))!);expect(perf.frames).toBeGreaterThan(0);expect(perf.bufferBefore).toBe(perf.bufferAfter);expect(await game.getAttribute('data-sortie-sky-context-lost')).toBeNull();if(info.project.name==='mobile')expect(perf.pixelRatio).toBe(1.25);console.log('L4_FRAME_TIMES '+info.project.name+' '+JSON.stringify(perf));
 await page.screenshot({path:'test-results/live-entry-'+info.project.name+'-playing.png'});
 expect(errors).toEqual([]);
});
test('skip hands off safely without starting AI or input early',async({page})=>{
 await page.goto('/game.html?prepare=1');await page.locator('#deckLaunch').click();
 await page.locator('.live-sortie-skip').click();
 await expect(page.locator('#game')).toHaveAttribute('data-sortie-phase','playing',{timeout:20000});
 await expect(page.locator('#live-sortie')).toBeHidden();
 expect(await page.locator('#game').getAttribute('data-sortie-elapsed')).toBe('0.000');
 await expect(page.locator('#transform')).toBeVisible();
});
