import {test,expect} from '@playwright/test';
test('field loads and controls are usable',async({page},info)=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/');await expect(page.locator('#viewport canvas')).toBeVisible();await expect(page.locator('#version')).toHaveText('v0.1.3');
 await expect(page.locator('#fps')).not.toHaveText('--',{timeout:15000});
 await expect(page.locator('#heroLevel')).toBeVisible();await expect(page.locator('#heroXpText')).toBeVisible();
 await expect.poll(async()=>Number((await page.locator('#heroXpText').textContent())?.split(' / ')[0]),{timeout:12000}).toBeGreaterThan(0);
 await page.locator('#lab').click();await page.locator('#heroDebug').click();await expect(page.locator('#heroChoices')).toBeVisible();await expect(page.locator('#choiceCards button')).toHaveCount(3);await page.locator('#choiceCards button').first().click();await expect(page.locator('#heroLevel')).toHaveText('LV 2');
 if(info.project.name==='desktop'){await page.keyboard.down('d');await expect.poll(async()=>Number(await page.locator('#speed').textContent()),{timeout:12000}).toBeGreaterThan(2);await page.keyboard.up('d');}
 else {await expect(page.locator('#stick')).toBeVisible();const r=(await page.locator('#stick').boundingBox())!;const cdp=await page.context().newCDPSession(page);const x=Math.round(r.x+r.width*.8),y=Math.round(r.y+r.height*.5);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});await expect.poll(async()=>Number(await page.locator('#speed').textContent()),{timeout:12000}).toBeGreaterThan(2);await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
 await page.locator('#lab').click();await expect(page.locator('#panel')).toBeVisible();
 await page.locator('#spawn').click();await expect(page.locator('#notice')).toHaveText(/Training targets: [1-9]/);
 await page.locator('#clear').click();await expect(page.locator('#notice')).toHaveText('Targets cleared.');
 await page.locator('#close').click();await page.locator('#overview').click();await expect(page.locator('#overview')).toHaveAttribute('aria-pressed','true');await page.locator('#reset').click();
 await page.screenshot({path:'test-results/'+info.project.name+'.png'});expect(errors).toEqual([]);
});
test('touch portrait gates simulation and landscape restores controls',async({page},info)=>{test.skip(info.project.name==='desktop');await page.setViewportSize({width:390,height:844});await page.goto('/');await expect(page.locator('#rotateGate')).toBeVisible();const xp=await page.locator('#heroXpText').textContent();await page.waitForTimeout(1200);await expect(page.locator('#heroXpText')).toHaveText(xp!);await page.setViewportSize({width:844,height:320});await expect(page.locator('#rotateGate')).toBeHidden();await expect(page.locator('#stick')).toBeVisible();await expect(page.locator('#heroLevel')).toBeVisible();await expect(page.locator('#transform')).toBeVisible();await expect(page.locator('#cards .unitCard').first()).toBeVisible();});

test('mobile logistics defaults collapsed and remains accessible',async({page},info)=>{test.skip(info.project.name==='desktop');await page.goto('/');await expect(page.locator('#armyDetails')).toBeVisible();await expect(page.locator('.autoToggle').first()).toBeHidden();await page.locator('#armyDetails').tap();await expect(page.locator('.autoToggle').first()).toBeVisible();await page.locator('#armyDetails').tap();await expect(page.locator('.autoToggle').first()).toBeHidden();await page.locator('#lab').tap();await expect(page.locator('#fullscreen')).toBeVisible();});

test('dispatch and rival HUD are available',async({page},info)=>{await page.goto('/');await expect(page.locator('#rivalStatus')).toBeVisible();if(info.project.name!=='desktop')await page.locator('#armyDetails').tap();const send=page.locator('.deployToggle').first();await expect(send).toHaveAttribute('aria-pressed','true');await send.click();await expect(send).toHaveAttribute('aria-pressed','false');await expect(page.locator('#reserveStock')).toBeChecked();});

test('minimap and illustrated level-up choices',async({page})=>{await page.goto('/');await expect(page.locator('#minimap')).toBeVisible();await page.locator('#lab').click();await page.locator('#heroDebug').click();await expect(page.locator('#choiceCards .abilityArt svg')).toHaveCount(3);await page.locator('#choiceCards button').first().click();await expect(page.locator('#heroLevel')).toHaveText('LV 2');});
