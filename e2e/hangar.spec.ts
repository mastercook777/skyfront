import {test,expect,type Page} from '@playwright/test';
test('P33 comparison - Desktop mouse parallax shares P33 optics and keeps physical controls fixed',async({page},info)=>{
 test.skip(info.project.name!=='desktop','desktop mouse only');
 await page.goto('/hangar.html?operator=p33');const hub=page.locator('#hangar'),stage=page.locator('#hub-projection');
 await expect(hub).toHaveAttribute('data-ready','true');await expect(hub).toHaveAttribute('data-tilt','mouse');
 await expect(page.locator('#hub-tilt')).toBeHidden();
 const size=page.viewportSize()!;
 const pose=()=>hub.evaluate(e=>['--hub-tilt-x','--hub-tilt-y'].map(k=>parseFloat((e as HTMLElement).style.getPropertyValue(k))));
 const fixed=()=>hub.evaluate(e=>['#painted-room','#hub-glass','#hub-projector','#hub-projection','.hangar-foot','.hangar-info','.system'].map(s=>{const b=e.querySelector(s)!.getBoundingClientRect();return [b.x,b.y,b.width,b.height];}));
 const panels=()=>hub.evaluate(e=>['.hangar-nav','.operator','#hangar-plate','#hangar-scene','.frame-marker'].map(s=>{const c=getComputedStyle(e.querySelector(s)!);return [c.transform,c.translate];}));
 await page.mouse.move(size.width/2,size.height/2);await expect.poll(pose).toEqual([0,0]);
 const rest=await panels(),stable=await fixed();
 await page.mouse.move(size.width-2,size.height-2);
 await expect.poll(async()=>(await pose())[0]).toBeGreaterThan(4);
 expect((await pose())[1]).toBeGreaterThan(2);
 expect((await pose())[0]).toBeLessThanOrEqual(5);expect((await pose())[1]).toBeLessThanOrEqual(3);
 const moved=await panels();for(let i=0;i<rest.length;i++)expect(moved[i]).not.toEqual(rest[i]);expect(await fixed()).toEqual(stable);
 await page.mouse.move(2,2);await expect.poll(async()=>(await pose())[0]).toBeLessThan(-4);
 await hub.dispatchEvent('pointerleave',{pointerType:'mouse'});await expect.poll(pose,{timeout:5000}).toEqual([0,0]);
 await page.locator('#mission').click();await expect(hub).toHaveAttribute('data-view','operation');
 await page.mouse.move(size.width-2,size.height/2);await expect.poll(()=>stage.getAttribute('data-optical-tilt')).not.toBe('0.0000,0.0000');
 await page.locator('#training').click();await expect(hub).toHaveAttribute('data-view','simulator');
 await page.emulateMedia({reducedMotion:'reduce'});await expect.poll(pose).toEqual([0,0]);
 await page.mouse.move(2,2);await expect.poll(pose).toEqual([0,0]);
});

async function expectBriefFits(page:Page){
 const fits=await page.locator('.hangar-info').evaluate(e=>{
  const box=e.getBoundingClientRect(),style=getComputedStyle(e);
  const padL=parseFloat(style.paddingLeft),padR=parseFloat(style.paddingRight);
  return ['#info-kicker','#info-title','#info-copy','#info-detail'].every(s=>{
   const n=e.querySelector(s) as HTMLElement,r=document.createRange();r.selectNodeContents(n);
   return Array.from(r.getClientRects()).every(b=>b.top>=box.top-1&&b.bottom<=box.bottom+1&&b.left>=box.left+padL-2&&b.right<=box.right-padR+2);
  });
 });expect(fits).toBe(true);
}
test('P33 comparison - Command Hub composition, character and playable routes',async({page},info)=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));await page.goto('/hangar.html?operator=p33');const hub=page.locator('#hangar');await expect(hub).toHaveAttribute('data-ready','true');await expect.poll(()=>page.locator('#operator-art').evaluate((e:HTMLImageElement)=>e.complete&&e.naturalWidth>0)).toBe(true);
 await expect(hub).toHaveAttribute('data-escort-serials','02,03');await page.screenshot({path:info.outputPath('hangar-r7-formation.png')});
 await expect(hub).toHaveAttribute('data-plate','painted-p5');await expect(hub).toHaveAttribute('data-pitch','45');await expect.poll(()=>page.locator('#hangar-plate').evaluate((e:HTMLImageElement)=>e.complete&&e.naturalWidth===1672)).toBe(true);
 const firstPose=await hub.getAttribute('data-crew-pose');await expect.poll(()=>hub.getAttribute('data-crew-pose'),{timeout:8000}).not.toBe(firstPose);
 const x=Number(await hub.getAttribute('data-frame-x')),y=Number(await hub.getAttribute('data-frame-y'));expect(x).toBeGreaterThan(.15);expect(x).toBeLessThan(.70);expect(y).toBeGreaterThan(.17);expect(y).toBeLessThan(.63);
 await expect(page.locator('#observation-glass')).toBeAttached();await expect(page.locator('#bridge-console')).toBeAttached();await expect(page.locator('#cabin-frame')).toBeAttached();await expect(page.locator('img[src*="bridge-interior-p5"]')).toHaveCount(0);const marker=page.locator('#frame-marker');await expect(marker).toBeVisible();await expect(hub).toHaveAttribute('data-view','hangar');expect(await marker.evaluate(e=>e.tagName)).toBe('DIV');const markerPos=await marker.evaluate(e=>({x:(e as HTMLElement).offsetLeft/e.parentElement!.clientWidth,y:(e as HTMLElement).offsetTop/e.parentElement!.clientHeight}));expect(markerPos.x).toBeCloseTo(x+.038,2);expect(markerPos.y).toBeCloseTo(y-.026,2);const target=await page.locator('.marker-target').evaluate(e=>{const b=e.getBoundingClientRect(),p=e.closest('#hangar')!.getBoundingClientRect();return {x:(b.x+b.width/2-p.x)/p.width,y:(b.y+b.height/2-p.y)/p.height};});expect(target.x).toBeCloseTo(x,2);expect(target.y).toBeCloseTo(y,2);await expect(page.locator('.op-header')).toBeVisible();await expect(hub).toHaveAttribute('data-composition','c-approved');const positions=await hub.evaluate(e=>{const rect=(s:string)=>e.querySelector(s)!.getBoundingClientRect();return {mission:rect('#mission'),unit:rect('#unit'),training:rect('#training'),op:rect('.operator'),sortie:rect('#sortie'),info:rect('.hangar-info'),hub:e.getBoundingClientRect()};});const order=await hub.evaluate(e=>['#mission','#unit','#training'].map(s=>{const n=e.querySelector(s) as HTMLElement;return {top:n.offsetTop,bottom:n.offsetTop+n.offsetHeight};}));expect(order[0].bottom).toBeLessThanOrEqual(order[1].top);expect(order[1].bottom).toBeLessThanOrEqual(order[2].top);expect(positions.sortie.right).toBeLessThan(positions.info.left);expect(positions.op.left).toBeGreaterThan(positions.hub.left+positions.hub.width*.75);const planes=await hub.evaluate(e=>['.hangar-nav','.operator'].map(s=>{const n=e.querySelector(s) as HTMLElement;const matrix=new DOMMatrixReadOnly(getComputedStyle(n).transform);const point=(x:number,y:number)=>{const p=matrix.transformPoint(new DOMPoint(x,y,0,1));return p.y/p.w;};const half=n.offsetWidth/2,hh=n.offsetHeight/2;return {left:point(-half,hh)-point(-half,-hh),right:point(half,hh)-point(half,-hh)};}));expect(planes[0].left).toBeGreaterThan(planes[0].right*1.04);expect(planes[1].right).toBeGreaterThan(planes[1].left*1.04);await expect(page.locator('#info-title')).toHaveText('VANGUARD');await expectBriefFits(page);await page.locator('#mission').click();await expect(marker).not.toBeVisible();await expect(page.locator('#info-title')).toHaveText('FRONTLINE SKIRMISH');await expectBriefFits(page);for(const id of ['mission','unit','training']){const label=page.locator('#'+id+' > span'),button=page.locator('#'+id);const l=await label.boundingBox(),b=await button.boundingBox();expect(l!.width).toBeGreaterThan(40);expect(l!.x+l!.width).toBeLessThanOrEqual(b!.x+b!.width+1);}await page.screenshot({path:'test-results/hub-'+info.project.name+'.png'});await page.locator('#unit').click();await expect(page.locator('#info-title')).toHaveText('VANGUARD');await page.locator('#mission').click();await expect(page.locator('#info-title')).toHaveText('FRONTLINE SKIRMISH');
 if(info.project.name==='mobile'){await page.setViewportSize({width:390,height:844});await expect(hub).toHaveAttribute('data-rotation','clockwise');await expect.poll(async()=>{const b=await hub.boundingBox();return [Math.round(b!.x),Math.round(b!.y),Math.round(b!.width),Math.round(b!.height)];}).toEqual([0,0,390,844]);await page.screenshot({path:'test-results/hub-portrait.png'});await page.locator('#unit').click();await expect(page.locator('#info-title')).toHaveText('VANGUARD');await page.setViewportSize({width:844,height:390});}
 await expect(page.locator('#training')).toHaveAttribute('aria-pressed','false');await page.locator('#sortie').click();await expect(page.locator('#game')).toHaveAttribute('data-session','match',{timeout:25000});await expect(page.locator('#deckDialog')).toBeHidden();expect(errors).toEqual([]);
});

test('Reduced motion holds the painted bay and live frame still',async({page})=>{await page.emulateMedia({reducedMotion:'reduce'});await page.goto('/hangar.html');const hub=page.locator('#hangar');await expect(hub).toHaveAttribute('data-ready','true',{timeout:25000});await expect(hub).toHaveAttribute('data-hub-arrival','settled');await expect(hub).toHaveAttribute('data-lift','ready');const a=await hub.getAttribute('data-crew-pose');await page.waitForTimeout(350);expect(await hub.getAttribute('data-crew-pose')).toBe(a);await expect(hub).toHaveAttribute('data-plate','painted-p5');});


test('Previous bay remains available for visual comparison',async({page})=>{await page.goto('/hangar.html?bay=p3');await expect(page.locator('#hangar')).toHaveAttribute('data-ready','true');await expect(page.locator('#hangar')).toHaveAttribute('data-plate','painted-p3');await expect(page.locator('#sortie')).toBeVisible();});

test('Compact in-app landscape briefing stays readable',async({page})=>{
 await page.setViewportSize({width:640,height:390});await page.goto('/hangar.html');
 await expect(page.locator('#hangar')).toHaveAttribute('data-ready','true');
 await expectBriefFits(page);await page.locator('#unit').click();await expectBriefFits(page);
});

test('P10 painted foreground remains available and preserves live controls',async({page},info)=>{
 const hub=page.locator('#hangar');await page.goto('/hangar.html?room=p10');
 await expect(hub).toHaveAttribute('data-ready','true');await expect(hub).toHaveAttribute('data-room','painted-p10');
 await expect(page.locator('#painted-room')).toBeVisible();await expect(page.locator('#painted-room')).toHaveJSProperty('naturalWidth',1672);
 await expect(page.locator('#cabin-frame')).not.toBeVisible();
 const before=await hub.getAttribute('data-crew-pose');await expect.poll(()=>hub.getAttribute('data-crew-pose'),{timeout:8000}).not.toBe(before);
 const alpha=await page.locator('#painted-room').evaluate((img:HTMLImageElement)=>{const c=document.createElement('canvas');c.width=img.naturalWidth;c.height=img.naturalHeight;const ctx=c.getContext('2d')!;ctx.drawImage(img,0,0);return [[600,300],[300,300],[100,100]].map(([x,y])=>ctx.getImageData(x,y,1,1).data[3]);});
 expect(alpha).toEqual([0,0,255]);
 await page.locator('#unit').click();await expect(page.locator('#info-title')).toHaveText('VANGUARD');await expectBriefFits(page);
 await page.locator('#mission').click();await expect(page.locator('#info-title')).toHaveText('FRONTLINE SKIRMISH');await expectBriefFits(page);
 await page.screenshot({path:'test-results/hub-p10-'+info.project.name+'.png'});
 await page.locator('#sortie').click();await expect(page.locator('#game')).toHaveAttribute('data-session','match',{timeout:25000});await expect(page.locator('#deckDialog')).toBeHidden();
});
test('P10 room decode failure keeps playable vector scene',async({page})=>{
 await page.route('**/bridge-foreground-p10.webp',route=>route.abort());await page.goto('/hangar.html?room=p10');
 await expect(page.locator('#hangar')).toHaveAttribute('data-ready','true');await expect(page.locator('#hangar')).toHaveAttribute('data-room','vector-fallback');
 await expect(page.locator('#sortie')).toBeVisible();
});

test('P11 living displays, operator and vector comparison',async({page})=>{
 await page.goto('/hangar.html');const hub=page.locator('#hangar');
 await expect(hub).toHaveAttribute('data-ready','true');await expect(hub).toHaveAttribute('data-room','painted-p10');
 const displays=page.locator('#hub-displays'),operator=page.locator('#operator-live');
 await expect(displays).toBeVisible();const tick=await displays.getAttribute('data-display-tick');
 await expect.poll(()=>displays.getAttribute('data-display-tick')).not.toBe(tick);
 await expect(hub).toHaveAttribute('data-operator-live','ready',{timeout:25000});
 await expect(operator).toHaveAttribute('data-rig','rose-4');
 await expect(page.locator('#operator-art')).toHaveAttribute('src',/operator\.webp|^blob:/);
 expect(await operator.evaluate((c:HTMLCanvasElement)=>c.width===820&&c.height===960&&c.getContext('2d')!.getImageData(540,360,1,1).data[3]>200)).toBe(true);
 await expect(operator).toHaveAttribute('data-renderer',/^(worker|inline)$/);
 const pose=await operator.getAttribute('data-hair-cel');await expect.poll(()=>operator.getAttribute('data-hair-cel'),{timeout:6500}).not.toBe(pose);
 await page.emulateMedia({reducedMotion:'reduce'});await expect(displays).toHaveAttribute('data-display-tick','0');
 await expect(operator).toHaveAttribute('data-hair-cel','0');
 await page.waitForTimeout(350);await expect(displays).toHaveAttribute('data-display-tick','0');await expect(operator).toHaveAttribute('data-hair-cel','0');
 await page.goto('/hangar.html?room=p9');await expect(hub).toHaveAttribute('data-ready','true');await expect(hub).toHaveAttribute('data-room','vector');await expect(displays).not.toBeVisible();
});
test('U4.1 missing ink plate retains static Operator and usable hub',async({page})=>{
 await page.route('**/op/cast-v2/operator-ink.png',route=>route.abort());
 await page.goto('/hangar.html');const hub=page.locator('#hangar');await expect(hub).toHaveAttribute('data-ready','true');
 await expect(hub).toHaveAttribute('data-operator-live','static',{timeout:30000});await expect(hub).toHaveAttribute('data-operator-still','ready');await expect(page.locator('#operator-art')).toBeVisible();await expect(page.locator('#sortie')).toBeVisible();
});

test('P12 overhead diagnostics use bounded real models and visibly animate',async({page},info)=>{
 await page.goto('/hangar.html');const hub=page.locator('#hangar'),display=page.locator('#hub-displays');
 await expect(hub).toHaveAttribute('data-ready','true');await expect(page.locator('#hub-glass')).toBeVisible();
 const counts=(await display.getAttribute('data-turntable-faces'))!.split(',').map(Number);
 expect(counts).toHaveLength(2);for(const n of counts){expect(n).toBeGreaterThan(100);expect(n).toBeLessThanOrEqual(1800);}
 const pixels=()=>display.evaluate((c:HTMLCanvasElement)=>{
  const a=c.getContext('2d')!.getImageData(352,10,47,41).data,b=c.getContext('2d')!.getImageData(411,14,47,39).data;
  let hash=0;for(const arr of [a,b])for(let i=0;i<arr.length;i+=4)hash=(Math.imul(hash,31)+arr[i]+arr[i+1]*3+arr[i+2]*7)|0;return hash;
 });
 const before=await pixels();await expect.poll(pixels,{timeout:8000}).not.toBe(before);
 const tick=await display.getAttribute('data-overhead-tick');await expect.poll(()=>display.getAttribute('data-overhead-tick')).not.toBe(tick);
 await page.screenshot({path:'test-results/hub-p12-'+info.project.name+'.png'});
 await page.emulateMedia({reducedMotion:'reduce'});await expect(display).toHaveAttribute('data-overhead-tick','0');
 const still=await pixels();await page.waitForTimeout(400);expect(await pixels()).toBe(still);
 await page.locator('#unit').click();await expect(page.locator('#info-title')).toHaveText('VANGUARD');await expectBriefFits(page);
});

test('P33 comparison - P13 calibrated monitor alpha stays inside all five glass interiors; Operator faces inward',async({page},info)=>{
 await page.goto('/hangar.html?operator=p33');const hub=page.locator('#hangar'),canvas=page.locator('#hub-displays');
 await expect(hub).toHaveAttribute('data-ready','true');await expect(canvas).toHaveAttribute('data-screen-fit','quad-p13');
 const pixels=await canvas.evaluate((c:HTMLCanvasElement)=>{
  const ctx=c.getContext('2d')!;
  const alpha=(x:number,y:number)=>ctx.getImageData(Math.floor(x*c.width/1672),Math.floor(y*c.height/941),1,1).data[3];
  return {inside:[[755,50],[875,67],[990,80],[425,685],[1230,673]].map(p=>alpha(p[0],p[1])),
   outside:[[681,83],[800,116],[921,133],[1058,100],[310,685],[550,700],[1120,685],[1350,700],[850,150]].map(p=>alpha(p[0],p[1]))};
 });
 expect(pixels.inside.every(a=>a>245)).toBe(true);expect(pixels.outside).toEqual(Array(9).fill(0));
 await expect(hub).toHaveAttribute('data-operator-live','ready',{timeout:25000});
 expect(await page.locator('.op-portrait').evaluate(e=>getComputedStyle(e).transform)).toBe('matrix(-1, 0, 0, 1, 0, 0)');
 expect(await page.locator('.op-label').evaluate(e=>getComputedStyle(e).scale)).toBe('none');
 await page.screenshot({path:'test-results/hub-p13-'+info.project.name+'.png'});
 await page.setViewportSize({width:640,height:390});await expectBriefFits(page);
 await page.locator('#unit').click();await expectBriefFits(page);
});


test('P15 three in-place modes, glass transition, projected pixels and training entry',async({page},info)=>{
 await page.goto('/hangar.html');const hub=page.locator('#hangar'),projection=page.locator('#hub-projection'),marker=page.locator('#frame-marker');
 await expect(hub).toHaveAttribute('data-ready','true');await expect(hub).toHaveAttribute('data-view','hangar');await expect(hub).toHaveAttribute('data-glass','clear');
 await expect(page.locator('#unit')).toHaveAttribute('aria-pressed','true');await expect(marker).toBeVisible();await expect(page.locator('#info-title')).toHaveText('VANGUARD');await expectBriefFits(page);
 expect(await marker.evaluate(e=>getComputedStyle(e).pointerEvents)).toBe('none');await expect(page.locator('.bay-caption')).toHaveCount(0);
 const pixels=()=>projection.evaluate((e:HTMLCanvasElement)=>{const d=e.getContext('2d')!.getImageData(0,0,e.width,e.height).data;let count=0;for(let i=3;i<d.length;i+=4)if(d[i]>25)count++;return count;});
 expect(await pixels()).toBe(0);
 await page.locator('#mission').click();await expect(hub).toHaveAttribute('data-view','operation');await expect(hub).toHaveAttribute('data-glass','dark');await expect(projection).toHaveAttribute('data-mix','1.000,0.000');await expect(marker).not.toBeVisible();expect(await pixels()).toBeGreaterThan(3000);
 await expect(page.locator('#info-title')).toHaveText('FRONTLINE SKIRMISH');await expectBriefFits(page);await page.screenshot({path:'test-results/hub-operation-'+info.project.name+'.png'});
 await page.locator('#training').click();await expect(hub).toHaveAttribute('data-view','simulator');await expect(hub).toHaveAttribute('data-glass','dark');await expect(projection).toHaveAttribute('data-mix','0.000,1.000');expect(await pixels()).toBeGreaterThan(3000);
 await expect(page.locator('#sortie')).toHaveAttribute('href','./game.html?sim=1');await expect(page.locator('#hub-action')).toHaveText('ENTER SIM');await expectBriefFits(page);await page.screenshot({path:'test-results/hub-simulator-'+info.project.name+'.png'});
 await page.locator('#mission').click();await page.locator('#unit').click();await expect(hub).toHaveAttribute('data-glass','clear');await expect(projection).toHaveAttribute('data-mix','0.000,0.000');await expect.poll(pixels).toBe(0);await expect(marker).toBeVisible();await expect(page.locator('#sortie')).toHaveAttribute('href',/deploy=hub/);
 await page.emulateMedia({reducedMotion:'reduce'});await page.locator('#training').click();await expect(hub).toHaveAttribute('data-glass','dark');await expect(projection).toHaveAttribute('data-mix','0.000,1.000');
 await page.locator('#sortie').click();await expect(page.locator('#game')).toHaveAttribute('data-session','playground',{timeout:25000});
});


test('P33 comparison - P16 optical field stays clear of menus and console; modes use distinct detail and drill animation',async({page},info)=>{
 await page.goto('/hangar.html?operator=p33');const hub=page.locator('#hangar'),projection=page.locator('#hub-projection'),screens=page.locator('#hub-displays');
 await expect(hub).toHaveAttribute('data-ready','true');
 const faces=(await screens.getAttribute('data-projection-faces'))!.split(',').map(Number);for(const n of faces){expect(n).toBeGreaterThan(1800);expect(n).toBeLessThanOrEqual(6500);}
 await page.locator('#mission').click();await expect(projection).toHaveAttribute('data-mix','1.000,0.000');await expect(screens).toHaveAttribute('data-mode','operation');
 const bounds=await projection.evaluate((e:HTMLCanvasElement)=>{const c=e.getContext('2d')!,d=c.getImageData(0,0,e.width,e.height).data;let bad=0,field=0,emitter=0;for(let y=0;y<e.height;y++)for(let x=0;x<e.width;x++){if(d[(y*e.width+x)*4+3]<100)continue;const a=x*1672/e.width,b=y*941/e.height;if(a>=400&&a<=1292&&b>=204&&b<=651)field++;else if(a>=580&&a<=1110&&b>=500&&b<=755)emitter++;else bad++;}return{bad,field,emitter};});
 expect(bounds.field).toBeGreaterThan(2000);expect(bounds.emitter).toBeGreaterThan(50);expect(bounds.bad).toBe(0);
 await page.screenshot({path:'test-results/hub-p16-operation-'+info.project.name+'.png'});
 await page.locator('#training').click();await expect(screens).toHaveAttribute('data-mode','simulator');await expect(projection).toHaveAttribute('data-drill','flight');await expect(projection).toHaveAttribute('data-mix','0.000,1.000');await page.screenshot({path:'test-results/hub-p16-flight-'+info.project.name+'.png'});
 await expect(projection).toHaveAttribute('data-drill','lock',{timeout:9000});await page.screenshot({path:'test-results/hub-p16-lock-'+info.project.name+'.png'});
 await expect(projection).toHaveAttribute('data-drill','airlift',{timeout:9000});await page.screenshot({path:'test-results/hub-p16-airlift-'+info.project.name+'.png'});
 await page.locator('#unit').click();await expect(screens).toHaveAttribute('data-mode','hangar');await expect(hub).toHaveAttribute('data-glass','clear');
});


test('P33 comparison - P18 antenna optical ID and mode-specific source-mask practical lights',async({page},info)=>{
 await page.goto('/hangar.html?operator=p33');const hub=page.locator('#hangar'),room=page.locator('#painted-room');
 await expect(hub).toHaveAttribute('data-ready','true');await expect(hub).toHaveAttribute('data-frame-anchor','right-antenna');await expect(hub).toHaveAttribute('data-lamp-fit','source-mask');
 expect(Number(await hub.getAttribute('data-frame-y'))).toBeLessThan(Number(await hub.getAttribute('data-chest-y'))-.04);expect(Number(await hub.getAttribute('data-frame-x'))).toBeGreaterThan(Number(await hub.getAttribute('data-other-antenna-x')));
 const clearance=await hub.evaluate(e=>{const m=e.querySelector('#frame-marker') as HTMLElement,op=e.querySelector('.operator') as HTMLElement;return {labelRight:m.offsetLeft+m.offsetWidth,operatorLeft:op.offsetLeft,hubWidth:(e as HTMLElement).clientWidth};});expect(clearance.labelRight).toBeLessThan(clearance.operatorLeft);expect(clearance.labelRight).toBeLessThan(clearance.hubWidth);
 await expect(page.locator('.marker-class')).toHaveText('VARIABLE ASSAULT FRAME');await expect(page.locator('.marker-loadout')).toHaveText('RIFLE / SABER / MISSILES');
 const lamp=page.locator('#hub-lamps-operation'),sim=page.locator('#hub-lamps-simulator');
 for(const layer of [lamp,sim]){expect(Number(await layer.getAttribute('data-lamp-pixels'))).toBeGreaterThan(200);const a=await layer.evaluate((e:HTMLCanvasElement)=>{const c=e.getContext('2d')!;return c.getImageData(300,150,1,1).data[3];});expect(a).toBe(0);}
 await expect(lamp).toHaveCSS('opacity','0');await expect(sim).toHaveCSS('opacity','0');
 await page.screenshot({path:'test-results/hub-p17-hangar-'+info.project.name+'.png'});
 await page.locator('#mission').click();await expect(lamp).toHaveCSS('opacity','1');await expect(sim).toHaveCSS('opacity','0');await expect(room).toHaveCSS('filter','brightness(0.72) saturate(0.84)');await expect(page.locator('#frame-marker')).not.toBeVisible();await expect(page.locator('#hub-projection')).toHaveAttribute('data-mix','1.000,0.000');await page.screenshot({path:'test-results/hub-p17-operation-'+info.project.name+'.png'});
 await page.locator('#training').click();await expect(lamp).toHaveCSS('opacity','0');await expect(sim).toHaveCSS('opacity','1');await expect(room).toHaveCSS('filter','brightness(0.86) saturate(0.9)');await expect(page.locator('#hub-projection')).toHaveAttribute('data-mix','0.000,1.000');await page.screenshot({path:'test-results/hub-p17-simulator-'+info.project.name+'.png'});
 await page.locator('#unit').click();await expect(hub).toHaveAttribute('data-glass','clear');await expect(room).toHaveCSS('filter','brightness(1) saturate(1)');await expect(lamp).toHaveCSS('opacity','0');await expect(sim).toHaveCSS('opacity','0');
});


test('P19 illustrated console projector and wide tactical optical volume',async({page},info)=>{
 await page.goto('/hangar.html');const hub=page.locator('#hangar'),stage=page.locator('#hub-projection'),hardware=page.locator('#hub-projector');
 await expect(hub).toHaveAttribute('data-ready','true');await expect(hardware).toHaveAttribute('data-registration','console-p22');await expect(hardware).toHaveAttribute('data-mount','flush-tabletop');await expect(hardware).toHaveAttribute('data-profile','p23-low-profile');
 const snap=()=>hardware.evaluate((e:HTMLCanvasElement)=>{const c=e.getContext('2d')!,x=Math.floor(740*e.width/1672),y=Math.floor(635*e.height/941),w=Math.ceil(212*e.width/1672),h=Math.ceil(120*e.height/941),d=c.getImageData(x,y,w,h).data;let count=0,minX=w,minY=h,maxX=0,maxY=0;for(let i=0;i<d.length;i+=4){if(d[i+3]<64)continue;const xx=(i/4)%w,yy=Math.floor(i/4/w);count++;minX=Math.min(minX,xx);maxX=Math.max(maxX,xx);minY=Math.min(minY,yy);maxY=Math.max(maxY,yy);}return{d:Array.from(d),count,bounds:[minX,minY,maxX,maxY]};});
 const before=await snap();expect(before.bounds[3]).toBeGreaterThanOrEqual(77);expect(before.count).toBeGreaterThan(1500);expect(before.bounds[2]-before.bounds[0]).toBeGreaterThan(85);expect(before.bounds[3]-before.bounds[1]).toBeGreaterThan(24);expect(before.bounds[3]-before.bounds[1]).toBeLessThan(35);
 const stable=async()=>{const after=await snap();expect(after.bounds).toEqual(before.bounds);expect(Math.abs(after.count-before.count)).toBeLessThan(12);let total=0,bad=0;for(let i=0;i<before.d.length;i+=4){if(Math.max(before.d[i+3],after.d[i+3])<64)continue;let diff=0;for(let k=0;k<4;k++)diff+=Math.abs(before.d[i+k]-after.d[i+k]);total+=diff;if(diff>16)bad++;}expect(total/Math.max(1,before.count*4)).toBeLessThan(1.5);expect(bad).toBeLessThan(before.count*.01+2);};
 await page.locator('#mission').click();await expect(stage).toHaveAttribute('data-mix','1.000,0.000');await expect(stage).toHaveAttribute('data-optical-stage','console-p19');
 const foreground=await stage.evaluate((e:HTMLCanvasElement)=>{const c=e.getContext('2d')!,d=c.getImageData(0,0,e.width,e.height).data;let count=0;for(let y=0;y<e.height;y++)for(let x=0;x<e.width;x++){const xx=x*1672/e.width,yy=y*941/e.height;if(xx>=425&&xx<=1268&&yy>=480&&yy<=565&&d[(y*e.width+x)*4+3]>100)count++;}return count;});expect(foreground).toBeGreaterThan(2000);
 const wings=await stage.evaluate((e:HTMLCanvasElement)=>{const d=e.getContext('2d')!.getImageData(0,0,e.width,e.height).data;let left=0,right=0;for(let y=0;y<e.height;y++)for(let x=0;x<e.width;x++){const xx=x*1672/e.width,yy=y*941/e.height;if(yy<340||yy>640||d[(y*e.width+x)*4+3]<100)continue;if(xx<490)left++;if(xx>1202)right++;}return {left,right};});expect(wings.left).toBeGreaterThan(100);expect(wings.right).toBeGreaterThan(100);
 const lens=await stage.evaluate((e:HTMLCanvasElement)=>{const c=e.getContext('2d')!,sample=(x:number,y:number)=>{const d=c.getImageData(Math.round(x*e.width/1672),Math.round(y*e.height/941),1,1).data;return d[3];};return {core:sample(846,711),near:sample(846,689),off:sample(710,711),left:sample(800,671),right:sample(892,671)};});
 expect(lens.core).toBeGreaterThan(130);expect(lens.core).toBeGreaterThan(lens.near);expect(lens.off).toBeLessThan(30);expect(lens.left+lens.right).toBeGreaterThan(20);
 await stable();await page.screenshot({path:'test-results/hub-p23-operation-'+info.project.name+'.png'});
 await page.locator('#training').click();await expect(stage).toHaveAttribute('data-mix','0.000,1.000');await stable();await page.screenshot({path:'test-results/hub-p23-simulator-'+info.project.name+'.png'});
 await page.locator('#unit').click();await expect(hub).toHaveAttribute('data-glass','clear');await stable();await page.screenshot({path:'test-results/hub-p23-hangar-'+info.project.name+'.png'});
});


test('P21 optical acquisition follows the visible bay and restarts only on return',async({page},info)=>{
 await page.emulateMedia({reducedMotion:'no-preference'});await page.goto('/hangar.html');const hub=page.locator('#hangar'),marker=page.locator('#frame-marker');
 await expect(hub).toHaveAttribute('data-ready','true');await expect(hub).toHaveAttribute('data-optical-id','scan');
 const stages=await marker.evaluate(e=>{const anim=(s:string)=>{const a=e.querySelector(s)!.getAnimations()[0];if(!a||!a.effect)throw Error('missing acquisition animation '+s);return Number(a.effect.getTiming().delay);};return [anim('.marker-target'),anim('.marker-lead path'),anim('.marker-id'),anim('strong'),anim('.marker-loadout')];});
 expect(stages).toEqual([320,560,820,890,1030]);await expect(marker.locator('.marker-loadout')).toHaveCSS('opacity','1');
 await page.screenshot({path:'test-results/hub-p21-optical-id-'+info.project.name+'.png'});
 await page.locator('#unit').click();await expect(hub).toHaveAttribute('data-optical-id','scan');await expect(marker.locator('.marker-loadout')).toHaveCSS('opacity','1');
 await page.locator('#mission').click();await expect(marker).not.toBeVisible();await expect(hub).toHaveAttribute('data-optical-id','waiting');
 await page.locator('#unit').click();await expect(hub).toHaveAttribute('data-glass','clear');await expect(hub).toHaveAttribute('data-optical-id','scan');await expect(marker.locator('.marker-loadout')).toHaveCSS('opacity','1');
 await page.emulateMedia({reducedMotion:'reduce'});await expect(hub).toHaveAttribute('data-optical-id','steady');await expect(marker.locator('.marker-loadout')).toHaveCSS('opacity','1');
});


test('P24 glass coating is aperture-bound, clear at center, cached and follows electrochromic state',async({page},info)=>{
 await page.goto('/hangar.html');const hub=page.locator('#hangar'),glass=page.locator('#hub-glass'),shade=page.locator('#hub-window-tint');
 await expect(hub).toHaveAttribute('data-ready','true');await expect(glass).toHaveAttribute('data-glass-fit','source-aperture-p25');
 expect(Number(await glass.getAttribute('data-reflection-pixels'))).toBeGreaterThan(1000);
 const sample=()=>glass.evaluate((e:HTMLCanvasElement)=>{const c=e.getContext('2d')!,d=c.getImageData(0,0,e.width,e.height).data;let max=0,sum=0,hash=0;for(let i=3;i<d.length;i+=4){max=Math.max(max,d[i]);sum+=d[i];hash=(Math.imul(hash,31)+d[i])|0;}const p=(x:number,y:number)=>c.getImageData(Math.floor(x*e.width/1672),Math.floor(y*e.height/941),1,1).data[3];return{max,sum,hash,center:p(846,410),frame:p(846,30)};});
 const before=await sample();expect(before.max).toBeGreaterThan(35);expect(before.max).toBeLessThanOrEqual(82);expect(before.center).toBeLessThanOrEqual(8);expect(before.frame).toBe(0);
 await expect(glass).toHaveCSS('opacity','1');await expect(shade).toHaveCSS('opacity','0');
 await page.screenshot({path:'test-results/hub-p28-clear-'+info.project.name+'.png'});
 await page.locator('#mission').click();await expect(hub).toHaveAttribute('data-glass','dark');await expect(shade).toHaveCSS('opacity','1');await expect(glass).toHaveCSS('opacity','0.22');expect(await sample()).toEqual(before);
 await page.screenshot({path:'test-results/hub-p28-dark-'+info.project.name+'.png'});
 await page.locator('#training').click();await expect(hub).toHaveAttribute('data-glass','dark');expect(await sample()).toEqual(before);
 await page.locator('#unit').click();await expect(hub).toHaveAttribute('data-glass','clear');await expect(glass).toHaveCSS('opacity','1');await expect(shade).toHaveCSS('opacity','0');expect(await sample()).toEqual(before);
 await page.emulateMedia({reducedMotion:'reduce'});await page.locator('#mission').click();await expect(shade).toHaveCSS('opacity','1');await page.locator('#unit').click();await expect(shade).toHaveCSS('opacity','0');
});


test('P33 comparison - P25 live UI content fits the actual inner bevels in all modes and compact layouts',async({page},info)=>{
 await page.emulateMedia({reducedMotion:'reduce'});await page.goto('/hangar.html?operator=p33');const hub=page.locator('#hangar');
 await expect(hub).toHaveAttribute('data-ready','true');await expect(hub).toHaveAttribute('data-room','painted-p10');
 const sizes=info.project.name==='mobile'?[[844,390],[640,390]]:[[1280,720],[1024,576]];
 for(const [width,height] of sizes){
  await page.setViewportSize({width,height});
  for(const mode of ['unit','mission','training']){
   await page.locator('#'+mode).click();
   const overflow=await hub.evaluate(root=>{
    const nav=root.querySelector('.hangar-nav') as HTMLElement,op=root.querySelector('.operator') as HTMLElement;
    // Inspect unprojected content coordinates, then restore both real UI planes.
    const old=[nav.style.transform,op.style.transform];nav.style.transform='none';op.style.transform='none';
    const errors:string[]=[];
    try{
     const textRects=(el:Element)=>{const walk=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);const rects:DOMRect[]=[];let n:Node|null;while((n=walk.nextNode())){if(!n.textContent?.trim())continue;const range=document.createRange();range.selectNodeContents(n);rects.push(...Array.from(range.getClientRects()));}return rects;};
     const check=(selector:string,child:string,margin:number[])=>{
      for(const el of root.querySelectorAll(selector)){
       const b=el.getBoundingClientRect(),[l,t,r,bot]=margin;
       for(const n of el.querySelectorAll(child)){
        const rects=n.tagName.toLowerCase()==='svg'?[n.getBoundingClientRect()]:textRects(n);
        for(const a of rects)if(a.left<b.left+b.width*l-2||a.right>b.right-b.width*r+2||a.top<b.top+b.height*t-2||a.bottom>b.bottom-b.height*bot+2)errors.push(selector+': '+(n.textContent||n.tagName).trim());
       }
      }
     };
     check('.hangar-button','svg,span',[.075,.09,.085,.09]);
     check('.sortie-button','svg,#hub-action,#hub-action-sub',[.11,.08,.10,.08]);
     check('.hangar-info','#info-kicker,#info-title,#info-copy,#info-detail',[.047,.04,.062,.04]);
     check('.operator','.op-header,.op-label',[.06,.025,.045,.025]);
     const loc=root.querySelector('.location')!.getBoundingClientRect(),sys=root.querySelector('.system')!.getBoundingClientRect(),back=root.querySelector('.back')!.getBoundingClientRect();
     if(back.right>loc.left||loc.right>sys.left)errors.push('header overlap');
     for(const b of [loc,sys,back])if(b.left<-1||b.right>root.getBoundingClientRect().right+1)errors.push('header outside viewport');
     const footer=root.querySelector('.hangar-foot')!.getBoundingClientRect(),brief=root.querySelector('.hangar-info')!.getBoundingClientRect();if(footer.right>brief.left)errors.push('footer overlap');
     return errors;
    }finally{nav.style.transform=old[0];op.style.transform=old[1];}
   });
   expect(overflow,mode+' '+width+'x'+height).toEqual([]);
   await expectBriefFits(page);
   await page.screenshot({path:'test-results/hub-p28-'+mode+'-'+width+'-'+info.project.name+'.png'});
  }
 }
});


test('P33 comparison - P26 navigation uses matching crisp skins and the player-facing brief is symmetric',async({page},info)=>{
 await page.emulateMedia({reducedMotion:'reduce'});await page.goto('/hangar.html?operator=p33');const hub=page.locator('#hangar');
 await expect(hub).toHaveAttribute('data-room','painted-p10');
 await expect(page.locator('.hangar-nav')).toHaveCSS('filter','none');
 const skins=await page.evaluate(async()=>{
  const paths=(async(name:string)=>{const text=await (await fetch('./hub/'+name+'.svg')).text();return Array.from(new DOMParser().parseFromString(text,'image/svg+xml').querySelectorAll('path')).map(p=>p.getAttribute('d'));});
  return {normal:await paths('p10-normal'),active:await paths('p10-active'),brief:await paths('p10-brief')};
 });
 expect(skins.normal).toEqual(skins.active);
 expect(skins.brief.slice(0,3)).toEqual(['M18 2H582L598 18V82L582 98H18L2 82V18Z','M21 6H579L594 21V79L579 94H21L6 79V21Z','M24 11H576L588 23V77L576 89H24L12 77V23Z']);
 for(const id of ['mission','unit','training']){
  const b=page.locator('#'+id);await b.click();await expect(b).toHaveAttribute('aria-pressed','true');
  await expect(hub).toHaveAttribute('data-frame-system','p27-pixel-bevel');expect(await b.evaluate(e=>decodeURIComponent(getComputedStyle(e,'::before').backgroundImage))).toContain('#91dbf5');
  const p=await page.locator('.hangar-info').evaluate(e=>{const c=getComputedStyle(e);return [c.paddingLeft,c.paddingRight,c.transform];});
  expect(p[0]).toBe(p[1]);expect(p[2]).toBe('none');expect(await page.locator('#sortie').evaluate(e=>getComputedStyle(e,'::before').backgroundImage)).toContain('p10-sortie.svg');await expectBriefFits(page);await expect.poll(()=>hub.evaluate(root=>{const a=root.querySelector('.hangar-info')!.getBoundingClientRect(),b=root.querySelector('.hangar-foot')!.getBoundingClientRect();return a.left-b.right;})).toBeGreaterThan(12);await expect.poll(()=>hub.evaluate(root=>{const a=root.querySelector('.hangar-info')!.getBoundingClientRect(),b=root.querySelector('.hangar-foot')!.getBoundingClientRect();return Math.max(Math.abs(a.top-b.top),Math.abs(a.bottom-b.bottom));})).toBeLessThanOrEqual(1);
  await page.screenshot({path:'test-results/hub-p33-skin-'+id+'-'+info.project.name+'.png'});
 }
});

test('P33 comparison - P29 independent optical pose, fixed console and bounded bay observation',async({page},info)=>{
 test.skip(info.project.name!=='mobile','touch only');
 await page.addInitScript(()=>{Object.defineProperty(DeviceOrientationEvent,'requestPermission',{configurable:true,value:async()=> 'granted'});});
 await page.goto('/hangar.html?operator=p33');const hub=page.locator('#hangar'),toggle=page.locator('#hub-tilt'),stage=page.locator('#hub-projection');
 await expect(hub).toHaveAttribute('data-ready','true');await expect(hub).toHaveAttribute('data-room','painted-p10');await expect(toggle).toBeVisible();
 const fixed=()=>hub.evaluate(e=>['#painted-room','#hub-glass','#hub-projector','#hub-projection','.hangar-foot','.hangar-info','.system'].map(s=>{const b=e.querySelector(s)!.getBoundingClientRect();return [b.x,b.y,b.width,b.height];}));
 const dynamic=()=>hub.evaluate(e=>['.hangar-nav','.operator','#hangar-plate','#hangar-scene','.frame-marker'].map(s=>{const c=getComputedStyle(e.querySelector(s)!);return [c.transform,c.translate];}));
 const sample=()=>page.evaluate(()=>{window.dispatchEvent(new DeviceOrientationEvent('deviceorientation',{beta:10,gamma:0}));window.dispatchEvent(new DeviceOrientationEvent('deviceorientation',{beta:35,gamma:25}));});
 const scroll=()=>hub.evaluate(e=>[e.scrollLeft,e.scrollTop,window.scrollX,window.scrollY]);expect(await scroll()).toEqual([0,0,0,0]);
 const stable=await fixed(),rest=await dynamic();await toggle.click();await sample();
 await expect(hub).toHaveAttribute('data-tilt','live');
 await expect.poll(()=>hub.evaluate(e=>Math.abs(parseFloat((e as HTMLElement).style.getPropertyValue('--hub-bay-x'))))).toBeGreaterThan(1);
 const moved=await dynamic();for(let i=0;i<5;i++)expect(moved[i]).not.toEqual(rest[i]);expect(await fixed()).toEqual(stable);
 await expect.poll(()=>hub.evaluate(e=>Math.abs(parseFloat((e as HTMLElement).style.getPropertyValue('--hub-ui-yaw'))))).toBeGreaterThan(6);
 for(const id of ['mission','training']){
  await page.locator('#'+id).click();await expect(hub).toHaveAttribute('data-glass','dark');
  await expect.poll(async()=>await stage.getAttribute('data-optical-tilt')).not.toBe('0.0000,0.0000');
  const physical=await fixed();const before=await stage.getAttribute('data-optical-tilt');const frames=Number(await stage.getAttribute('data-optical-frames'));
  await page.evaluate(sign=>window.dispatchEvent(new DeviceOrientationEvent('deviceorientation',{beta:10+sign*25,gamma:sign*25})),id==='mission'?-1:1);
  await expect.poll(async()=>await stage.getAttribute('data-optical-tilt')).not.toBe(before);
  await expect.poll(async()=>Number(await stage.getAttribute('data-optical-frames'))).toBeGreaterThan(frames+3);
  expect(await fixed()).toEqual(physical);expect(await scroll()).toEqual([0,0,0,0]);
  await page.screenshot({path:'test-results/hub-p30-tilt-'+id+'-'+info.project.name+'.png'});
 }
 await toggle.click();await expect(toggle).toHaveAttribute('aria-pressed','false');await expect.poll(async()=>await stage.getAttribute('data-optical-tilt')).toBe('0.0000,0.0000');
 await page.emulateMedia({reducedMotion:'reduce'});await expect(toggle).toBeHidden();
});

test('P31 large tilt stays at its limit across sensor branch and viewport resize',async({page},info)=>{
 test.skip(info.project.name!=='mobile','touch only');
 await page.addInitScript(()=>{Object.defineProperty(DeviceOrientationEvent,'requestPermission',{configurable:true,value:async()=> 'granted'});});
 await page.goto('/hangar.html');const hub=page.locator('#hangar'),toggle=page.locator('#hub-tilt');
 await expect(hub).toHaveAttribute('data-ready','true');await expect(toggle).toBeVisible();await toggle.click();
 const send=(beta:number,gamma:number)=>page.evaluate(([beta,gamma])=>window.dispatchEvent(new DeviceOrientationEvent('deviceorientation',{beta,gamma})),[beta,gamma]);
 const magnitude=()=>hub.evaluate(e=>{const s=(e as HTMLElement).style;return Math.hypot(parseFloat(s.getPropertyValue('--hub-tilt-x')),parseFloat(s.getPropertyValue('--hub-tilt-y')));});
 await send(20,60);await send(20,89);await expect.poll(magnitude).toBeGreaterThan(2.7);
 const before=await hub.evaluate(e=>{const s=(e as HTMLElement).style;return [parseFloat(s.getPropertyValue('--hub-tilt-x')),parseFloat(s.getPropertyValue('--hub-tilt-y'))];});
 await send(160,-89);await send(160,-65);
 const size=page.viewportSize()!;await page.setViewportSize({width:size.width,height:size.height-8});
 await send(160,-60);await expect.poll(magnitude).toBeGreaterThan(2.7);
 const after=await hub.evaluate(e=>{const s=(e as HTMLElement).style;return [parseFloat(s.getPropertyValue('--hub-tilt-x')),parseFloat(s.getPropertyValue('--hub-tilt-y'))];});
 expect(before[0]*after[0]+before[1]*after[1]).toBeGreaterThan(0);
 await send(20,60);await expect.poll(magnitude).toBeLessThan(.05);
 await toggle.click();
 const skin=await page.evaluate(async()=>await(await fetch('./hub/p10-sortie.svg')).text());
 expect(skin).not.toContain('fill="#0b1420"');expect(skin).toContain('stroke="url(#rim)"');
 expect(skin.match(/id="action-rim"/g)).toHaveLength(1);expect(skin).toContain('id="action-grazing"');expect(skin).toContain('id="action-halo"');expect(skin).toContain('id="action-facet-left"');expect(skin).toContain('id="action-facet-right"');expect(skin).toContain('feGaussianBlur');
 const simSkin=await page.evaluate(async()=>await(await fetch('./hub/p10-sortie-sim.svg')).text());expect(simSkin).toContain('id="action-rim"');expect(simSkin).toContain('#65c9f2');expect(simSkin).toContain('M42 4H336L355 48 322 96H4V74Z');
 await page.screenshot({path:'test-results/hub-p31-action-'+info.project.name+'.png'});
});

test('B2 context action, draft confirmation, cancel and actual ordered sortie',async({page},info)=>{
 test.setTimeout(90000);
 await page.setViewportSize({width:info.project.name==='mobile'?640:1280,height:info.project.name==='mobile'?390:720});
 await page.goto('/hangar.html');const hub=page.locator('#hangar'),entry=page.locator('#hub-deck-edit'),panel=page.locator('#hub-deck');await expect(hub).toHaveAttribute('data-ready','true');
 await expect(entry).toBeHidden();await page.locator('#training').click();await expect(entry).toBeHidden();await page.locator('#mission').click();await expect(entry).toBeVisible();
 const gap=await hub.evaluate(e=>{const a=e.querySelector('#hub-deck-edit')!.getBoundingClientRect(),b=e.querySelector('.hangar-foot')!.getBoundingClientRect(),n=e.querySelector('.hangar-nav')!.getBoundingClientRect();return {footer:b.left-a.right,nav:a.top-n.bottom};});expect(gap.footer).toBeGreaterThan(0);expect(gap.nav).toBeGreaterThanOrEqual(-2);
 await expectBriefFits(page);await page.screenshot({path:'test-results/hub-b2-operation-'+info.project.name+'.png'});
 await entry.click();await expect(panel).toBeVisible();await expect(panel.locator('[data-slot]')).toHaveCount(5);await expect(panel.locator('[data-reserve]')).toHaveCount(3);
 await page.locator('#hub-deck-preset').click();await panel.locator('[data-choice="heavy"]').click();
 await panel.locator('[data-slot="1"]').click();await panel.locator('[data-reserve="tank"]').click();
 await expect(panel.locator('[data-slot="1"]')).toHaveAttribute('data-unit','tank');
 await expect(page.locator('#hub-deck-inspect')).toContainText('Armored frontline');await expect(page.locator('#sortie')).toHaveAttribute('aria-disabled','true');
 await page.locator('#hub-deck-rival').click();await panel.locator('[data-choice="mirror"]').click();
 const bounds=await panel.evaluate(e=>{const p=e.getBoundingClientRect();return Array.from(e.querySelectorAll('button')).filter(n=>n.getClientRects().length).every(n=>{const b=n.getBoundingClientRect();return b.left>=p.left-1&&b.right<=p.right+1&&b.top>=p.top-1&&b.bottom<=p.bottom+1;});});expect(bounds).toBe(true);
 await page.screenshot({path:'test-results/hub-b2-loadout-'+info.project.name+'.png'});
 await page.locator('#hub-deck-done').click();await expect(panel).toBeHidden();await expectBriefFits(page);
 await entry.click();await panel.locator('[data-slot="1"]').click();await panel.locator('[data-reserve="heavyTank"]').click();await page.locator('#hub-deck-cancel').click();await entry.click();await expect(panel.locator('[data-slot="1"]')).toHaveAttribute('data-unit','tank');
 await page.locator('#unit').click();await expect(entry).toBeHidden();await expect(panel).toBeHidden();
 await page.reload();await page.locator('#mission').click();await entry.click();await expect(panel.locator('[data-slot="1"]')).toHaveAttribute('data-unit','tank');await expect(page.locator('#hub-deck-rival')).toHaveAttribute('data-value','mirror');
 await page.locator('#hub-deck-done').click();await page.locator('#sortie').click();
 await expect(page.locator('#game')).toHaveAttribute('data-session','match',{timeout:25000});await expect(page.locator('#deckDialog')).toBeHidden();
 expect(await page.locator('#cards [data-card]').evaluateAll(es=>es.map(e=>(e as HTMLElement).dataset.card))).toEqual(['infantry','tank','helicopter','rocket','repair']);
 await expect(page.locator('#game')).toHaveAttribute('data-sortie-active','true');expect(new URL(page.url()).searchParams.has('deploy')).toBe(false);
 await page.locator('.live-sortie-skip').click();await expect(page.locator('#game')).toHaveAttribute('data-sortie-phase','playing',{timeout:20000});
});

test('Hub recovers from stalled cosmetic assets without blocking deployment',async({page})=>{
 test.setTimeout(60000);
 await page.route('**/hub/bridge-foreground-p10.webp',()=>{});
 await page.route('**/hub/service-bay-p5.webp',()=>{});
 await page.route('**/op/cast-v2/operator.webp',()=>{});
 await page.route('**/op/cast-v2/operator-ink.png',()=>{});
 await page.goto('/hangar.html',{waitUntil:'domcontentloaded'});
 const hub=page.locator('#hangar');await expect(hub).toHaveAttribute('data-ready','true',{timeout:23000});
 await expect(page.locator('#scene-status')).toBeHidden();await expect(page.locator('#sortie')).toBeVisible();
 await expect(page.locator('#sortie')).toHaveAttribute('href',/deploy=hub/);
 await page.locator('#mission').click();await expect(page.locator('#hub-deck-edit')).toBeVisible();
});
test('Hub static recovery works even when module loading fails',async({page})=>{
 test.setTimeout(45000);
 await page.route('**/assets/*.js',r=>r.abort());
 await page.goto('/hangar.html',{waitUntil:'domcontentloaded'});
 await expect(page.locator('#hub-recovery')).toBeVisible({timeout:22000});
 await expect(page.locator('#scene-status')).toBeHidden();
 await expect(page.locator('#hub-recovery a')).toHaveAttribute('href','./game.html?prepare=1');
});

test('B3 all eight loadout portraits use the canonical live C-Lite assets',async({page},info)=>{
 await page.goto('/hangar.html');await expect(page.locator('#hangar')).toHaveAttribute('data-ready','true');
 await page.locator('#mission').click();await page.locator('#hub-deck-edit').click();
 const cards=page.locator('#hub-deck [data-unit]');await expect(cards).toHaveCount(8);
 const art=await cards.evaluateAll(async nodes=>Promise.all(nodes.map(async n=>{
  const id=(n as HTMLElement).dataset.unit,el=n.querySelector('.hub-deck-art')!;
  const url=getComputedStyle(el).backgroundImage.match(/^url\("(.*)"\)$/)?.[1]??'';
  const img=new Image();img.src=url;await img.decode();
  return {id,correct:url.endsWith('/ui/clite/'+id+'.webp'),width:img.naturalWidth};
 })));
 expect(art.every(a=>a.correct&&a.width>0)).toBe(true);expect(new Set(art.map(a=>a.id)).size).toBe(8);
 await page.screenshot({path:'test-results/hub-b3-portraits-'+info.project.name+'.png'});
});
