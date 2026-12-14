import {test,expect} from '@playwright/test';
test('independent draft registry discovers new batch without game deployment and preserves review',async({page})=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 const version={id:'P01-TEST-DRAFT',label:'独立素材测试',report:'p01-test-draft/report.json',review:'reviews/p01-test-draft.json',items:[{id:'op.test',role:'operator',scene:'launch',sceneLabel:'出击许可',text:'Test draft only.',voiceLabel:'A',style:'测试',seconds:1,files:{clean:'p01-test-draft/op.test-clean.mp3',radio:'p01-test-draft/op.test-radio.mp3'}}]};
 const assets=Object.fromEntries(Object.values(version.items[0].files).map(p=>[p,'a'.repeat(64)]));
 let available=false;
 await page.route('https://raw.githubusercontent.com/mastercook777/skyfront/voice-lab-assets/**',async route=>{
  const url=route.request().url();
  if(url.endsWith('/voice-lab-store/catalog.json'))return route.fulfill({headers:{'access-control-allow-origin':'*'},json:{schema:'skyfront.voice-draft-store.v1',versions:available?[{version,assets}]:[]}});
  if(url.endsWith('/reviews/p01-test-draft.json'))return route.fulfill({headers:{'access-control-allow-origin':'*'},json:{batch:version.id,decisions:{}}});
  if(url.endsWith('.mp3'))return route.abort();
  return route.fulfill({status:404});
 });
 await page.route('https://cdn.jsdelivr.net/gh/mastercook777/skyfront@voice-lab-assets/**',r=>r.abort());
 await page.goto('/voice-lab/?version=P01-R9&drafts=1');
 await expect(page.locator('#draftStatus')).toContainText('已同步');
 await expect(page.locator('#counts')).toHaveText('14 通过 · 1 不通过 · 0 待审');
 available=true;await page.locator('#refreshDrafts').click();
 await expect(page.locator('#version option[value="P01-TEST-DRAFT"]')).toHaveCount(1);
 await expect(page.locator('#version')).toHaveValue('P01-R9');
 await page.locator('#version').selectOption('P01-TEST-DRAFT');
 await expect(page.locator('#counts')).toHaveText('0 通过 · 0 不通过 · 1 待审');
 await page.locator('[data-item="op.test"]').getByRole('button',{name:'✓ 通过'}).click();
 await expect(page.locator('#counts')).toHaveText('1 通过 · 0 不通过 · 0 待审');
 await page.reload();await expect(page.locator('#version')).toHaveValue('P01-TEST-DRAFT');
 await expect(page.locator('#counts')).toHaveText('1 通过 · 0 不通过 · 0 待审');
 expect(errors).toEqual([]);
});
test('unreachable draft store leaves existing local batch available',async({page})=>{
 await page.route('https://raw.githubusercontent.com/mastercook777/skyfront/voice-lab-assets/**',r=>r.abort());
 await page.route('https://cdn.jsdelivr.net/gh/mastercook777/skyfront@voice-lab-assets/**',r=>r.abort());
 await page.goto('/voice-lab/?version=P01-R11&drafts=1');
 await expect(page.locator('#draftStatus')).toContainText('历史批次仍可用');
 await expect(page.locator('#counts')).toHaveText('14 通过 · 0 不通过 · 3 待审');
});

test('draft sync is on page load or explicit refresh only',async({page})=>{
 let requests=0;
 await page.route('https://raw.githubusercontent.com/mastercook777/skyfront/voice-lab-assets/**',async route=>{
  requests++;
  return route.fulfill({headers:{'access-control-allow-origin':'*'},json:{schema:'skyfront.voice-draft-store.v1',versions:[]}});
 });
 await page.clock.install();
 await page.goto('/voice-lab/?version=P01-R9&drafts=1');
 await expect(page.locator('#draftStatus')).toContainText('已同步');
 expect(requests).toBe(1);
 await page.clock.fastForward(3*60*1000);
 await page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));
 await page.clock.fastForward(5000);
 expect(requests).toBe(1);
 await page.locator('#refreshDrafts').click();
 await expect(page.locator('#draftStatus')).toContainText('已同步');
 expect(requests).toBe(2);
 await page.reload();
 await expect(page.locator('#draftStatus')).toContainText('已同步');
 expect(requests).toBe(3);
});
