import {test,expect,type Page} from '@playwright/test';
import type {Save} from '../src/lifeline-save';
// Wire-format fixtures used only to exercise recovery. The positive run
// starts with a completely empty browser context and never injects a save.
const LIFE_KEY='skyfront.campaign.lifeline-review.v1';
const checkpoint=(phase:Save['safe']['phase']='arrival',prior={delivered:0,losses:0,kills:0,seconds:0}):Save['safe']=>({
 map:1,seed:72011,phase,stats:prior,kit:{schema:1,era:'part-i',mission:'lifeline',frame:'vanguard',modules:[],lineup:['infantry','tank']}
});
const fresh=():Save=>({version:1,step:'intro',safe:checkpoint(),beat:0,profile:{
 schema:1,era:'part-i',mission:'lifeline',completed:[],rp:0,researched:[],available:[],equipped:{},frame:'vanguard',
 qualifications:['ace'],roster:['infantry','tank'],lineup:['infantry','tank']
}});

const url='/?preview=lifeline',stats={delivered:3,losses:0,kills:4,seconds:38};
const saved=(page:Page)=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)!),LIFE_KEY);
async function launch(page:Page,fixture?:Save){
 if(fixture){
  await page.goto('/workspace.html');
  await page.evaluate(([k,value])=>localStorage.setItem(k,value),[LIFE_KEY,JSON.stringify(fixture)]);
 }
 await page.goto(url);
 await page.locator('#title-campaign').click({timeout:45000});
}
test('abandoned hub falls through combat, real failure, retry and no reward',async({page})=>{
 test.setTimeout(1200000);
 await launch(page,{...fresh(),safe:checkpoint('hold',stats),step:'field'});
 const game=page.locator('#game');
 await expect(game).toHaveAttribute('data-phase','hold',{timeout:45000});
 await page.keyboard.down('a');
 await page.waitForFunction(()=>document.querySelector('#life-pin')?.textContent?.includes('→')&&Number(document.querySelector('#life-pin')?.textContent?.split(' ')[1])>76);
 await page.keyboard.up('a');

 await expect(page.locator('#life-hud')).toContainText('RETAKE HUB',{timeout:410000});
 await expect(game).toHaveAttribute('data-final','lost',{timeout:650000});
 expect((await saved(page)).profile.rp).toBe(0);
 await page.getByText('RETRY PHASE').click();
 await expect(page.locator('#game:not([data-final])')).toHaveAttribute('data-phase','hold',{timeout:45000});
 expect((await saved(page)).profile.completed).toEqual([]);
});
test('interrupted intro, duplicate skip, launch, airlift, illegal drop and withdrawal',async({page})=>{
 test.setTimeout(210000);
 await launch(page,{...fresh(),beat:7});
 await expect(page.locator('#life-story')).toHaveAttribute('data-beat','7',{timeout:40000});
 await page.reload();await page.locator('#title-campaign').click({timeout:40000});
 await expect(page.locator('#life-story')).toHaveAttribute('data-beat','7',{timeout:40000});
 await page.locator('#life-story button').dblclick();
 await expect.poll(async()=> (await saved(page)).step).not.toBe('intro');
 await page.reload();await page.locator('#title-campaign').click({timeout:40000});
 await expect(page.locator('#game')).toHaveAttribute('data-phase','arrival',{timeout:60000});
 await launch(page,{...fresh(),step:'field',safe:checkpoint('airlift')});
 await expect(page.locator('#game')).toHaveAttribute('data-phase','airlift',{timeout:40000});
 await page.keyboard.press('c',{delay:500});await page.keyboard.press('e');
 await expect(page.locator('#life-hud')).toContainText('aboard');
 await expect(page.locator('#drop')).toBeDisabled();
 await page.reload();await page.locator('#title-campaign').click({timeout:40000});
 await expect(page.locator('#life-hud')).toContainText('Collect infantry',{timeout:40000});
 await page.keyboard.press('Escape');await page.locator('#returnTitle').click();await page.locator('#missionLeave').click();
 await expect(page.locator('#title-campaign')).toBeVisible({timeout:30000});
 expect((await saved(page)).profile.rp).toBe(0);
});
test('pending report, return, historical flight and ledger isolation',async({page})=>{
 test.setTimeout(230000);
 const result:Save={...fresh(),step:'report',safe:checkpoint('hold',stats),report:stats,profile:{
  ...fresh().profile,mission:'wayfarer',completed:['lifeline'],rp:1,available:['armor','twin'],
  qualifications:['ace','field-command'],roster:['infantry','tank','aa']
 }};
 await launch(page,result);
 await expect(page.locator('#life-report')).toContainText('+1 RP',{timeout:40000});
 await page.reload();await page.locator('#title-campaign').click({timeout:40000});
 await page.locator('#life-report button').click({timeout:40000});
 await expect.poll(async()=> (await saved(page)).step).toBe('home');
 await page.reload();await page.locator('#title-campaign').click({timeout:45000});
 await expect(page.locator('#hangar')).toHaveAttribute('data-ready','true',{timeout:45000});
 await page.locator('#life-replay').click();
 await expect(page.locator('#game')).toHaveAttribute('data-phase','arrival',{timeout:60000});
 await page.keyboard.press('Escape');await page.locator('#returnTitle').click();await page.locator('#missionLeave').click();
 await expect(page.locator('#hangar')).toHaveAttribute('data-ready','true',{timeout:45000});
 expect(await saved(page)).toEqual({...result,step:'home'});
});

test('unreadable archives stay intact, simulated controller selects Campaign, quota can recover',async({page})=>{
 test.setTimeout(215000);
 await page.addInitScript(()=>{
  const buttons=Array.from({length:17},()=>({pressed:false,value:0}));
  Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>{
   (window as any).padPolls=((window as any).padPolls??0)+1;
   return [{index:0,mapping:'standard',connected:true,axes:[0,0],buttons}];
  }});
  (window as any).pressPad=(n:number,pressed:boolean)=>{buttons[n].pressed=pressed;};
  const store=Storage.prototype.setItem;
  Storage.prototype.setItem=function(k,v){
   if(k==='skyfront.campaign.lifeline-review.v1'&&(window as any).full)throw Error('quota');
   return store.call(this,k,v);
  };
 });
 await page.goto('/workspace.html');
 await page.evaluate(k=>localStorage.setItem(k,'{"version":99}'),LIFE_KEY);
 await launch(page);
 await expect(page.locator('#life-story')).toContainText('incompatible',{timeout:50000});
 expect((await saved(page)).version).toBe(99);
 await page.evaluate(k=>localStorage.removeItem(k),LIFE_KEY);
 await page.goto(url);
 await expect(page.locator('#title-campaign')).toBeVisible({timeout:50000});
 // The menu arms only after polling a neutral controller. Keep A down
 // through the first visible response, even on a software-rendered frame.
 await page.evaluate(()=>{(window as any).padPolls=0;});
 await page.waitForFunction(()=>(window as any).padPolls>=4,null,{timeout:35000});
 await page.evaluate(()=>{(window as any).full=true;(window as any).pressPad(0,true);});
 try{await expect(page.locator('#life-unsaved')).toBeVisible({timeout:60000});}
 finally{await page.evaluate(()=>(window as any).pressPad(0,false));}
 await page.evaluate(()=>{(window as any).full=false;});
 await page.locator('#life-unsaved').click();
 expect((await saved(page)).step).toBe('intro');
});
