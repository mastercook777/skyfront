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
 await expect(game).toHaveAttribute('data-sortie-sky-snapshot','true');
 await expect(game).toHaveAttribute('data-sortie-optics','single-edge-veil');
 const alpha=await page.locator('#live-sortie .live-sortie-stage > canvas:last-child').evaluate((canvas:HTMLCanvasElement)=>{const c=canvas.getContext('2d')!;return Math.max(...[320,640,960].flatMap(x=>[180,360,540].map(y=>c.getImageData(x,y,1,1).data[3])));});expect(alpha).toBeLessThanOrEqual(90);
 expect(await game.getAttribute('data-sortie-elapsed')).toBe('0.000');
 // While the cloud clears the actual viewport stays attached; screenshot
 // before handoff if the software GPU has sufficient frame time.
 await page.waitForFunction(()=>{const n=Number(document.getElementById('game')?.dataset.sortieCamera);return n>=.29&&n<.79;},{},{timeout:10000});
 expect(Math.abs(Number(await game.getAttribute('data-sortie-bank')))).toBeLessThanOrEqual(.115);
 expect(Number(await game.getAttribute('data-sortie-pitch'))).toBeLessThanOrEqual(.40);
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

test('N7 Hub prewarm, continuous scene reveal and blocked audio never gate sortie',async({page})=>{
 test.setTimeout(100000);
 await page.addInitScript(()=>{
  const C=window.AudioContext;if(C){const resume=C.prototype.resume;C.prototype.resume=function(){if(!navigator.userActivation?.hasBeenActive)return Promise.reject(Error('autoplay blocked'));return resume.call(this);};}
 });
 await page.goto('/sortie.html?mode=game&preview=title');
 await expect(page.locator('#title-start')).toBeVisible({timeout:40000});
 await page.locator('#title-start').click();
 await expect(page.locator('#hangar')).toHaveAttribute('data-ready','true',{timeout:25000});
 await expect(page.locator('html')).toHaveAttribute('data-scene-transit','revealed');
 await expect(page.locator('#hangar')).toHaveAttribute('data-battle-prewarm','14/14',{timeout:45000});
 const keys=await page.evaluate(async()=> (await (await caches.open('skyfront-hub-art-v1')).keys()).map(r=>r.url));
 expect(keys.some(k=>k.includes('/op/audio/break-through-r2-take1.mp3?skyfront-sha256='))).toBe(true);
 // Legacy sortie uses these ten actual visual sources; sky-only no longer
 // loads the two unused OP missile-release cut-in cels. Block all ten primary
 // requests, not only guide/sky, to prove full cache recovery.
 const requiredArt=['op/sortie/guide-painted.webp','op/cockpit-frame.webp','op/sortie/throttle-grip.webp','op/sortie/throttle-console.webp','op/sortie/plane-layer.webp','op/sortie/sky-hd.webp','op/sortie/tunnel-painted.webp','hub/service-bay-p5.webp','hub/bridge-foreground-p10.webp','op/title/operator-p3.10-open.webp'];
 for(const path of requiredArt){expect(keys.some(key=>key.includes('/'+path+'?skyfront-sha256=')),path+' verified cache').toBe(true);await page.route('**/'+path,r=>r.abort());}
 await page.route('**/op/audio/sortie-alert-b-bs05.wav',r=>r.abort());await page.route('**/op/audio/break-through-r2-take1.mp3',r=>r.abort());
 await page.locator('#sortie').click();
 const game=page.locator('#game');await expect(game).toHaveAttribute('data-session','match',{timeout:25000});
 await expect(game).toHaveAttribute('data-sortie-phase','cinematic',{timeout:25000});
 await expect(page.locator('html')).toHaveAttribute('data-scene-transit','revealed');
 await expect(game).toHaveAttribute('data-sortie-warm-hits',String(requiredArt.length));
 await expect(game).toHaveAttribute('data-sortie-asset-errors','');expect(await game.getAttribute('data-sortie-fallback')).toBeNull();
 await expect(page.locator('.live-sortie-launch')).toHaveCount(0);
 await expect(game).toHaveAttribute('data-sortie-audio',/deferred|running|muted/);
 await page.screenshot({path:'test-results/n7-direct-'+test.info().project.name+'.png'});
 await page.locator('.live-sortie-skip').click();await expect(game).toHaveAttribute('data-sortie-phase','playing',{timeout:20000});
});
