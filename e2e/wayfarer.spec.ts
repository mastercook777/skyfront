import {test,expect} from '@playwright/test';
const CAMPAIGN_JOURNAL='skyfront.campaign.wayfarer.v1';

test('Wayfarer keeps the valley through reversals and gives refit the primary action',async({page})=>{
 test.setTimeout(120000);
 const result={delivered:6,kills:27,losses:0,seconds:180};
 // Isolated first-clear checkpoint. No campaign code is mounted in the test runner.
 const kit={schema:1,era:'part-i',mission:'lifeline',frame:'vanguard',modules:[],lineup:['infantry','tank']};
 const profile={version:1,step:'home',beat:0,report:result,safe:{map:1,seed:72011,kit,phase:'hold',stats:result},
  profile:{schema:1,era:'part-i',mission:'wayfarer',completed:['lifeline'],rp:1,
   available:['armor','missileCycle','twin','pierce','engine','aura'],researched:[],frame:'vanguard',
   equipped:{},qualifications:['ace','field-command'],roster:['infantry','tank','rocket','aa','repair','helicopter'],lineup:kit.lineup}};
 await page.addInitScript(([key,value])=>localStorage.setItem(key,value),[CAMPAIGN_JOURNAL,JSON.stringify(profile)]);
 await page.goto('/?preview=title');
 await page.locator('#title-campaign').click({timeout:45000});
 const hub=page.locator('#hangar'),table=hub.locator('#hub-projection');
 await expect(hub).toHaveAttribute('data-ready','true',{timeout:45000});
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
