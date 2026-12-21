import {test,expect,type Page} from '@playwright/test';

const base=process.env.PV_URL||'http://127.0.0.1:4173/';
function monitor(page:Page){
 const errors:string[]=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});
 page.on('request',r=>{if(/\.mp4(?:$|\?)/i.test(r.url()))errors.push(r.url())});
 return errors;
}
for(let i=1;i<=10;i++)test('program archive P'+i,async({page})=>{
 test.setTimeout(90000);
 const errors=monitor(page);
 await page.goto(new URL('campaign-pv-studio.html?lang=en&plates=1&archive=p'+i+(i===10?'&listen=foley':''),base).href);
 const canvas=page.locator('canvas');
 await expect(canvas).toHaveAttribute('data-shot','01',{timeout:30000});
 await expect(page.locator('header small')).toContainText('P'+i);
 await page.click('#poster');
 await page.waitForFunction(()=>Number(document.querySelector('canvas')?.dataset.time)>.3);
 await page.click('#play');
 for(const id of ['05','19','25','28']){
  await page.click('[data-id="'+id+'"]');
  await expect(canvas).toHaveAttribute('data-shot',id,{timeout:20000});
 }
 if(i===10)await expect(page.locator('[data-bus=music]')).toHaveValue('0');
 expect(errors).toEqual([]);
});
for(const [edition,duration] of [['p13',175],['p14',182],['p15',187],['p16',187]] as const)test('live screening '+edition,async({page})=>{
 const errors=monitor(page);
 await page.goto(new URL('pv-review/'+edition+'/',base).href);
 await expect(page.locator('#studio')).toHaveClass(/film/,{timeout:30000});
 await expect(page.locator('#scrub')).toHaveAttribute('max',String(duration));
 await expect(page.locator('#b3-credit')).toBeVisible();
 await expect(page.locator('#review')).not.toHaveAttribute('href',/view=film/);
 await expect(page.locator('#link-life')).toHaveAttribute('href',new RegExp('edition='+edition));
 await page.click('#poster');
 await page.waitForFunction(()=>Number(document.querySelector('canvas')?.dataset.time)>.4);
 await page.click('#play');
 await page.selectOption('#sub',{index:0});
 await expect(page.locator('video')).toHaveCount(0);
 expect(errors).toEqual([]);
});
for(const room of ['index','ending','sky'])test('listening '+room,async({page})=>{
 test.setTimeout(90000);
 const errors=monitor(page);
 await page.goto(new URL('pv-review/listening/'+room+'.html?t=116',base).href);
 const c=page.locator('canvas');
 await expect(c).toHaveAttribute('data-shot','22',{timeout:25000});
 await page.click('#overlay');
 await page.waitForFunction(()=>Number(document.querySelector('canvas')?.dataset.time)>116.3);
 await page.locator('[data-k][aria-pressed="false"]').first().click();
 await page.waitForFunction(()=>Number(document.querySelector('canvas')?.dataset.time)>119.3);
 await page.click('#play');
 await page.click('[data-t="0"]');
 await expect(c).toHaveAttribute('data-shot','01',{timeout:20000});
 await page.click('#play');
 await expect(page.locator('#msg')).toHaveText('');
 expect(errors).toEqual([]);
});
test('replay library and shared Studio variants',async({page})=>{
 test.setTimeout(120000);
 const errors=monitor(page);
 await page.goto(new URL('campaign-pv.html#replay',base).href);
 await expect(page.locator('#replay')).toBeVisible({timeout:20000});
 const links=page.locator('#replay a');
 await expect(links).toHaveCount(23);
 const targets=await links.evaluateAll(all=>all.map(a=>(a as HTMLAnchorElement).href));
 for(const target of targets.filter(url=>/ash=r|cut=165|score=r2/.test(url))){
  await page.goto(target);
  const first=target.includes('ash=r16')?'16':target.includes('ash=r14')?'12':'01';
  await expect(page.locator('canvas')).toHaveAttribute('data-shot',first,{timeout:25000});
  await expect(page.locator('#scrub')).toHaveAttribute('max',target.includes('cut=165')?'165':'175');
  if(target.includes('r23'))await expect(page.locator('header small')).toContainText(target.includes('acting=p11')?'P11':'P12');
 }
 expect(errors).toEqual([]);
});

test('P16 recovers one failed plate and line, keeps audio running through subtitle changes',async({page})=>{
 test.setTimeout(90000);
 const attempts=new Map<string,number>();
 await page.route(/\/(dock\.webp|ash-06-r21\.mp3)(?:\?.*)?$/,async route=>{
  const file=new URL(route.request().url()).pathname.split('/').pop()!;
  const count=attempts.get(file)??0;attempts.set(file,count+1);
  if(count===0)await route.fulfill({status:503,body:''});
  else await route.continue();
 });
 await page.addInitScript(()=>{
  const proto=AudioBufferSourceNode.prototype;
  const original=proto.stop;
  proto.stop=function(when){
   if(this.buffer&&this.buffer.duration>1)document.body.dataset.cut='yes';
   return original.call(this,when);
  };
 });
 await page.goto(new URL('campaign-pv-studio.html?plates=1&ash=r23&score=b3&edition=p16&lang=en&shot=26',base).href);
 await expect(page.locator('canvas')).toHaveAttribute('data-shot','26',{timeout:30000});
 await page.click('#play');
 await page.waitForFunction(()=>Number(document.querySelector('canvas')?.dataset.time)>151);
 for(const id of ['dock.webp','ash-06-r21.mp3'])expect(attempts.get(id)).toBe(2);
 await page.selectOption('#sub',{index:1});
 await expect(page.locator('#link-life')).toHaveAttribute('href',/lang=off/);
 await page.selectOption('#sub',{index:0});
 await page.waitForFunction(()=>Number(document.querySelector('canvas')?.dataset.time)>152);
 expect(await page.getAttribute('body','data-cut')).toBeNull();
 await page.click('#play');
 await page.evaluate(()=>Object.defineProperty(document.querySelector('#screen'),'requestFullscreen',{value:undefined}));
 await page.click('#full');
 await expect(page.locator('#leave')).toBeVisible();
 await page.click('#leave');
 await expect(page.locator('#screen')).not.toHaveClass(/expanded/);
});
