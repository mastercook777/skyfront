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
   return {w:stage.clientWidth,h:stage.clientHeight,logo:box('title-logo'),pilot:box('title-pilot'),menu:box('title-menu'),start:box('title-start'),replay:box('title-replay'),options:box('title-options')};
  },{w,h});
  expect(g.logo.x/g.w).toBeCloseTo(.49,1);expect(g.logo.y/g.h).toBeCloseTo(.40,1);expect(g.pilot.x/g.w).toBeCloseTo(-.05,1);
  expect(g.menu.y/g.h).toBeCloseTo(.695,1);expect(g.start.w).toBeGreaterThan(g.replay.w*1.8);expect(g.replay.y).toBeGreaterThan(g.start.y+g.start.h-1);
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
   expect(q.stageW/q.stageH).toBeCloseTo(16/9,1);
   expect(q.logoW).toBeGreaterThan(100);expect(q.logoW).toBeLessThanOrEqual(180);
   expect(q.physicalW).toBeLessThanOrEqual(q.viewportW+1);expect(q.physicalH).toBeLessThanOrEqual(q.viewportH+1);
   if(h>w)expect(q.transform).not.toBe('none');else expect(q.transform).toBe('none');
  }
 }finally{release();}
});

test('bootstrap and opening Loading share background without changing authored frame',async({page})=>{
 let release!:()=>void;const pending=new Promise<void>(resolve=>{release=resolve;});
 await page.route('**/assets/*.js',async route=>{await pending;await route.abort();});
 await page.setViewportSize({width:390,height:844});
 try{
  await page.goto('/',{waitUntil:'commit'});
  await expect(page.locator('#entry-redirect')).toBeVisible();
  const boot=await page.evaluate(()=>[document.documentElement,document.body,document.getElementById('entry-redirect')!,document.querySelector('.boot-stage')!].map(e=>getComputedStyle(e).backgroundColor));
  expect(boot).toEqual(Array(4).fill('rgb(7, 16, 27)'));
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content','#07101b');
 }finally{release();}
 await page.goto('/sortie.html?mode=game');
 const gate=page.locator('#entry-gate');await expect(gate).toBeVisible();
 const opening=await page.evaluate(()=>[document.documentElement,document.body,document.getElementById('app')!,document.getElementById('entry-gate')!].map(e=>getComputedStyle(e).backgroundColor));
 expect(opening).toEqual(Array(4).fill('rgb(7, 16, 27)'));
 await page.evaluate(()=>{document.documentElement.dataset.sortieInitialized='true';document.getElementById('entry-gate')!.hidden=true;});
 const stage=await page.locator('#stage').evaluate(e=>({ratio:e.clientWidth/e.clientHeight,bg:getComputedStyle(document.documentElement).backgroundColor}));
 expect(stage.ratio).toBeCloseTo(16/9,1);expect(stage.bg).toBe('rgb(7, 16, 27)');
 await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content','#07101b');
 await page.evaluate(()=>{document.getElementById('stage')!.dataset.shot='title';});
 expect(await page.locator('#app').evaluate(e=>getComputedStyle(e).backgroundColor)).toBe('rgb(7, 16, 27)');
});

test('R11 no OP letterbox overlays and same outer matte on all direct game entries',async({page})=>{
 await page.route('**/assets/*.js',r=>r.abort());
 await page.setViewportSize({width:390,height:844});
 for(const url of ['/sortie.html?mode=game','/hangar.html','/game.html']){
  await page.goto(url);
  await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content','#07101b');
  const colors=await page.evaluate(()=>[getComputedStyle(document.documentElement).backgroundColor,getComputedStyle(document.body).backgroundColor,getComputedStyle(document.documentElement,'::after').backgroundColor]);
  expect(colors).toEqual(Array(3).fill('rgb(7, 16, 27)'));
  if(url.startsWith('/sortie')){
   await expect(page.locator('#lettertop,#letterbottom')).toHaveCount(0);
   await page.evaluate(()=>{document.documentElement.dataset.sortieInitialized='true';document.getElementById('entry-gate')!.hidden=true;});
   const ratio=await page.locator('#stage').evaluate(e=>e.clientWidth/e.clientHeight);
   expect(ratio).toBeCloseTo(16/9,1);
  }
 }
});
