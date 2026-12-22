import {campaignRelease,chinese} from './campaign-release';
import {mountCampaignReset} from './campaign-reset';
import {bounded,fetchOpeningAudio,decodeAssetImage,prewarmHub} from './asset-network';
// Title CSS is embedded in the release HTML by Vite.
import {landscapeSurface,logicalDelta} from './immersive';
import {TitleCast,useStaticCast} from './sortie-title-cast';
import {sceneCanvas} from './scene-webgl';
import {SortieAnimatic} from './sortie-animatic';
import {releasePaintPose} from './sortie-salvo-cutin';
import {SORTIE_END,sortieShot,ease,clamp,lampLevel,sortieAudioOffset,launchProgressAt,VOCAL_ENTRY,isAnimaticShot,titleReveal,titleMenuOnsets,TITLE_MENU_CUES,LAUNCH_END,openingSkipTarget} from './sortie-timeline';
import {renderLayeredLaunch,prepareLaunch} from './sortie-launch';
import {renderGuide,renderPilot,renderThrottle} from './sortie-clearance';
import {renderBow,highAirMotion} from './sortie-bow';
import {PreviewAudio} from './op-audio-clock';
import {transitionTo,prefetchScene,revealScene} from './scene-transit';
import {readTrack,writeTrack} from './op-local-audio';
import {SceneScope} from './scene-scope';
import type {OpeningV2} from './op-v2/direction';
export function mountOpening(scope:SceneScope,route=new URL(location.href),cut?:OpeningV2){
const openingRoot=document.getElementById('app')!;
const reel=cut?.reel;
const staticCast=!!cut||useStaticCast(route.searchParams,!!scope.runtime);
const $=<E extends HTMLElement>(id:string)=>(id==='app'?openingRoot:openingRoot.querySelector('#'+id)) as E;
const stage=$('stage'),scene=$('scene'),portrait=$('portrait'),flash=$('flash'),launch=$<HTMLCanvasElement>('launch'),pilot=$<HTMLImageElement>('pilot'),operator=$<HTMLImageElement>('operator');
const play=$<HTMLButtonElement>('play'),replay=$<HTMLButtonElement>('replay'),seek=$<HTMLInputElement>('seek'),file=$<HTMLInputElement>('file'),clear=$<HTMLButtonElement>('clear'),defaultMusic=$<HTMLButtonElement>('default-music'),status=$('status');
const fortressLayer=new Image(),gateLayer=new Image();fortressLayer.src=import.meta.env.BASE_URL+'op/sortie/fortress-bow.webp';gateLayer.src=import.meta.env.BASE_URL+'op/sortie/gate-bow.webp';
const planeLayer=new Image(),skyLayer=new Image(),tunnelLayer=new Image();if(!reel)tunnelLayer.src=import.meta.env.BASE_URL+'op/sortie/tunnel-painted.webp';planeLayer.src=import.meta.env.BASE_URL+(reel?'op/direction/airframe.webp':'op/sortie/plane-layer.webp');skyLayer.src=import.meta.env.BASE_URL+'op/sortie/sky-hd.webp';if(!cut){pilot.src=import.meta.env.BASE_URL+'op/pilot-overlay.webp';operator.src=import.meta.env.BASE_URL+'op/operator-overlay.webp';}
// Use one raster backing from the first frame, including readback in review tests.
const airliftCanvas=$<HTMLCanvasElement>('airlift');
const plate=$<HTMLImageElement>('animatic-plate'),veil=$<HTMLCanvasElement>('animatic-veil'),title=$('animatic-title');
const flightBack=$<HTMLCanvasElement>('flight-back');
let animatic:SortieAnimatic|null=null;
const compactLaunch=matchMedia('(pointer: coarse)').matches;
const ctx=launch.getContext('2d',{willReadFrequently:!compactLaunch})!;
const cockpitLayer=new Image();cockpitLayer.id='cockpit-layer';cockpitLayer.alt='';if(!reel)cockpitLayer.src=import.meta.env.BASE_URL+'op/cockpit-frame.webp';portrait.prepend(cockpitLayer);
const operatorPanel=document.createElement('div');operatorPanel.id='operator-panel';portrait.insertBefore(operatorPanel,operator);
const linkSignal=document.createElement('span');linkSignal.id='link-signal';linkSignal.innerHTML='<b></b><b></b><b></b><b></b><b></b>';portrait.querySelector('#comms')?.append(linkSignal);
const guideArt=new Image(),pilotArt=new Image(),operatorArt=new Image(),gripArt=new Image(),consoleArt=new Image(),releaseReady=new Image(),releasePressed=new Image();
guideArt.src=import.meta.env.BASE_URL+'op/sortie/guide-painted.webp';
if(!reel){pilotArt.src=import.meta.env.BASE_URL+(staticCast?'op/cast-v2/pilot-helmet.webp':'op/sortie/pilot-helmet.webp');operatorArt.src=import.meta.env.BASE_URL+(staticCast?'op/cast-v2/operator.webp':'op/sortie/operator-rose-p3.4.webp');}
if(!reel)gripArt.src=import.meta.env.BASE_URL+'op/sortie/throttle-grip.webp';if(!reel?.studio?.field)consoleArt.src=import.meta.env.BASE_URL+'op/sortie/throttle-console.webp';
releaseReady.src=import.meta.env.BASE_URL+'op/sortie/release-ready.webp';releasePressed.src=import.meta.env.BASE_URL+'op/sortie/release-pressed.webp';
const titlePilot=$<HTMLCanvasElement>('title-pilot'),titleOperator=$<HTMLCanvasElement>('title-operator');
const cast=cut?.cast(titlePilot,titleOperator)??[new TitleCast(titlePilot,0,import.meta.env.BASE_URL,staticCast),new TitleCast(titleOperator,1,import.meta.env.BASE_URL,staticCast)],reduceCast=matchMedia('(prefers-reduced-motion: reduce)');
const titleLogoArt=$<HTMLImageElement>('title-logo-art');
const logoReviewButtons=[$<HTMLButtonElement>('logo-a'),$<HTMLButtonElement>('logo-c')],logoJump=$<HTMLButtonElement>('logo-jump');
const logoReviewImages=['skyfront-logo-a-r6.svg','skyfront-logo-c-r2.svg'].map(file=>{const image=new Image();image.src=import.meta.env.BASE_URL+'op/title/'+file;return image;});
const logoReviewQuery=route.searchParams,production=logoReviewQuery.get('mode')==='game';
// Production Title return is a one-shot navigation request, never a sticky reload mode.
const reload=performance.getEntriesByType('navigation').some(e=>(e as PerformanceNavigationTiming).type==='reload');
const previewTitle=logoReviewQuery.get('preview')==='title'&&(!production||!reload||logoReviewQuery.get('campaignPreview')==='1');
if(!scope.runtime&&production&&logoReviewQuery.has('preview')){const clean=new URL(location.href);clean.searchParams.delete('preview');try{history.replaceState(history.state,'',clean.href);}catch{/* URL cleanup may be unavailable */}}
const SOUND_KEY='skyfront.opening.muted';
let muted=false,hasSoundPreference=false;
if(production){try{const saved=localStorage.getItem(SOUND_KEY);hasSoundPreference=saved==='1'||saved==='0';muted=saved==='1';}catch{/* session only */}}
const entryGate=$('entry-gate'),entryFallback=$('entry-fallback'),entryMessage=$('entry-message'),skipOP=$<HTMLButtonElement>('skip-op'),opSound=$<HTMLButtonElement>('op-sound');
let entryFailure='',entryProgress='LOADING',audioActive=false,unlocking=false,resumeOnVisible=false;
const app=$('app');
function layoutOpening(){
 if(!production)return;
 const vp=window.visualViewport,w=Math.round(vp?.width??innerWidth),h=Math.round(vp?.height??innerHeight),surface=landscapeSurface(w,h,true);
 app.dataset.rotation=surface.rotated?'clockwise':'native';
 const root=document.documentElement;root.dataset.sortieRotation=app.dataset.rotation;
 root.style.setProperty('--op-view-w',surface.width+'px');root.style.setProperty('--op-view-h',surface.height+'px');root.style.setProperty('--op-shift',w+'px');
}
if(production){document.documentElement.dataset.sortieMode='game';layoutOpening();scope.events(window).addEventListener('resize',layoutOpening);scope.events(window).addEventListener('orientationchange',layoutOpening);scope.events(window.visualViewport)?.addEventListener('resize',layoutOpening);scope.events(window).addEventListener('pageshow',layoutOpening);}
function selectReviewLogo(i:number){titleLogoArt.src=logoReviewImages[i].src;titleLogoArt.dataset.variant=i===0?'a':'c';openingRoot.querySelector('.title-logo-fx')!.toggleAttribute('hidden',i!==0);logoReviewButtons.forEach((button,index)=>button.setAttribute('aria-pressed',String(i===index)));}
selectReviewLogo(!production&&logoReviewQuery.get('logo')==='c'?1:0);
logoReviewButtons.forEach((button,i)=>button.onclick=()=>selectReviewLogo(i));

const campaignPreview=production&&logoReviewQuery.get('campaignPreview')==='1';
if(campaignRelease&&campaignPreview){
 if(chinese){
  $('title-menu').lang='zh-CN';
  $('title-menu').setAttribute('aria-label','主菜单');
  $('title-options').querySelector('.title-action-label')!.textContent='设置';
  $('title-replay').querySelector('.title-action-label')!.textContent='重播片头';
  const panel=$('title-options-panel');
  panel.lang='zh-CN';
  $('title-options-heading').textContent='设置';
  panel.querySelector('.title-panel-close')!.setAttribute('aria-label','关闭设置');
  $('title-music').previousElementSibling!.textContent='片头音乐';
  $('title-full').previousElementSibling!.textContent='显示';
  $('title-full').textContent='全屏';
  panel.querySelector('.title-panel-footer button')!.textContent='返回';
 }
 const row=document.createElement('div');row.className='title-option-row';
 row.innerHTML='<span>'+(chinese?'语言':'LANGUAGE')+'</span><button type="button">'+(chinese?'切换为英语':'USE CHINESE')+'</button>';
 row.querySelector('button')!.onclick=()=>{
  const url=new URL(location.href);url.searchParams.set('lang',chinese?'en':'zh');
  location.replace(url.href);
 };
 $('title-option-status').before(row);
 mountCampaignReset($<HTMLDialogElement>('title-options-panel'));
}
if(campaignPreview){
 const start=$<HTMLAnchorElement>('title-start'),campaign=start.cloneNode(true) as HTMLAnchorElement;
 campaign.id='title-campaign';campaign.href=logoReviewQuery.has('storyEntry')?'./lifeline.html':'./hangar.html?campaignPrep=1&view=operation';campaign.querySelector('.title-action-label')!.textContent=chinese?'战役':'CAMPAIGN';
 // Cloned SVG gradients need unique IDs and local references.
 for(const node of campaign.querySelectorAll<HTMLElement>('[id]')){const old=node.id;node.id='campaign-'+old;for(const el of campaign.querySelectorAll('*'))for(const a of Array.from(el.attributes))if(a.value.includes('url(#'+old+')'))el.setAttribute(a.name,a.value.replaceAll('url(#'+old+')','url(#campaign-'+old+')'));}
 start.querySelector('.title-action-label')!.textContent=chinese?'自由对战':'FREE PLAY';start.classList.remove('primary');start.classList.add('secondary');start.before(campaign);stage.dataset.campaignPreview='true';
}
if(logoReviewQuery.has('storyEntry'))void import('./lifeline-pad').then(m=>m.menuPad(scope,$('title-menu'),titleOptions));
const titleLogo=$('title-logo'),titleMenu=Array.from(document.querySelectorAll<HTMLElement>('#title-menu a, #title-menu button'));
const titleOptions=$<HTMLDialogElement>('title-options-panel'),titleMusic=$<HTMLButtonElement>('title-music');
function closeTitlePanels(){for(const panel of [titleOptions])if(panel.open)panel.close();}
$('title-options').onclick=()=>{if(!titleOptions.open)titleOptions.showModal();};
for(const panel of [titleOptions]){for(const button of panel.querySelectorAll<HTMLButtonElement>('[data-close-title-panel]'))button.onclick=()=>panel.close();panel.addEventListener('click',event=>{if(event.target===panel){const r=panel.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)panel.close();}});}
// Native modal top layer is separately rotated; map touch scrolling to logical Y.
for(const panel of [titleOptions]){const body=panel.querySelector<HTMLElement>('.title-panel-body')!;let lastX=0,lastY=0,active=false;body.addEventListener('touchstart',e=>{if(app.dataset.rotation!=='clockwise')return;active=true;lastX=e.touches[0].clientX;lastY=e.touches[0].clientY;},{passive:true});body.addEventListener('touchmove',e=>{if(!active||app.dataset.rotation!=='clockwise')return;const t=e.touches[0],d=logicalDelta(t.clientX-lastX,t.clientY-lastY,true);lastX=t.clientX;lastY=t.clientY;if(body.scrollHeight>body.clientHeight&&Math.abs(d.y)>1){if(e.cancelable)e.preventDefault();body.scrollTop-=d.y;}},{passive:false});for(const event of ['touchend','touchcancel'])body.addEventListener(event,()=>{active=false;});}
function titlePart(el:HTMLElement,value:number){const str=String(value);if(el.style.getPropertyValue('--reveal')!==str){el.style.setProperty('--reveal',str);el.style.opacity=str;}setHidden(el,value<=.001);if(el instanceof HTMLAnchorElement||el instanceof HTMLButtonElement){const tab=value>.95?0:-1,pe=value>.95?'auto':'none';if(el.tabIndex!==tab)el.tabIndex=tab;if(el.style.pointerEvents!==pe)el.style.pointerEvents=pe;}}
const media=reel?.mediaClock();
const decoded=new PreviewAudio(SORTIE_END,sortieAudioOffset,true);
const audio=media??decoded;
scope.onDeparture(()=>audio.depart());
scope.own(()=>{epoch++;titleIdle=0;stop();audio.use(null);animatic?.dispose();animatic=null;});
for(const id of campaignPreview?['title-start','title-campaign']:['title-start'])$(id).addEventListener('click',e=>{if(!production||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();transitionTo(($(id) as HTMLAnchorElement).href,()=>audio.fadeOut(.55));});
const AUDIO_KEY='sortie-take1';
// Separate immutable official cache from the private imported track and mute marker.
const OFFICIAL_CACHE_KEY='sortie-official-e57492b49257e8f4d80c6609a1758adaf18ae127';
const OFFICIAL_BYTES=2437295;
const BUNDLED_TAKE1=import.meta.env.BASE_URL+'op/audio/beyond-the-skyfront-take1.mp3';
let titleCues=[...TITLE_MENU_CUES],titleIdleBase=SORTIE_END,titleIdle=0,last='',local=0,anchor=0,playing=false,starting=false,loaded=false,loading=false,ready=false,restoring=true,epoch=0,ticket=0;
const setHidden=(el:HTMLElement,hidden:boolean)=>{if(el.hidden!==hidden)el.hidden=hidden;};
stage.dataset.castReview=reel?.studio?reel.studio.castId:reel?'v2-director':cut?'v2-motion':staticCast?'new-static':'legacy';
const diag=stage.dataset,reviewPerf=logoReviewQuery.get('perf')==='1';
let frames=0,launchTailDraws=0,launchTailCached=false,renderMs=0,raf=0;
function metric(key:string,value:string){if(diag[key]!==value)diag[key]=value;}
function styleValue(el:HTMLElement,key:string,value:string){if(el.style.getPropertyValue(key)!==value)el.style.setProperty(key,value);}
const shotLabel=$('shotname'),clockLabel=$('clock');
const transform=(id:string,value:string)=>scene.querySelector('#'+id)?.setAttribute('transform',value);
const attr=(id:string,key:string,value:string)=>scene.querySelector('#'+id)?.setAttribute(key,value);
function view(time:number,visualTime=time){const {shot,progress,elapsed}=sortieShot(time);const id=shot.id,p=id==='launch'?launchProgressAt(time):progress,e=ease(p);const began=reviewPerf?performance.now():0;frames++;metric('shot',id);metric('time',time.toFixed(3));
 const later=isAnimaticShot(id),changed=last!==id;
 if(changed){reel?.format(launch,id);scene.innerHTML='';last=id;shotLabel.textContent=shot.name;setHidden(portrait,true);setHidden(scene,true);setHidden(airliftCanvas,!later);setHidden(veil,!later);if(!later){setHidden(plate,true);setHidden(flightBack,true);}if(id!=='title')closeTitlePanels();setHidden(title,id!=='title');if(id==='launch')launchTailCached=false;}
 if(id!=='launch')styleValue(flash,'opacity','0');
 if(id==='fortress'||id==='gate'){const bow=renderBow(ctx,fortressLayer,gateLayer,id,p,skyLayer);metric('bowQuality','painted');metric('airLayers',id==='fortress'?'3':'0');metric('airDrift',id==='fortress'?highAirMotion(p).nearX.toFixed(2):'0');metric('bowWidth',String(fortressLayer.naturalWidth));metric('gateOpen',bow.open.toFixed(3));metric('bowZoom',bow.zoom.toFixed(3));metric('bowPressure',bow.pressure.toFixed(3));metric('bowThrust',bow.thrust.toFixed(3));metric('cabinLight',bow.cabinLight.toFixed(3));metric('guideState','standby');}
 if(id==='tunnel'){const pose=renderGuide(ctx,guideArt,p);metric('guideState','red');metric('guideQuality','painted');metric('lamps',String(pose.levels.filter(x=>x>.8).length));metric('guideZoom',pose.zoom.toFixed(3));}
 if(id==='pilot'){const pose=cut?cut.pilot(ctx,guideArt,cockpitLayer,pilotArt,operatorArt,p,elapsed):renderPilot(ctx,pilotArt,operatorArt,p,elapsed,staticCast?cockpitLayer:undefined);metric('guideState','red');metric('pilotLink',pose.link.toFixed(3));metric('pilotQuality','integrated');metric('pilotVisor',cut?'canopy-reflection':staticCast?'static':'painted-clipped');metric('operatorCostume',cut?'cast-v2':staticCast?'cast-v2-static':'rose-p3.4');}
 if(id==='throttle'){const pose=reel?reel.throttle(ctx,p):renderThrottle(ctx,guideArt,cockpitLayer,consoleArt,gripArt,p);metric('throttle',pose.travel.toFixed(3));metric('clearance',pose.green?'green':'red');metric('guideState',pose.green?'green':'red');metric('throttleQuality','illustrated-layers');metric('consoleGrade','perspective-instrument');metric('throttleAngle',pose.angle.toFixed(5));}
 if(id==='launch'){metric('guideState','green');const pose=reel?reel.launch(ctx,guideArt,planeLayer,skyLayer,elapsed):renderLayeredLaunch(ctx,planeLayer,skyLayer,tunnelLayer,p,elapsed,compactLaunch);metric('launchProgress',p.toFixed(5));metric('vocalEntry',String(VOCAL_ENTRY));metric('launchMode','layers');metric('launchProfile',compactLaunch?'compact':'full');metric('launchQuality','painted');metric('skyWidth',String(skyLayer.naturalWidth));metric('attitude',pose.attitude.toFixed(5));metric('contactSmoke',pose.contactSmoke.toFixed(3));metric('planeX',pose.x.toFixed(3));metric('planeWidth',pose.width.toFixed(3));metric('thrust',pose.thrust.toFixed(3));metric('exit',pose.exit.toFixed(3));flash.style.opacity=String(.13*Math.max(0,1-Math.abs(p-.81)/.045));}
 let painted=0;
 if(later&&animatic){
  const pose=animatic.render(id,p,visualTime);metric('animaticLayer',pose.layer);metric('opLandscape',pose.layer==='battlefield'?(reel?.studio?.field?'valley-u4':'cinematic-p3.8'):'none');metric('panoramaUnits',String(pose.panorama));metric('raidKills',String(pose.kills));metric('salvoMissiles',String(pose.missiles));metric('salvoEnemies',String(pose.enemyCount));metric('salvoCamera',pose.salvoCamera);metric('salvoTrails',String(pose.trails));metric('salvoHits',String(pose.hits));metric('salvoLocked',String(pose.locked));metric('cutinArt',pose.cutinLeft>.001||pose.cutinRight>.001?'practical-mfd-painted-cels':'none');metric('cutinLeft',pose.cutinLeft.toFixed(3));metric('cutinRight',pose.cutinRight.toFixed(3));metric('releasePose',pose.cutinRight>.001?releasePaintPose(visualTime).frame:'none');metric('cleaveShards',String(pose.cleaveShards));metric('cleaveSparks',String(pose.cleaveSparks));metric('cleaveFlash',pose.cleaveFlash.toFixed(3));metric('raidThrottle',pose.throttle.toFixed(3));metric('entryWake',String(pose.entryWake));metric('raidEngaged',String(pose.engaged));metric('raidX',pose.heroX.toFixed(2));metric('raidZ',pose.heroZ.toFixed(2));metric('flightQuality',pose.polished?'layered-cinematic':'draft');metric('animaticVeil',pose.veil.toFixed(3));metric('animaticJoin',pose.join.toFixed(3));metric('animaticForm',pose.form.toFixed(3));metric('animaticDive',pose.dive.toFixed(3));metric('animaticClimb',pose.climb.toFixed(3));metric('animaticSurge',pose.surge.toFixed(3));metric('animaticPainted',pose.painted.toFixed(3));metric('airliftCarried',String(pose.carried));metric('airliftGrounded',String(pose.grounded));
  if(id==='formation'&&pose.painted>.001){painted=pose.painted;if(!launchTailCached){reel?reel.launch(ctx,guideArt,planeLayer,skyLayer,LAUNCH_END-12.67612):renderLayeredLaunch(ctx,planeLayer,skyLayer,tunnelLayer,1,LAUNCH_END-12.67612,compactLaunch);launchTailCached=true;launchTailDraws++;}}
  if(id==='title'){const r=titleReveal(time,titleCues);titlePart(titleLogo,r.logo);titlePart(titlePilot,r.pilot);titlePart(titleOperator,r.operator);if(r.pilot>.001)cast[0].draw(visualTime,reduceCast.matches);if(r.operator>.001)cast[1].draw(visualTime,reduceCast.matches);titleMenu.forEach(m=>{const cue=m.id==='title-campaign'?0:m.id==='title-start'?(campaignPreview?1:0):2;titlePart(m,r.menu[cue]);styleValue(m,'--beat-hit',String(r.menuHit[cue]));});metric('titleMenuCues',titleCues.map(c=>c.toFixed(3)).join(','));}
 }
 if(!later){if(reel)reel.finish(ctx,id,p,visualTime);else cut?.plate(ctx,id,p,visualTime);launchTailCached=false;}setHidden(launch,later&&painted<=.001);styleValue(launch,'z-index',painted>.001?'2':'');styleValue(launch,'opacity',painted>.001?String(painted):'1');
 if(!production){const sv=String(time),ct=time.toFixed(2)+' / '+SORTIE_END.toFixed(2);if(seek.value!==sv)seek.value=sv;if(clockLabel.textContent!==ct)clockLabel.textContent=ct;}syncEntry(time);if(reviewPerf){renderMs+=performance.now()-began;metric('perfFrames',String(frames));metric('perfLaunchTailDraws',String(launchTailDraws));metric('perfRenderMs',renderMs.toFixed(2));}
}
function syncSound(){const state=!loaded?'unavailable':muted?'muted':audioActive?'on':'blocked';if(opSound.dataset.sound!==state){opSound.dataset.sound=state;opSound.setAttribute('aria-label',chinese?(state==='on'?'关闭片头音乐':state==='unavailable'?'片头音乐不可用':'开启片头音乐'):state==='on'?'Mute opening music':state==='unavailable'?'Opening music unavailable':'Enable opening music');opSound.setAttribute('aria-pressed',String(state==='on'));}opSound.disabled=!loaded;const on=loaded&&!muted;titleMusic.textContent=chinese?(on?'开':'关'):(on?'ON':'OFF');titleMusic.setAttribute('aria-pressed',String(on));if(playing)stage.dataset.audioPlayback=muted?'muted':audioActive?'audible':'silent';}
function setOpeningMuted(value:boolean){muted=value;audio.setMuted(value);if(production){hasSoundPreference=true;try{localStorage.setItem(SOUND_KEY,value?'1':'0');}catch{/* session only */}}syncSound();if(!value)void unlockCurrentAudio();}
function syncEntry(time=local){
 const hideSkip=!playing||openingSkipTarget(time)===null;if(skipOP.hidden!==hideSkip)skipOP.hidden=hideSkip;const hideSound=!playing||stage.dataset.shot==='title';if(opSound.hidden!==hideSound)opSound.hidden=hideSound;
 if(cut)cut.transport(playing||!!titleIdle,entryFailure,entryProgress);
 if(!production)return;
 const show=!!entryFailure||(!playing&&stage.dataset.shot!=='title'&&(!ready||loading||restoring||starting));if(entryGate.hidden===show)entryGate.hidden=!show;
 if(!show)return;
 const message=entryFailure||entryProgress;if(entryMessage.textContent!==message)entryMessage.textContent=message;
 entryGate.classList.toggle('failed',!!entryFailure);// Normal loading (including slow asset/audio downloads) never exposes navigation.
 entryFallback.hidden=!entryFailure;
}
function controls(){play.disabled=!ready||loading||restoring;replay.disabled=!ready||loading||restoring;defaultMusic.disabled=!ready||loading||restoring;logoReviewButtons.forEach(button=>button.disabled=!ready);logoJump.disabled=!ready||loading||restoring;($<HTMLButtonElement>('logo-fx-preview')).disabled=!ready||loading||restoring;titleMusic.disabled=!ready||loading||restoring;syncSound();syncEntry();}
function schedule(){if(scope.active&&!raf&&!document.hidden&&(playing||titleIdle))raf=scope.frame(loop);}
function cancelFrame(){if(raf){scope.cancelFrame(raf);raf=0;}}
function stop(){cancelFrame();if(playing&&audioActive)local=audio.time;else if(playing)local=Math.min(loaded?audio.end:SORTIE_END,Math.max(0,(performance.now()-anchor)/1000));ticket++;playing=false;starting=false;audioActive=false;audio.stop();play.textContent='▶ PLAY';syncEntry();}
function seekTo(t:number,fadeIn=0){titleIdle=0;local=Math.max(0,Math.min(SORTIE_END,t));anchor=performance.now()-local*1000;if(playing&&audioActive)audio.playAt(local,fadeIn);if(ready)view(local);}
// Browsers may leave resume() pending until a trusted gesture. Never stall OP on it.
async function tryAudioResume(timeout=350){
 let timer=0;try{return await Promise.race([audio.resume().then(()=>true,()=>false),new Promise<boolean>(resolve=>{timer=scope.later(()=>resolve(false),timeout);})]);}finally{clearTimeout(timer);}
}
async function start(){
 titleIdle=0;if(!scope.active||!ready||loading||restoring||starting||playing)return;
 if(local>=(loaded?audio.end:SORTIE_END)-.02)seekTo(0);
 const gen=++ticket;starting=true;syncEntry();
 if(loaded&&(!production||!muted)){
  const unlocked=production?await tryAudioResume():await (media?media.startAt(local):audio.resume()).then(()=>true,()=>false);
  if(gen!==ticket)return;
  if(unlocked){try{if(!media)audio.playAt(local);audioActive=true;}catch{audioActive=false;}}
  if(!audioActive&&!production){stop();status.textContent='Audio interrupted or blocked. Tap PLAY to retry.';return;}
 }
 if(gen!==ticket)return;starting=false;playing=true;anchor=performance.now()-local*1000;play.textContent='Ⅱ PAUSE';syncSound();syncEntry();schedule();
}
async function unlockCurrentAudio(){
 if(!production||!playing||!loaded||muted||audioActive||unlocking||document.hidden)return;
 const gen=ticket;unlocking=true;
 try{if(!await tryAudioResume(500)||gen!==ticket||!playing||muted||audioActive)return;local=Math.min(audio.end,Math.max(0,(performance.now()-anchor)/1000));audio.playAt(local,.07);audioActive=true;syncSound();}catch{/* silent OP remains usable */}finally{unlocking=false;}
}
if(production){const gesture=(e:Event)=>{if(e.target instanceof Element&&e.target.closest('#op-sound,#title-music'))return;void unlockCurrentAudio();};scope.events(document).addEventListener('click',gesture,{capture:true});scope.events(document).addEventListener('pointerup',gesture,{capture:true});scope.events(document).addEventListener('keydown',gesture,{capture:true});}
opSound.onclick=()=>{if(!loaded)return;if(!muted&&!audioActive&&production){void unlockCurrentAudio();return;}setOpeningMuted(!muted);};
if(chinese){skipOP.querySelector('span')!.textContent='跳过';skipOP.setAttribute('aria-label','跳过开场')}
skipOP.onclick=()=>{if(!playing)return;const now=audioActive?audio.time:Math.max(0,(performance.now()-anchor)/1000),target=openingSkipTarget(now);if(target===null)return;stage.dataset.skipTarget=target.toFixed(3);seekTo(target,.07);void unlockCurrentAudio();};
play.onclick=()=>{if(playing||starting)stop();else void start();};replay.onclick=()=>{stop();seekTo(0);void start();};$('title-replay').onclick=()=>{closeTitlePanels();replay.click();};$('title-full').onclick=()=>{closeTitlePanels();$('full').click();};for(const link of titleMenu)if(link instanceof HTMLAnchorElement)link.addEventListener('click',()=>{if(!scope.runtime)stop();});seek.oninput=()=>seekTo(Number(seek.value));logoJump.onclick=()=>seekTo(SORTIE_END);
$('logo-fx-preview').onclick=()=>{if(reduceCast.matches){status.textContent='REDUCED MOTION · Logo glint disabled by system preference.';return;}if(stage.dataset.shot!=='title')seekTo(SORTIE_END);selectReviewLogo(0);for(const animation of document.querySelector('.title-logo-fx')!.getAnimations({subtree:true})){animation.currentTime=0;animation.play();}};
$('full').onclick=()=>{if(document.fullscreenElement)void document.exitFullscreen();else if(typeof (production||cut?document.documentElement:stage).requestFullscreen==='function')void (production||cut?document.documentElement:stage).requestFullscreen().catch(()=>{status.textContent=chinese?'请将设备横置。':'Rotate to landscape for larger preview.';});else status.textContent=chinese?'请将设备横置。':'Rotate to landscape for larger preview.';};
function resetAudio(){stop();loaded=false;loading=false;epoch++;audio.use(null);titleCues=[...TITLE_MENU_CUES];stage.dataset.audio='silent';delete stage.dataset.audioSource;clear.hidden=true;file.value='';controls();}
async function load(blob:Blob|null,save:boolean,bundled=false):Promise<boolean>{
 if(!scope.active)return false;resetAudio();const gen=epoch;loading=true;clear.hidden=false;stage.dataset.audio='decoding';controls();status.textContent=bundled?'Decoding bundled Take 1…':'Decoding Take 1 locally…';
 try{
  if(media){
   await bounded(media.prepare(BUNDLED_TAKE1),20000);
   if(!scope.active||gen!==epoch)return false;
   // Same onset offsets measured on bundled Take 1 in the Web Audio path.
   titleCues=TITLE_MENU_CUES.map((cue,i)=>cue-(i===1?0:.008));
   stage.dataset.audioClock='media';
  }else{
   if(!blob)throw Error('Missing Take 1');
   const b=await bounded(decoded.decode(blob,bundled?d=>Math.abs(d-104.712)<.3:undefined),20000);
   if(!scope.active||gen!==epoch)return false;
   decoded.use(b);titleCues=titleMenuOnsets(b.getChannelData(0),b.sampleRate);
  }
  audio.setMuted(muted);loaded=true;loading=false;stage.dataset.audio='loaded';stage.dataset.audioSource=bundled?'bundled':'local';controls();seekTo(0);status.textContent=bundled?'TAKE 1 READY · Official soundtrack. Tap PLAY.':save?'TAKE 1 READY · Saving on this device…':'TAKE 1 READY · Restored on this device. Tap PLAY.';
  if(bundled&&blob&&blob.size===OFFICIAL_BYTES)void writeTrack(blob,OFFICIAL_CACHE_KEY).catch(()=>{});
  if(save&&blob){try{await writeTrack(blob,AUDIO_KEY);if(gen===epoch)status.textContent='TAKE 1 READY · Saved on this device. Tap PLAY.';}catch{if(gen===epoch)status.textContent='TAKE 1 READY · Cache unavailable; select the file again next visit.';}}
  return gen===epoch;
 }catch{if(gen!==epoch)return false;resetAudio();status.textContent='Select the full 104.7s Take 1 (recommended) or the matching production cut. Silent preview available.';return false;}
}
file.onchange=()=>{const f=file.files?.[0];if(f){restoring=false;void load(f,true);}};
clear.onclick=()=>{restoring=false;resetAudio();status.textContent='SILENT PREVIEW · Music disabled.';const gen=epoch;
 // An empty marker preserves explicit mute across reloads, including bundled music.
 void writeTrack(new Blob([]),AUDIO_KEY).catch(()=>{if(gen===epoch)status.textContent='Audio removed for this session; browser storage could not be cleared.';});
};
scope.events(document).addEventListener('visibilitychange',()=>{if(document.hidden){resumeOnVisible=production&&playing;stop();}else if(resumeOnVisible){resumeOnVisible=false;void start();}else schedule();});scope.events(window).addEventListener('pagehide',stop);scope.events(window).addEventListener('pageshow',e=>{if(production&&e.persisted){if(stage.dataset.shot==='title'){titleIdleBase=SORTIE_END;titleIdle=performance.now();schedule();view(SORTIE_END);}else if(ready&&!playing){seekTo(0);void start();}}});
async function restoreAudio(){
 stage.dataset.audio='restoring';status.textContent='Preparing official Take 1…';controls();
 let saved:Blob|null=null;
 try{
  if(media){stage.dataset.audioNetwork='media';await load(null,false,true);return;}
  try{if(!cut)saved=await bounded(readTrack(AUDIO_KEY),2000);}catch{/* storage may be unavailable */}
  if(!restoring)return;
  if(saved?.size===0){if(!production)return;if(!hasSoundPreference)setOpeningMuted(true);} // migrate legacy mute without discarding production soundtrack
  try{
   // A valid local copy avoids the network entirely on repeat visits.
   let cached:Blob|null=null;
   try{cached=await bounded(readTrack(OFFICIAL_CACHE_KEY),1500);}catch{/* optional cache */}
   if(!restoring)return;
   if(cached?.size===OFFICIAL_BYTES){
    stage.dataset.audioNetwork='cache';
    if(await load(cached,false,true))return;
   }
   if(!restoring)return;
   stage.dataset.audioNetwork='downloading';
   const blob=await fetchOpeningAudio(BUNDLED_TAKE1);if(!restoring)return;
   stage.dataset.audioNetwork='downloaded';
   if(blob.size&&await load(blob,false,true))return;
   stage.dataset.audioNetwork='decode-failed';
  }catch{stage.dataset.audioNetwork='download-failed';}
  if(!restoring)return;
  if(cut)return;
  if(saved?.size&&await load(saved,false))return;
  if(!restoring)return;
  try{const legacy=await bounded(readTrack(),2000);if(restoring&&legacy?.size&&await load(legacy,false))return;}catch{/* storage may be unavailable */}
 }finally{if(restoring){restoring=false;controls();if(!loaded){stage.dataset.audio='silent';if(production)$('title-option-status').textContent=chinese?'片头音乐暂不可用，点击「关」重试。':'Music unavailable. Select OFF to retry the official soundtrack.';status.textContent=saved?.size===0?'SILENT PREVIEW · Music disabled. Choose DEFAULT MUSIC to enable.':'SILENT PREVIEW · Bundled Take 1 unavailable. Local audio is optional fallback.';}}}
}
async function enableDefaultMusic(){
 if(restoring||loading)return;
 restoring=true;resetAudio();status.textContent='Preparing official Take 1…';
 try{const saved=await readTrack(AUDIO_KEY);if(saved?.size===0)await writeTrack(null,AUDIO_KEY);}catch{/* storage may be unavailable */}
 if(restoring)await restoreAudio();
}
defaultMusic.onclick=()=>void enableDefaultMusic();
titleMusic.onclick=async()=>{if(titleMusic.disabled)return;const info=$('title-option-status');if((cut||production)&&loaded){setOpeningMuted(!muted);info.textContent=chinese?(muted?'已关闭片头音乐。':'已开启片头音乐。'):muted?'Opening music muted.':'Opening music enabled.';return;}if(loaded){clear.click();if(production){titleIdleBase=SORTIE_END;titleIdle=performance.now();schedule();}info.textContent=chinese?'已关闭片头音乐。':'Opening music disabled.';return;}info.textContent=chinese?'正在载入片头音乐…':'Preparing opening music…';if(production)void tryAudioResume(500);await enableDefaultMusic();if(stage.dataset.shot!=='title')seekTo(SORTIE_END);if(production){titleIdleBase=SORTIE_END;titleIdle=performance.now();schedule();}if(!titleOptions.open)titleOptions.showModal();info.textContent=chinese?(loaded?'已开启片头音乐，可重播片头试听。':'片头音乐暂不可用。'):loaded?'Opening music enabled. Replay OP to listen.':'Opening music unavailable.';};
async function init(){
 try{
  const images=[fortressLayer,gateLayer,planeLayer,skyLayer,...(reel?[]:[tunnelLayer,cockpitLayer]),...(cut?[]:[pilot,operator]),guideArt,...(reel?reel.images:[pilotArt,operatorArt,gripArt]),...(reel?.studio?.field?[]:[consoleArt]),releaseReady,releasePressed,...logoReviewImages];
  for(const image of images)scope.image(image);for(const c of cast)scope.own(()=>c.dispose());
  const jobs=[...images.map(image=>decodeAssetImage(image)),...cast.map(c=>c.prepare())];let done=0;
  await bounded(Promise.all(jobs.map(async job=>{await job;done++;entryProgress='VISUAL ASSETS '+done+'/'+jobs.length;syncEntry();})),22000);
  if(!scope.active)return;selectReviewLogo(!production&&logoReviewQuery.get('logo')==='c'?1:0);await bounded(titleLogoArt.decode(),3500);
 }
 catch{status.textContent='Opening art failed to load. Refresh and retry.';entryFailure='Opening could not load. You can skip opening and enter Command Hub.';syncEntry();return;}
 if(!scope.active)return;
 try{
  if(!await sceneCanvas(scope,'opening','high-performance',airliftCanvas)||!scope.active)return;
  animatic=new SortieAnimatic(airliftCanvas,skyLayer,plate,veil,flightBack,consoleArt,releaseReady,releasePressed,false,false,cut);
 }catch{status.textContent='WebGL unavailable for the animatic. Opening preview cannot initialize.';entryFailure='Opening requires WebGL. You can try entering Command Hub.';syncEntry();return;}
 prepareLaunch(compactLaunch);if(cut)await cut.warm(animatic);if(!scope.active)return;ready=true;entryProgress='OPENING AUDIO';controls();view(0);if(restoring)await restoreAudio();if(!scope.active)return;if(previewTitle&&!playing&&!starting){seekTo(SORTIE_END);if(production||cut){titleIdleBase=SORTIE_END;titleIdle=performance.now();schedule();}}else if(production)void start();syncEntry();
 revealScene();
 if(production)scope.later(()=>{
  if(logoReviewQuery.has('storyEntry'))prefetchScene('./lifeline.html');
  prefetchScene('./hangar.html');void prewarmHub((done,total)=>{stage.dataset.hubPrewarm=done+'/'+total;});
 },900);
}
function loop(){raf=0;if(document.hidden)return;if(!playing){if(titleIdle&&!document.hidden)view(SORTIE_END,titleIdleBase+(performance.now()-titleIdle)/1000);schedule();return;}if(audioActive&&!audio.running){if(!production){stop();status.textContent='Audio interrupted. Tap PLAY to resume.';return;}local=audio.time;audio.stop();audioActive=false;anchor=performance.now()-local*1000;syncSound();}const end=loaded?audio.end:SORTIE_END;local=Math.min(end,audioActive?audio.time:(performance.now()-anchor)/1000);view(Math.min(local,SORTIE_END),local);if(local>=end-.008){stop();local=end;titleIdleBase=end;view(SORTIE_END,end);titleIdle=performance.now();if(cut)syncEntry();schedule();status.textContent=loaded?'TAKE 1 · Song complete. Tap REPLAY for music from zero.':'End of current sortie. Select Take 1 for music or tap REPLAY.';}schedule();}
for(const btn of document.querySelectorAll<HTMLButtonElement>('[data-cue]'))btn.onclick=()=>seekTo(Number(btn.dataset.cue));
syncEntry();document.documentElement.dataset.sortieInitialized='true';void init().catch(()=>{entryFailure='Opening initialization failed. You can skip opening and enter Command Hub.';syncEntry();});

}
