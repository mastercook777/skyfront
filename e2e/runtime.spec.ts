import {test,expect} from '@playwright/test';

for(const frame of ['vanguard','bastion'] as const)test('production '+frame+' rematch uses the flight deck and exact match setup',async({page})=>{
 test.setTimeout(210000);
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 let navigations=0;page.on('framenavigated',f=>{if(f===page.mainFrame())navigations++;});
 await page.addInitScript(()=>{
  const C=window.AudioContext;let contexts=0;
  window.AudioContext=class extends C{constructor(...args:ConstructorParameters<typeof C>){super(...args);contexts++;}};
  Object.defineProperty(window,'__rematchAudioContexts',{get:()=>contexts});
 });
 await page.goto('/?preview='+(frame==='bastion'?'bastion':'title')+'&commsReview=1');
 if(frame==='vanguard')await page.locator('#title-start').click({timeout:45000});
 const hub=page.locator('#hangar'),game=page.locator('#game'),result=page.locator('#matchEnd');
 const skip=page.getByRole('button',{name:'Skip sortie to battle'});
 await expect(hub).toHaveAttribute('data-ready','true',{timeout:35000});
 await expect(hub).toHaveAttribute('data-dock-frame',frame);
 await page.locator('#sortie').click();
 await expect(hub).toHaveAttribute('data-departure','mech');
 await skip.click();
 await expect(game).toHaveAttribute('data-sortie-phase','playing',{timeout:35000});
 await expect(game).toHaveAttribute('data-sortie-source','flight-deck');
 await expect(game).toHaveAttribute('data-player-frame',frame);
 const win=async()=>{await page.evaluate(()=>window.dispatchEvent(new CustomEvent('skyfront-comms-review',{detail:'victory'})));await expect(result).toBeVisible({timeout:15000});};
 await win();
 const lineups=await page.locator('#matchDecks .resultUnit').evaluateAll(es=>es.map(e=>e.getAttribute('title')));
 expect(lineups).toHaveLength(10);
 // Storage may have changed in another tab; preserve the actual match, not it.
 await page.evaluate(()=>{localStorage.setItem('skyfront.armyDeck',JSON.stringify(['infantry','tank','artillery','aa','repair']));localStorage.setItem('skyfront.opponentMode','mirror');});
 await page.locator('#replay').click();
 // No additional Hub input: the same flight deck starts automatically.
 await expect(hub).toHaveAttribute('data-departure','mech',{timeout:35000});
 await expect(hub).toHaveAttribute('data-dock-frame',frame);
 await expect(game).toHaveCount(0);
 await expect(skip).toBeVisible();
 // Real storyboard canvas on the carrier (not a legacy battle overlay).
 await expect(hub.locator('canvas.dep-board[data-ready]')).toHaveCount(1);
 if(frame==='bastion')await skip.click();
 await expect(game).toHaveAttribute('data-sortie-phase','playing',{timeout:35000});
 await expect(game).toHaveAttribute('data-sortie-source','flight-deck');
 await expect(game).toHaveAttribute('data-player-frame',frame);
 await expect(game).toHaveAttribute('data-sortie-audio','carried');
 await expect(game).not.toHaveAttribute('data-sortie-shot',/.+/);
 await expect(skip).toHaveCount(0);
 await expect(result).toBeHidden();
 await expect(page.locator('#matchTime')).toHaveText(/^6:5[5-9]$|^7:00$/);
 await expect(page.locator('#hp')).toHaveText(frame==='bastion'?'175/175':'150/150');
 await win();
 expect(await page.locator('#matchDecks .resultUnit').evaluateAll(es=>es.map(e=>e.getAttribute('title')))).toEqual(lineups);
 expect(await page.evaluate(()=> (window as any).__rematchAudioContexts)).toBe(1);
 expect(navigations).toBe(1);expect(errors).toEqual([]);
});


test('opt-in Vanguard vs Bastion uses a distinct live rival and unchanged player HP',async({page})=>{
 test.setTimeout(90000);
 await page.goto('/game.html?prepare=1&rival=bastion');
 const game=page.locator('#game');
 await expect(page.locator('#deckDialog')).toBeVisible({timeout:30000});
 await expect(page.locator('#deckDialog .deckHead small')).toContainText('VS BASTION');
 await expect(game).toHaveAttribute('data-rival-frame','bastion');
 await expect(game).toHaveAttribute('data-rival-base-hp','175');
 await page.locator('#deckLaunch').click();
 await expect(page.locator('.live-sortie-skip')).toBeVisible({timeout:30000});
 await page.locator('.live-sortie-skip').click();
 await expect(game).toHaveAttribute('data-session','match',{timeout:30000});
 await expect(page.locator('#hp')).toHaveText('150/150');
 await expect(page.locator('#rivalStatus')).toContainText('BASTION',{timeout:15000});
});

test('BASTION isolated field test starts a real match and fires Full Salvo from battle HUD',async({page},info)=>{
 test.setTimeout(120000);
 await page.goto('/game-astra.html?model=bastion&battle=1&camera=battle');
 const game=page.locator('#game'),special=page.locator('#missile');
 await expect(page.locator('#deckDialog')).toBeVisible({timeout:30000});
 await page.locator('#deckLaunch').click();
 await expect(game).toHaveAttribute('data-session','match',{timeout:20000});
 await expect(game).toHaveAttribute('data-airframe','bastion');
 await expect(game).toHaveAttribute('data-rival-frame','vanguard');
 await expect(page.locator('#hp')).toHaveText('175/175');
 await expect(game).toHaveAttribute('data-production-match','false');
 await expect(page.locator('#matchTime')).not.toHaveText('7:00',{timeout:20000});
 await expect(page.locator('#cards .unitCard')).toHaveCount(5);
 await page.locator('#transform').click();
 await expect(special).toHaveAttribute('data-state','ready',{timeout:20000});
 await expect(page.locator('#missileLabel')).toHaveText('FULL SALVO');
 const b=await special.boundingBox();expect(b).not.toBeNull();
 await page.mouse.move(b!.x+b!.width/2,b!.y+b!.height/2);
 await page.mouse.down();
 await expect(page.locator('#salvoTactical')).toHaveAttribute('data-phase','aim',{timeout:10000});
 if(info.project.name==='mobile'){await expect(page.locator('#salvoTactical')).toBeHidden();await expect(special).toHaveAttribute('data-state','active');await page.mouse.move(b!.x+b!.width/2-20,b!.y+b!.height/2-12);}else await expect(page.locator('#salvoTactical')).toBeVisible();
 await page.mouse.up();
 await expect(page.locator('#salvoTactical')).toHaveAttribute('data-phase','fire',{timeout:10000});
 if(info.project.name==='mobile')await expect(page.locator('#salvoTactical')).toBeHidden();
 await expect(special).toHaveAttribute('data-state','cooling',{timeout:30000});
 await expect(page.locator('#missileBadge')).toContainText('s');
 await page.screenshot({path:'test-results/bastion-field-'+info.project.name+'.png'});
});


test('Thor controller selects real upgrade cards and confirms with A',async({page})=>{
 await page.addInitScript(()=>{
  const buttons=Array.from({length:17},()=>({pressed:false,value:0,touched:false})),axes=[0,0,0,0];
  Object.defineProperty(navigator,'getGamepads',{configurable:true,value:()=>[{id:'Thor test',index:0,mapping:'',connected:true,buttons,axes}]});
  Object.assign(window,{__padButtons:buttons,__padAxes:axes});
 });
 await page.goto('/game.html');
 await expect(page.locator('#game')).toHaveAttribute('data-session','playground');
 await expect(page.locator('#hp')).toHaveText('150/150');
 const press=async(n:number)=>{await page.evaluate(i=>{const b=(window as any).__padButtons[i];b.pressed=true;b.value=1;},n);await page.waitForTimeout(180);await page.evaluate(i=>{const b=(window as any).__padButtons[i];b.pressed=false;b.value=0;},n);await page.waitForTimeout(180);};
 await page.locator('#lab').click();
 // The existing developer fixture grants real offers in Playground. Production CSS
 // intentionally hides its upgrade HUD; reveal only this panel for the browser test.
 await page.addStyleTag({content:'#game.practice #heroChoices:not([hidden]){display:block!important}'});
 const debug=page.locator('#heroDebug');
 await debug.evaluate(n=>(n as HTMLElement).click());
 await expect(page.locator('#heroChoices')).toBeVisible();
 await expect(page.locator('#choiceCards button.heroCard')).toHaveCount(3);
 await press(15);
 await expect(page.locator('#choiceCards [data-pad-selected]')).toHaveCount(1);
 await page.evaluate(()=>{(window as any).__padAxes[0]=1;});
 await page.waitForTimeout(180);
 await page.evaluate(()=>{(window as any).__padAxes[0]=0;});
 await page.waitForTimeout(180);
 await expect(page.locator('#choiceCards [data-pad-selected]')).toHaveCount(1);
 await expect(page.locator('#padChoiceHelp')).toBeVisible();
 await expect(page.locator('#padChoiceHelp [data-pad-key=A]')).toHaveCSS('background-color','rgb(197, 75, 81)');
 await expect(page.locator('#padChoiceHelp [data-pad-key=B]')).toHaveCSS('background-color','rgb(227, 186, 82)');
 await expect(page.locator('#practiceSalvo .pad-action-key')).toBeVisible();
 await expect(page.locator('#practiceSalvo .pad-action-key')).toHaveText('RT');
 await expect(page.locator('#transform .pad-action-key')).toBeVisible();
 await expect(page.locator('#transform .pad-action-key')).toHaveText('LB');
 await expect(page.locator('#choiceCards [data-pad-selected]')).toHaveCSS('outline-style','none');
 await page.screenshot({path:test.info().outputPath('thor-pad-upgrades.png')});
 await press(0);
 await expect(page.locator('#heroChoices')).toBeHidden();
 await expect(page.locator('#heroBuildTrack .build-pip:not([data-branch=empty])')).toHaveCount(1);
 await expect(page.locator('#heroBuildTrack .build-pip')).toHaveCount(5);
 await press(9);
 await expect(page.locator('#panel')).toBeVisible();
 await expect(page.locator('#panel .pad-menu-help [data-pad-key=A]')).toBeVisible();
 await page.screenshot({path:test.info().outputPath('thor-pad-menu.png')});
 await press(1);
 await expect(page.locator('#panel')).toBeHidden();
});

test('Wingman Lab A2 panel review preserves camera and renders four seam versions',async({page},info)=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto('/wingman.html?stripes=edge-flow');
 await expect(page.locator('body')).toHaveAttribute('data-ready','true',{timeout:30000});
 await expect(page.locator('body')).toHaveAttribute('data-panels','key');
 await page.screenshot({path:info.outputPath('a2-key-formation.png')});
 await page.locator('#burn').click();await page.locator('#close').click();
 await expect(page.locator('body')).toHaveAttribute('data-view','lead');
 await page.screenshot({path:info.outputPath('a2-key-close.png')});
 await page.locator('#panels').click();await expect(page.locator('body')).toHaveAttribute('data-panels','old');
 await page.screenshot({path:info.outputPath('a2-old-close.png')});
 await page.locator('#panels').click();await expect(page.locator('body')).toHaveAttribute('data-panels','refined');
 await page.screenshot({path:info.outputPath('a2-refined-close.png')});
 await page.locator('#panels').click();await expect(page.locator('body')).toHaveAttribute('data-panels','minimal');await page.locator('#top').click();
 await page.screenshot({path:info.outputPath('a2-minimal-top.png')});
 await page.locator('#panels').click();await expect(page.locator('body')).toHaveAttribute('data-panels','key');
 await page.screenshot({path:info.outputPath('a2-key-top.png')});
 await page.locator('[data-stripes="edge-pair"]').click();await expect(page.locator('#panels')).toBeDisabled();
 await page.locator('[data-stripes="edge-flow"]').click();await expect(page.locator('#panels')).toBeEnabled();
 expect(errors).toEqual([]);
});

test('single document keeps one audio context through title, Hub, sortie, and return',async({page},info)=>{
 test.setTimeout(180000);
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 let navigations=0;page.on('framenavigated',frame=>{if(frame===page.mainFrame())navigations++;});
 await page.addInitScript(()=>{
  const C=window.AudioContext;
  const probe={contexts:0,token:Math.random().toString(36),gesture:false,fadeStops:0,confirmed:false};
  Object.defineProperty(window,'__runtimeProbe',{value:probe});
  const resume=C.prototype.resume;C.prototype.resume=function(){if(!probe.gesture)return Promise.reject(Error('activation required'));return resume.call(this);};
  const stop=AudioBufferSourceNode.prototype.stop;AudioBufferSourceNode.prototype.stop=function(when=0){if(when-this.context.currentTime>.9)probe.fadeStops++;return stop.call(this,when);};
  window.AudioContext=new Proxy(C,{construct(target,args){probe.contexts++;return Reflect.construct(target,args);}});
  document.addEventListener('pointerup',()=>{probe.gesture=true;},{capture:true});
  document.addEventListener('click',()=>{probe.gesture=true;},{capture:true});
  new MutationObserver(()=>{if(document.documentElement.dataset.sortieCommand==='confirmed')probe.confirmed=true;}).observe(document,{subtree:true,attributes:true,attributeFilter:['data-sortie-command']});
 });
 await page.goto('/?preview=title');
 const html=page.locator('html');
 const assertMatte=async()=>{const q=await page.evaluate(()=>[getComputedStyle(document.documentElement).backgroundColor,getComputedStyle(document.body).backgroundColor,getComputedStyle(document.documentElement,'::after').backgroundColor,document.querySelector('meta[name="theme-color"]')?.getAttribute('content')]);expect(q).toEqual(['rgb(7, 16, 27)','rgb(7, 16, 27)','rgb(7, 16, 27)','#07101b']);};
 await expect(html).toHaveAttribute('data-runtime-scene','opening',{timeout:30000});
 await expect(page.locator('#title-start')).toBeVisible({timeout:45000});await expect(page.locator('#airlift')).toHaveAttribute('data-vanguard-model','astra-07');await expect(page.locator('#airlift')).toHaveAttribute('data-vanguard-livery','a2-key');await expect(page.locator('#airlift')).toHaveAttribute('data-escort-serials','02,03');await assertMatte();await expect(page.locator('#lettertop,#letterbottom')).toHaveCount(0);
 await expect(page.locator('#stage')).toHaveAttribute('data-cast-review','v2-breeze-u4');
 await expect(page.locator('#title-pilot')).toHaveAttribute('data-rig','ash-2');
 await expect(page.locator('#title-operator')).toHaveAttribute('data-rig','rose-4');
 await expect(page.locator('#slate')).toHaveCount(0);
 const token=await page.evaluate(()=> (window as any).__runtimeProbe.token);
 await page.locator('#title-start').click();
 await expect(html).toHaveAttribute('data-runtime-scene','hub',{timeout:30000});
 await expect(page.locator('#hangar')).toHaveAttribute('data-ready','true',{timeout:30000});await expect(page.locator('#hangar')).toHaveAttribute('data-vanguard-model','vf01-r43');await expect(page.locator('#hangar')).toHaveAttribute('data-escort-serials','02,03');await assertMatte();
 await expect(page.locator('#hangar')).toHaveAttribute('data-hub-music','playing',{timeout:30000});
 await expect(page.locator('#stage')).toHaveCount(0);
 await expect(page.locator('#hangar')).toHaveAttribute('data-operator-live','ready',{timeout:25000});
 await expect(page.locator('#operator-live')).toHaveAttribute('data-rig','rose-4');
 await expect(page.locator('#hangar[data-ui=mr][data-bay-detail=dock] .bridge-officer')).toBeVisible();
 await page.screenshot({path:info.outputPath('hub-parked-r7.png')});
 await page.locator('#mission').click();await page.locator('#hub-deck-edit').click();
 await page.locator('#hub-deck-preset').click();await page.locator('[data-choice="heavy"]').click();
 await page.locator('#hub-deck [data-slot="1"]').click();await page.locator('#hub-deck [data-reserve="tank"]').click();
 await page.locator('#hub-deck-done').click();
 await page.screenshot({path:'test-results/runtime-hub-'+info.project.name+'.png'});
 const fadesBefore=await page.evaluate(()=> (window as any).__runtimeProbe.fadeStops);
 await page.locator('#sortie').click();
 await expect(html).toHaveAttribute('data-runtime-departure',/waiting|cover/);await expect(page.locator('#runtime-departure span')).toHaveCount(0);
 await expect(html).toHaveAttribute('data-runtime-scene','battle',{timeout:30000});
 await expect(page.locator('#game')).toHaveAttribute('data-session','match',{timeout:25000});await expect(page.locator('#game')).toHaveAttribute('data-vanguard-model','vf01-r43');await expect(page.locator('#game')).toHaveAttribute('data-airframe','astra-07');
 await expect(page.locator('#game')).toHaveAttribute('data-sortie-phase','cinematic',{timeout:25000});
 await expect(page.locator('#game')).toHaveAttribute('data-sortie-audio','running',{timeout:15000});
 await expect(html).toHaveAttribute('data-runtime-departure-source','hub-frame');
 expect(await page.evaluate(()=> (window as any).__runtimeProbe.confirmed)).toBe(true);
 await expect.poll(()=>page.evaluate(()=> (window as any).__runtimeProbe.fadeStops)).toBeGreaterThan(fadesBefore);
 await expect(page.locator('#hangar')).toHaveCount(0);await expect(page.locator('.live-sortie-skip .skip-skin')).toHaveCount(1);await expect(page.locator('.live-sortie-note')).toHaveCount(0);
 expect(await page.locator('#cards [data-card]').evaluateAll(es=>es.map(e=>(e as HTMLElement).dataset.card))).toEqual(['infantry','tank','helicopter','rocket','repair']);
 await page.locator('.live-sortie-skip').click();
 await expect(page.locator('#game')).toHaveAttribute('data-sortie-phase','playing',{timeout:25000});await assertMatte();
 await page.screenshot({path:'test-results/runtime-battle-'+info.project.name+'.png'});
 await page.locator('#lab').click();await expect(page.locator('#panelTitle')).toHaveText('Mission paused');
 await expect(page.locator('#game')).toHaveAttribute('data-mission-paused','true');
 await expect(page.locator('#lab-overlays')).toBeHidden();await expect(page.locator('#reset')).toBeHidden();
 await page.locator('#missionResume').click();await expect(page.locator('#game')).toHaveAttribute('data-mission-paused','false');
 await page.locator('#lab').click();await page.locator('#returnTitle').click();await expect(page.locator('#missionConfirm')).toBeVisible();
 await page.locator('#missionStay').click();await expect(page.locator('#missionConfirm')).toBeHidden();
 await page.locator('#returnTitle').click();await page.locator('#missionLeave').click();
 await expect(html).toHaveAttribute('data-runtime-scene','hub',{timeout:30000});
 await expect(page.locator('#hangar')).toHaveAttribute('data-ready','true',{timeout:30000});await assertMatte();
 await expect(page.locator('#hangar')).toHaveAttribute('data-hub-music','playing',{timeout:30000});
 await expect(page.locator('#game')).toHaveCount(0);
 await expect(page.locator('#hangar[data-ui=mr][data-bay-detail=dock] .bridge-officer')).toBeVisible();
 expect(await page.evaluate(()=> (window as any).__runtimeProbe.token)).toBe(token);
 expect(await page.evaluate(()=> (window as any).__runtimeProbe.contexts)).toBe(1);
 expect(navigations).toBe(1);expect(errors).toEqual([]);
});

test('Vanguard rises on title entry and returns to the dock after battle',async({page})=>{
 test.setTimeout(120000);
 await page.addInitScript(()=>{
  const entries=new Map<Element,number>();
  const sounds=new Set<Element>();
  Object.defineProperty(window,'__arrivalEntries',{value:{entries,sounds}});
  const start=AudioBufferSourceNode.prototype.start;
  AudioBufferSourceNode.prototype.start=function(when,offset,duration){
   const hub=document.querySelector('#hangar[data-hub-arrival=rising]');
   if(hub&&Math.abs((this.buffer?.duration??0)-2.76)<.001&&(offset??0)>=.49)sounds.add(hub);
   return Reflect.apply(start,this,arguments);
  };
  new MutationObserver(()=>{
   const hub=document.querySelector<HTMLElement>('#hangar[data-ready=true][data-hub-arrival=rising]');
   if(hub&&!entries.has(hub))entries.set(hub,Number(hub.dataset.frameY));
  }).observe(document,{subtree:true,attributes:true,attributeFilter:['data-ready','data-hub-arrival']});
 });
 await page.goto('/?preview=title');
 await expect(page.locator('#title-start')).toBeVisible({timeout:45000});
 await page.locator('#title-start').click();
 const hub=page.locator('#hangar');
 await expect(hub).toHaveAttribute('data-hub-arrival','settled',{timeout:30000});
 const {lowered,parked}=await hub.evaluate(el=>({lowered:(window as any).__arrivalEntries.entries.get(el),parked:Number((el as HTMLElement).dataset.frameY)}));
 expect(lowered).toBeGreaterThan(parked+.2);
 expect(await hub.evaluate(el=>(window as any).__arrivalEntries.sounds.has(el))).toBe(true);
 await expect(hub).toHaveAttribute('data-optical-id','scan');
 await page.locator('#sortie').click();
 await page.getByRole('button',{name:'Skip sortie to battle'}).click();
 await expect(page.locator('#game')).toHaveAttribute('data-sortie-phase','playing',{timeout:35000});
 await page.locator('#lab').click();
 await page.locator('#returnTitle').click();
 await page.locator('#missionLeave').click();
 await expect(hub).toHaveAttribute('data-hub-arrival','settled',{timeout:30000});
 expect(await hub.evaluate(el=>(window as any).__arrivalEntries.entries.has(el))).toBe(true);
 await expect(hub).toHaveAttribute('data-lift','ready');
});

test('VR Simulator retains the exact Ready Room source through entry and exit',async({page},info)=>{
 test.setTimeout(120000);
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await page.addInitScript(()=>{const start=AudioBufferSourceNode.prototype.start;const p={readyRoomStarts:0};Object.defineProperty(window,'__readyRoomProbe',{value:p});AudioBufferSourceNode.prototype.start=function(...args:Parameters<AudioBufferSourceNode['start']>){if(this.loop&&this.buffer&&Math.abs(this.buffer.duration-213.9335)<.6)p.readyRoomStarts++;return start.apply(this,args);};});
 await page.goto('/?preview=title');await page.locator('#title-start').click({timeout:45000});
 const hub=page.locator('#hangar');await expect(hub).toHaveAttribute('data-ready','true',{timeout:30000});await expect(hub).toHaveAttribute('data-hub-music','playing',{timeout:30000});
 const source=await hub.getAttribute('data-hub-music-source'),clock=await hub.getAttribute('data-hub-music-started-at');
 await page.locator('#training').click();await page.locator('#sortie').click();
 const game=page.locator('#game');await expect(game).toHaveAttribute('data-training','vr',{timeout:30000});await expect(game).toHaveAttribute('data-vanguard-model','vf01-r43');await expect(game).toHaveAttribute('data-airframe','astra-07');await expect(game).toHaveAttribute('data-session','playground');await expect(game).toHaveAttribute('data-hub-music','playing');
 await expect(game).toHaveAttribute('data-sim-build','ready',{timeout:15000});await expect(page.locator('#sim-build')).toBeHidden();
 await expect(game).toHaveAttribute('data-hub-music-source',source!);await expect(game).toHaveAttribute('data-hub-music-started-at',clock!);
 await expect(page.locator('#practiceTargets')).toBeVisible();await expect(page.locator('#practiceSalvo')).toBeVisible();await page.locator('#practiceTargets').click();await expect(page.locator('#practiceTargetCount')).not.toHaveText('0');
 await page.screenshot({path:'test-results/vr-simulator-'+info.project.name+'.png'});
 await page.locator('#startBattle').click();await expect(hub).toHaveAttribute('data-ready','true',{timeout:30000});await expect(hub).toHaveAttribute('data-view','simulator');await expect(hub).toHaveAttribute('data-hub-music','playing');
 await expect(hub).toHaveAttribute('data-hub-music-source',source!);await expect(hub).toHaveAttribute('data-hub-music-started-at',clock!);
 expect(await page.evaluate(()=> (window as any).__readyRoomProbe.readyRoomStarts)).toBe(1);expect(errors).toEqual([]);
});

test('VR entry renders its staged construction and honors reduced motion',async({page},info)=>{
 await page.addInitScript(()=>{const phases:string[]=[];Object.defineProperty(window,'__simPhases',{value:phases});new MutationObserver(()=>{const v=document.getElementById('game')?.dataset.simBuild;if(v&&phases.at(-1)!==v)phases.push(v);}).observe(document,{subtree:true,childList:true,attributes:true,attributeFilter:['data-sim-build']});});
 await page.goto('/game.html?sim=1');const game=page.locator('#game');await expect(game).toHaveAttribute('data-sim-build','ready',{timeout:20000});
 expect(await page.evaluate(()=>(window as any).__simPhases)).toEqual(expect.arrayContaining(['link','grid','structure','materialize','sync','ready']));
 await expect(page.locator('#sim-build')).toBeHidden();expect(await page.locator('#practiceTargets').evaluate(e=>e.closest('[inert]')===null)).toBe(true);
 await page.screenshot({path:'test-results/vr-combat-camera-'+info.project.name+'.png'});
 await page.emulateMedia({reducedMotion:'reduce'});await page.reload();await expect(game).toHaveAttribute('data-sim-build','ready',{timeout:20000});expect(await page.evaluate(()=>(window as any).__simPhases)).toEqual(['ready']);
});

test('Simulator course selection defaults to free and rebuilds a selected program without changing music source',async({page})=>{
 test.setTimeout(120000);await page.goto('/?preview=title');await page.locator('#title-start').click({timeout:45000});const hub=page.locator('#hangar');await expect(hub).toHaveAttribute('data-ready','true',{timeout:30000});await page.locator('#training').click();await expect(hub).toHaveAttribute('data-course','free');await expect(page.locator('#sortie')).toHaveAttribute('href','./game.html?sim=1');await page.locator('#hub-course-edit').click();await expect(page.locator('#hub-course [data-course=free]')).toHaveAttribute('aria-pressed','true');await page.locator('#hub-course [data-course=flight]').click();await page.locator('#hub-course-done').click();await expect(page.locator('#sortie')).toHaveAttribute('href','./game.html?sim=1&course=flight');await page.locator('#sortie').click();const game=page.locator('#game');await expect(game).toHaveAttribute('data-sim-build','ready',{timeout:30000});await expect(game).toHaveAttribute('data-course','flight');await expect(page.locator('#practiceTargetCount')).toHaveText('0');await expect(game).toHaveAttribute('data-hub-music','playing',{timeout:30000});const source=await game.getAttribute('data-hub-music-source');await page.locator('#lab').click();await page.locator('#sim-course-select').selectOption('weapons');await page.locator('#sim-course-apply').click();await expect(game).toHaveAttribute('data-sim-build','ready',{timeout:15000});await expect(game).toHaveAttribute('data-course','weapons');await expect(page.locator('#practiceTargetCount')).toHaveText('4');await expect(game).toHaveAttribute('data-hub-music-source',source!);
});

test('Simulator tactical airlift completes from actual controls and persists its course check',async({page})=>{
 test.setTimeout(90000);await page.goto('/game.html?sim=1&course=airlift');const game=page.locator('#game');await expect(game).toHaveAttribute('data-sim-build','ready',{timeout:25000});await expect(game).toHaveAttribute('data-course-progress','0/4');await expect(page.locator('#sim-goals')).toBeVisible();await page.keyboard.press('c');await expect(game).toHaveAttribute('data-course-progress','1/4');await page.keyboard.down('d');try{await expect(game).toHaveAttribute('data-course-progress','2/4',{timeout:20000});}finally{await page.keyboard.up('d');}await page.keyboard.press('e');await expect(game).toHaveAttribute('data-course-progress','3/4',{timeout:8000});await expect(game).toHaveAttribute('data-course-complete','true',{timeout:25000});expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('skyfront.sim.completed.v1')??'[]'))).toContain('airlift');await page.locator('#startBattle').click();const hub=page.locator('#hangar');await expect(hub).toHaveAttribute('data-ready','true',{timeout:30000});await page.locator('#hub-course-edit').click();await expect(page.locator('#hub-course [data-course=airlift]')).toHaveAttribute('data-complete','true');await expect(page.locator('#hub-course [data-course=free]')).toHaveAttribute('data-complete','false');
});
