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

test('continuous HQ beam under the foreground timer',async({page})=>{
 for(const width of [1280,844,390]){
  await page.setViewportSize({width,height:900});await page.goto('/hud.html');await expect(page.locator('.cl-clock b')).toHaveText('4:32');
  for(const phone of [false,true]){
   if(phone)await page.locator('#scale').click();
   const state=await page.locator('.cl-front').evaluate(front=>{const rail=getComputedStyle(front,'::before'),a=front.querySelector('.cl-hq.blue .cl-hq-body')!,b=front.querySelector('.cl-hq.orange .cl-hq-body')!,clock=front.querySelector('.cl-clock')!,r=front.getBoundingClientRect(),c=clock.getBoundingClientRect(),l=a.getBoundingClientRect(),rr=b.getBoundingClientRect();return {beamHeight:parseFloat(rail.height),leftHeight:l.height,rightHeight:rr.height,beamWidth:parseFloat(rail.width),span:rr.right-l.left,beamCoversClock:r.left+parseFloat(rail.left)<c.left&&r.right-parseFloat(rail.right)>c.right,foreground:Number(getComputedStyle(clock).zIndex)>Number(rail.zIndex),unclipped:getComputedStyle(a).clipPath==='none'&&getComputedStyle(b).clipPath==='none',clockCentered:Math.abs((c.left+c.right-r.left-r.right)/2)<1,clockTaller:c.height>=l.height*1.35,armorTaller:clock.querySelector('svg path')!.getBoundingClientRect().height>=l.height*1.25,numberPriority:parseFloat(getComputedStyle(clock.querySelector('b')!).fontSize)>=parseFloat(getComputedStyle(a.querySelector('.cl-hq-number b')!).fontSize)*1.6}});
   expect(state.beamHeight).toBeCloseTo(state.leftHeight);expect(state.beamHeight).toBeCloseTo(state.rightHeight);expect(state.beamWidth).toBeGreaterThan(0);expect(state.beamCoversClock).toBeTruthy();expect(state.foreground&&state.unclipped&&state.clockCentered&&state.clockTaller&&state.armorTaller&&state.numberPriority).toBeTruthy();
   await page.locator('.studio-front').screenshot({path:test.info().outputPath('hq-'+width+'-'+(phone?'phone':'large')+'.png')});
  }
 }
});


test('C logistics arrows stay readable and inverse at fixed phone sizes',async({page})=>{
 for(const width of [1280,844,390]){
  await page.setViewportSize({width,height:900});await page.goto('/hud.html');
  await expect(page.locator('.studio-actions [data-skill="load"] .cl-logistics-glyph')).toHaveAttribute('data-direction','load');
  await expect(page.locator('.studio-actions [data-skill="drop"] .cl-logistics-glyph g')).toHaveAttribute('transform','rotate(180 40 40)');
  for(const direction of ['load','drop']){
   const ready=page.locator('[data-skill="arrow-'+direction+'-ready"]'),active=page.locator('[data-skill="arrow-'+direction+'-active"]'),blocked=page.locator('[data-skill="arrow-'+direction+'-blocked"]');
   await expect(ready).toHaveAttribute('aria-disabled','false');await expect(blocked).toHaveAttribute('aria-disabled','true');await expect(active.locator('.cl-cooldown')).toHaveCount(0);
   expect(await ready.locator('img').count()).toBe(0);expect((await ready.boundingBox())!.width).toBeCloseTo(54);expect((await ready.locator('.cl-logistics-glyph').boundingBox())!.width).toBeCloseTo(32.4,0);
   expect(await blocked.locator('.cl-logistics-glyph').evaluate(e=>parseFloat(getComputedStyle(e).opacity))).toBeLessThan(.5);
  }
  expect((await page.locator('[data-skill="arrow-small-load"]').boundingBox())!.width).toBeCloseTo(44);
  await page.locator('#tone').click();await page.locator('#scale').click();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1)).toBeTruthy();
  await page.locator('.studio-logistics-review').screenshot({path:test.info().outputPath('logistics-'+width+'-bright.png')});
  await page.locator('#tone').click();await page.locator('.studio-logistics-review').screenshot({path:test.info().outputPath('logistics-'+width+'-dark.png')});
 }
});
