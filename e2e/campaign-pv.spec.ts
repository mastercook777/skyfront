import {test,expect,type Page} from '@playwright/test';
import {readFileSync} from 'node:fs';
const shots:{id:string,start:number,end:number}[]=JSON.parse(readFileSync('src/pv/cut.json','utf8')).flatMap((a:any)=>a.shots);
const byId=(id:string)=>shots.find(s=>s.id===id);
const base=process.env.PV_URL||'http://127.0.0.1:4173/';
const studio=new URL('campaign-pv-studio.html?shot=03',base).href;
const story=new URL('?preview=lifeline-pv',base).href;
const key='skyfront.campaign.lifeline-pv.v1',old='skyfront.campaign.lifeline-review.v1';
const read=(page:Page)=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)!),key);
const launch=async(page:Page)=>{
 await page.goto(story);await page.locator('#title-campaign').click({timeout:90000});
};
test('review every lens, replay, switch language and check no campaign writes',async({page},info)=>{
 test.setTimeout(200000);
 const errors:string[]=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
 await page.goto(studio);
 const c=page.locator('canvas');
 await expect(c).toHaveAttribute('data-shot','03',{timeout:45000});
 for(const shot of shots){
  await page.locator('[data-id="'+shot.id+'"]').click();
  await expect(c).toHaveAttribute('data-shot',shot.id,{timeout:20000});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 }
 await page.reload();await expect(c).toHaveAttribute('data-shot','28',{timeout:30000});
 const scrub=async(v:number)=>page.locator('#scrub').evaluate((e:HTMLInputElement,v)=>{e.value=String(v);e.dispatchEvent(new Event('input'));e.dispatchEvent(new Event('change'))},v);
 await scrub(byId('07')!.end-.23);await expect(c).toHaveAttribute('data-shot','07');
 await page.locator('#loop').click();await page.locator('#play').click();
 await expect.poll(async()=>+(await c.getAttribute('data-time'))!).toBeLessThan(byId('07')!.start+2);
 await page.evaluate(()=>window.dispatchEvent(new Event('blur')));
 const frozen=await c.getAttribute('data-time');await page.waitForTimeout(400);
 expect(await c.getAttribute('data-time')).toEqual(frozen);
 await page.evaluate(()=>window.dispatchEvent(new Event('focus')));
 await expect.poll(async()=>c.getAttribute('data-time')).not.toBe(frozen);
 await page.locator('#play').click();
 await page.locator('#mute').click();await expect(page.locator('#mute')).toHaveAttribute('aria-pressed','true');
 await page.locator('#sub').selectOption({label:'English'});
 await page.locator('[data-bus=air]').fill('0.1');
 await page.locator('#step').click();await page.locator('#back').click();
 await page.setViewportSize({width:390,height:844});await page.screenshot({path:info.outputPath('portrait.jpg')});
 await page.setViewportSize({width:844,height:390});await page.screenshot({path:info.outputPath('landscape.jpg')});
 await expect(c).toHaveAttribute('data-shot','07');expect(await read(page)).toBeNull();expect(errors).toEqual([]);
});
test('interrupted PV resumes its own shot and skips once to a controllable field',async({page},info)=>{
 test.setTimeout(310000);
 await page.addInitScript(({key,old})=>{
  localStorage.setItem(old,'preserve');
  const set=Storage.prototype.setItem;
  (window as any).launchCount=0;
  Storage.prototype.setItem=function(k,v){
   if(k===key&&JSON.parse(v).step==='launch')(window as any).launchCount++;
   set.call(this,k,v);
  };
  const buttons=Array.from({length:17},()=>({pressed:false,value:0}));
  Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[{index:0,mapping:'standard',connected:true,axes:[0,0],buttons}]});
  (window as any).buttons=buttons;
 },{key,old});
 await launch(page);const c=page.locator('#life-story canvas');
 await expect(c).toHaveAttribute('data-shot','02',{timeout:50000});
 await page.reload();await page.locator('#title-campaign').click({timeout:75000});
 await expect(c).toHaveAttribute('data-shot','02',{timeout:45000});
 if(info.project.name==='mobile'){
  await page.setViewportSize({width:390,height:844});await page.locator('#life-story button').tap();
  await page.setViewportSize({width:844,height:390});
 }else{
  await page.waitForTimeout(450);await page.evaluate(()=>{(window as any).buttons[1].pressed=true});
  await expect.poll(async()=> (await read(page)).step,{timeout:8000}).not.toBe('intro');
  await page.evaluate(()=>{(window as any).buttons[1].pressed=false});
 }
 const game=page.locator('#game');
 await expect(game).toHaveAttribute('data-phase','arrival',{timeout:120000});
 expect(await page.evaluate(()=>(window as any).launchCount)).toBe(1);
 await expect(c).toHaveCount(0);await expect(page.locator('#life-hud')).toContainText('Reach the west approach');
 expect(await page.evaluate(k=>localStorage.getItem(k),old)).toBe('preserve');
 await page.keyboard.down('d');await expect(game).toHaveAttribute('data-phase','intervention',{timeout:40000});await page.keyboard.up('d');
 await page.reload();await page.locator('#title-campaign').click({timeout:75000});
 await expect(game).toHaveAttribute('data-phase','intervention',{timeout:70000});
});
test('delayed missing film chunk leaves one skippable chart',async({page})=>{
 test.setTimeout(240000);
 await page.route('**/assets/story-*.js',async r=>{await new Promise(res=>setTimeout(res,1100));await r.abort()});
 await launch(page);
 await expect(page.locator('#life-story aside')).toHaveCount(1,{timeout:40000});
 await expect(page.locator('#life-story canvas')).toHaveCount(1);
 expect((await read(page)).step).toBe('intro');
 await page.keyboard.press('Escape');
 await expect(page.locator('#game')).toHaveAttribute('data-phase','arrival',{timeout:120000});
});
test('local audition is ephemeral and reverse seek reproduces the camera',async({page})=>{
 test.setTimeout(120000);
 await page.goto(studio);
 const c=page.locator('canvas');
 await expect(c).toHaveAttribute('data-shot','03',{timeout:45000});
 const hash=()=>c.evaluate(async(e:HTMLCanvasElement)=>{
  const im=e.getContext('2d')!.getImageData(0,0,e.width,e.height);
  let n=0;
  for(let i=0;i<im.data.length;i+=83)n=(Math.imul(31,n)+im.data[i])|0;
  return n;
 });
 const start=await hash();
 await page.locator('#next').click();await expect(c).toHaveAttribute('data-shot','04');
 await page.locator('#prev').click();await expect(c).toHaveAttribute('data-shot','03');
 expect(await hash()).toBe(start);
 await page.locator('#file').setInputFiles('public/op/sortie/cloud-sea-v1.webp');
 await expect(page.locator('#note')).toContainText('已试换');
 expect(await hash()).not.toBe(start);
 await page.locator('#kind').evaluate((s:HTMLSelectElement)=>s.value='sub');
 await page.locator('#file').setInputFiles({name:'sub.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify([{start:1,end:23,text:'LOCAL',track:0}]))});
 await expect(page.locator('#sub')).toHaveValue('本地字幕');
 await page.locator('#kind').evaluate((s:HTMLSelectElement)=>s.value='voice');
 await page.locator('#file').setInputFiles('public/op/audio/deck-lift-331.wav');
 await expect(page.locator('[data-bus=voice] + span')).toHaveText('本地');
 const report=page.waitForEvent('download');await page.locator('#report').click();
 expect((await report).suggestedFilename()).toContain('03.json');
 await page.reload();await expect(c).toHaveAttribute('data-shot','03',{timeout:30000});
 expect(await hash()).toBe(start);
 await expect(page.locator('#sub')).toHaveValue('中文母稿');
});
test('R2 stems, concept wipe and archived R1 review stay isolated',async({page})=>{
 test.setTimeout(170000);
 const failures:string[]=[],loaded:string[]=[];
 page.on('pageerror',e=>failures.push(e.message));
 page.on('response',r=>{if(r.url().includes('/pv-review/r2/')){
  if(!r.ok())failures.push(r.url());
  else loaded.push(r.url().split('/').pop()!);
 }});
 await page.goto(new URL('campaign-pv-studio.html?lang=en&shot=07&art=07&score=r2',base).href);
 const c=page.locator('canvas');
 await expect(c).toHaveAttribute('data-shot','07',{timeout:50000});
 await expect(page.locator('dialog')).toBeVisible();
 const image=page.locator('.proof img').first();
 await expect.poll(()=>image.evaluate((i:HTMLImageElement)=>i.naturalWidth),{timeout:25000}).toBeGreaterThan(1800);
 await page.click('[data-case="14"]');
 await expect.poll(()=>page.locator('#ruins').evaluate((i:HTMLImageElement)=>i.naturalWidth),{timeout:25000}).toBeGreaterThan(1500);
 await page.locator('#wipe input').fill('75');
 await expect(page.locator('dialog')).toHaveCSS('--split','25%');
 await page.click('#close-art');
 await expect(page.locator('#scrub')).toHaveAttribute('max','175');
 await page.click('[data-listen=music]');
 await expect(page.locator('[data-bus=fx]')).toHaveValue('0');
 await page.click('#play');
 await expect.poll(()=>loaded.includes('music-02.mp3'),{timeout:30000}).toBe(true);
 await page.click('[data-listen=foley]');
 await expect(page.locator('[data-bus=music]')).toHaveValue('0');
 await page.click('[data-listen=all]');
 await expect(page.locator('[data-bus=music]')).toHaveValue('1');
 await page.click('#play');
 await page.click('[data-id="28"]');await expect(c).toHaveAttribute('data-shot','28',{timeout:35000});
 await page.click('#compare');
 await expect(c).toHaveAttribute('data-shot','28',{timeout:40000});
 await expect(page.locator('#scrub')).toHaveAttribute('max','165');
 await expect(page.locator('#sub')).toHaveValue('English');
 await expect(page.locator('#art-open')).toHaveCount(0);
 await expect(page.locator('#link-life')).toHaveAttribute('href',/cut=165/);
 expect(await read(page)).toBeNull();expect(failures).toEqual([]);
});

test('swap the score in place without restarting picture, changing foley or touching progress',async({page})=>{
 test.setTimeout(110000);
 const loaded:string[]=[],errors:string[]=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('response',r=>{
  if(r.url().endsWith('.mp3'))(r.ok()?loaded:errors).push(r.url());
 });
 await page.goto(new URL('campaign-pv-studio.html?lang=en&shot=23&listen=music',base).href);
 const c=page.locator('canvas'),time=async()=>Number(await c.getAttribute('data-time'));
 await expect(c).toHaveAttribute('data-shot','23',{timeout:40000});
 await expect(page.locator('[data-score=r3]')).toHaveAttribute('aria-pressed','true');
 await page.click('#play');
 await expect.poll(time,{timeout:25000}).toBeGreaterThan(119.25);
 const before=await time();
 await page.click('[data-score=r2]');
 await expect(page.locator('#play')).toHaveText('暂停');
 await expect.poll(time).toBeGreaterThan(before);
 await expect.poll(()=>loaded.some(u=>u.endsWith('r2/music-06.mp3')),{timeout:25000}).toBe(true);
 await page.click('#play');
 const paused=await time();
 await expect(page.locator('#mp3')).toHaveAttribute('href',/r2\/preview/);
 await page.click('[data-score=r3]');
 expect(await time()).toEqual(paused);
 await expect(page.locator('[data-bus=fx]')).toHaveValue('0');
 await expect(page.locator('#link-life')).toHaveAttribute('href',/score=r3/);
 expect(loaded.some(u=>u.endsWith('r3/music-06.mp3'))).toBe(true);
 expect(loaded.filter(u=>u.endsWith('r2/air-06.mp3'))).toHaveLength(1);
 expect(await read(page)).toBeNull();expect(errors).toEqual([]);
});

test('P9 overlaps the cabin stems with the wide flight instead of pausing at the act break',async({page})=>{
 test.setTimeout(70000);
 await page.addInitScript(()=>{
  const start=AudioBufferSourceNode.prototype.start,stop=AudioBufferSourceNode.prototype.stop;
  AudioBufferSourceNode.prototype.start=function(...args){
   if(this.buffer&&this.buffer.duration>25&&(args[1]??0)<1)document.documentElement.dataset.flightStart=String(args[0]);
   start.apply(this,args);
  };
  AudioBufferSourceNode.prototype.stop=function(...args){
   if(this.buffer&&Math.abs(this.buffer.duration-18)<.5)document.documentElement.dataset.cabinStop=String(args[0]);
   stop.apply(this,args);
  };
 });
 await page.goto(new URL('campaign-pv-studio.html?plates=1&lang=en&shot=04',base).href);
 const canvas=page.locator('canvas'),root=page.locator('html');
 await expect(canvas).toHaveAttribute('data-shot','04',{timeout:35000});
 await page.locator('#play').click();
 await expect(canvas).toHaveAttribute('data-shot','05',{timeout:20000});
 await expect(root).toHaveAttribute('data-flight-start',/./);
 await expect(root).toHaveAttribute('data-cabin-stop',/./);
 expect(Number(await root.getAttribute('data-cabin-stop'))-Number(await root.getAttribute('data-flight-start'))).toBeGreaterThan(.012);
});

test('a sustained note crosses the warm cut from the carrier to the hangar',async({page})=>{
 test.setTimeout(90000);
 await page.addInitScript(()=>{
  const start=AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start=function(...args){
   if(this.buffer&&this.buffer.duration>30){
    const root=document.documentElement;
    root.dataset.starts=String(Number(root.dataset.starts||0)+1);
   }
   start.apply(this,args);
  };
 });
 await page.goto(new URL('campaign-pv-studio.html?shot=23&listen=music',base).href);
 const c=page.locator('canvas');
 await expect(c).toHaveAttribute('data-shot','23',{timeout:40000});
 await page.click('#play');
 await expect(page.locator('html')).toHaveAttribute('data-starts','3',{timeout:20000});
 await expect(c).toHaveAttribute('data-shot','24',{timeout:20000});
 await expect.poll(async()=>Number(await c.getAttribute('data-time'))).toBeGreaterThan(125.2);
 await expect(page.locator('html')).toHaveAttribute('data-starts','3');
});

test('Ash B plays once through the flyby, with aligned seeking and isolated narration',async({page})=>{
 test.setTimeout(90000);
 await page.addInitScript(()=>{
  const start=AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start=function(...args){
   if(this.buffer&&Math.abs(this.buffer.duration-10.69)<.1){
    const root=document.documentElement;
    root.dataset.ashStarts=String(Number(root.dataset.ashStarts||0)+1);
    root.dataset.ashOffset=String(args[1]||0);
   }
   if(this.buffer&&Math.abs(this.buffer.duration-23.8)<.04){
    const root=document.documentElement;
    root.dataset.memoryStarts=String(Number(root.dataset.memoryStarts||0)+1);
    root.dataset.memoryOffset=String(args[1]||0);
   }
   if(this.buffer&&Math.abs(this.buffer.duration-25.53)<.02){
    const root=document.documentElement;
    root.dataset.visionsStarts=String(Number(root.dataset.visionsStarts||0)+1);
    root.dataset.visionsOffset=String(args[1]||0);
    root.dataset.visionsLead=String((args[0]||0)-this.context.currentTime);
   }
   start.apply(this,args);
  };
 });
 await page.goto(new URL('campaign-pv-studio.html?lang=en&shot=02',base).href);
 const c=page.locator('canvas'),root=page.locator('html');
 await expect(c).toHaveAttribute('data-shot','02',{timeout:40000});
 await expect(page.locator('[data-bus=voice] + span')).toHaveText('前三幕');
 await page.click('#play');
 await expect(root).toHaveAttribute('data-ash-starts','1',{timeout:15000});
 expect(Number(await root.getAttribute('data-ash-offset'))).toBeLessThan(.25);
 await expect.poll(async()=>Number(await c.getAttribute('data-time')),{timeout:30000}).toBeGreaterThan(18.5);
 await page.click('#play');
 await expect(root).toHaveAttribute('data-memory-starts','1');
 expect(Number(await root.getAttribute('data-memory-offset'))).toBeLessThan(.4);
 await expect(root).toHaveAttribute('data-ash-starts','1');
 await page.click('[data-listen=voice]');
 await expect(page.locator('[data-bus=voice]')).toHaveValue('1');
 await expect(page.locator('[data-bus=fx]')).toHaveValue('0');
 await page.locator('#scrub').fill('11.37');
 await page.click('#play');
 await expect(root).toHaveAttribute('data-ash-starts','2');
 expect(Number(await root.getAttribute('data-ash-offset'))).toBeCloseTo(7.29,2);
 await page.click('#play');
 await page.locator('#scrub').fill('38.04');
 await page.click('#play');
 await expect(root).toHaveAttribute('data-memory-starts','2');
 expect(Number(await root.getAttribute('data-memory-offset'))).toBeCloseTo(19.96,2);
 await page.click('#play');
 await page.locator('#scrub').fill('47.7');
 await page.click('#play');
 await expect(root).toHaveAttribute('data-visions-starts','1',{timeout:15000});
 expect(Number(await root.getAttribute('data-visions-offset'))).toBe(0);
 expect(Number(await root.getAttribute('data-visions-lead'))).toBeCloseTo(.66,1);
 await expect.poll(async()=>Number(await c.getAttribute('data-time'))).toBeGreaterThan(49);
 await expect(root).toHaveAttribute('data-visions-starts','1');
 await page.click('#play');
 await page.locator('#scrub').fill('67.52');
 await page.click('#play');
 await expect(root).toHaveAttribute('data-visions-starts','2');
 expect(Number(await root.getAttribute('data-visions-offset'))).toBeCloseTo(19.16,2);
 await page.click('[data-listen=all]');
 await expect(page.locator('[data-bus=fx]')).toHaveValue('1');
});

test('P3 part-way entry plays the same exposures on reverse seek and recovers if a sheet fails',async({page})=>{
 test.setTimeout(100000);
 const received=new Set<string>();
 page.on('response',res=>{
  if(res.ok()&&res.url().includes('/pv-review/acting/'))received.add(new URL(res.url()).pathname.split('/').pop()!);
 });
 const entry=new URL('campaign-pv-studio.html?plates=1&lang=en&shot=24',base);
 await page.goto(entry.href);
 const canvas=page.locator('canvas');
 await expect(canvas).toHaveAttribute('data-shot','24',{timeout:30000});
 await expect(page.locator('#link-life')).toHaveAttribute('href',/plates=1/);
 const sample=async(t:number,id:string)=>{
  await page.locator('#scrub').evaluate((s:HTMLInputElement,v)=>{
   s.value=String(v);s.dispatchEvent(new Event('input',{bubbles:true}));
  },t);
  await page.waitForFunction(([id,t])=>{
   const d=document.querySelector('canvas')!.dataset;
   return d.shot===id&&Math.abs(Number(d.time)-Number(t))<.006;
  },[id,t]);
  return canvas.evaluate((c:HTMLCanvasElement)=>c.toDataURL('image/jpeg',.78));
 };
 await expect(page.locator('[data-score=r4]')).toHaveAttribute('aria-pressed','true');
 await page.click('[data-score=r3]');
 await expect(page.locator('#link-life')).toHaveAttribute('href',/score=r3/);
 await page.click('[data-score=r4]');
 const grip=await sample(109.53,'20');
 expect(grip===await sample(109.7,'20')).toBeFalsy();
 const shut=await sample(117.6,'22');
 expect(shut===await sample(118.5,'22')).toBeFalsy();
 const contact=await sample(132.5,'24');
 expect(contact===await sample(132.1,'24')).toBeFalsy();
 const keyDown=await sample(134.61,'25');
 expect((await sample(134.73,'25'))===keyDown).toBeFalsy();
 await sample(142.83,'26');
 await sample(128,'24');
 expect((await sample(134.61,'25'))===keyDown).toBeTruthy();
 for(const file of ['bayClean','arms','rail','RoseConsole','keys','bridgeClean','turn','lift','don','between'])expect(received.has(file+'.webp')).toBeTruthy();
 expect(await read(page)).toBeNull();
 await page.route(/\/turn\.webp(?:\?.*)?$/,r=>r.abort());
 entry.searchParams.set('shot','25');
 await page.goto(entry.href);
 await expect(canvas).toHaveAttribute('data-shot','25',{timeout:30000});
 await expect(page.locator('#note')).toContainText('turn');
 await page.click('#play');
 await expect.poll(async()=>Number(await canvas.getAttribute('data-time'))).toBeGreaterThan(133.2);
 expect(await read(page)).toBeNull();
});

test('painted review follows the ore, factory, sea and street cues and keeps the map handle',async({page})=>{
 await page.goto(new URL('campaign-pv-studio.html?plates=1&lang=en&shot=05',base).href);
 await expect(page.locator('canvas')).toHaveAttribute('data-shot','05',{timeout:30000});
 for(const [time,id] of [[24,'05'],[26.16,'06'],[32.79,'07'],[38.04,'08'],[43,'09'],[22,'05']] as const){
  await page.locator('#scrub').evaluate((s:HTMLInputElement,v)=>{
   s.value=String(v);s.dispatchEvent(new Event('input',{bubbles:true}));
  },time);
  await page.waitForFunction(([time,id])=>{
   const d=document.querySelector('canvas')!.dataset;
   return d.shot===id&&Math.abs(Number(d.time)-Number(time))<.006;
  },[time,id]);
 }
});

test('P10 flyby, runway, carrier and cockpit survive non-linear review with the new Foley',async({page})=>{
 test.setTimeout(120000);
 const received=new Set<string>(),errors:string[]=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('response',r=>{
  if(!/\/pv-review\/p(?:[56]\/.*\.webp|10\/.*\.mp3)$/.test(r.url()))return;
  if(r.ok())received.add(new URL(r.url()).pathname.split('/').pop()!);
  else errors.push(r.url());
 });
 await page.goto(new URL('campaign-pv-studio.html?plates=1&lang=en&shot=03',base).href);
 const canvas=page.locator('canvas');
 await expect(canvas).toHaveAttribute('data-shot','03',{timeout:45000});
 for(const [t,asset] of [[12,'dawn'],[15,'dawn'],[88,'dawn'],[49,'terrain'],[93,'afterglow'],[114,'apron'],[131,'offer'],[121,'voyager'],[148,'dock'],[158,'span'],[167,'throttle'],[12,'dawn']] as const){
  await page.locator('#scrub').evaluate((el:HTMLInputElement,v)=>{
   el.value=String(v);el.dispatchEvent(new Event('input',{bubbles:true}));
  },t);
  await expect.poll(async()=>Number(await canvas.getAttribute('data-time')),{timeout:20000}).toBeCloseTo(t,2);
  await expect.poll(()=>received.has(asset+'.webp'),{timeout:15000}).toBe(true);
  if([12,15,88].includes(t))await expect(canvas).toHaveAttribute('data-airframe','transport-shell');
  expect(received.has('passenger.webp')).toBe(false);
 }
 await page.locator('#play').click();
 await page.click('[data-listen=scene]');
 await expect(page.locator('[data-bus=music]')).toHaveValue('0');
 for(const id of ['voice','air','fx'])await expect(page.locator('[data-bus='+id+']')).toHaveValue('1');
 await page.click('[data-listen=foley]');
 await expect(page.locator('[data-bus=voice]')).toHaveValue('0');
 await expect(page.locator('#mp3')).toHaveAttribute('href',/archive=p10&listen=foley/);
 await expect.poll(()=>received.has('air-01.mp3')&&received.has('fx-01.mp3'),{timeout:15000}).toBe(true);
 expect(errors).toEqual([]);
 expect(await read(page)).toBeNull();
});

test('P8 starts at the colours with isolated progress and one live departure',async({page},info)=>{
 test.setTimeout(165000);
 await page.addInitScript(k=>localStorage.setItem(k,'preserve'),key);
 await page.goto(story+'&cut=handoff&plates=1&lang=en');
 await page.locator('#title-campaign').click();
 await expect(page.locator('#life-story canvas')).toHaveAttribute('data-shot','26',{timeout:45000});
 const game=page.locator('#game');
 if(info.project.name==='mobile'){
  await page.locator('#life-story button').tap();
 }else{
  await expect(page.locator('#life-story canvas')).toHaveAttribute('data-shot','27',{timeout:30000});
  await expect(page.locator('#life-story canvas')).toHaveAttribute('data-shot','28',{timeout:30000});
  // Retire the previous build after the film starts, as Pages does
  // during a publish. No matching late request should be necessary.
  await page.route(/\/assets\/lifeline-field-[^/]+\.js/,route=>route.fulfill({status:404}));
  await expect(page.locator('#runtime-departure[data-source=pv] canvas')).toBeVisible({timeout:32000});
  const bay=page.locator('#hangar');
  await expect(bay).toHaveAttribute('data-departure','mech',{timeout:32000});
  await expect(bay).toHaveAttribute('data-dock-frame','vanguard');
  await expect(bay.locator('canvas.dep-board[data-ready]')).toHaveCount(1);
  await expect(game).toHaveAttribute('data-sortie-source','flight-deck',{timeout:45000});
  await expect(game).toHaveAttribute('data-sortie-audio','carried');
 }
 await expect(game).toHaveAttribute('data-phase','arrival',{timeout:65000});
 await expect(page.locator('#runtime-departure')).toHaveCount(0);
 if(info.project.name==='mobile')expect(await game.getAttribute('data-sortie-source')).toBeNull();
 else{
  await expect(game).not.toHaveAttribute('data-sortie-shot',/.+/);
  await expect(game).toHaveAttribute('data-sortie-phase','playing',{timeout:20000});
 }
 expect(await page.evaluate(k=>localStorage.getItem(k),key)).toBe('preserve');
 expect(await page.evaluate(k=>JSON.parse(sessionStorage.getItem(k+'.handoff')!).step,key)).toBe('field');
});

test('R14 plays the fourth act against P7 and seeks into the confirmed ending',async({page})=>{
 test.setTimeout(80000);
 await page.addInitScript(()=>{
  const start=AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start=function(...args){
   if(this.buffer&&Math.abs(this.buffer.duration-17.95)<.07){
    const root=document.documentElement;
    root.dataset.horizonStarts=String(Number(root.dataset.horizonStarts||0)+1);
    root.dataset.horizonOffset=String(args[1]||0);
   }
   start.apply(this,args);
  };
 });
 const root=page.locator('html'),canvas=page.locator('canvas');
 await page.goto(new URL('campaign-pv-studio.html?plates=1&lang=en&ash=r14',base).href);
 await expect(canvas).toHaveAttribute('data-shot','12',{timeout:35000});
 await expect(page.locator('#scrub')).toHaveValue('67.2');
 await expect(page.locator('[data-bus=voice] + span')).toHaveText('前四幕');
 await page.locator('#poster').click();
 await expect(root).toHaveAttribute('data-horizon-starts','1',{timeout:30000});
 expect(Number(await root.getAttribute('data-horizon-offset'))).toBeLessThan(.24);
 await page.locator('#play').click();
 await page.locator('#scrub').evaluate((s:HTMLInputElement)=>{
  s.value='88.2';s.dispatchEvent(new Event('input'));s.dispatchEvent(new Event('change'));
 });
 await expect(canvas).toHaveAttribute('data-shot','16');
 await page.locator('#play').click();
 await expect(root).toHaveAttribute('data-horizon-starts','2');
 expect(Number(await root.getAttribute('data-horizon-offset'))).toBeCloseTo(12.96,2);
 await expect(canvas).toHaveAttribute('data-shot','18',{timeout:20000});
 await expect(root).toHaveAttribute('data-horizon-starts','2');
 await expect(page.locator('#link-life')).not.toHaveAttribute('href',/ash=r14/);
 expect(await read(page)).toBeNull();
});

test('R16 carries the approved fourth act into the dated title and seeks to the final admission',async({page})=>{
 test.setTimeout(80000);
 await page.addInitScript(duration=>{
  const start=AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start=function(...args){
   if(this.buffer&&Math.abs(this.buffer.duration-duration)<.035){
    const root=document.documentElement;
    root.dataset.airwayStarts=String(Number(root.dataset.airwayStarts||0)+1);
    root.dataset.airwayOffset=String(args[1]||0);
   }
   start.apply(this,args);
  };
 },23.28);
 const root=page.locator('html'),canvas=page.locator('canvas');
 await page.goto(new URL('campaign-pv-studio.html?plates=1&lang=en&ash=r16',base).href);
 await expect(canvas).toHaveAttribute('data-shot','16',{timeout:35000});
 await expect(page.locator('#scrub')).toHaveValue('87.6');
 await expect(page.locator('[data-bus=voice] + span')).toHaveText('前五幕');
 await page.locator('#poster').click();
 await expect(root).toHaveAttribute('data-airway-starts','1',{timeout:30000});
 expect(Number(await root.getAttribute('data-airway-offset'))).toBeLessThan(.20);
 await page.locator('#play').click();
 await page.locator('#scrub').evaluate((s:HTMLInputElement)=>{
  s.value='114.48';s.dispatchEvent(new Event('input'));s.dispatchEvent(new Event('change'));
 });
 await expect(canvas).toHaveAttribute('data-shot','21');
 await page.locator('#play').click();
 await expect(root).toHaveAttribute('data-airway-starts','2');
 expect(Number(await root.getAttribute('data-airway-offset'))).toBeCloseTo(19.34,2);
 await expect(canvas).toHaveAttribute('data-shot','23',{timeout:20000});
 await expect(root).toHaveAttribute('data-airway-starts','2');
 await expect(page.locator('#link-life')).not.toHaveAttribute('href',/ash=r16/);
 expect(await read(page)).toBeNull();
});

test('B3 starts at the opening, shares P10 and Ash, and leaves the radio act unscored',async({page})=>{
 test.setTimeout(135000);
 const music:string[]=[];
 page.on('request',r=>{if(r.url().includes('/music-0'))music.push(new URL(r.url()).pathname)});
 await page.goto(new URL('campaign-pv-studio.html?plates=1&lang=en&ash=r16&score=b3',base).href);
 const canvas=page.locator('canvas');
 await expect(canvas).toHaveAttribute('data-shot','01',{timeout:45000});
 await expect(page.locator('[data-score=b3]')).toHaveAttribute('aria-pressed','true');
 await expect(page.locator('#link-life')).toHaveAttribute('href',/score=r4/);
 for(const id of ['compare','plate-switch'])await expect(page.locator('#'+id)).not.toHaveAttribute('href',/score=b3/);
 await page.click('#poster');
 await expect.poll(()=>music.some(path=>path.endsWith('/b3/music-01.mp3'))).toBeTruthy();
 await page.click('[data-id="23"]');
 await expect(canvas).toHaveAttribute('data-shot','23',{timeout:30000});
 await expect.poll(()=>music.some(path=>path.endsWith('/b3/music-06.mp3'))).toBeTruthy();
 await page.click('[data-listen=scene]');
 await expect(page.locator('[data-bus=music]')).toHaveValue('0');
 await page.click('[data-listen=all]');
 await page.click('[data-id="27"]');
 await expect(canvas).toHaveAttribute('data-shot','27',{timeout:30000});
 await page.waitForFunction(()=>Number(document.querySelector('canvas')?.dataset.time)>153.2);
 expect(music.every(path=>/\/b3\/music-0[1-6]\.mp3$/.test(path))).toBeTruthy();
 await page.click('[data-score=r4]');
 await expect.poll(()=>music.some(path=>path.endsWith('/r3/music-07.mp3'))).toBeTruthy();
 await expect(page.locator('#b3-credit')).toBeHidden();
 expect(await read(page)).toBeNull();
});
test('R23 lets a viewer compare the helmet edit with the same radio and score',async({page})=>{
 test.setTimeout(125000);
 const files=new Set<string>();
 page.on('response',r=>{if(r.ok())files.add(new URL(r.url()).pathname.split('/').pop()!)});
 const url=new URL('campaign-pv-studio.html?plates=1&lang=en&ash=r23&score=b3&shot=26',base);
 const frames=[];
 for(const version of ['p12','p11']){
  files.clear();
  url.searchParams.set('acting',version);
  await page.goto(url.href);
  const canvas=page.locator('canvas');
  await expect(canvas).toHaveAttribute('data-shot','26',{timeout:30000});
  await expect(page.locator('header small')).toContainText(version.toUpperCase());
  frames.push(await canvas.evaluate(el=>(el as HTMLCanvasElement).toDataURL('image/jpeg',.12)));
  await page.click('#play');
  await expect.poll(()=>files.has('ash-06-r21.mp3')).toBe(true);
  await page.click('[data-id="28"]');
  await expect(canvas).toHaveAttribute('data-shot','28',{timeout:30000});
  await page.click('[data-listen=voice]');
  for(const bus of ['voice','radio'])await expect(page.locator('[data-bus='+bus+']')).toHaveValue('1');
  await expect(page.locator('[data-bus=music]')).toHaveValue('0');
  for(const file of ['ash-07-r23','rose-07-r22','young-07-r22'])await expect.poll(()=>files.has(file+'.mp3')).toBe(true);
  expect(files.has('music-07.mp3')).toBe(false);
  expect(await read(page)).toBeNull();
 }
 expect(frames[0]!==frames[1]).toBe(true);
});

for(const edition of ['p13','p14','p15','p16'])test(edition.toUpperCase()+' returns to the window, keeps the caption and radio choices, and leaves the save alone',async({page})=>{
 test.setTimeout(140000);
 const shift=(edition==='p15'||edition==='p16')?10.25:edition==='p14'?7:0;
 const errors:string[]=[],assets=new Set<string>();
 page.on('pageerror',e=>errors.push(e.message));
 page.on('response',r=>{if(r.status()>=400)errors.push(r.url());if(r.ok())assets.add(new URL(r.url()).pathname.split('/').pop()!)});
 await page.goto(new URL('campaign-pv-studio.html?plates=1&lang=en&ash=r23&score=b3&edition='+edition+'&shot=26',base).href);
 const c=page.locator('canvas');
 await expect(c).toHaveAttribute('data-shot','26',{timeout:40000});
 await expect(page.locator('header small')).toContainText(edition.toUpperCase());
 await expect(page.locator('#link-life')).toHaveAttribute('href',new RegExp('edition='+edition));
 await expect(page.locator('#cast-switch')).not.toHaveAttribute('href',new RegExp('edition='+edition));
 await expect(page.locator('#mp3')).toHaveAttribute('href',new RegExp('pv-review/'+edition+'/'));
 const frame=async(t:number)=>{
  const offset=(edition==='p15'||edition==='p16')&&t<119?8.5:shift;
  await page.locator('#scrub').evaluate((el,t)=>{
   (el as HTMLInputElement).value=String(t);el.dispatchEvent(new Event('input',{bubbles:true}));
  },t+offset);
  await page.waitForFunction(t=>Math.abs(Number(document.querySelector('canvas')?.dataset.time)-t)<.006,t+offset);
  return c.evaluate(el=>(el as HTMLCanvasElement).toDataURL('image/jpeg',.12));
 };
 const memory=await frame(151.2);
 expect(memory!==await frame(148.02)).toBe(true);
 await page.locator('#sub').selectOption({index:0});
 expect(memory!==await frame(151.2)).toBe(true);
 await page.locator('#sub').selectOption({index:2});
 expect(memory===await frame(151.2)).toBe(true);
 await page.click('#play');
 await page.waitForFunction(t=>Number(document.querySelector('canvas')?.dataset.time)>t,(edition==='p15'||edition==='p16')?165.6:153.6+shift);
 for(const file of ['air-01.mp3','music-06.mp3','ash-07-r23.mp3','rose-07-r22.mp3','young-07-r22.mp3'])expect(assets.has(file),file).toBe(true);
 expect(assets.has('music-07.mp3')).toBe(false);
 await page.click('#play');
 await page.click('[data-listen=scene]');
 await expect(page.locator('[data-bus=music]')).toHaveValue('0');
 await page.click('[data-listen=all]');
 await page.click('#mute');await expect(page.locator('#mute')).toHaveAttribute('aria-pressed','true');
 await frame(115.87);await expect(c).toHaveAttribute('data-shot','22');
 await frame(115.38);await expect(c).toHaveAttribute('data-shot','21');
 expect(memory===await frame(151.2)).toBe(true);
 expect(await read(page)).toBeNull();expect(errors).toEqual([]);
});

test('P16 keeps the subtitle backing steady through short pauses and clears it during silence',async({page})=>{
 await page.goto(new URL('campaign-pv-studio.html?plates=1&lang=en&ash=r23&score=b3&edition=p16&view=film&shot=03',base).href);
 await expect(page.locator('canvas')).toHaveAttribute('data-shot','03',{timeout:45000});
 // Sample clear water / sky below the letters. Compare identical picture times
 // with captions disabled, including a seek back into a one-frame gap.
 for(const times of [[11.24,11.30,11.39],[50.14,50.19,50.26],[62.52,62.56,62.61,64.81,62.56],[16.7]]){
  const shade=[];
  for(const t of times){
   await page.locator('#scrub').evaluate((e:HTMLInputElement,t)=>{
    e.value=String(t);e.dispatchEvent(new Event('input'));e.dispatchEvent(new Event('change'));
   },t);
   await page.waitForFunction(t=>Number(document.querySelector('canvas')?.dataset.time)===t,t);
   shade.push(await page.evaluate(()=>{
    const c=document.querySelector('canvas')!,s=document.querySelector<HTMLSelectElement>('#sub')!;
    function read(index:number){
     s.selectedIndex=index;s.dispatchEvent(new Event('change'));
     const a=c.getContext('2d')!.getImageData(0,Math.floor(c.height*.93),c.width,Math.floor(c.height*.06)).data;
     let total=0;for(let i=1;i<a.length;i+=4)total+=a[i];
     return 4*total/a.length;
    }
    return read(1)-read(2);
   }));
  }
  if(times.length===1)expect(Math.abs(shade[0])).toBeLessThan(2);
  else{
   expect(Math.min(...shade)).toBeGreaterThan(20);
   expect(Math.max(...shade)-Math.min(...shade)).toBeLessThan(5);
  }
 }
});

test('P16 never presents a white airport plate on the board or the ruined concourse',async({page})=>{
 await page.goto(new URL('campaign-pv-studio.html?plates=1&lang=en&ash=r23&score=b3&edition=p16&view=film&shot=14',base).href);
 const screen=page.locator('canvas');
 await expect(screen).toHaveAttribute('data-shot','14',{timeout:45000});
 for(const [id,t] of [['CG08',76.8],['CG12',125.1]] as const){
  await page.locator('#scrub').evaluate((e:HTMLInputElement,t)=>{
   e.value=String(t);e.dispatchEvent(new Event('input'));e.dispatchEvent(new Event('change'));
  },t);
  await page.waitForFunction(t=>Number(document.querySelector('canvas')?.dataset.time)===t,t);
  // Force just the airport image upload to return white. Repaint at the
  // same timestamp and compare the displayed frame with a clean draw.
  const result=await screen.evaluate((c:HTMLCanvasElement,id)=>{
   const proto=CanvasRenderingContext2D.prototype,original=proto.drawImage;
   const pixels=()=>c.getContext('2d')!.getImageData(0,0,c.width,c.height).data;
   const before=pixels();
   let injected=0,failures=1;
   proto.drawImage=function(this:CanvasRenderingContext2D,...args:Parameters<typeof original>){
    const img=args[0];
    if(injected<failures&&img instanceof HTMLImageElement&&img.src.endsWith('/'+id+'.webp')){
     injected++;this.save();this.resetTransform();this.fillStyle='#fff';
     this.fillRect(0,0,this.canvas.width,this.canvas.height);this.restore();return;
    }
    Reflect.apply(original,this,args);
   } as typeof original;
   try{
    const slider=document.querySelector<HTMLInputElement>('#scrub')!;
    const redraw=()=>slider.dispatchEvent(new Event('input'));
    redraw();
    // Chrome can round a composited channel by one on a redraw. The
    // following hold, in contrast, must not change even a single byte.
    const after=pixels();
    const retried=injected===1&&after.every((v,i)=>Math.abs(v-before[i])<=1);
    // Both attempts fail on a different frame. Hold, then recover.
    failures=3;slider.valueAsNumber+=.14;redraw();
    const held=pixels().every((v,i)=>v===after[i]);
    redraw();
    return {injected,retried,held,resumed:pixels().some((v,i)=>Math.abs(v-after[i])>4)};
   }finally{proto.drawImage=original}
  },id);
  expect(result,id).toEqual({injected:3,retried:true,held:true,resumed:true});
 }
});

test('P16 locks the terminal around the third flap and leaves fullscreen controls quiet',async({page})=>{
 await page.addInitScript(()=>Object.defineProperty(Element.prototype,'requestFullscreen',{value:undefined}));
 await page.goto(new URL('campaign-pv-studio.html?plates=1&lang=en&ash=r23&score=b3&edition=p16&view=film&shot=14',base).href);
 await expect(page.locator('canvas')).toHaveAttribute('data-shot','14',{timeout:45000});
 await page.locator('#full').click();
 const result=await page.evaluate(()=>{
  const c=document.querySelector('canvas')!,g=c.getContext('2d')!,slider=document.querySelector<HTMLInputElement>('#scrub')!;
  const sample=(t:number)=>{
   slider.value=String(t);slider.dispatchEvent(new Event('input'));slider.dispatchEvent(new Event('change'));
   return g.getImageData(0,0,c.width,c.height).data;
  };
  const before=sample(76.72),after=sample(77.18);
  // The first two rows and the left post should stay still while B04 changes.
  function delta(left:number,top:number,w:number,h:number){
   let sum=0,count=0;
   for(let y=top;y<top+h;y++)for(let x=left;x<left+w;x++){
    const i=4*(Math.floor(y*c.height/540)*c.width+Math.floor(x*c.width/960));
    sum+=Math.abs(before[i]-after[i]);count++;
   }
   return sum/count;
  }
  return {fixed:delta(0,35,360,112),flap:delta(211,185,118,52)};
 });
 expect(result.fixed).toBeLessThan(.3);
 expect(result.flap).toBeGreaterThan(3);
 await page.locator('canvas').click();
 const tc=page.locator('#tc'),frozen=await tc.textContent();
 await page.waitForFunction(()=>Number(document.querySelector('canvas')?.dataset.time)>78.4);
 expect(await tc.textContent()).toBe(frozen);
 await page.locator('canvas').click();
 await page.locator('#leave').click();
 await expect(page.locator('#screen')).not.toHaveClass(/expanded/);
 expect(await tc.textContent()).not.toBe(frozen);
});
