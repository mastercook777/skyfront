import {test,expect} from '@playwright/test';
test.afterEach(async({page},info)=>{if(info.status===info.expectedStatus)return;try{const diagnostics=await page.locator('#game').evaluate(el=>Object.fromEntries(Object.entries((el as HTMLElement).dataset).filter(([key])=>key.startsWith('sortie')||key.startsWith('comms'))),{},{timeout:2000});console.log('Failed battle entry diagnostics',JSON.stringify(diagnostics));}catch{/* preserve the original failure */}});
test('ordinary entry never mounts experiment',async({page})=>{
 await page.goto('/game.html');
 await expect(page.locator('#game')).toBeVisible({timeout:45000});
 await expect(page.locator('.lc-card')).toHaveCount(0);
 expect(await page.locator('#game').getAttribute('data-comms-experiment')).toBeNull();
});
for(const revision of ['r4','r8','r12','production'] as const)test('single document real sortie, comms, debrief and exit '+revision.toUpperCase(),async({page},info)=>{
 const pool=revision!=='r4',approved=revision==='r12'||revision==='production';
 test.setTimeout(180000);
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 let nav=0;page.on('framenavigated',f=>{if(f===page.mainFrame())nav++;});
 // Record the actual DOM state at cue changes, before the browser/test
 // driver can miss a short-lived frame. This is not a synthetic cue.
 await page.addInitScript(()=>{const probe:{start:number;end:number;text:string;faceHidden:boolean;phase:string|undefined}[]=[];(window as any).__arrivalProbe=probe;
  new MutationObserver(()=>{const game=document.getElementById('game'),card=game?.querySelector<HTMLElement>('#live-sortie .lc-card');if(game?.dataset.commsCue!=='op.arrival'||!card||card.hidden||probe.length)return;probe.push({start:Number(game.dataset.commsCueStart),end:Number(game.dataset.commsCueEnd),text:card.querySelector('.lc-subtitle')?.textContent??'',faceHidden:!!card.querySelector<HTMLElement>('.lc-face')?.hidden,phase:game.dataset.sortiePhase});}).observe(document,{subtree:true,attributes:true,attributeFilter:['data-comms-cue','hidden','data-sortie-phase']});
 });
 await page.goto(revision==='production'?'/?preview=title&commsReview=1':'/?preview=title&comms=1&commsReview=1'+(pool?'&voicePool='+revision:''));
 await expect(page.locator('#title-start')).toBeVisible({timeout:45000});await page.locator('#title-start').click();
 await expect(page.locator('#hangar')).toHaveAttribute('data-ready','true',{timeout:35000});
 await page.locator('#mission').click();await page.locator('#sortie').click();
 const game=page.locator('#game');
 await expect(game).toHaveAttribute('data-comms-experiment','ready',{timeout:35000});
 await expect(game).toHaveAttribute('data-comms-voices',pool?'23':'15',{timeout:15000});
 await expect(game).toHaveAttribute('data-comms-portraits','2');await expect(game).toHaveAttribute('data-comms-portrait-errors','{}');
 await expect(game).toHaveAttribute('data-sortie-started','true',{timeout:45000});expect(await game.getAttribute('data-sortie-fallback')).toBeNull();
 await expect(game).toHaveAttribute('data-comms-cue','op.launch',{timeout:20000});if(approved){const scheduled=await game.getAttribute('data-sortie-voice-scheduled');expect(scheduled?.split(',')).toEqual(expect.arrayContaining(['op.launch','pilot.launch','op.arrival']));}
 const cut=page.locator('#live-sortie .lc-card');
 await expect(cut).toBeVisible();await expect(cut).toHaveAttribute('data-cut','c08');await expect(game).toHaveAttribute('data-sortie-warning-count','5');await expect(cut.locator('.lc-face')).toBeVisible();
 if(approved){await expect(page.locator('#live-sortie')).toHaveAttribute('data-composition','diagonal');expect(await cut.locator('.lc-face').evaluate(e=>({x:(e as HTMLElement).offsetLeft,y:(e as HTMLElement).offsetTop}))).toEqual({x:0,y:0});await expect(cut.locator('.lc-subtitle')).toHaveText("Vanguard, you're cleared for launch.");expect(Number(await game.getAttribute('data-comms-cue-end'))).toBeCloseTo(3.626,2);}
 expect(Number(await game.getAttribute('data-comms-cue-start'))).toBeCloseTo(1.25,2);await expect(game).toHaveAttribute('data-sortie-green','false');await page.screenshot({path:'test-results/comms-c08-operator-'+info.project.name+'.png'});
 await expect(game).toHaveAttribute('data-comms-cue','pilot.launch',{timeout:10000});
 await expect(cut).toHaveAttribute('data-mirror','false');await expect(game).toHaveAttribute('data-sortie-green','false');await expect(game).toHaveAttribute('data-sortie-shot','red-standby');await expect(game).toHaveAttribute('data-sortie-transition-seen','true');await expect(cut.locator('.lc-face')).toBeVisible();
  const pilot=await cut.locator('.lc-face canvas').evaluate(e=>new DOMMatrixReadOnly(getComputedStyle(e).transform).a);
 expect(pilot).toBeGreaterThan(0);
 if(approved){await expect(game).toHaveAttribute('data-sortie-standby-thrust','0.24');await expect(page.locator('.c06-throttle-cut')).toBeVisible();const g=await page.evaluate(()=>{const root=document.querySelector<HTMLElement>('#live-sortie')!,face=root.querySelector<HTMLElement>('.lc-face')!,throttle=root.querySelector<HTMLElement>('.c06-throttle-cut')!;return {faceLeft:face.offsetLeft,faceTop:face.offsetTop,faceRight:face.offsetLeft+face.offsetWidth,throttleLeft:throttle.offsetLeft,throttleRight:throttle.offsetLeft+throttle.offsetWidth,throttleBottom:throttle.offsetTop+throttle.offsetHeight,rootWidth:root.clientWidth,rootHeight:root.clientHeight};});expect(g.faceLeft).toBe(0);expect(g.faceTop).toBe(0);expect(g.throttleLeft).toBeGreaterThan(g.faceRight);expect(Math.abs(g.throttleRight-g.rootWidth)).toBeLessThanOrEqual(1);expect(Math.abs(g.throttleBottom-g.rootHeight)).toBeLessThanOrEqual(1);await expect(game).toHaveAttribute('data-sortie-throttle-motion-seen','true',{timeout:3000});await page.screenshot({path:'test-results/comms-r12-paired-action-'+info.project.name+'.png'});}
 await expect(game).toHaveAttribute('data-sortie-throttle-seen','true',{timeout:5000});
 await expect(game).toHaveAttribute('data-sortie-green','true',{timeout:5000});
 await expect(game).toHaveAttribute('data-sortie-impact-seen','true');if(approved){await expect(game).toHaveAttribute('data-sortie-impact-mode','translation');await expect(game).toHaveAttribute('data-sortie-dust-seen','true',{timeout:5000});expect(await page.locator('.live-sortie-stage').evaluate(e=>e.style.transform)).toBe('');}await expect(game).toHaveAttribute('data-sortie-throttle-green-seen','true');await expect(page.locator('.c06-throttle-cut')).toBeHidden();if(approved){await expect(cut).toBeHidden();expect(Number(await game.getAttribute('data-sortie-launch-thrust'))).toBeGreaterThanOrEqual(.24);}
 // The paired-action frame already captures the pilot. Do not synchronously
 // read back the GPU during the brief's narrow real-time onset window.
 await page.waitForFunction(()=>((window as any).__arrivalProbe??[]).length===1,{},{timeout:15000});
 const brief=await page.evaluate(()=> (window as any).__arrivalProbe[0] as {start:number;end:number;text:string;faceHidden:boolean;phase:string});
 expect(brief.faceHidden).toBe(true);expect(brief.text).toBe('Secure the outposts. Push toward enemy HQ.');expect(brief.start).toBeCloseTo(8.228,2);expect(brief.end).toBeLessThan(11.426);expect(brief.phase).toBe('cinematic');
 if(await game.getAttribute('data-comms-cue')==='op.arrival')await page.screenshot({path:'test-results/comms-c08-dive-'+info.project.name+'.png'});
 await expect(game).toHaveAttribute('data-sortie-phase','live-entry',{timeout:15000});
 await expect(cut).toBeHidden();expect(await game.getAttribute('data-comms-cue')).toBeNull();
 await expect(game).toHaveAttribute('data-sortie-phase','playing',{timeout:30000});
 const fire=async(detail:string)=>page.evaluate(detail=>window.dispatchEvent(new CustomEvent('skyfront-comms-review',{detail})),detail);
 await fire('hq-attack');await expect(game).toHaveAttribute('data-comms-cue','op.hq.attack',{timeout:15000});
 const box=page.locator('#game>.lc-card');await expect(box).toBeVisible();
 const geometry=await page.evaluate(()=>{const r=document.querySelector<HTMLElement>('.lc-card')!,h=document.querySelector<HTMLElement>('#heroHud')!,g=document.querySelector<HTMLElement>('#game')!,lower=document.querySelector<HTMLElement>(g.classList.contains('touch-layout')?'#stick':'.telemetry')!;return {left:r.offsetLeft,heroLeft:h.offsetLeft,width:r.offsetWidth,heroWidth:h.offsetWidth,top:r.offsetTop,heroBottom:h.offsetTop+h.offsetHeight,bottom:r.offsetTop+r.offsetHeight,lowerTop:lower.offsetTop};});
 expect(geometry.left).toBe(geometry.heroLeft);expect(geometry.width).toBe(geometry.heroWidth);expect(geometry.top).toBeGreaterThan(geometry.heroBottom);expect(geometry.bottom).toBeLessThanOrEqual(geometry.lowerTop);
 await page.screenshot({path:'test-results/comms-battle-'+info.project.name+'.png'});
 await expect(game).not.toHaveAttribute('data-comms-cue','op.hq.attack',{timeout:10000});
 await fire('rival-shotdown');await expect(game).toHaveAttribute('data-comms-cue','pilot.takedown',{timeout:10000});if(pool)await expect(game).toHaveAttribute('data-comms-variant',approved?/^pilot\.takedown\.(a|b|c1)$/:/^pilot\.takedown\.[abc]$/);await expect(box.locator('.lc-subtitle')).toHaveText(pool?/^(How's that\?!|Not this time!|Now that's a fight!)$/: 'Got him!');
 await expect(game).not.toHaveAttribute('data-comms-cue','pilot.takedown',{timeout:10000});
 await fire('hero-critical');await expect(game).toHaveAttribute('data-comms-cue','op.hero.critical',{timeout:10000});await expect(box.locator('.lc-subtitle')).toHaveText(pool?/^(Watch out! You're taking too much damage!|Vanguard, you're in serious trouble!)$/:"Watch out! You're taking too much damage!");
 await fire('hero-shotdown');await expect(game).toHaveAttribute('data-comms-cue','pilot.shotdown',{timeout:10000});await expect(box.locator('.lc-subtitle')).toHaveText(approved?/^(Damn it! I'm going down!|Damn! They got me!)$/:pool?/^(Damn it! I'm going down!|No! Not like this!)$/:"I'm hit! Going down!");
 await fire('victory');await expect(page.locator('#matchEnd')).toBeVisible({timeout:15000});await expect(page.locator('#matchResult')).toHaveText('VICTORY');await expect(game).toHaveAttribute('data-comms-cue','op.victory',{timeout:10000});
 await expect(page.locator('#matchEnd .lc-card')).toBeVisible();await expect(page.locator('#copyBattleReport')).toBeVisible();await expect(page.locator('#returnPractice')).toBeVisible();await page.screenshot({path:'test-results/comms-result-'+info.project.name+'.png'});
 await page.locator('#returnPractice').click();await expect(page.locator('#hangar')).toHaveAttribute('data-ready','true',{timeout:35000});await expect(page.locator('.lc-card')).toHaveCount(0);
 expect(nav).toBe(1);expect(errors).toEqual([]);
});
