import {test,expect} from '@playwright/test';
import type {Save} from '../src/lifeline-save';
const checkpoint=(phase:Save['safe']['phase']='arrival',prior={delivered:0,losses:0,kills:0,seconds:0}):Save['safe']=>({
 map:1,seed:72011,phase,stats:prior,kit:{schema:1,era:'part-i',mission:'lifeline',frame:'vanguard',modules:[],lineup:['infantry','tank']}
});
const fresh=():Save=>({version:1,step:'intro',safe:checkpoint(),beat:0,profile:{
 schema:1,era:'part-i',mission:'lifeline',completed:[],rp:0,researched:[],available:[],equipped:{},frame:'vanguard',
 qualifications:['ace'],roster:['infantry','tank'],lineup:['infantry','tank']
}});



test.use({channel:process.env.RADIO_BROWSER});
const url=process.env.RADIO_URL||'/?preview=lifeline-valley&lang=en&cut=harbor';
for(const [phase,delivered,expected] of [
 ['arrival',0,'escort'],['airlift',0,'stranded'],['airlift',3,'mayday'],['hold',6,'defense']
] as const){
 test('Valley radio '+expected,async({page},info)=>{
  test.setTimeout(200000);
  const errors:string[]=[];
  page.on('pageerror',e=>errors.push(e.message));
  const save={...fresh(),step:'field',safe:checkpoint(phase,{delivered,kills:0,seconds:0,losses:0})};
  await page.addInitScript(s=>{
   localStorage.setItem('skyfront.campaign.lifeline-valley.v2.harbor',JSON.stringify(s));
   const start=AudioBufferSourceNode.prototype.start;
   const log={audio:[] as number[],frames:[] as string[]};
   Object.assign(window,{radioLog:log});
   AudioBufferSourceNode.prototype.start=function(...args){
    if(this.buffer)log.audio.push(this.buffer.duration);
    return start.apply(this,args);
   };
   new MutationObserver(entries=>{
    for(const e of entries){
     const p=e.target as HTMLElement;
     if(p.classList.contains('relay-card'))log.frames.push(p.dataset.line+':'+p.dataset.cel);
    }
   }).observe(document,{attributes:true,attributeFilter:['data-cel','data-line'],subtree:true});
  },save);
  await page.goto(url,{waitUntil:'domcontentloaded'});
  await page.locator('#title-campaign').click({timeout:60000});
  const card=page.locator('.relay-card');
  await page.locator('#game[data-relay="'+expected+'"]').waitFor({timeout:95000});
  await page.waitForTimeout(340);
  await page.screenshot({path:info.outputPath(expected+'.png')});
  await expect(page.locator('#game')).toHaveAttribute('data-relay-buffers','13');
  if(expected==='defense'){
   await expect(card.locator('b')).toHaveText('EAST FREIGHT');
   await expect(card.locator('span')).toContainText('Dropships over Red Span!');
   await expect(card).toBeHidden({timeout:45000});
   await expect(page.locator('#life-hud strong')).toContainText(/hostile|airlift/i,{timeout:65000});
  }else if(expected==='mayday'){
   await page.locator('#life-insert button').click({force:true});
   await expect(page.locator('#life-insert')).toBeHidden({timeout:15000});
   await expect(card).toBeHidden();
  }else if(expected==='stranded'){
   await page.locator('#game[data-relay="call"]').waitFor({timeout:60000});
   await page.locator('#game[data-relay="lift"]').waitFor({timeout:60000});
  }else if(expected==='escort'){
   await page.locator('#game[data-relay="cabs"]').waitFor({timeout:25000});
   await page.waitForTimeout(280);
   await page.screenshot({path:info.outputPath('cabs.png')});
  }
  const audit=await page.evaluate(()=> (window as any).radioLog) as {audio:number[];frames:string[]};
  const dur={escort:2.96,stranded:2.961,mayday:4.318,defense:3.28}[expected];
  if(expected==='defense'){
   expect(audit.frames.some(f=>f.startsWith('trucks:'))).toBe(false);
   expect(audit.audio.filter(x=>Math.abs(x-dur)<.01)).toHaveLength(1);
  }
  console.log(expected,audit.frames.slice(0,18),audit.audio.filter(x=>Math.abs(x-dur)<.04),errors);
  expect(audit.audio.some(x=>Math.abs(x-dur)<.04)).toBeTruthy();
  if(expected==='escort')expect(new Set(audit.frames.filter(k=>k.startsWith(expected+':'))).size).toBeGreaterThan(1);
  expect(errors).toEqual([]);
 });
}
