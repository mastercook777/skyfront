import {chromium} from '@playwright/test';
import {spawn,execSync} from 'node:child_process';
import {mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
const server=spawn('npm',['run','preview','--','--host','127.0.0.1','--port','4173'],{stdio:'ignore'});let browser;
try{
 for(let i=0;i<60;i++){try{if((await fetch('http://127.0.0.1:4173/')).ok)break;}catch{}await new Promise(r=>setTimeout(r,250));}
 const executablePath=execSync('command -v google-chrome || command -v chromium || command -v chromium-browser').toString().trim();
 browser=await chromium.launch({executablePath,headless:true,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 mkdirSync('visual-review',{recursive:true});
 // Stub platform APIs to validate actual user-gesture wiring independently
 // of headless Chromium's fullscreen implementation.
 const launch=await browser.newPage({viewport:{width:844,height:390},hasTouch:true,isMobile:true});
 await launch.addInitScript(()=>{window.immersiveCalls=[];let full=false;Object.defineProperty(document,'fullscreenEnabled',{value:true});Object.defineProperty(document,'fullscreenElement',{get:()=>full?document.documentElement:null});Object.defineProperty(Element.prototype,'requestFullscreen',{configurable:true,value:async()=>{window.immersiveCalls.push('fullscreen');full=true;document.dispatchEvent(new Event('fullscreenchange'));}});Object.defineProperty(screen.orientation,'lock',{value:async mode=>{window.immersiveCalls.push(mode);}});});
 await launch.goto('http://127.0.0.1:4173/game.html');await launch.locator('#startBattle').tap();if(await launch.locator('#deckLaunch').isVisible())await launch.locator('#deckLaunch').tap();
 await launch.waitForFunction(()=>window.immersiveCalls?.length>=2,undefined,{timeout:10000}).catch(async e=>{throw Error('Immersive gesture trace: '+JSON.stringify(await launch.evaluate(()=>({calls:window.immersiveCalls,layout:document.querySelector('#game')?.dataset.layout,session:document.querySelector('#game')?.dataset.session,status:document.querySelector('#fullscreenStatus')?.textContent})))+' '+e.message);});
 assert.deepEqual(await launch.evaluate(()=>window.immersiveCalls),['fullscreen','landscape']);
 assert.equal(await launch.locator('#game').getAttribute('data-session'),'match');await launch.locator('#playerHealth').waitFor({state:'visible'});assert.equal(await launch.locator('#playerHealth [role=meter]').getAttribute('aria-valuemax'),'100');
 const assets=await launch.evaluate(async()=>{const m=await (await fetch(document.querySelector('link[rel=manifest]').href)).json();const sizes=[];for(const i of m.icons){const img=new Image();img.src=new URL(i.src,document.querySelector('link[rel=manifest]').href).href;await img.decode();sizes.push(img.naturalWidth);}return {display:m.display,orientation:m.orientation,sizes};});
 assert.deepEqual(assets,{display:'standalone',orientation:'landscape',sizes:[192,512]});
 await launch.close();
 const portrait=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
 await portrait.addInitScript(()=>{Object.defineProperty(navigator,'standalone',{value:true});Object.defineProperty(document,'fullscreenEnabled',{value:false});Object.defineProperty(screen.orientation,'lock',{value:async()=>{throw Error('not supported');}});});
 await portrait.goto('http://127.0.0.1:4173/game.html');await portrait.waitForFunction(()=>document.querySelector('#app').dataset.rotation==='clockwise');
 assert.equal(await portrait.locator('#rotateGate').count(),0);
 const sizes=()=>portrait.evaluate(()=>{const a=document.querySelector('#app'),v=document.querySelector('#viewport'),r=a.getBoundingClientRect();return {rotation:a.dataset.rotation,w:v.clientWidth,h:v.clientHeight,x:r.x,y:r.y,rw:r.width,rh:r.height};});
 const before=await sizes();assert.equal(before.w,844);assert.equal(before.h,390);assert.equal(before.rw,390);assert.equal(before.rh,844);assert(Math.abs(before.x)<1&&Math.abs(before.y)<1);
 // No additional opaque status-edge overlay or artificial inset in installed mode.
 assert.equal(await portrait.locator('#systemEdge').count(),0);
 assert.equal(await portrait.locator('#game').evaluate(n=>parseFloat(getComputedStyle(n).getPropertyValue('--safe-l'))||0),0);
 assert.deepEqual(await sizes(),before);
 assert.match(await portrait.locator('#installHelp').textContent(),/Hide Toolbar/);
 // Actual multi-touch input: physical +Y is logical right, physical -X is logical down.
 const cdp=await portrait.context().newCDPSession(portrait);
 const rect=await portrait.locator('#stick').boundingBox(),sx=rect.x+rect.width/2,sy=rect.y+rect.height/2;
 const touch=(type,points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points});
 const knob=()=>portrait.locator('#knob').evaluate(n=>{const m=new DOMMatrix(getComputedStyle(n).transform);return [m.m41,m.m42];});
 // Touch lock before the movement tests so the original targets stay within range.
 const salvo=await portrait.locator('#practiceSalvo').boundingBox();
 await touch('touchStart',[{x:salvo.x+salvo.width/2,y:salvo.y+salvo.height/2,id:4}]);
 await portrait.waitForFunction(()=>Number(document.querySelector('#practiceSalvo').dataset.lockCount)>=1,undefined,{timeout:15000});
 assert(!(await portrait.locator('#practiceNotice').textContent()).includes('MISSILE SALVO'));await portrait.locator('#lockOverlay .missileLockReticle[data-locked=true]:visible').first().waitFor({state:'visible'});assert.equal(await portrait.locator('#lockOverlay .missileLockReticle[data-locked=true]:visible .lockConfirmation').first().textContent(),'LOCKED');
 await touch('touchEnd',[]);await portrait.waitForFunction(()=>document.querySelector('#practiceSalvo').dataset.lockState==='idle');
 assert((await portrait.locator('#practiceNotice').textContent()).includes('MISSILE SALVO #1'));
 await portrait.locator('#reset').tap();
 await touch('touchStart',[{x:sx,y:sy+rect.height*.28,id:1}]);await portrait.waitForFunction(()=>new DOMMatrix(getComputedStyle(document.querySelector('#knob')).transform).m41>5);
 let k=await knob();assert(k[0]>5&&Math.abs(k[1])<2,'logical right '+k);
 const map=await portrait.locator('#overview').boundingBox();
 // MAP is independent of landing legality, so this checks simultaneous input rather than pilot position.
 await touch('touchStart',[{x:sx,y:sy+rect.height*.28,id:1},{x:map.x+map.width/2,y:map.y+map.height/2,id:2}]);await portrait.waitForFunction(()=>document.querySelector('#overview').getAttribute('aria-pressed')==='true',undefined,{timeout:10000});
 k=await knob();assert(k[0]>5,'second finger must not clear first');
 await touch('touchEnd',[]);
 await portrait.waitForFunction(()=>new DOMMatrix(getComputedStyle(document.querySelector('#knob')).transform).m41===0);
 await touch('touchStart',[{x:sx-rect.width*.28,y:sy,id:1}]);await portrait.waitForFunction(()=>new DOMMatrix(getComputedStyle(document.querySelector('#knob')).transform).m42>5);
 k=await knob();assert(k[1]>5&&Math.abs(k[0])<2,'logical down '+k);
 await touch('touchEnd',[]);await portrait.waitForFunction(()=>new DOMMatrix(getComputedStyle(document.querySelector('#knob')).transform).m42===0);
 await portrait.locator('#overview').tap();await portrait.locator('#startBattle').tap();if(await portrait.locator('#deckLaunch').isVisible())await portrait.locator('#deckLaunch').tap();assert.equal(await portrait.locator('#game').getAttribute('data-session'),'match');
 await portrait.locator('#lab').tap();assert(await portrait.locator('#panel').isVisible());await portrait.locator('#lab-settings > summary').tap();const panel=await portrait.locator('#panel').boundingBox();
 // Start on the panel's padding (not a slider/select), then swipe toward logical up.
 const scrollPoint=await portrait.evaluate(r=>{
  const panel=document.querySelector('#panel');
  for(const fraction of [.25,.35,.45,.5])for(const inset of [5,8,10,12]){
   const x=r.x+r.width*fraction,y=r.y+inset,target=document.elementFromPoint(x,y);
   if(target&&panel.contains(target)&&!target.closest('input,select,textarea,button,a'))return {x,y,tag:target.tagName,scrollHeight:panel.scrollHeight,clientHeight:panel.clientHeight};
  }
  throw Error('No noninteractive scroll start');
 },panel);assert(scrollPoint.scrollHeight>scrollPoint.clientHeight,'LAB must overflow');
 await touch('touchStart',[{x:scrollPoint.x,y:scrollPoint.y,id:3}]);
 for(const dx of [12,25,42,62]){await touch('touchMove',[{x:scrollPoint.x+dx,y:scrollPoint.y,id:3}]);await portrait.waitForTimeout(45);}
 await portrait.waitForFunction(()=>document.querySelector('#panel').scrollTop>0,undefined,{timeout:4000}).catch(async e=>{throw Error('Logical scroll failed '+JSON.stringify({scrollPoint,top:await portrait.locator('#panel').evaluate(n=>n.scrollTop)})+' '+e.message);});
 await touch('touchEnd',[]);await portrait.locator('#panel').evaluate(n=>n.scrollTop=0);await portrait.locator('#close').tap();
 await portrait.screenshot({path:'visual-review/virtual-landscape.jpg',type:'jpeg',quality:78});
 await portrait.setViewportSize({width:844,height:390});await portrait.waitForFunction(()=>document.querySelector('#app').dataset.rotation==='native');const native=await sizes();assert.equal(await portrait.locator('#systemEdge').count(),0);assert.equal(native.w,844);assert.equal(native.h,390);assert.equal(await portrait.locator('#game').getAttribute('data-session'),'match');
 await portrait.setViewportSize({width:390,height:844});await portrait.waitForFunction(()=>document.querySelector('#app').dataset.rotation==='clockwise');assert.equal(await portrait.locator('#game').getAttribute('data-session'),'match');await portrait.close();
 console.log('SKYFRONT_IMMERSIVE_LAUNCH_PASSED');

 for(const [width,height,inset] of [[844,390,0],[844,320,47],[667,280,0],[740,320,40],[932,430,59]]){
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,hasTouch:true,isMobile:true});const errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>localStorage.setItem('skyfront.autoImmersive','false'));
  await page.goto('http://127.0.0.1:4173/game.html');await page.locator('#startBattle').tap();if(await page.locator('#deckLaunch').isVisible())await page.locator('#deckLaunch').tap();
  assert.equal(await page.locator('#game').getAttribute('data-layout'),'touch');
  await page.locator('#playerHealth').waitFor({state:'visible'});
  await page.evaluate(inset=>{const game=document.querySelector('#game');game.style.setProperty('--safe-l',inset+'px');game.style.setProperty('--safe-r',inset+'px');},inset);
  const read=()=>page.evaluate(()=>{const r=s=>{const n=typeof s==='string'?document.querySelector(s):s;const b=n.getBoundingClientRect();return {x:b.x,y:b.y,w:b.width,h:b.height,right:b.right,bottom:b.bottom};};const icon=n=>({rect:r(n),display:getComputedStyle(n).display,background:getComputedStyle(n).backgroundImage});return {game:r('#game'),hero:r('#heroHud'),front:r('#frontline'),tools:r('#topTools'),map:r('#minimap'),stick:r('#stick'),army:r('#armyHud'),header:r('#armyHud .armyHeader'),actions:r('.actions'),cards:[...document.querySelectorAll('#cards .unitCard')].map(n=>({card:n.dataset.card,rect:r(n),icon:icon(n.querySelector('.hudIcon'))})),buttons:[...document.querySelectorAll('.actions button')].filter(n=>n.getBoundingClientRect().height>0).map(n=>({id:n.id,...r(n)}))};});
  const d=await read(),tag=width+'x'+height+' safe='+inset;const separated=(a,b,g=0)=>a.right+g<=b.x+.5||b.right+g<=a.x+.5||a.bottom+g<=b.y+.5||b.bottom+g<=a.y+.5;
  for(const [a,b] of [[d.hero,d.front],[d.front,d.tools],[d.stick,d.army],[d.army,d.actions],[d.map,d.actions]])assert(separated(a,b,4),'overlap '+tag+JSON.stringify({a,b}));
  assert(Math.abs((d.army.x+d.army.w/2)-(d.game.x+d.game.w/2))<=1,'army center '+tag+JSON.stringify(d.army));assert(d.army.h<=d.header.h+Math.max(...d.cards.map(c=>c.rect.h))+10,'one-row compact army height '+tag+' '+JSON.stringify(d.army));assert(d.army.h<=d.game.h*.36,'army strip occupies too much battlefield '+tag+' '+d.army.h);for(const c of d.cards){assert(Math.abs(c.rect.y-d.cards[0].rect.y)<=1,'army cards wrap '+tag);assert(Math.abs(c.rect.h-c.rect.w)<=Math.max(3,c.rect.w*.2),'square card geometry '+tag);}
  assert.equal(d.cards.length,5);assert.equal(await page.locator('#postHud .postChip > span:visible').count(),0);assert.equal(await page.locator('#postHud .postChip .cl-post:visible').count(),3);assert.equal(await page.locator('#postHud .postChip .cl-post svg:visible').count(),3);assert.equal(await page.locator('.actions button > small:visible').count(),0);assert.equal(await page.locator('.actions .actionState:visible').count(),0);assert.equal(await page.locator('#heroXpText:visible').count(),1);assert.match(await page.locator('#heroXpText').textContent(),/^(?:\d+\/\d+|MAX)$/);assert.equal(await page.locator('#reset:visible').count(),0);assert.equal(await page.locator('#overview:visible').count(),0);assert(d.map.y<d.game.y+d.game.h*.36,'map stays in upper observation zone');assert(d.buttons.find(b=>b.id==='transform').y<d.buttons.find(b=>b.id==='missile').y,'transform above primary');assert(d.buttons.find(b=>b.id==='load').x<d.buttons.find(b=>b.id==='missile').x,'load inside thumb fan');assert.equal(await page.locator('#load .cargoPips i').count(),0);assert.equal(await page.locator('#liveCargoPips i').count(),3);assert.match(await page.locator('#cargoValue').textContent(),/0\s*\/\s*3/);assert(d.buttons.find(b=>b.id==='missile').w>d.buttons.find(b=>b.id==='load').w,'missile primary size '+tag);assert.equal(await page.locator('#missile').getAttribute('data-state'),'ready');assert.equal(await page.locator('#blueHp').textContent(),'800');for(const c of d.cards){assert(c.icon.display!=='none'&&c.icon.rect.w>=28&&c.icon.rect.h>=28&&c.icon.background.includes('/ui/clite/'),'missing unit icon '+tag+JSON.stringify(c));assert(c.rect.w>=36,'unit card too narrow '+tag+JSON.stringify(c));assert(c.rect.x>=d.army.x-.5&&c.rect.right<=d.army.right+.5&&c.rect.h>=44,'clipped card '+tag);}
  for(let i=0;i<d.buttons.length;i++){const a=d.buttons[i];assert(a.w>=44&&a.h>=44,'undersized action '+tag);for(let j=i+1;j<d.buttons.length;j++)assert(separated(a,d.buttons[j],7),'action gap '+tag+JSON.stringify([a,d.buttons[j]]));}
  // P33 / C-Lite: approved independent portraits replaced the old atlas.
  // Check every real art source (not only the five selected deck cards).
  const art=await page.evaluate(async()=>{
   const ids=['infantry','rocket','tank','heavyTank','artillery','aa','repair','helicopter'];
   const inspect=async(url)=>{const img=new Image();img.src=url;await img.decode();const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');const scale=128/Math.max(img.naturalWidth,img.naturalHeight),w=img.naturalWidth*scale,h=img.naturalHeight*scale;g.drawImage(img,(128-w)/2,(128-h)/2,w,h);const pixels=g.getImageData(0,0,128,128).data;let visible=0,transparent=0;for(let i=3;i<pixels.length;i+=4){if(pixels[i]>64)visible++;if(pixels[i]<8)transparent++;}return {url,width:img.naturalWidth,height:img.naturalHeight,visible,transparent};};
   const base=new URL('./ui/clite/',location.href);
   return Promise.all(ids.map(id=>inspect(new URL(id+'.webp',base).href)));
  });
  for(const item of art){assert(item.width>=128&&item.height>=128&&item.visible>1000&&item.transparent>500,'invalid independent approved portrait '+JSON.stringify(item));}
  for(const c of d.cards)assert(c.icon.background.includes('/ui/clite/'+c.card+'.webp'),'wrong live unit portrait '+c.card);
  const transformArt=await page.locator('#transform .hudIcon').evaluate(async n=>{const url=getComputedStyle(n).backgroundImage.slice(5,-2),img=new Image();img.src=url;await img.decode();return {url,w:img.naturalWidth,h:img.naturalHeight};});assert(transformArt.url.includes('/ui/clite/land.webp')&&transformArt.w>=128&&transformArt.h>=128,'approved transform art '+JSON.stringify(transformArt));
  for(const id of ['load','drop']){assert.equal(await page.locator('#'+id+' svg.cl-logistics-glyph:visible').getAttribute('data-direction'),id);}
  assert(await page.locator('#topTools #lab .hudIcon').evaluate(n=>n.getBoundingClientRect().width<=26));
  const mIcon=await page.locator('#missile .hudIcon').boundingBox();assert(mIcon.width>=d.buttons.find(b=>b.id==='missile').w*.76,'missile effective icon too small '+tag);
  const card=page.locator('#cards .unitCard').first();await card.tap();await page.waitForFunction(()=>document.querySelector('#cards .unitCard').getAttribute('aria-pressed')==='false');await card.tap();await page.waitForFunction(()=>document.querySelector('#cards .unitCard').getAttribute('aria-pressed')==='true');
  // Activate an upgrade using existing LAB controls; force the optional slot visible
  // only to inspect its reserved rectangle, with no simulation changes.
  const skill=await page.evaluate(()=>{const n=document.querySelector('#skill');const old=n.hidden;n.hidden=false;const b=n.getBoundingClientRect();n.hidden=old;return {x:b.x,y:b.y,right:b.right,bottom:b.bottom,w:b.width,h:b.height};});
  assert(skill.w>=44&&skill.h>=44);for(const a of d.buttons.filter(a=>a.id!=='skill'))assert(separated(skill,a,7),'reserved skill overlap '+tag);
  assert.deepEqual(errors,[]);const shot=await page.screenshot({path:'visual-review/hud-'+width+'x'+height+'.jpg',type:'jpeg',quality:78});if(width===844&&height===320)console.log('SKYFRONT_IMAGE_hud-045='+shot.byteLength+' bytes (saved to artifact)');
  console.log('SKYFRONT_HUD_LAYOUT_PASSED '+tag+' army='+Math.round(d.army.h)+'px five icons='+d.cards.map(c=>Math.round(c.icon.rect.w)).join('/'));await page.close();
 }
}finally{await browser?.close();server.kill();}
