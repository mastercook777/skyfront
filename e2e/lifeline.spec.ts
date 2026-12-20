import {recordFlight} from './lifeline-record';
import {test,expect,type Page} from '@playwright/test';

const url=process.env.LIFE_URL||'/?preview=lifeline';
const pv=url.includes('preview=lifeline-pv');
const key=pv?'skyfront.campaign.lifeline-pv.v1':'skyfront.campaign.lifeline-review.v1';
const read=(page:Page)=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)!),key);
const title=async(page:Page)=>{
 await page.locator('#title-campaign').click({timeout:60000});
};
const field=async(page:Page)=>{
 await page.locator('#game').waitFor({timeout:150000});
 await page.locator('#game[data-phase]').waitFor({timeout:60000});
};
async function fly(page:Page){
 // Read the same bearing and distance available to the pilot. Release early
 // to allow for the aircraft's real acceleration and glide.
 for(let i=0;i<7;i++){
  const pin=page.locator('#life-pin'),text=await pin.innerText(),distance=parseInt(text.slice(2));
  if(distance<=2)return;
  const key=text.includes('←')?'a':'d';
  await page.keyboard.down(key);
  try{await page.waitForFunction(()=>Number(document.querySelector('#life-pin')!.textContent!.split(' ')[1])<=3,null,{timeout:100000});}
  finally{await page.keyboard.up(key);}
  await page.waitForFunction(()=>Number(document.querySelector('#speed')?.textContent)===0,null,{timeout:30000});
 }
}
test('Lifeline first flight, refit and persistent return',async({page},info)=>{
 test.skip(info.project.name!=='desktop','Full keyboard path');
 test.setTimeout(2700000);
 const finish=process.env.LIFE_RECORD?await recordFlight(page,info):null;
 const errors:string[]=[];
 page.on('pageerror',e=>{errors.push(e.message);console.log(e.message);});
 const shot=async(name:string)=>{console.log(name,Date.now(),await page.locator('#life-hud').allTextContents());await page.screenshot({path:info.outputPath(name+'.jpg'),quality:90});};
 const press=(key:string)=>page.keyboard.press(key);
 // Ten frames cover the 780 ms lock when the game caps each step at 80 ms.
 // Wait for both wall time and frames on software GL. Never modify the clock.
 const missile=async()=>{
  await page.keyboard.down('f');
  try{
   await Promise.all([page.waitForTimeout(780),page.evaluate(async()=>{
    for(let i=0;i<10&&!document.querySelector('#game[data-final]');i++)
     await new Promise(r=>requestAnimationFrame(r));
   })]);
  }finally{await page.keyboard.up('f');}
 };
 const game=page.locator('#game'),hub=page.locator('#hangar');
 await page.addInitScript(()=>{
  const times:number[]=[];let prev=0;
  function sample(t:number){
   if(prev&&document.querySelector('#game[data-phase]:not([data-final])'))times.push(t-prev);
   prev=t;requestAnimationFrame(sample);
  }
  (window as any).flightFrames=times;requestAnimationFrame(sample);
 });
 const start=Date.now();
 await page.goto(url);await title(page);console.log('title input ms',Date.now()-start);
 await page.locator(pv?'#life-story canvas[data-shot="01"]':'#life-story aside').waitFor({timeout:40000});
 if(pv&&process.env.LIFE_FULL){
  await expect(page.locator('#life-story canvas')).toHaveAttribute('data-shot','28',{timeout:320000});
  expect((await read(page)).step).toBe('intro');
  expect(await page.evaluate(()=>localStorage.getItem('skyfront.campaign.lifeline-review.v1'))).toBeNull();
 }
 await shot('01-story');
 if(!process.env.LIFE_FULL)await page.locator('#life-story button').click();
 await field(page);
 await shot('02-arrival');
 await page.keyboard.down('d');
 await page.locator('#game[data-phase=intervention]').waitFor({timeout:60000});
 await page.keyboard.up('d');await press('Space');
 await expect(page.locator('#mode')).toHaveText('MECH MODE',{timeout:60000});
 await missile();await shot('03-intervention');
 for(let i=0;i<30&&await game.getAttribute('data-phase')==='intervention';i++){
  await page.waitForTimeout(850);await missile();
 }
 await expect(game).toHaveAttribute('data-phase','airlift',{timeout:120000});
 await press('Space');await expect(page.locator('#mode')).toHaveText(/FLIGHT MODE|AIR GUN/,{timeout:60000});await fly(page);
 await page.keyboard.down('c');
 try{await expect(page.locator('#life-hud')).toContainText('3 aboard',{timeout:60000});}finally{await page.keyboard.up('c');}
 await expect(page.locator('#life-hud')).toContainText('aboard');
 await fly(page);await shot('04-airlift');await press('e');
 await expect(page.locator('#life-hud')).toContainText(/Securing the terminal|Linking the terminal/,{timeout:45000});
 await press('Space');
 await expect(game).toHaveAttribute('data-phase','hold',{timeout:270000});
 let wave='',previous='',last=0;
 for(let i=0;i<980;i++){
  const ui=await page.locator('#life-hud').innerText();
  if(await game.getAttribute('data-final'))break;
  if(ui.includes('Collect infantry')){
   if((await page.locator('#mode').textContent())?.includes('MECH'))await press('Space');
   await expect(page.locator('#mode')).toHaveText(/FLIGHT MODE|AIR GUN/,{timeout:60000});
   await fly(page);
   await page.keyboard.down('c');
   try{await expect(page.locator('#life-hud')).toContainText('aboard',{timeout:60000});}finally{await page.keyboard.up('c');}
   await fly(page);await expect(page.locator('#life-hud')).toContainText('Drop infantry now');
   await shot('05-resupply');await press('e');
   // In software WebGL, 350 ms may be less than one frame. While the squad
   // descends the HUD briefly asks for more infantry. Wait for the terminal
   // or the next defense order before transforming. A win freezes the rig.
   await page.waitForFunction(()=>{
    const game=document.querySelector('#game');
    return !!game?.getAttribute('data-final')||
     /Defend the terminal|Restoring supply/.test(document.querySelector('#life-hud')?.textContent??'');
   },null,{timeout:65000});
   if(await game.getAttribute('data-final'))break;
   await press('Space');
   continue;
  }
  wave=ui.match(/(\d+) OF /)?.[1]??'';
  if(wave&&wave!==previous){console.log('wave',wave,Date.now());previous=wave;}
  if(i===7||wave==='3'&&!last&&await page.locator('#life-pin').textContent().then(t=>parseInt(t!.slice(2))<18)){await shot('05-hold-'+wave);if(wave==='3')last=i;}
  if(i%4===0)console.log(ui.split('\n').slice(0,2),await page.locator('#life-pin').textContent());
  await missile();await page.waitForTimeout(500);
 }
 await expect(game).toHaveAttribute('data-final','won');
 await expect(page.locator('#life-end aside')).toBeVisible();await page.evaluate(async()=>{
  const start=performance.now();let frames=0;
  while(frames<36||performance.now()-start<3600){
   await new Promise(r=>requestAnimationFrame(r));frames++;
  }
 });
 await expect(page.locator('#life-end aside')).toBeVisible();await shot('06-convoy');
 // The convoy advances by at most 100 ms per rendered frame. Budget
 // for the ~1–3 fps software renderer while still requiring the natural end.
 await page.locator('#life-report').waitFor({timeout:180000});await shot('07-report');
 console.log('RAF ms',await page.evaluate(()=>{
  const a=((window as any).flightFrames as number[]).sort((x,y)=>x-y);
  return [a.length,a[Math.floor(a.length*.5)],a[Math.floor(a.length*.95)]];
 }));
 const result=await read(page);console.log('report',result);
 expect(result.profile.rp).toBe(1);expect(result.report.delivered).toBeGreaterThan(0);
 await page.locator('#life-report button').click();await expect(hub).toHaveAttribute('data-ready','true',{timeout:60000});
 await shot('08-wayfarer');
 await page.locator('#unit').click();await page.locator('#hub-deck-edit').click();
 await page.locator('[data-action=research][data-id=armor]').click();
 await page.locator('[data-action=equip][data-id=armor]').click();await shot('09-refit');
 await page.locator('[data-action=close]').click();await page.locator('#sortie').click();
 await page.locator('[data-action=launch]').click();
 await expect(game).toHaveAttribute('data-campaign-max-hp','175',{timeout:50000});
 await expect(game).toHaveAttribute('data-campaign-loadout','armor');
 await page.waitForTimeout(5000);await shot('10-sim');await page.locator('#startBattle').click();
 await expect(hub).toHaveAttribute('data-view','hangar',{timeout:45000});
 if(finish)await finish();
 const restart=Date.now();await page.reload();await title(page);await expect(hub).toHaveAttribute('data-ready','true',{timeout:45000});
 console.log('reload to hub ms',Date.now()-restart);
 const resumed=await read(page);expect(resumed.profile.rp).toBe(0);expect(resumed.profile.equipped.protection).toBe('armor');
 expect(resumed.profile.completed).toEqual(['lifeline']);expect(resumed.report).toEqual(result.report);
 await shot('11-continue');
 expect(errors).toEqual([]);
});

test('mobile landscape, portrait, two fingers and isolated reset',async({page},info)=>{
 test.skip(info.project.name!=='mobile','Touch input');
 test.setTimeout(360000);
 await page.goto(url);await title(page);
 await page.locator('#life-story button').waitFor({timeout:40000});
 await page.setViewportSize({width:390,height:844});
 await page.screenshot({path:info.outputPath('portrait.jpg')});
 await page.locator('#life-story button').tap();
 await field(page);
 await page.screenshot({path:info.outputPath('rotated-flight.jpg')});
 await page.setViewportSize({width:844,height:390});await page.waitForTimeout(800);
 const stick=await page.locator('#stick').boundingBox(),missile=await page.locator('#missile').boundingBox();
 const cdp=await page.context().newCDPSession(page);
 const fingers=[{id:1,x:Math.round(stick!.x+stick!.width*.85),y:Math.round(stick!.y+stick!.height*.5)},
  {id:2,x:Math.round(missile!.x+missile!.width/2),y:Math.round(missile!.y+missile!.height/2)}];
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:fingers});
 try{
  await expect(page.locator('#missile')).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('#game')).toHaveAttribute('data-phase','intervention',{timeout:35000});
 }finally{await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});}
 await page.screenshot({path:info.outputPath('two-finger.jpg')});
 await page.reload();await title(page);await field(page);
 await expect(page.locator('#game')).toHaveAttribute('data-phase','intervention');
 await page.locator('#lab').tap();await page.locator('#returnTitle').tap();await page.locator('#missionLeave').tap();
 await expect(page.locator('#title-campaign')).toBeVisible({timeout:50000});
 await page.goto(new URL('./workspace.html#campaign',page.url()).href);
 await page.evaluate(()=>localStorage.setItem('skyfront.campaign.prep-review.v1','sentinel'));
 page.once('dialog',d=>d.dismiss());await page.locator(pv?'#reset-pv':'#reset-life').click();
 expect((await read(page)).step).toBe('field');
 page.once('dialog',d=>d.accept());await page.locator(pv?'#reset-pv':'#reset-life').click();
 expect(await read(page)).toBeNull();
 expect(await page.evaluate(()=>localStorage.getItem('skyfront.campaign.prep-review.v1'))).toBe('sentinel');
});
