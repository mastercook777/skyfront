import {test,expect} from '@playwright/test';

test('scene startup recovers without a reload and pauses on an actual battle context loss',async({page})=>{
 test.setTimeout(150000);
 const errors:string[]=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{
  const original=HTMLCanvasElement.prototype.getContext;
  const failures:Record<string,number>={opening:1,hub:1,battle:2};
  HTMLCanvasElement.prototype.getContext=function(this:HTMLCanvasElement,type:string,...args:unknown[]){
   const scene=document.documentElement.dataset.runtimeScene!;
   if(type==='webgl2'&&failures[scene]>0){failures[scene]--;return null;}
   return Reflect.apply(original,this,[type,...args]);
  } as typeof original;
 });
 await page.goto('/?preview=title');
 await page.locator('#title-start').click({timeout:45000});
 const html=page.locator('html');
 await expect(page.locator('#hangar')).toHaveAttribute('data-ready','true',{timeout:30000});
 await expect(html).toHaveAttribute('data-webgl-history','opening/retry opening/recovered hub/retry hub/recovered');
 await page.locator('#sortie').click();
 await expect(page.locator('#game')).toHaveAttribute('data-session','match',{timeout:40000});
 const skip=page.locator('.live-sortie-skip');
 if(await skip.isVisible())await skip.click();
 await expect(page.locator('#game')).toHaveAttribute('data-sortie-phase','playing',{timeout:30000});
 const canvas=page.locator('#viewport canvas');
 await expect(canvas).toHaveAttribute('data-webgl-mode','compat');
 expect(await canvas.evaluate(c=>(c as HTMLCanvasElement).getContext('webgl2')!.getContextAttributes()!.antialias)).toBe(false);
 await expect(html).toHaveAttribute('data-webgl-history',/battle\/retry battle\/retry battle\/compat$/);
 const clock=page.locator('#matchTime');
 await expect(clock).not.toHaveText('7:00',{timeout:20000});
 await canvas.evaluate(c=>{
  const ext=(c as HTMLCanvasElement).getContext('webgl2')!.getExtension('WEBGL_lose_context')!;
  Object.assign(window,{restoreTest:()=>ext.restoreContext()});ext.loseContext();
 });
 await expect(page.locator('#error')).toBeVisible();
 const frozen=await clock.textContent();
 await page.waitForTimeout(1400);
 expect(await clock.textContent()).toBe(frozen);
 await page.evaluate(()=>(window as any).restoreTest());
 await expect(page.locator('#error')).toBeHidden({timeout:15000});
 await expect(clock).not.toHaveText(frozen!,{timeout:20000});
 await expect(html).toHaveAttribute('data-webgl-history',/battle\/lost battle\/restored$/);
 for(const id of ['lab','returnTitle','missionLeave'])await page.locator('#'+id).click();
 await expect(page.locator('#hangar')).toHaveAttribute('data-ready','true',{timeout:30000});
 await expect(page.locator('#hangar-scene canvas')).toHaveAttribute('data-webgl-mode','normal');
 expect(errors).toEqual([]);
});

test('persistent WebGL denial stops after three requests and keeps manual recovery',async({page})=>{
 test.setTimeout(100000);
 await page.addInitScript(()=>{
  const original=HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext=function(this:HTMLCanvasElement,type:string,...args:unknown[]){
   if(type==='webgl2'&&document.documentElement.dataset.runtimeScene==='battle'&&!(window as any).unblock)return null;
   return Reflect.apply(original,this,[type,...args]);
  } as typeof original;
 });
 await page.goto('/?preview=title');
 await page.locator('#title-start').click({timeout:45000});
 await expect(page.locator('#hangar')).toHaveAttribute('data-ready','true',{timeout:30000});
 await page.locator('#sortie').click();
 await expect(page.locator('#runtime-recovery')).toBeVisible({timeout:35000});
 await expect(page.locator('html')).toHaveAttribute('data-webgl-history','battle/retry battle/retry battle/unavailable');
 await page.evaluate(()=>{(window as any).unblock=true;});
 await page.locator('#runtime-recovery button').click();
 await expect(page.locator('#game')).toHaveAttribute('data-session','match',{timeout:30000});
 await expect(page.locator('#runtime-recovery')).toHaveCount(0);
});

test('healthy scene swaps keep full settings and a single audio context',async({page})=>{
 test.setTimeout(150000);
 const errors:string[]=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{
  const audio={count:0};
  Object.assign(window,{audioProbe:audio});
  window.AudioContext=new Proxy(window.AudioContext,{construct(target,args){
   audio.count++;
   return Reflect.construct(target,args);
  }});
 });
 await page.goto('/?preview=title');
 const check=async(selector:string)=>{
  await expect(page.locator(selector)).toHaveAttribute('data-webgl-mode','normal',{timeout:35000});
  expect(await page.locator('html').getAttribute('data-webgl-history')).toBeNull();
 };
 await page.locator('#title-start').waitFor({timeout:45000});
 await check('#airlift');
 await page.locator('#title-start').click();
 const hub=page.locator('#hangar');
 await expect(hub).toHaveAttribute('data-ready','true',{timeout:30000});
 await check('#hangar-scene canvas');
 await page.locator('#sortie').click();
 await page.getByRole('button',{name:'Skip sortie to battle'}).click();
 await expect(page.locator('#game')).toHaveAttribute('data-sortie-phase','playing',{timeout:35000});
 await check('#viewport canvas');
 await expect(page.locator('#matchTime')).not.toHaveText('7:00',{timeout:20000});
 for(const id of ['lab','returnTitle','missionLeave'])await page.locator('#'+id).click();
 await expect(hub).toHaveAttribute('data-ready','true',{timeout:30000});
 await check('#hangar-scene canvas');
 await expect(hub).toHaveAttribute('data-hub-music','playing',{timeout:20000});
 expect(await page.evaluate(()=>(window as any).audioProbe.count)).toBe(1);
 expect(errors).toEqual([]);
});
