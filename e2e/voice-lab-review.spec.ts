import {test,expect} from '@playwright/test';
test('R8 batch review is per clip, persistent, filterable and exports whole batch',async({page},info)=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 if(info.project.name==='mobile')await page.setViewportSize({width:390,height:844});
 await page.goto('/voice-lab/?version=P01-R8');
 await expect(page.locator('#progress')).toHaveText('15 / 15 已验收');
 await expect(page.locator('#counts')).toHaveText('10 通过 · 5 不通过 · 0 待审');
 await expect(page.locator('[data-item]')).toHaveCount(15);
 const lost=page.locator('[data-item="op.post.lost.alt"]'),original=page.locator('[data-item="op.post.lost.original"]');
 await expect(lost).toHaveAttribute('data-status','fail');await expect(original).toHaveAttribute('data-status','pass');
 await expect(lost.locator('textarea')).toHaveValue(/声线变年轻/);
 await original.getByRole('button',{name:'✓ 通过'}).click();await expect(original).toHaveAttribute('data-status','pending');
 await lost.locator('textarea').fill('紧张而不是高昂，保持成熟女性声线');
 await page.reload();await expect(original).toHaveAttribute('data-status','pending');await expect(lost.locator('textarea')).toHaveValue('紧张而不是高昂，保持成熟女性声线');
 await page.locator('#filters').getByRole('button',{name:'不通过',exact:true}).click();await expect(page.locator('[data-item]')).toHaveCount(5);
 await page.locator('#roles').getByRole('button',{name:'男主 Pilot'}).click();await expect(page.locator('[data-item]')).toHaveCount(2);
 await page.locator('#copy').click();await expect(page.locator('#exportDialog')).toBeVisible();
 const report=await page.locator('#exportText').inputValue();expect(report).toContain('通过 9 / 不通过 5 / 待审 1');expect(report).toContain('op.post.lost.alt');expect(report).toContain('紧张而不是高昂');expect(report).toContain('pilot.takedown.c');expect(report.split('\n').filter(l=>l.startsWith('['))).toHaveLength(15);
 await page.locator('#closeDialog').click();
 await page.locator('#version').selectOption('P01-R7');await expect(page.locator('[data-item]')).toHaveCount(3);await expect(page.locator('#progress')).toHaveText('0 / 3 已验收');
 await page.locator('#version').selectOption('P01-R8');await expect(original).toHaveAttribute('data-status','pending');
 await page.locator('#next').click();await expect(page.locator('[data-item]')).toHaveCount(1);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth)).toBe(true);
 expect(errors).toEqual([]);
});
test('audio mode switches source on active clip and approval is independent',async({page})=>{
 await page.goto('/voice-lab/?version=P01-R8');
 const clip=page.locator('[data-item="op.capture.alt"]');
 await clip.getByRole('button',{name:'▶ 试听'}).click();
 await expect(page.locator('#audio')).toHaveAttribute('src',/op.capture.alt-clean.mp3$/);
 await page.getByRole('button',{name:'无线电',exact:true}).click();
 await expect(page.locator('#audio')).toHaveAttribute('src',/op.capture.alt-radio.mp3$/);
 await expect(clip).toHaveAttribute('data-status','pass');
});

test('R9 retains its completed producer review',async({page})=>{await page.goto('/voice-lab/?version=P01-R9');await expect(page.locator('#counts')).toHaveText('14 通过 · 1 不通过 · 0 待审');await expect(page.locator('#next')).toBeDisabled();await expect(page.locator('[data-item="pilot.shotdown.alt"]')).toContainText("Damn! They got me!");await expect(page.locator('[data-item="pilot.takedown.c"]')).toHaveAttribute('data-status','fail');});

test('R11 locks fourteen prior approvals and offers exactly three fresh C takes',async({page})=>{await page.goto('/voice-lab/?version=P01-R11');await expect(page.locator('#counts')).toHaveText('14 通过 · 0 不通过 · 3 待审');await page.locator('#next').click();await expect(page.locator('[data-item]')).toHaveCount(3);for(const id of ['c1','c2','c3'])await expect(page.locator('[data-item="pilot.takedown.'+id+'"]')).toContainText("Now that's a fight!");});
