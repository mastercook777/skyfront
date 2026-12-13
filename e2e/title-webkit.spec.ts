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
  expect(g.w).toBe(Math.max(w,h));expect(g.h).toBe(Math.min(w,h));
  if(g.w/g.h>=1.85){expect((g.logo.x+g.logo.w)/g.w).toBeCloseTo(.95,1);expect(g.logo.w/g.h).toBeCloseTo(.8178,1);expect(g.pilot.x/g.h).toBeCloseTo(-.0889,1);}
  else{expect(g.logo.x/g.w).toBeCloseTo(.49,1);expect(g.pilot.x/g.w).toBeCloseTo(-.05,1);}
  expect(g.logo.y/g.h).toBeCloseTo(.40,1);
  expect(g.menu.y/g.h).toBeCloseTo(.695,1);expect(g.logo.y+g.logo.h).toBeLessThanOrEqual(g.menu.y+2);expect(g.start.w).toBeGreaterThan(g.replay.w*1.8);expect(g.start.w).toBe(g.db.w);
  expect(g.replay.y).toBe(g.options.y);expect(g.replay.x+g.replay.w).toBeLessThan(g.options.x);expect(g.options.y+g.options.h).toBeLessThanOrEqual(g.menu.h+1);
  await page.screenshot({path:'test-results/webkit-title-'+w+'.png'});
 }
});

test('bootstrap Loading is logical landscape before the game module executes',async({page})=>{
 // Hold the entry module, not merely the scene: test the literal first-paint HTML.
 let release!:()=>void;const gate=new Promise<void>(resolve=>{release=resolve;});
 await page.route('**/assets/*.js',async route=>{await gate;await route.abort();});
 try{
  await page.setViewportSize({width:390,height:844});
  await page.goto('/',{waitUntil:'commit'});
  await expect(page.locator('#entry-redirect')).toBeVisible();
  await expect(page.locator('#entry-boot-status')).toHaveText('LOADING');
  await expect(page.locator('#entry-redirect a')).toHaveCount(0);
  for(const [w,h] of [[390,844],[844,390],[1280,720]]){
   await page.setViewportSize({width:w,height:h});
   const q=await page.locator('#entry-redirect').evaluate(e=>{
    const el=e as HTMLElement,stage=el.querySelector<HTMLElement>('.boot-stage')!,logo=el.querySelector<HTMLElement>('.boot-logo')!,r=el.getBoundingClientRect();
    return {w:el.clientWidth,h:el.clientHeight,stageW:stage.clientWidth,stageH:stage.clientHeight,logoW:logo.clientWidth,transform:getComputedStyle(el).transform,physicalW:r.width,physicalH:r.height,viewportW:innerWidth,viewportH:innerHeight};
   });
   expect(q.w).toBeGreaterThan(q.h);
   expect(q.stageW).toBe(q.w);expect(q.stageH).toBe(q.h);
   expect(q.logoW).toBeGreaterThan(100);expect(q.logoW).toBeLessThanOrEqual(180);
   expect(q.physicalW).toBeLessThanOrEqual(q.viewportW+1);expect(q.physicalH).toBeLessThanOrEqual(q.viewportH+1);
   if(h>w)expect(q.transform).not.toBe('none');else expect(q.transform).toBe('none');
  }
 }finally{release();}
});

test('production Loading fills the viewport but authored OP keeps 16:9',async({page})=>{
 await page.route('**/assets/*.js',r=>r.abort());
 await page.setViewportSize({width:390,height:844});await page.goto('/sortie.html?mode=game');
 const measure=()=>page.locator('#stage').evaluate(e=>({w:e.clientWidth,h:e.clientHeight}));
 await expect(page.locator('#entry-gate')).toBeVisible();
 let q=await measure();expect(q.w).toBe(844);expect(q.h).toBe(390);
 await page.evaluate(()=>{document.documentElement.dataset.sortieInitialized='true';document.getElementById('entry-gate')!.hidden=true;});
 q=await measure();expect(q.w/q.h).toBeCloseTo(16/9,1);
 await page.setViewportSize({width:844,height:390});q=await measure();expect(q.w/q.h).toBeCloseTo(16/9,1);
});
