import {test,expect} from '@playwright/test';

test('director board keeps English and radio roles in sync across all seven chapters',async({page},info)=>{
 if(info.project.name==='mobile')await page.setViewportSize({width:390,height:844});
 await page.goto('/campaign-pv.html?lang=en#act-1');
 await expect(page.locator('.lines')).toContainText('When I was a boy…');
 await page.locator('[data-lang=both]').click();
 let count=0;
 for(let i=0;i<7;i++){
  await page.locator('#chapters a').nth(i).click();
  await expect(page.locator('.script h3')).toHaveText(new RegExp('^0'+(i+1)));
  await expect(page.locator('.speech[lang=en]')).toHaveCount(i===6?3:1);
  await expect(page.locator('.speech[lang=zh-CN]')).toHaveCount(i===6?3:1);
  count+=await page.locator('.shot').count();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 }
 expect(count).toBe(28);
 await page.reload();
 await expect(page.locator('[data-lang=both]')).toHaveAttribute('aria-pressed','true');
 await expect(page.locator('.speech[lang=en] .speaker')).toHaveText(['ASH — NARRATION','ROSE — RADIO','ASH — RADIO · PART I']);
 await expect(page.locator('.speech[lang=en] .lines').last()).toContainText("Let's clear a path for them.");
 await expect(page.locator('.audition')).toHaveAttribute('href','./voice-lab/?version=P04-R6-ASH-FLIGHT');
 await page.locator('[data-lang=zh]').click();
 await expect(page.locator('.speech[lang=en]')).toHaveCount(0);
});

test('Ash comparisons use the shared player and keep the young reference out of review',async({page},info)=>{
 if(info.project.name==='mobile')await page.setViewportSize({width:320,height:720});
 const items=['sky','wings','morning'].flatMap(scene=>['A','B','C'].map(voice=>{
  const id=scene+voice;
  return {id,scene,sceneLabel:scene,voice,role:'pilot',text:scene,style:'test',
   files:{clean:id+'-clean.mp3',radio:id+'-radio.mp3'}};
 }));
 const version={id:'P04-R1-ASH',label:'Ash',items,report:'report.json'};
 const assets=Object.fromEntries(items.flatMap(x=>Object.values(x.files)).map(path=>[path,'a'.repeat(64)]));
 await page.route('https://raw.githubusercontent.com/**',route=>{
  if(route.request().url().endsWith('catalog.json'))return route.fulfill({headers:{'access-control-allow-origin':'*'},json:{
   schema:'skyfront.voice-draft-store.v1',versions:[{version,assets}]}});
  return route.fulfill({path:'public/voice-review/p02-r7/clean/10-pilot.victory.mp3',contentType:'audio/mpeg'});
 });
 await page.goto('/voice-lab/?version=P04-R1-ASH&drafts=1');
 await expect(page.locator('#ashGrid button')).toHaveCount(9);
 await expect(page.locator('#progress')).toHaveText('0 / 9 已验收');
 await page.locator('#ashYoung').click();
 await expect(page.locator('#audio')).toHaveAttribute('src',/p02-r7\/clean\/10-pilot.victory.mp3$/);
 await page.locator('#ashGrid button').nth(4).click();
 await expect(page.locator('#audio')).toHaveAttribute('src',/wingsB-clean.mp3$/);
 await expect(page.locator('#cards [data-clip="wingsB"]')).toHaveAttribute('aria-current','true');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.locator('#version').selectOption('P01-R9');
 await expect(page.locator('#ashCompare')).toBeHidden();
 await expect(page.locator('#audio')).not.toHaveAttribute('src',/.+/);
});

test('paired readings and B0 are audition controls, only the nine new performances get votes',async({page},info)=>{
 if(info.project.name==='mobile')await page.setViewportSize({width:390,height:844});
 const take=(scene:string,voice:string)=>{
  const id=scene+'.'+voice.toLowerCase();
  return {id,scene,sceneLabel:scene,voice,voiceLabel:voice,role:'pilot',text:'I believed there were no borders in the sky.',style:'test',
   files:{clean:id+'-clean.mp3',radio:id+'-radio.mp3'}};
 };
 const voices=['B1','B2','B3'],scenes=['sky','wings','morning'];
 const baseline=scenes.map(scene=>take('ash.pv.'+scene,'B'));
 const items=scenes.flatMap(scene=>voices.map(v=>take('ash.r2.'+scene,v)));
 const comparisons=[take('ash.r2.line','Y'),...voices.flatMap(v=>[take('ash.r2.line',v),take('ash.r2.pair',v)])];
 const entry=(id:string,list:typeof items,other:typeof items=[])=>({
  version:{id,label:'Ash',items:list,report:'report.json',comparisons:other},
  assets:Object.fromEntries([...list,...other].flatMap(x=>Object.values(x.files)).map(path=>[path,'a'.repeat(64)]))
 });
 await page.route('https://raw.githubusercontent.com/**',route=>{
  if(route.request().url().endsWith('catalog.json'))return route.fulfill({headers:{'access-control-allow-origin':'*'},json:{
   schema:'skyfront.voice-draft-store.v1',versions:[entry('P04-R1-ASH',baseline),entry('P04-R2-ASH-READ',items,comparisons)]}});
  return route.fulfill({path:'public/voice-review/p02-r7/clean/10-pilot.victory.mp3',contentType:'audio/mpeg'});
 });
 await page.goto('/voice-lab/?version=P04-R2-ASH-READ&drafts=1');
 await expect(page.locator('#ashPairs button')).toHaveCount(3);
 await expect(page.locator('#ashLines button')).toHaveCount(4);
 await expect(page.locator('#ashScenes button')).toHaveCount(12);
 await expect(page.locator('#ashCompare')).toBeHidden();
 await expect(page.locator('#cards .clip')).toHaveCount(9);
 const player=page.locator('#audio');
 await page.locator('#ashPairs button').last().click();
 await expect(player).toHaveAttribute('src',/ash\.r2\.pair\.b3-clean\.mp3$/);
 await page.locator('[data-mode=radio]').click();
 await expect(player).toHaveAttribute('src',/ash\.r2\.pair\.b3-radio\.mp3$/);
 await page.locator('#ashLines button').first().click();
 await expect(player).toHaveAttribute('src',/ash\.r2\.line\.y-radio\.mp3$/);
 await page.locator('[data-mode=clean]').click();
 await page.locator('#ashScenes button').first().click();
 await expect(player).toHaveAttribute('src',/ash\.pv\.sky\.b-clean\.mp3$/);
 await page.locator('#ashScenes button').nth(1).click();
 await expect(player).toHaveAttribute('src',/ash\.r2\.sky\.b1-clean\.mp3$/);
 await expect(page.locator('#cards [data-clip="ash.r2.sky.b1"]')).toHaveAttribute('aria-current','true');
 await expect(page.locator('#progress')).toHaveText('0 / 9 已验收');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.locator('[data-item="ash.r2.sky.b1"] [data-decision="pass"]').click();
 await page.locator('#copy').click();
 const report=await page.locator('#exportText').inputValue();
 expect(report).toContain('ash.r2.sky.b1');
 expect(report).not.toMatch(/ash\.pv\.|ash\.r2\.(pair|line)/);
 await page.locator('#closeDialog').click();
 await page.locator('#version').selectOption('P04-R1-ASH');
 await expect(page.locator('#ashRecast')).toBeHidden();
 await expect(page.locator('#ashCompare')).toBeVisible();
 await expect(player).not.toHaveAttribute('src',/.+/);
 await page.locator('#version').selectOption('P04-R2-ASH-READ');
 await expect(page.locator('#progress')).toHaveText('1 / 9 已验收');
});

test('a missing Ash batch keeps its link and never silently substitutes a different cast',async({page})=>{
 await page.route('https://raw.githubusercontent.com/**',r=>r.fulfill({headers:{'access-control-allow-origin':'*'},json:{schema:'skyfront.voice-draft-store.v1',versions:[]}}));
 await page.route('https://cdn.jsdelivr.net/**',r=>r.abort());
 await page.goto('/voice-lab/?version=P04-R2-ASH-READ&drafts=1');
 await expect(page.locator('#load')).toContainText('暂时无法读取');
 await expect(page.locator('#cards')).toBeHidden();
 await expect(page).toHaveURL(/version=P04-R2-ASH-READ/);
 await page.getByRole('button',{name:'重新同步'}).click();
 await expect(page.locator('#load')).toContainText('暂时无法读取');
 await expect(page.locator('#load a')).toHaveAttribute('href','?version=P04-R1-ASH');
});

test('B2 pickup compares the single take with three original recordings, only the pickup gets a vote',async({page},info)=>{
 if(info.project.name==='mobile')await page.setViewportSize({width:320,height:720});
 const [one,...refs]=['one','before','wings','morning'].map(key=>({
  id:'ash.b2.'+key,sceneLabel:key,role:'pilot',voice:'B2',text:'When I was a boy…',files:{clean:key+'-clean.mp3',radio:key+'-radio.mp3'}
 }));
 const version={id:'P04-R3-ASH-B2',label:'Ash B2',items:[one],comparisons:refs,report:'report.json'};
 const assets=Object.fromEntries([one,...refs].flatMap(x=>Object.values(x.files)).map(path=>[path,'a'.repeat(64)]));
 await page.route('https://raw.githubusercontent.com/**',route=>{
  if(route.request().url().endsWith('catalog.json'))return route.fulfill({headers:{'access-control-allow-origin':'*'},json:{
   schema:'skyfront.voice-draft-store.v1',versions:[{version,assets}]}});
  return route.fulfill({path:'public/voice-review/p02-r7/clean/10-pilot.victory.mp3',contentType:'audio/mpeg'});
 });
 await page.goto('/voice-lab/?version=P04-R3-ASH-B2&drafts=1');
 await expect(page.locator('#ashPickup button')).toHaveCount(4);
 await expect(page.locator('#progress')).toHaveText('0 / 1 已验收');
 await expect(page.locator('#cards .clip')).toHaveCount(1);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 for(const x of [one,...refs]){
  await page.locator('#ashPickup [data-clip="'+x.id+'"]').click();
  await expect(page.locator('#audio')).toHaveAttribute('src',new RegExp('/'+x.files.clean+'$'));
 }
 await page.locator('[data-mode=radio]').click();
 await expect(page.locator('#audio')).toHaveAttribute('src',/morning-radio.mp3$/);
 await page.locator('#copy').click();
 const report=await page.locator('#exportText').inputValue();
 expect(report).toContain(one.id);
 for(const r of refs)expect(report).not.toContain(r.id);
 await page.locator('#closeDialog').click();
 await page.locator('#version').selectOption('P01-R9');
 await expect(page.locator('#ashPickup')).toBeHidden();
 await page.locator('#version').selectOption(version.id);
 await expect(page.locator('[data-mode=clean]')).toHaveAttribute('aria-pressed','true');
});

test('B2 opening compares three performances, follows playback, and keeps the previous master out of votes',async({page},info)=>{
 if(info.project.name==='mobile')await page.setViewportSize({width:320,height:740});
 const take=(id:string,label:string)=>({
  id,voice:'B2',voiceLabel:label,style:label,role:'pilot',text:'When I was a boy…',
  files:{clean:id+'-clean.mp3',radio:id+'-radio.mp3'}
 });
 const items=['a','b','c'].map(k=>take('ash.r4.'+k,'B2-'+k.toUpperCase()));
 const sequence={...take('ash.r4.abc','B2'),starts:[0,0.4,0.8]};
 const comparisons=[take('ash.b2.one','B2'),sequence];
 const version={id:'P04-R4-ASH-B2',label:'B2',items,comparisons,report:'report.json'};
 const assets=Object.fromEntries([...items,...comparisons].flatMap(x=>Object.values(x.files)).map(path=>[path,'a'.repeat(64)]));
 await page.route('https://raw.githubusercontent.com/**',route=>{
  if(route.request().url().endsWith('catalog.json'))return route.fulfill({headers:{'access-control-allow-origin':'*'},json:{
   schema:'skyfront.voice-draft-store.v1',versions:[{version,assets}]}});
  return route.fulfill({path:'public/voice-review/p02-r7/clean/10-pilot.victory.mp3',contentType:'audio/mpeg'});
 });
 await page.goto('/voice-lab/?version=P04-R4-ASH-B2&drafts=1');
 await expect(page.locator('#memoryTakes button')).toHaveCount(3);
 await expect(page.locator('#memoryControls button')).toHaveCount(2);
 await expect(page.locator('#ashPickup')).toBeHidden();
 await expect(page.locator('#progress')).toHaveText('0 / 3 已验收');
 await expect(page.locator('#cards .clip')).toHaveCount(3);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 for(const x of [...items,...comparisons]){
  await page.locator('#ashMemory [data-clip="'+x.id+'"]').click();
  await expect(page.locator('#audio')).toHaveAttribute('src',new RegExp('/'+x.files.clean+'$'));
 }
 await expect(page.locator('#memoryTakes [data-playing]')).toHaveAttribute('data-clip','ash.r4.c');
 await page.locator('#stop').click();
 await expect(page.locator('#memoryTakes [data-playing]')).toHaveCount(0);
 await page.locator('[data-item="ash.r4.b"] [data-decision="pass"]').click();
 await page.locator('#copy').click();
 const report=await page.locator('#exportText').inputValue();
 expect(report.match(/ash\.r4\./g)).toHaveLength(3);
 for(const r of comparisons)expect(report).not.toContain(r.id);
 await page.locator('#closeDialog').click();
 await page.locator('#version').selectOption('P01-R9');
 await expect(page.locator('#ashMemory')).toBeHidden();
 await page.locator('#version').selectOption(version.id);
 await expect(page.locator('#progress')).toHaveText('1 / 3 已验收');
});

test('an incomplete B2 opening registry offers a retry and the original without substituting it',async({page})=>{
 await page.route('https://raw.githubusercontent.com/**',r=>r.fulfill({headers:{'access-control-allow-origin':'*'},json:{schema:'skyfront.voice-draft-store.v1',versions:[]}}));
 await page.route('https://cdn.jsdelivr.net/**',r=>r.abort());
 await page.goto('/voice-lab/?version=P04-R4-ASH-B2&drafts=1');
 await expect(page.locator('#load')).toContainText('暂时无法读取');
 await expect(page.locator('#cards')).toBeHidden();
 await expect(page.locator('#load a')).toHaveAttribute('href','?version=P04-R3-ASH-B2');
});

test('Act I plays as one review with the previous B2-B performance and continuation for comparison',async({page},info)=>{
 if(info.project.name==='mobile')await page.setViewportSize({width:320,height:740});
 const board=await (await page.request.get('/campaign-pv-data.json')).json();
 const lines:string[]=board.acts[0].english.voice[0].lines;
 const track=(id:string,text:string)=>({id,text,voice:'B2',voiceLabel:'B2-B',role:'pilot',sceneLabel:id,seconds:11.25,
  files:{clean:id+'-clean.mp3',radio:id+'-radio.mp3'}});
 const full={...track('ash.sky.act1',lines.join(' ')),secondStart:5};
 const comparisons=[track('ash.r4.b',lines.slice(0,2).join(' ')),track('ash.sky.flight',lines.slice(2).join(' '))];
 const version={id:'P04-R5-ASH-SKY',label:'B2-B',items:[full],comparisons,report:'report.json'};
 const assets=Object.fromEntries([full,...comparisons].flatMap(x=>Object.values(x.files)).map(path=>[path,'a'.repeat(64)]));
 await page.route('https://raw.githubusercontent.com/**',route=>{
  if(route.request().url().endsWith('catalog.json'))return route.fulfill({headers:{'access-control-allow-origin':'*'},json:{
   schema:'skyfront.voice-draft-store.v1',versions:[{version,assets}]}});
  return route.fulfill({path:'public/voice-review/p02-r7/clean/10-pilot.victory.mp3',contentType:'audio/mpeg'});
 });
 await page.goto('/voice-lab/?version=P04-R5-ASH-SKY&drafts=1');
 await expect(page.locator('#skyControls button')).toHaveCount(3);
 await expect(page.locator('#skyLines span')).toHaveText(lines);
 await expect(page.locator('#ashMemory')).toBeHidden();
 await expect(page.locator('#progress')).toHaveText('0 / 1 已验收');
 await expect(page.locator('#cards .clip')).toHaveCount(1);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 for(const x of [full,...comparisons]){
  await page.locator('#skyControls [data-clip="'+x.id+'"]').click();
  await expect(page.locator('#audio')).toHaveAttribute('src',new RegExp('/'+x.files.clean+'$'));
  await expect(page.locator('#skyLines [data-speaking]')).toHaveText(lines[x===comparisons[1]?2:0]);
 }
 await page.locator('[data-mode=radio]').click();
 await expect(page.locator('#audio')).toHaveAttribute('src',/ash\.sky\.flight-radio.mp3$/);
 await page.locator('#stop').click();
 await expect(page.locator('#skyLines [data-speaking]')).toHaveCount(0);
 await page.locator('#copy').click();
 const report=await page.locator('#exportText').inputValue();
 expect(report).toContain(full.id);
 for(const r of comparisons)expect(report).not.toContain(r.id);
 await page.locator('#closeDialog').click();
 await page.locator('#version').selectOption('P01-R9');
 await expect(page.locator('#ashSky')).toBeHidden();
 await page.locator('#version').selectOption(version.id);
 await expect(page.locator('[data-mode=clean]')).toHaveAttribute('aria-pressed','true');
});

test('Act I compares the same passage across two new readings and the previous take',async({page},info)=>{
 if(info.project.name==='mobile')await page.setViewportSize({width:320,height:740});
 const lines:string[]=(await (await page.request.get('/campaign-pv-data.json')).json()).acts[0].english.voice[0].lines;
 const track=(id:string,part=false)=>({id,text:lines.slice(part?2:0).join(' '),style:id,voice:'B2',voiceLabel:'B2-B',
  role:'pilot',sceneLabel:id,seconds:part?6:11,secondStart:part?undefined:5,files:{clean:id+'-clean.mp3',radio:id+'-radio.mp3'}});
 const items=[track('ash.r6.lift'),track('ash.r6.wonder')];
 const comparisons=[...items.map(x=>track(x.id+'.part',true)),track('ash.sky.act1'),track('ash.sky.flight',true)];
 const version={id:'P04-R6-ASH-FLIGHT',label:'B2-B',items,comparisons,report:'report.json'};
 const assets=Object.fromEntries([...items,...comparisons].flatMap(x=>Object.values(x.files)).map(path=>[path,'a'.repeat(64)]));
 await page.route('https://raw.githubusercontent.com/**',route=>{
  if(route.request().url().endsWith('catalog.json'))return route.fulfill({headers:{'access-control-allow-origin':'*'},json:{
   schema:'skyfront.voice-draft-store.v1',versions:[{version,assets}]}});
  return route.fulfill({path:'public/voice-review/p02-r7/clean/10-pilot.victory.mp3',contentType:'audio/mpeg'});
 });
 await page.goto('/voice-lab/?version='+version.id+'&drafts=1');
 await expect(page.locator('#flightControls button')).toHaveCount(6);
 await expect(page.locator('#skyControls')).toBeHidden();
 await expect(page.locator('#progress')).toHaveText('2 / 2 已验收');
 await expect(page.locator('[data-item="ash.r6.wonder"]')).toHaveAttribute('data-status','pass');
 await expect(page.locator('[data-item="ash.r6.lift"]')).toHaveAttribute('data-status','fail');
 await expect(page.locator('#flightHistory')).toContainText('已选 B');
 await expect(page.locator('#flightHistory a').first()).toHaveAttribute('href','../campaign-pv-studio.html?lang=en');
 await expect(page.locator('#cards .clip')).toHaveCount(2);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 for(const x of [...items,...comparisons]){
  await page.locator('#flightControls [data-clip="'+x.id+'"]').click();
  await expect(page.locator('#audio')).toHaveAttribute('src',new RegExp('/'+x.files.clean+'$'));
  await expect(page.locator('#skyLines [data-speaking]')).toHaveText(lines[x.secondStart?0:2]);
 }
 await page.locator('#stop').click();
 await expect(page.locator('#skyLines [data-speaking]')).toHaveCount(0);
 await page.locator('#copy').click();
 const report=await page.locator('#exportText').inputValue();
 expect(report).toContain('[通过] ash.r6.wonder');
 expect(report).toContain('[不通过] ash.r6.lift');
 expect(report).toContain('声线漂移');
 for(const x of comparisons)expect(report).not.toContain(x.id);
});

test('Act II follows the nine English cues and keeps the selected B reference out of feedback',async({page},info)=>{
 if(info.project.name==='mobile')await page.setViewportSize({width:320,height:720});
 const acts=(await (await page.request.get('/campaign-pv-data.json')).json()).acts;
 const lines:string[]=acts[1].english.voice[0].lines;
 const track=(id:string,text:string)=>({id,text,style:id,voice:'B2',voiceLabel:'Ash',role:'pilot',sceneLabel:id,
  seconds:24,files:{clean:id+'-clean.mp3',radio:id+'-radio.mp3'}});
 const full=track('ash.connected.act2',lines.join(' '));
 const first=track('ash.r6.wonder',acts[0].english.voice[0].lines.join(' '));
 const bridge={...track('ash.connected.bridge',first.text+' / '+full.text),secondStart:14};
 const version={id:'P04-R7-ASH-CONNECTED',label:'Ash',items:[full],comparisons:[bridge,first],report:'report.json'};
 const assets=Object.fromEntries([full,bridge,first].flatMap(x=>Object.values(x.files)).map(path=>[path,'a'.repeat(64)]));
 await page.route('https://raw.githubusercontent.com/**',route=>{
  if(route.request().url().endsWith('catalog.json'))return route.fulfill({headers:{'access-control-allow-origin':'*'},json:{
   schema:'skyfront.voice-draft-store.v1',versions:[{version,assets}]}});
  return route.fulfill({path:'public/pv-review/r3/preview.mp3',contentType:'audio/mpeg',headers:{'accept-ranges':'bytes'}});
 });
 await page.goto('/campaign-pv.html?lang=both#act-2');
 await expect(page.locator('.act2-audition')).toHaveAttribute('href','./voice-lab/?version=P04-R9-ASH-MEMORY');
 await page.goto('/voice-lab/?version='+version.id+'&drafts=1');
 await expect(page.locator('#connectedControls button')).toHaveCount(3);
 await expect(page.locator('#connectedLines span')).toHaveText(lines);
 await expect(page.locator('#progress')).toHaveText('0 / 1 已验收');
 await expect(page.locator('#cards .clip')).toHaveCount(1);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 const selected=page.locator('#connectedLines [data-speaking] span');
 for(const t of [first,full,bridge]){
  await page.locator('#connectedControls [data-clip="'+t.id+'"]').click();
  await expect(page.locator('#audio')).toHaveAttribute('src',new RegExp('/'+t.files.clean+'$'));
  if(t===full)await expect(selected).toHaveText(lines[0]);
  else await expect(page.locator('#bridgeHint')).toBeVisible();
 }
 const jump=page.locator('#connectedLines button').nth(7);
 await jump.click();
 await expect(selected).toHaveText('For a time…');
 const time=()=>page.locator('#audio').evaluate((a:HTMLAudioElement)=>a.currentTime);
 expect(await time()).toBeGreaterThan(28);
 await page.locator('#stop').click();
 await expect(selected).toHaveCount(0);
 await jump.click();
 await expect(selected).toHaveText('For a time…');
 expect(await time()).toBeLessThan(26);
 await page.locator('#stop').click();
 await page.locator('#copy').click();
 const report=await page.locator('#exportText').inputValue();
 expect(report).toContain(full.id);
 expect(report).not.toContain(first.id);
 expect(report).not.toContain(bridge.id);
 await page.locator('#closeDialog').click();
 await page.locator('#version').selectOption('P01-R9');
 await expect(page.locator('#ashConnected')).toBeHidden();
});

for(const [batch,prefix] of [['P04-R8-ASH-INLAND','ash.inland'],['P04-R9-ASH-MEMORY','ash.memory']]){
test(batch+' pickup compares matching passages and votes only on the new act',async({page},info)=>{
 if(info.project.name==='mobile')await page.setViewportSize({width:320,height:740});
 const acts=(await (await page.request.get('/campaign-pv-data.json')).json()).acts;
 const lines:string[]=acts[1].english.voice[0].lines;
 const track=(id:string,part=false)=>({id,text:(part?lines.slice(2,7):lines).join(' '),style:id,voice:'B2',
  voiceLabel:'Ash',role:'pilot',sceneLabel:id,seconds:part?11:22,files:{clean:id+'-clean.mp3',radio:id+'-radio.mp3'}});
 const full=track(prefix+'.act2'),old=track('ash.connected.act2');
 const bridge={...track(prefix+'.bridge'),secondStart:14};
 const part=track(prefix+'.middle',true),before=track(prefix+'.previous',true);
 const comparisons=[bridge,part,before,old];
 const version={id:batch,label:'Ash',items:[full],comparisons,report:'report.json'};
 const assets=Object.fromEntries([full,...comparisons].flatMap(x=>Object.values(x.files)).map(path=>[path,'a'.repeat(64)]));
 await page.route('https://raw.githubusercontent.com/**',route=>{
  if(route.request().url().endsWith('catalog.json'))return route.fulfill({headers:{'access-control-allow-origin':'*'},json:{
   schema:'skyfront.voice-draft-store.v1',versions:[{version,assets}]}});
  return route.fulfill({path:'public/pv-review/r3/preview.mp3',contentType:'audio/mpeg',headers:{'accept-ranges':'bytes'}});
 });
 await page.goto('/voice-lab/?version='+version.id+'&drafts=1');
 await expect(page.locator('#connectedControls button')).toHaveCount(5);
 await expect(page.locator('#progress')).toHaveText('1 / 1 已验收');
 if(prefix==='ash.memory'){
  await expect(page.getByRole('button',{name:'回忆版中段',exact:true})).toBeVisible();
  await expect(page.getByRole('button',{name:'初版中段',exact:true})).toBeVisible();
 }
 await expect(page.locator('#cards .clip')).toHaveCount(1);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 const selected=page.locator('#connectedLines [data-speaking] span');
 for(const t of [full,old,bridge,part,before]){
  await page.locator('#connectedControls [data-clip="'+t.id+'"]').click();
  await expect(page.locator('#audio')).toHaveAttribute('src',new RegExp('/'+t.files.clean+'$'));
  if(t===bridge)await expect(page.locator('#bridgeHint')).toBeVisible();
  else await expect(selected).toHaveText(lines[t===part||t===before?2:0]);
 }
 await page.locator('#connectedLines button').nth(6).click();
 await expect(selected).toHaveText(lines[6]);
 await expect(page.locator('#audio')).toHaveAttribute('src',new RegExp('/'+before.files.clean+'$'));
 await page.locator('#connectedLines button').nth(7).click();
 await expect(selected).toHaveText(lines[7]);
 await expect(page.locator('#audio')).toHaveAttribute('src',/ash\.connected\.act2-clean.mp3$/);
 await page.locator('#stop').click();
 await expect(selected).toHaveCount(0);
 await page.locator('#copy').click();
 const report=await page.locator('#exportText').inputValue();
 expect(report).toContain(full.id);
 for(const t of comparisons)expect(report).not.toContain(t.id);
});
}

for(const act of [
 {n:3,batch:'P04-R10-ASH-VISIONS',prefix:'ash.visions',previous:'ash.memory.act2',offset:25.52,hint:'回忆版',status:'1 / 1 已验收'},
 {n:4,batch:'P04-R11-ASH-FRACTURE',prefix:'ash.fracture',previous:'ash.visions.act3',offset:26.79,hint:'第三幕',status:'1 / 1 已验收'},
 {n:4,batch:'P04-R14-ASH-HORIZON',prefix:'ash.horizon',previous:'ash.visions.act3',offset:26.88,hint:'第三幕',status:'1 / 1 已验收'},
 {n:5,batch:'P04-R16-ASH-RUNWAY',prefix:'ash.runway',previous:'ash.horizon.act4',offset:19.9,hint:'第四幕',status:'0 / 1 已验收'}
]){
test(act.batch+' plays alone or with the previous act and seeks by line',async({page},info)=>{
 if(info.project.name==='mobile')await page.setViewportSize({width:320,height:740});
 const acts=(await (await page.request.get('/campaign-pv-data.json')).json()).acts;
 const lines:string[]=acts[act.n-1].english.voice[0].lines;
 const track=(id:string,text:string)=>({id,text,style:id,role:'pilot',voice:'B2',voiceLabel:'Ash',sceneLabel:id,seconds:30,
  files:{clean:id+'-clean.mp3',radio:id+'-radio.mp3'}});
 const full=track(act.prefix+'.act'+act.n,lines.join(' '));
 const old=track(act.previous,acts[act.n-2].english.voice[0].lines.join(' '));
 const bridge={...track(act.prefix+'.bridge',old.text+' / '+full.text),secondStart:act.offset};
 const horizon=act.prefix==='ash.horizon';
 const comparisons=[bridge,old,...(horizon?[track('ash.return.pickup',lines.slice(-3).join(' '))]:[])];
 const version={id:act.batch,label:'Ash',items:[full],comparisons,report:'report.json'};
 const assets=Object.fromEntries([full,...comparisons].flatMap(x=>Object.values(x.files)).map(path=>[path,'a'.repeat(64)]));
 await page.route('https://raw.githubusercontent.com/**',route=>{
  if(route.request().url().endsWith('catalog.json'))return route.fulfill({headers:{'access-control-allow-origin':'*'},json:{
   schema:'skyfront.voice-draft-store.v1',versions:[{version,assets}]}});
  return route.fulfill({path:'public/pv-review/r3/preview.mp3',contentType:'audio/mpeg',headers:{'accept-ranges':'bytes'}});
 });
 await page.goto('/campaign-pv.html?lang=en#act-'+act.n);
 await expect(page.locator(act.n===5?'.act5-audition':horizon?'.act4-audition':act.n===4?'#record a[href$="P04-R11-ASH-FRACTURE"]':'.act3-audition')).toHaveAttribute('href','./voice-lab/?version='+version.id);
 await page.goto('/voice-lab/?version='+version.id+'&drafts=1');
 await expect(page.locator('#progress')).toHaveText(act.status);
 if(act.n===5)await expect(page.locator('.horizon-watch')).toHaveAttribute('href','../campaign-pv-studio.html?plates=1&lang=en&ash=r16');
 if(horizon)await expect(page.locator('.horizon-watch')).toHaveAttribute('href','../campaign-pv-studio.html?plates=1&lang=en&ash=r14');
 await expect(page.locator('#connectedLines span')).toHaveText(lines);
 await expect(page.locator('#cards .clip')).toHaveCount(1);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 const controls=page.locator('#connectedControls');
 const current=page.locator('#connectedLines [data-speaking] span');
 await controls.locator('[data-clip="'+old.id+'"]').click();
 await expect(current).toHaveCount(0);
 await expect(page.locator('#bridgeHint')).toContainText(act.hint);
 await controls.locator('[data-clip="'+bridge.id+'"]').click();
 await expect(page.locator('#bridgeHint')).toContainText(act.hint);
 // Sample the media clock in the same click task as the seek. Waiting for
 // another browser round trip also measures unrelated render time under load.
 const seekLine=async()=>{
  const audio=page.locator('audio');
  await expect.poll(()=>audio.evaluate((a:HTMLAudioElement)=>a.readyState)).toBeGreaterThan(0);
  const line=page.locator('#connectedLines button').nth(7);
  await line.evaluate(b=>b.addEventListener('click',()=>{
   b.dataset.seekTime=String(document.querySelector('audio')!.currentTime);
  },{once:true}));
  await line.click();
  await expect(current).toHaveText(lines[7]);
  return Number(await line.getAttribute('data-seek-time'));
 };
 const joined=await seekLine();
 await controls.locator('[data-clip="'+full.id+'"]').click();
 await expect(current).toHaveText(lines[0]);
 expect(Math.abs(joined-await seekLine()-bridge.secondStart)).toBeLessThan(.06);
 await page.locator('#stop').click();
 await expect(current).toHaveCount(0);
 await page.locator('#copy').click();
 const report=await page.locator('#exportText').inputValue();
 expect(report).toContain(full.id);
 for(const t of version.comparisons)expect(report).not.toContain(t.id);
});
}

test('Act IV compares two readings and the previous ending without scoring references',async({page},info)=>{
 if(info.project.name==='mobile')await page.setViewportSize({width:320,height:740});
 const acts=(await (await page.request.get('/campaign-pv-data.json')).json()).acts;
 const lines:string[]=acts[3].english.voice[0].lines;
 const track=(id:string,text:string)=>({id,text,style:id,role:'pilot',voice:'B2',voiceLabel:'Ash',sceneLabel:id,seconds:30,
  files:{clean:id+'-clean.mp3',radio:id+'-radio.mp3'}});

 const items=['a','b'].map(k=>track('ash.aftermath.'+k,lines.join(' ')));
 const prev=track('ash.fracture.act4',items[0].text);
 const prior=track('ash.visions.act3',acts[2].english.voice[0].lines.join(' '));
 const pairs=items.map(x=>({...track(x.id+'.bridge',prior.text+' / '+x.text),secondStart:26.79}));
 const version={id:'P04-R12-ASH-AFTERMATH',label:'Ash',items,comparisons:[...pairs,prev,prior],report:'report.json'};
 const assets=Object.fromEntries([...items,...version.comparisons].flatMap(x=>Object.values(x.files)).map(path=>[path,'a'.repeat(64)]));
 await page.route('https://raw.githubusercontent.com/**',route=>{
  if(route.request().url().endsWith('catalog.json'))return route.fulfill({headers:{'access-control-allow-origin':'*'},json:{
   schema:'skyfront.voice-draft-store.v1',versions:[{version,assets}]}});
  return route.fulfill({path:'public/pv-review/r3/preview.mp3',contentType:'audio/mpeg',headers:{'accept-ranges':'bytes'}});
 });
 await page.goto('/campaign-pv.html?lang=en#act-4');
 await expect(page.locator('#record a[href$="P04-R12-ASH-AFTERMATH"]')).toHaveAttribute('href','./voice-lab/?version='+version.id);
 await page.goto('/voice-lab/?version='+version.id+'&drafts=1');
 await expect(page.locator('#progress')).toHaveText('2 / 2 已验收');
 await expect(page.locator('#cards .clip[data-status=fail]')).toHaveCount(2);
 await expect(page.locator('#connectedHelp')).toContainText('声线');
 await expect(page.locator('#connectedLines span')).toHaveText(lines);
 await expect(page.locator('#cards .clip')).toHaveCount(2);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 const controls=page.locator('#connectedControls');
 const current=page.locator('#connectedLines [data-speaking] span');
 const audio=page.locator('audio');
 const seconds=()=>audio.evaluate(a=>(a as HTMLAudioElement).currentTime);
 for(const item of [...items,prev]){
  await controls.locator('[data-ending="'+item.id+'"]').click();
  await expect(current).toHaveText(lines[5]);
  await expect(audio).toHaveAttribute('src',new RegExp(item.files.clean+'$'));
  await controls.locator('[data-clip="'+item.id+'"]').click();
  await expect(current).toHaveText(lines[0]);
 }
 const final=page.locator('#connectedLines button').last();
 await controls.locator('[data-clip="'+pairs[1].id+'"]').click();
 await expect(page.locator('#bridgeHint')).toContainText('第三幕');
 await final.click();
 await expect(current).toHaveText(lines[7]);
 const joined=await seconds();
 await controls.locator('[data-clip="'+items[1].id+'"]').click();
 await expect(current).toHaveText(lines[0]);
 await final.click();
 await expect(current).toHaveText(lines[7]);
 await expect(audio).toHaveAttribute('src',new RegExp(items[1].files.clean+'$'));
 expect(Math.abs(joined-await seconds()-pairs[1].secondStart)).toBeLessThan(.6);
 await page.locator('#stop').click();
 await page.locator('#copy').click();
 const report=await page.locator('#exportText').inputValue();
 for(const t of items)expect(report).toContain(t.id);
 for(const t of version.comparisons)expect(report).not.toContain(t.id);
});

test('Act IV short pickup compares the approved voice and the old reading without scoring them',async({page},info)=>{
 if(info.project.name==='mobile')await page.setViewportSize({width:320,height:740});
 const acts=(await (await page.request.get('/campaign-pv-data.json')).json()).acts;
 const lines=acts[3].english.voice[0].lines.slice(-3);
 const track=(id:string)=>({id,text:lines.join(' '),style:id,role:'pilot',voice:'B2',voiceLabel:'Ash',sceneLabel:id,seconds:5,
  files:{clean:id+'-clean.mp3',radio:id+'-radio.mp3'}});
 const items=[track('ash.return.pickup')];
 const comparisons=['ash.return.pair','ash.return.anchor','ash.return.r11'].map(track);
 const version={id:'P04-R13-ASH-RETURN',label:'Ash',items,comparisons,report:'report.json'};
 const assets=Object.fromEntries([...items,...version.comparisons].flatMap(x=>Object.values(x.files)).map(path=>[path,'a'.repeat(64)]));
 await page.route('https://raw.githubusercontent.com/**',route=>{
  if(route.request().url().endsWith('catalog.json'))return route.fulfill({headers:{'access-control-allow-origin':'*'},json:{
   schema:'skyfront.voice-draft-store.v1',versions:[{version,assets}]}});
  return route.fulfill({path:'public/pv-review/r3/preview.mp3',contentType:'audio/mpeg',headers:{'accept-ranges':'bytes'}});
 });
 await page.goto('/campaign-pv.html?lang=en#act-4');
 await expect(page.locator('#record a[href$="P04-R13-ASH-RETURN"]')).toHaveAttribute('href','./voice-lab/?version='+version.id);
 await page.goto('/voice-lab/?version='+version.id+'&drafts=1');

 await expect(page.locator('#progress')).toHaveText('1 / 1 已验收');
 await expect(page.locator('#ashReturnCheck blockquote')).toHaveText(lines.join(''));
 await expect(page.locator('#cards .clip')).toHaveCount(1);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 for(const t of [...comparisons,...items]){
  await page.locator('#returnControls [data-clip="'+t.id+'"]').click();
  await expect(page.locator('audio')).toHaveAttribute('src',new RegExp(t.files.clean+'$'));
 }
 await page.locator('#copy').click();
 const report=await page.locator('#exportText').inputValue();
 expect(report).toContain(items[0].id);
 for(const t of comparisons)expect(report).not.toContain(t.id);
});
