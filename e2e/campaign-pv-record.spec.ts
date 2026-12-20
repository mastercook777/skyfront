import {test,expect} from '@playwright/test';

test('director board keeps English and radio roles in sync across all seven chapters',async({page},info)=>{
 if(info.project.name==='mobile')await page.setViewportSize({width:390,height:844});
 await page.goto('/campaign-pv.html?lang=en#act-1');
 await expect(page.locator('.lines')).toContainText('When I was a boy…');
 await page.locator('[data-lang=both]').click();
 let count=0;
 for(let i=0;i<7;i++){
  await page.locator('#chapters a').nth(i).click();
  await expect(page.locator('.script h3')).toHaveText(new RegExp('^0'+(i+1)));
  await expect(page.locator('.speech[lang=en]')).toHaveCount(i===6?3:1);
  await expect(page.locator('.speech[lang=zh-CN]')).toHaveCount(i===6?3:1);
  count+=await page.locator('.shot').count();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 }
 expect(count).toBe(28);
 await page.reload();
 await expect(page.locator('[data-lang=both]')).toHaveAttribute('aria-pressed','true');
 await expect(page.locator('.speech[lang=en] .speaker')).toHaveText(['ASH — NARRATION','ROSE — RADIO','ASH — RADIO · PART I']);
 await expect(page.locator('.speech[lang=en] .lines').last()).toContainText("Let's clear a path for them.");
 await expect(page.locator('.audition')).toHaveAttribute('href','./voice-lab/?version=P04-R1-ASH');
 await page.locator('[data-lang=zh]').click();
 await expect(page.locator('.speech[lang=en]')).toHaveCount(0);
});

test('Ash comparisons use the shared player and keep the young reference out of review',async({page},info)=>{
 if(info.project.name==='mobile')await page.setViewportSize({width:320,height:720});
 const items=['sky','wings','morning'].flatMap(scene=>['A','B','C'].map(voice=>{
  const id=scene+voice;
  return {id,scene,sceneLabel:scene,voice,role:'pilot',text:scene,style:'test',
   files:{clean:id+'-clean.mp3',radio:id+'-radio.mp3'}};
 }));
 const version={id:'P04-R1-ASH',label:'Ash',items,report:'report.json'};
 const assets=Object.fromEntries(items.flatMap(x=>Object.values(x.files)).map(path=>[path,'a'.repeat(64)]));
 await page.route('https://raw.githubusercontent.com/**',route=>{
  if(route.request().url().endsWith('catalog.json'))return route.fulfill({headers:{'access-control-allow-origin':'*'},json:{
   schema:'skyfront.voice-draft-store.v1',versions:[{version,assets}]}});
  return route.fulfill({path:'public/voice-review/p02-r7/clean/10-pilot.victory.mp3',contentType:'audio/mpeg'});
 });
 await page.goto('/voice-lab/?version=P04-R1-ASH&drafts=1');
 await expect(page.locator('#ashGrid button')).toHaveCount(9);
 await expect(page.locator('#progress')).toHaveText('0 / 9 已验收');
 await page.locator('#ashYoung').click();
 await expect(page.locator('#audio')).toHaveAttribute('src',/p02-r7\/clean\/10-pilot.victory.mp3$/);
 await page.locator('#ashGrid button').nth(4).click();
 await expect(page.locator('#audio')).toHaveAttribute('src',/wingsB-clean.mp3$/);
 await expect(page.locator('#cards [data-clip="wingsB"]')).toHaveAttribute('aria-current','true');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.locator('#version').selectOption('P01-R9');
 await expect(page.locator('#ashCompare')).toBeHidden();
 await expect(page.locator('#audio')).not.toHaveAttribute('src',/.+/);
});
