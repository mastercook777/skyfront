import {test,expect} from '@playwright/test';
// Audit built HTML and CSS independently of headless WebGL.
test('release-atomic Title layout in WebKit portrait and landscape',async({page})=>{
 await page.route('**/assets/*.js',r=>r.abort());
 await page.setViewportSize({width:390,height:844});
 await page.goto('/sortie.html?mode=game&preview=title');
 const release=(await (await page.request.get('/version.json')).json()).version;
 await expect(page.locator('#title-release-style')).toHaveAttribute('data-release',release);
 await expect(page.locator('#title-version')).toHaveText('v'+release);
 for(const [w,h] of [[390,844],[844,390],[1280,720]]){
  await page.setViewportSize({width:w,height:h});
  const g=await page.evaluate(({w,h})=>{
   const root=document.documentElement,app=document.getElementById('app')!,stage=document.getElementById('stage')!,rot=h>w;
   root.dataset.sortieRotation=app.dataset.rotation=rot?'clockwise':'native';root.dataset.sortieInitialized='true';
   root.style.setProperty('--op-view-w',(rot?h:w)+'px');root.style.setProperty('--op-view-h',(rot?w:h)+'px');root.style.setProperty('--op-shift',w+'px');
   document.getElementById('entry-gate')!.hidden=true;stage.dataset.shot='title';
   const title=document.getElementById('animatic-title')!;title.hidden=false;
   for(const e of title.querySelectorAll<HTMLElement>('.title-action,#title-pilot,#title-operator')){e.hidden=false;e.style.setProperty('--reveal','1');}
   const logo=document.getElementById('title-logo')!;logo.style.setProperty('--reveal','1');
   (document.getElementById('title-logo-art') as HTMLImageElement).src='./op/title/skyfront-logo-a-r6.svg';
   const box=(id:string)=>{const e=document.getElementById(id)!;return {x:e.offsetLeft,y:e.offsetTop,w:e.offsetWidth,h:e.offsetHeight};};
   return {w:stage.clientWidth,h:stage.clientHeight,logo:box('title-logo'),pilot:box('title-pilot'),menu:box('title-menu'),start:box('title-start'),db:box('title-database'),replay:box('title-replay'),options:box('title-options')};
  },{w,h});
  expect(g.logo.x/g.w).toBeCloseTo(.49,1);expect(g.logo.y/g.h).toBeCloseTo(.40,1);expect(g.pilot.x/g.w).toBeCloseTo(-.05,1);
  expect(g.menu.y/g.h).toBeCloseTo(.695,1);expect(g.start.w).toBeGreaterThan(g.replay.w*1.8);expect(g.start.w).toBe(g.db.w);
  expect(g.replay.y).toBe(g.options.y);expect(g.replay.x+g.replay.w).toBeLessThan(g.options.x);expect(g.options.y+g.options.h).toBeLessThanOrEqual(g.menu.h+1);
  await page.screenshot({path:'test-results/webkit-title-'+w+'.png'});
 }
});
