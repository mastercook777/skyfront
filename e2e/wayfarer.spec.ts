import {test,expect} from '@playwright/test';
const CAMPAIGN_JOURNAL='skyfront.campaign.wayfarer.v1';

async function installClearedSave(page:import('@playwright/test').Page){
 const result={delivered:6,kills:27,losses:0,seconds:180};
 // Isolated first-clear checkpoint. No campaign code is mounted in the test runner.
 const kit={schema:1,era:'part-i',mission:'lifeline',frame:'vanguard',modules:[],lineup:['infantry','tank']};
 const profile={version:1,step:'home',beat:0,report:result,safe:{map:1,seed:72011,kit,phase:'hold',stats:result},
  profile:{schema:1,era:'part-i',mission:'wayfarer',completed:['lifeline'],rp:1,
   available:['armor','missileCycle','twin','pierce','engine','aura'],researched:[],frame:'vanguard',
   equipped:{},qualifications:['ace','field-command'],roster:['infantry','tank','rocket','aa','repair','helicopter'],lineup:kit.lineup}};
 await page.addInitScript(([key,value])=>localStorage.setItem(key,value),[CAMPAIGN_JOURNAL,JSON.stringify(profile)]);
 return profile;
}

test('Wayfarer keeps the valley through reversals and gives refit the primary action',async({page})=>{
 test.setTimeout(120000);
 const profile=await installClearedSave(page);
 await page.goto('/?preview=title');
 await page.locator('#title-campaign').click({timeout:45000});
 const hub=page.locator('#hangar'),table=hub.locator('#hub-projection');
 await expect(hub).toHaveAttribute('data-ready','true',{timeout:45000});
 await expect(page.locator('html')).toHaveAttribute('data-runtime-mount','2');
 await expect(table).toHaveAttribute('data-mix','1.000,0.000');
 await expect(table).toBeVisible();
 await expect(table).toHaveAttribute('data-battlefield','lifeline');
 await table.evaluate(canvas=>{
  new MutationObserver(records=>{
   if(records.some(r=>r.oldValue==='frontline'))canvas.dataset.leak='true';
  }).observe(canvas,{attributes:true,attributeFilter:['data-battlefield'],attributeOldValue:true});
 });
 for(const tab of ['unit','mission','unit']){
  await hub.locator('#'+tab).click();
  await expect(table).toHaveAttribute('data-battlefield','lifeline');
  await expect(hub.locator('#hub-action')).toHaveText('REFIT');
 }
 await expect(table).not.toHaveAttribute('data-leak','true');
 await hub.locator('#sortie').click();
 await expect(hub).toHaveAttribute('data-refit','transit');
 await expect(hub).toHaveAttribute('data-refit','bench',{timeout:10000});
 await expect(hub.locator('#hangar-scene canvas')).toHaveCount(1);
 await hub.locator('[data-module=engine]').click();
 await expect(hub).toHaveAttribute('data-inspect','engine');
 await hub.locator('#hub-deck-cancel').click();
 await expect(hub).not.toHaveAttribute('data-refit',/.+/);
 await page.emulateMedia({reducedMotion:'reduce'});
 await hub.locator('#sortie').click();
 await expect(hub).toHaveAttribute('data-refit','bench');
 await hub.locator('#hub-deck-cancel').click();
 await expect(hub).not.toHaveAttribute('data-refit',/.+/);
 expect(await page.evaluate(key=>JSON.parse(localStorage.getItem(key)!),CAMPAIGN_JOURNAL)).toEqual(profile);
});

test('A cold Campaign opens directly on the film surface and keeps one Skip control',async({page})=>{
 test.setTimeout(90000);
 let release!:()=>void;
 const gate=new Promise<void>(resolve=>{release=resolve;});
 await page.route(/\/assets\/story-[^/]+\.js$/,async route=>{await gate;await route.continue();});
 await page.goto('/?preview=title');
 await page.locator('#title-campaign').click({timeout:45000});
 const story=page.locator('#life-story'),skip=story.locator('[data-skip]');
 try{
  await expect(skip).toBeVisible({timeout:15000});
  await expect(story.locator('article')).toHaveCount(0);
  await expect(story.locator('canvas')).toBeVisible();
  await expect(story.getByRole('status')).toContainText('LOADING PROLOGUE');
  await skip.evaluate(el=>el.dataset.beforePaint='yes');
 }finally{release();}
 await expect(story.locator('canvas')).toHaveAttribute('data-shot','01',{timeout:30000});
 await expect(skip).toHaveAttribute('data-before-paint','yes');
 await expect(story.getByRole('status')).toHaveCount(0);
});

test('Options reset requires confirmation, keeps other data and starts the prologue',async({page})=>{
 test.setTimeout(90000);
 await installClearedSave(page);
 await page.goto('/?preview=title');
 const options=page.locator('#title-options'),reset=page.locator('#title-reset'),erase=page.locator('#title-reset-confirm');
 const read=()=>page.evaluate(key=>localStorage.getItem(key),CAMPAIGN_JOURNAL);
 await options.click({timeout:45000});
 expect(await page.locator('#title-options-panel').innerText()).not.toMatch(/[\u3400-\u9fff]/);
 const original=await read();
 await reset.click();await expect(page.locator('#title-reset-cancel')).toBeFocused();
 await page.keyboard.press('Escape');await expect(reset).toBeVisible();expect(await read()).toBe(original);
 await reset.click();await page.locator('#title-reset-cancel').click();expect(await read()).toBe(original);
 await reset.click();
 await page.evaluate(key=>localStorage.setItem(key,localStorage.getItem(key)+' '),CAMPAIGN_JOURNAL);
 await erase.click();
 await expect(page.locator('#title-option-status')).toContainText('changed');
 expect(await read()).toBe(original+' ');
 const others=()=>page.evaluate(key=>Object.entries(localStorage).filter(([k])=>k!==key).sort(),CAMPAIGN_JOURNAL);
 const before=await others();
 await reset.click();await erase.click();
 await expect(page.locator('#title-option-status')).toContainText('Save reset');
 expect(await others()).toEqual(before);
 const save=JSON.parse((await read())!);
 expect(save.step).toBe('intro');expect(save.profile.completed).toEqual([]);expect(save.profile.rp).toBe(0);
 expect(save.profile.researched).toEqual([]);expect(save.report).toBeUndefined();
 await page.locator('.title-panel-footer button').click();
 await page.locator('#title-campaign').click();
 await expect(page.locator('#life-story canvas')).toHaveAttribute('data-shot','01',{timeout:30000});
});

test('Chinese title and reset use one language throughout',async({page})=>{
 test.setTimeout(90000);
 await installClearedSave(page);
 await page.goto('/?preview=title&lang=zh');
 const panel=page.locator('#title-options-panel');
 await page.locator('#title-options').click({timeout:45000});
 await expect(page.locator('#title-menu')).not.toContainText(/[a-z]/i);
 await expect(panel).toContainText('初始化存档');
 const check=async()=>expect(await panel.innerText()).not.toMatch(/[a-z]/i);
 await check();
 await page.locator('#title-reset').click();
 await expect(panel).toContainText('此操作无法撤销');
 await check();
 await page.locator('#title-reset-confirm').click();
 await expect(panel).toContainText('存档已初始化');
 await check();
});
