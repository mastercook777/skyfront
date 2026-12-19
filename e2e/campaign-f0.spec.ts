import {test,expect,type Page} from '@playwright/test';
const state=async(page:Page)=>JSON.parse(await page.locator('#game').getAttribute('data-f0-position')??'{}') as {x:number;z:number;form:number;hp:number;cargo:number;foes:number};
const event=(page:Page,id:string)=>page.locator('[data-f0-event="'+id+'"]');
const waitEvent=async(page:Page,id:string,timeout=25000)=>expect(event(page,id)).toHaveAttribute('data-done','true',{timeout});
for(const frame of ['vanguard','bastion'] as const){
 test('F0 '+frame+' real field, camera and recovery',async({page},info)=>{
  test.setTimeout(230000);
  const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>localStorage.setItem('skyfront.autoImmersive','false'));
  await page.goto('/campaign-lab.html?frame='+frame+'&view=reference');
  await expect(page.locator('#game')).toHaveAttribute('data-campaign-f0','true',{timeout:30000});
  await expect(page.locator('#game')).toHaveAttribute('data-f0-progress','0/13');
  await expect(page.locator('#panel')).toBeVisible();
  await page.locator('#f0-resume').click();
  await waitEvent(page,'field-entry');await expect(page.locator('#viewport canvas')).toBeVisible();
  const start=await state(page);
  if(info.project.name==='desktop'){
   await page.keyboard.down('c');await expect.poll(async()=>(await state(page)).cargo,{timeout:20000}).toBeGreaterThan(0);await page.keyboard.up('c');
   await waitEvent(page,'field-pickup');
   await page.keyboard.down('d');await expect.poll(async()=>(await state(page)).x,{timeout:20000}).toBeGreaterThan(start.x+3);await page.keyboard.up('d');
  }else{
   const r=(await page.locator('#stick').boundingBox())!;const cdp=await page.context().newCDPSession(page);
   await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:Math.round(r.x+r.width*.85),y:Math.round(r.y+r.height*.5)}]});
   try{await expect.poll(async()=>(await state(page)).x,{timeout:20000}).toBeGreaterThan(start.x+2);}finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
  }
  await waitEvent(page,'flight-move');
  await page.screenshot({path:info.outputPath(frame+'-reference-flight.png')});
  // Test the real transform controls; start area has legal landing clearance.
  if(info.project.name==='desktop')await page.keyboard.press('Space');else await page.locator('#transform').tap();
  await waitEvent(page,'land');
  await page.screenshot({path:info.outputPath(frame+'-reference-ground.png')});
  await page.locator('#lab').click();await page.locator('#f0-view').selectOption('directed');
  await page.locator('#f0-resume').click();
  await expect.poll(async()=>JSON.parse(await page.locator('#game').getAttribute('data-f0-camera')??'{}').pitch,{timeout:20000}).toBeLessThan(47);
  await page.screenshot({path:info.outputPath(frame+'-directed-ground.png')});
  await page.locator('#lab').click();await page.locator('#f0-down').click();await waitEvent(page,'hero-down');
  // The production simulation deliberately clamps long render-frame deltas.
  // A software-rendered runner can take much longer than seven wall-clock seconds.
  try{await waitEvent(page,'hero-return',120000);}catch(error){console.log('F0 recovery observation',await page.locator('#game').getAttribute('data-f0-position'),await page.locator('#game').getAttribute('data-mission-paused'),await page.locator('#respawnHud').textContent(),await page.locator('#fps').textContent());await page.screenshot({path:info.outputPath(frame+'-recovery-timeout.png')});throw error;}
  await page.locator('#lab').click();await page.screenshot({path:info.outputPath(frame+'-evidence.png')});
  await page.locator('#f0-reset').click();await expect(page.locator('#game')).toHaveAttribute('data-f0-progress','0/13');
  await expect(page.locator('#panel')).toBeVisible();expect(errors).toEqual([]);
 });
}
