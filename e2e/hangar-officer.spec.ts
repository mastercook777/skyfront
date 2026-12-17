import {test,expect} from '@playwright/test';

test('Default Hub uses one live C2 cast and yields to both Hub terminals',async({page})=>{
 test.slow(); // Four terminal transitions on software WebGL.
 await page.goto('/hangar.html');
 const root=page.locator('#hangar'),station=root.locator('.bridge-officer');
 await expect(root).toHaveAttribute('data-ready','true',{timeout:15000});
 await expect(root).toHaveAttribute('data-bay-detail','dock');
 await expect(root.locator('.hangar-nav .mr-lens')).toHaveCount(3);
 if(await page.evaluate(()=>matchMedia('(pointer:coarse)').matches)){
  const music=root.locator('#hub-music');
  expect(await music.evaluate(key=>{
   const box=key.getBoundingClientRect();
   return [1,43].every(y=>key.contains(document.elementFromPoint(box.x+box.width/2,y)));
  })).toBe(true);
 }
 const scene=root.locator('.location #hub-system');
 await expect(scene).toHaveText('OBSERVATION DECK');
 await expect(root.locator('#info-copy span')).toHaveText('MECH');
 const strip=root.locator('.mr-strip');
 const launchKey=strip.locator('#sortie');
 const sweep=()=>launchKey.evaluate(el=>getComputedStyle(el,'::after').animationName);
 await expect(launchKey).toBeVisible();
 await expect.poll(sweep).toBe('mr-sweep');
 await expect(root).toHaveAttribute('data-pitch','23');
 await expect(root).toHaveAttribute('data-escort-serials','02,03');
 await expect(root).toHaveAttribute('data-frame-anchor','right-antenna');
 await expect(station).toBeVisible();
 await expect(root.locator('.operator')).toBeHidden();
 await expect(root.locator('#operator-live')).toHaveCount(1);
 const cast=station.locator('#operator-live');
 await expect(cast).toHaveAttribute('data-rig','rose-4',{timeout:15000});
 const pose=await cast.getAttribute('data-hair-cel');
 await expect.poll(()=>cast.getAttribute('data-hair-cel')).not.toBe(pose);
 await expect(cast).toHaveCSS('translate','none');
 await expect(cast).toHaveCSS('rotate','none');
 await expect(station.locator('.op-portrait')).not.toHaveCSS('filter',/drop-shadow/);
 const uniform=station.locator('.duty-uniform');
 await expect(uniform).toBeVisible();
 await expect(uniform).toHaveJSProperty('naturalWidth',1024);
 const launch=await page.locator('#sortie').getAttribute('href');
 for(const [tab,button,cancel] of [
  ['mission','hub-deck-edit','Cancel configuration'],
  ['training','hub-course-edit','Cancel course selection']
 ]){
  await page.locator('#'+tab).click();
  await expect(scene).toHaveText(tab==='mission'?'TACTICAL PROJECTION':'VR PROJECTION');
  await expect(station).toBeVisible();
  await expect(station.locator('.op-portrait')).not.toHaveCSS('filter',/drop-shadow/);
  const head=root.locator('.hangar-head'),before=await head.boundingBox();
  await strip.locator('#'+button).click();
  await expect(head).toBeVisible();
  expect(await head.boundingBox()).toEqual(before);
  await expect(launchKey).toHaveAttribute('aria-disabled','true');
  await expect.poll(sweep).toBe('none');
  await expect(station).toBeHidden();
  await page.getByRole('button',{name:cancel}).click();
  await expect.poll(sweep).toBe('mr-sweep');
  await expect(station).toBeVisible();
 }
 await page.locator('#unit').click();
 await expect(page.locator('#sortie')).toHaveAttribute('href',launch!);
 await page.emulateMedia({reducedMotion:'reduce'});
 await expect(root).toHaveAttribute('data-tilt','off');
 await expect.poll(sweep).toBe('none');
 await expect(cast).toHaveAttribute('data-hair-cel','0');
 await expect(cast).toHaveCSS('scale','none');
 await expect(station.locator('.op-portrait')).toHaveCSS('transition-duration','0s');
});
test('P33 comparison keeps the comms window without fetching the swivel seat',async({page})=>{
 const requests:string[]=[];
 page.on('request',req=>requests.push(req.url()));
 await page.goto('/hangar.html?operator=p33');
 await expect(page.locator('#hangar')).toHaveAttribute('data-ready','true',{timeout:15000});
 await expect(page.locator('#hangar')).toHaveAttribute('data-bay-detail','standard');
 await expect(page.locator('#hangar')).toHaveAttribute('data-pitch','45');
 await expect(page.locator('.operator #operator-live')).toBeVisible({timeout:15000});
 await expect(page.locator('.bridge-officer')).toHaveCount(0);
 expect(requests.some(url=>url.endsWith('-c2.webp'))).toBe(false);
});

test('C2 can be reviewed on the original bay without the 3D dock',async({page})=>{
 await page.emulateMedia({reducedMotion:'reduce'});
 await page.goto('/hangar.html?operator=c2&bay=p5');
 const root=page.locator('#hangar');
 await expect(root).toHaveAttribute('data-ready','true',{timeout:15000});
 await expect(root).toHaveAttribute('data-station','c2',{timeout:15000});
 await expect(root).toHaveAttribute('data-bay-detail','standard');
 await expect(root).toHaveAttribute('data-plate','painted-p5');
});

test('C2 assigns the selected frame across Hangar, Operation and form switches',async({page})=>{
 const shaderErrors:string[]=[];
 page.on('console',m=>{if(m.type()==='error'&&/shader|WebGLProgram/i.test(m.text()))shaderErrors.push(m.text());});
 await page.goto('/hangar.html?operator=c2');
 const root=page.locator('#hangar'),control=page.locator('.dock-preview:not(.dock-form)');
 await expect(control).toBeVisible({timeout:20000});
 await expect(control).toHaveAccessibleName('SELECT BASTION');
 await expect(page.locator('.dock-form')).toHaveAccessibleName('SWITCH TO FIGHTER');
 const original=await page.locator('#sortie').getAttribute('href');
 await control.click();
 await expect(control).toBeDisabled({timeout:10000});
 await expect(root).toHaveAttribute('data-dock-frame','bastion',{timeout:40000});
 await expect(root).toHaveAttribute('data-lift','ready');
 await expect(root.locator('.frame-marker strong')).toHaveText('BASTION');
 await expect(root.locator('#info-title')).toHaveText('BASTION');
 const selected=original+'&frame=bastion';
 await expect(control).toHaveAccessibleName('SELECT VANGUARD');
 await expect(root.locator('#hub-action-sub')).toHaveText('DEPLOY BASTION');
 await expect(root.locator('#info-copy')).toContainText('Heavy assault');
 await page.locator('#mission').click();
 await expect(control).toHaveCount(0);
 await expect(page.locator('#sortie')).toHaveAttribute('href',selected);
 await page.locator('#unit').click();
 await expect(page.locator('#sortie')).toHaveAttribute('href',selected);
 await expect(root.locator('#info-title')).toHaveText('BASTION');
 await page.emulateMedia({reducedMotion:'reduce'});
 const form=page.locator('.dock-form');
 const originalX=(await form.boundingBox())!.x;
 await form.click();
 await expect(root).toHaveAttribute('data-lift','flight');
 await expect(control).toBeHidden();
 await expect(form.locator('span')).toHaveText('MECH');
 await expect(form).toHaveAccessibleName('SWITCH TO MECH');
 await expect(root.locator('#info-copy span')).toHaveText('FIGHTER');
 await expect(root.locator('.mr-form-hint')).toBeVisible();
 expect((await form.boundingBox())!.x).toBeCloseTo(originalX,0);
 await form.click();
 await expect(form.locator('span')).toHaveText('FIGHTER');
 await expect(root.locator('.mr-form-hint')).toHaveCount(0);
 await control.click();
 await expect(root).toHaveAttribute('data-lift','ready');
 await expect(root).toHaveAttribute('data-dock-frame','vanguard');
 await expect(root.locator('.frame-marker strong')).toHaveText('VANGUARD');
 await form.click();
 await expect(root).toHaveAttribute('data-lift','flight');
 await expect(page.locator('#sortie')).toHaveAttribute('href',original!);
 await form.click();
 await expect(root).toHaveAttribute('data-lift','ready');
 expect(shaderErrors).toEqual([]);
});

test.describe('C2 touch input',()=>{
 test.use({hasTouch:true});
 test('preview while sliding, commit once on release and cancel outside',async({page,browserName,isMobile})=>{
  test.skip(browserName!=='chromium','Touch drag uses the Chrome DevTools protocol.');
  if(isMobile)await page.setViewportSize({width:390,height:844});
  await page.goto('/hangar.html');
  const hub=page.locator('#hangar');
  await expect(hub).toHaveAttribute('data-ready','true',{timeout:20000});
  const client=await page.context().newCDPSession(page);
  async function touch(type:'touchStart'|'touchMove'|'touchEnd'|'touchCancel',key?:string){
   const r=key?await page.locator('#'+key).boundingBox():null;
   if(key)expect(r).toBeTruthy();
   await client.send('Input.dispatchTouchEvent',{type,touchPoints:r?[{x:r.x+r.width*.5,y:r.y+r.height*.5,id:1}]:[]});
  }
  const nav=page.locator('.hangar-nav');
  await nav.evaluate(el=>el.addEventListener('click',e=>{
   if(e.target instanceof Element&&e.target.closest('button'))el.dataset.activations=String(Number(el.dataset.activations||0)+1);
  }));
  await touch('touchStart','unit');
  await touch('touchMove','mission');
  await expect(page.locator('#mission')).toHaveAttribute('data-contact','true');
  await expect(hub).toHaveAttribute('data-view','hangar');
  await touch('touchMove','training');
  await touch('touchEnd');
  await expect(hub).toHaveAttribute('data-view','simulator');
  await touch('touchStart','mission');
  await touch('touchCancel');
  await touch('touchStart','unit');
  await touch('touchMove','sortie');
  await touch('touchEnd');
  await touch('touchStart','sortie');
  await touch('touchMove','unit');
  await touch('touchEnd');
  await expect(hub.locator('[data-contact]')).toHaveCount(0);
  await expect(hub).toHaveAttribute('data-view','simulator');
  await expect(nav).toHaveAttribute('data-activations','1');
  await page.locator('#mission').tap();
  await page.locator('#hub-deck-edit').tap();
  await page.locator('#hub-deck-cancel').tap();
  await page.locator('#unit').tap();
  await expect(hub).toHaveAttribute('data-view','hangar');
  await expect(nav).toHaveAttribute('data-activations','3');
 });
});
