// Run after npm run build. Set CHROME_CHANNEL=chrome for installed Chrome.
// With a Pages base URL this also checks the published workspace and prior cuts.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {preview} from 'vite';
import {mkdir} from 'node:fs/promises';

const server=process.argv[2]?null:await preview({preview:{host:'127.0.0.1',port:5373}});
const base=process.argv[2]||server.resolvedUrls.local[0];
const breeze=process.env.REVISION==='U';
const take=breeze||process.env.REVISION==='T';
const studio=take||process.env.REVISION==='S';
const revision=!!process.env.REVISION;
const route=breeze?'op-v2u.html':take?'op-v2t.html':studio?'op-v2s.html':revision?'op-v2r.html':'op-v2.html';
const castId=breeze?'v2-breeze-u4':take?'v2-cels':studio?'v2-stage':revision?'v2-director':'v2-motion';
const out='output/playwright/';
await mkdir(out,{recursive:true});
const browser=await chromium.launch({channel:process.env.CHROME_CHANNEL||undefined,args:['--enable-unsafe-swiftshader']});
const errors=[];
const sequence='fortress gate tunnel pilot throttle launch formation descent approach airlift ground ascent missiles callback title'.split(' ');
async function checkInk(page){
 // Sample decoded canvases in the actual player, including a return seek.
 const result=await page.evaluate(async breeze=>{
  const slider=document.querySelector('#seek');
  async function seek(t){
   slider.value=t;slider.dispatchEvent(new Event('input'));
   if(!breeze)return;
   const expected=String(Math.floor((Number(slider.value)-36.43721)*30+1e-7)%360);
   const until=performance.now()+4000;
   while(actors.some(a=>a.dataset.hairCel!==expected)){
    if(performance.now()>until)throw Error('Missing exposure '+expected+' / '+actors.map(a=>a.dataset.hairCel));
    await new Promise(resolve=>requestAnimationFrame(resolve))
   }
  }
  const actors=['pilot','operator'].map(name=>document.querySelector('#title-'+name));
  function samples(){
   return actors.map(a=>{
    const c=a.getContext('2d');
    if(!c||getComputedStyle(a).filter!=='none'||getComputedStyle(a).maskImage!=='none')throw Error('Unexpected cast compositor');
    return new Uint32Array(c.getImageData(0,0,a.width,a.height).data.buffer);
   });
  }
  await seek(38.37);
  // Warm repeated readback before comparing. Chrome can switch from GPU to
  // CPU and round half-transparent RGB differently after the first read.
  samples();samples();
  if(breeze){await seek(38.6);samples();await seek(38.37)}
  const placement=()=>actors.map(a=>[a.style.translate,a.style.rotate,a.style.scale].join('|'));
  const rest=placement();
  const before=samples(),changed=[0,0],outside=[0,0];
  const areas=[
   [[154,55,250,103],[133,103,222,145],[131,145,225,183],[435,116,504,165]],
   [[546,99,645,249],[511,319,630,413],[125,175,275,356],[369,158,532,228]]
  ];
  if(breeze){
   if(actors[0].dataset.rig!=='ash-2'||actors[1].dataset.rig!=='rose-4')throw Error('Old portrait rig');
   // Registered coordinates, excluding the pilot's added headroom. Only
   // allow the animated locks, blink, eye shadows and shoulder sweep.
   areas[0]=[[145,-50,660,198],[145,195,338,334],[501,195,642,330],[366,193,527,276]];
   areas[1]=[[0,68,353,960],[350,70,389,200],[350,300,432,472],[595,340,660,441],[371,32,653,210],[433,199,671,284],[437,280,526,330],[630,81,819,447]];
  }
  for(const time of [38.7,38.94,39.17,39.31,39.81]){
   await seek(time);
   samples().forEach((data,k)=>{
    const w=actors[k].width;
    for(let n=0;n<data.length;n++){
     if(data[n]===before[k][n])continue;
     const s=breeze?1:760/960;
     const x=n%w*s,y=(Math.floor(n/w)-(breeze&&k===0?55:10))*s;
     if(breeze){
      const protectedAreas=k===0?[[345,403,233,118],[376,298,23,17],[488,290,14,15]]:[[359,212,58,61],[467,338,62,28],[453,430,62,39],[505,285,74,42]];
      if(protectedAreas.some(([l,t,w,h])=>x>=l&&x<l+w&&y>=t&&y<t+h))throw Error('Protected ink changed '+[k,x,y])
     }
     if(!areas[k].some(([l,t,r,b])=>x>=l-1&&y>=t-1&&x<=r+1&&y<=b+1)){outside[k]++}
     changed[k]++;
    }
   });
  }
  const moved=placement();await seek(38.37);
  if(breeze&&(!moved.every((s,i)=>s!==rest[i])||!placement().every((s,i)=>s===rest[i])))throw Error('Idle pose failed');
  return {outside,changed,repeat:samples().every((a,i)=>a.every((v,j)=>v===before[i][j]))};
 },breeze);
 assert.deepEqual(result.outside,[0,0]);
 assert.ok(result.repeat&&result.changed.every(n=>n>100),JSON.stringify(result));
 console.log('Registered portrait changes and identical return pose OK',result);
}
async function run(mobile){
 const tag=mobile?'phone':'desktop';
 const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1440,height:900},isMobile:mobile,hasTouch:mobile});
 if(revision&&process.env.NATIVE_TAKE)await page.addInitScript(()=>{
  if(location.pathname.match(/op-v2[rstu]\.html$/))Object.defineProperty(window,'AudioContext',{value:undefined});
 });
 page.on('pageerror',err=>errors.push(err.message));
 page.on('response',r=>{if(!r.ok()&&r.status()>=400)errors.push(r.url())});
 const art=[];
 page.on('request',r=>{if(/\/op\/.*(pilot|operator|direction\/).*\.(webp|png)/.test(r.url()))art.push(new URL(r.url()).pathname.replace(/^.*\/op\//,'/op/'))});
 await page.goto(base+'workspace.html');
 assert.equal(await page.locator('article[data-id="opening-v2"] .primary').getAttribute('href'),'./op-v2.html');
 if(revision)assert.equal(await page.locator('article[data-id="opening-v2r"] .primary').getAttribute('href'),'./op-v2r.html');
 if(breeze)assert.equal(await page.locator('article[data-id="opening-v2u"] .primary').getAttribute('href'),'./op-v2u.html');
 if(take)assert.equal(await page.locator('article[data-id="opening-v2t"] .primary').getAttribute('href'),'./op-v2t.html');
 if(studio)assert.equal(await page.locator('article[data-id="opening-v2s"] .primary').getAttribute('href'),'./op-v2s.html');
 await page.goto(base+route);
 const stage=page.locator('#stage');
 async function checkFrame(){
  const rect=await stage.boundingBox(),{width,height}=page.viewportSize();
  const long=Math.max(width,height),short=Math.min(width,height);
  assert.ok(Math.abs(Math.max(rect.width,rect.height)-Math.min(long,short*16/9))<2,JSON.stringify(rect));
  assert.ok(Math.abs(rect.x*2+rect.width-width)<2&&Math.abs(rect.y*2+rect.height-height)<2,JSON.stringify(rect));
 }
 await page.waitForSelector('#watch:enabled',{timeout:60000});
 await checkFrame();
 assert.equal(await stage.getAttribute('data-audio-source'),'bundled');
 if(revision&&process.env.NATIVE_TAKE)assert.equal(await stage.getAttribute('data-audio-clock'),'media');
 assert.equal(await stage.getAttribute('data-cast-review'),castId);
 if(breeze)assert.equal(await page.locator('#airlift').getAttribute('data-ground-model'),'vf01-r43');
 assert.equal(await page.locator('#airlift').getAttribute('data-vanguard-livery'),'a2-key');
 assert.equal(await page.locator('#airlift').getAttribute('data-escort-serials'),'02,03');
 assert.equal(new Set(art.filter(p=>p.includes('/cast-v2/'))).size,revision?2:3);
 assert.equal(new Set(art.filter(p=>p.includes('/direction/'))).size,studio?9:revision?10:0);
 if(take){
  for(const id of ['pilot','operator'])assert.ok(art.some(p=>p.endsWith('/cast-v2/'+id+'-ink.png')));
 }
 if(studio){
  assert.ok(art.some(p=>p.endsWith('/direction/wingbeat.webp')));
  assert.ok(!art.some(p=>/\/(coil|swing)\.webp$/.test(p)));
 }
 assert.ok(!art.some(p=>!p.includes('/cast-v2/')&&!p.includes('/direction/')),art.join(' '));
 await page.evaluate(()=>{
  window.seen=[];
  new MutationObserver(()=>window.seen.push(document.querySelector('#stage').dataset.shot))
   .observe(document.querySelector('#stage'),{attributes:true,attributeFilter:['data-shot']});
 });
 await page.locator('#watch').click();
 await page.waitForSelector('#stage[data-audio-playback="audible"]',{timeout:8000});
 if(mobile){
  await stage.tap();await page.locator('#play').tap();
  await page.waitForSelector('#app[data-state="paused"]');
  await page.screenshot({path:out+tag+'-pause.png'});
  await page.locator('#seek').evaluate(s=>{s.value=10.01;s.dispatchEvent(new Event('input'))});
  assert.equal(await stage.getAttribute('data-shot'),'pilot');
  if(revision){
   for(const [button,shot] of [['#strike-cue','airlift'],['#sortie-cue','tunnel']]){
    await page.locator(button).tap();
    await page.waitForSelector('#stage[data-shot="'+shot+'"]');
    await stage.tap();await page.locator('#play').tap();
    await page.waitForSelector('#app[data-state="paused"]');
   }
  }
  if(take)await checkInk(page);
  await page.locator('#finale').tap();
 }else{
  await page.waitForFunction(()=>+document.querySelector('#stage').dataset.time>39.80,null,{timeout:53000});
  const seen=await page.evaluate(()=>['fortress',...window.seen]);
  console.log('Observed playback',seen);
  assert.deepEqual(seen,sequence);
 }
 await page.locator('#title-replay').waitFor({state:'visible',timeout:15000});
 await page.waitForTimeout(650);
 await page.screenshot({path:out+tag+'-title.png'});
 if(mobile){
  await page.setViewportSize({width:844,height:390});
  await page.waitForTimeout(450);await checkFrame();
  await page.screenshot({path:out+tag+'-wide.png'});
 }else if(process.env.FULL_TAKE){
  await page.waitForFunction(()=>document.querySelector('#status').textContent.includes('Song complete'),null,{timeout:83000});
  await page.locator('#app>footer').waitFor({state:'hidden',timeout:2000});
  console.log('Take 1 ended, idle Title OK');
 }
 await page.locator('#title-options').click();
 await page.locator('#title-music').click();
 assert.equal(await page.locator('#title-music').getAttribute('aria-pressed'),'false');
 await page.locator('#title-options-panel [data-close-title-panel]').first().click();
 await page.locator('#title-replay').click();
 await page.waitForSelector('#stage[data-shot="fortress"]');
 console.log(tag,'Title, sound and replay OK');
 if(!mobile)for(const [query,cast] of [['','legacy'],['?cast=new','new-static']]){
  await page.goto(base+'sortie.html'+query);
  await page.waitForSelector('#play:enabled',{state:'attached',timeout:50000});
  assert.equal(await stage.getAttribute('data-cast-review'),cast);
  await page.locator('#seek').evaluate(s=>{s.value=39.82;s.dispatchEvent(new Event('input'))});
  assert.ok(await page.locator('#title-start').isVisible());
  console.log(cast,'unchanged entry OK');
 }
 if(revision&&!mobile){
  await page.goto(base+'op-v2.html');
  await page.waitForSelector('#watch:enabled',{timeout:50000});
  assert.equal(await stage.getAttribute('data-cast-review'),'v2-motion');
  if(studio){
   await page.goto(base+'op-v2r.html');
   await page.waitForSelector('#watch:enabled',{timeout:50000});
   assert.equal(await stage.getAttribute('data-cast-review'),'v2-director');
  }
  if(take){
   await page.goto(base+'op-v2s.html');
   await page.waitForSelector('#watch:enabled',{timeout:50000});
   assert.equal(await stage.getAttribute('data-cast-review'),'v2-stage');
  }
  if(breeze){
   await page.goto(base+route+'?cut=u3');
   await page.waitForSelector('#watch:enabled',{timeout:50000});
   assert.equal(await stage.getAttribute('data-cast-review'),'v2-breeze-u3');
   assert.equal(await page.locator('#airlift').getAttribute('data-ground-model'),'astra-07');
   await page.goto(base+'op-v2t.html');
   await page.waitForSelector('#watch:enabled',{timeout:50000});
   assert.equal(await stage.getAttribute('data-cast-review'),'v2-cels');
  }
  await page.goto(base+route+'?preview=title');
  await page.locator('#title-start').waitFor({state:'visible',timeout:50000});
  assert.equal(await stage.getAttribute('data-cast-review'),castId);
  assert.ok(!await page.locator('#slate').isVisible());
  console.log('Original V2 and standalone Title OK');
 }
 await page.close();
}
try{
 await run(true);await run(false);assert.deepEqual(errors,[]);
}finally{
 await browser.close();if(server)server.httpServer.close();
}
