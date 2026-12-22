import {campaignRelease} from './campaign-release';
import {productionCommsProfile} from './comms-profile';
import {SceneScope} from './scene-scope';
import {captureHub} from './hub-transition';
import {activateAudio,suspendAudio} from './runtime-audio';
import {setRuntimeNavigation,transitionTo,revealScene,setRuntimePrefetch} from './scene-transit';
declare const __SKYFRONT_VERSION__:string;
type Scene='opening'|'hub'|'battle'|'harbor'|'story';
type Mount=(scope:SceneScope,route:URL)=>void|Promise<void>;
type Presentation={body:string;styles:{href?:string;text?:string;media:string;id:string;release:string|null}[];mount:Mount};
const root=document.documentElement;
const base=new URL(import.meta.env.BASE_URL,location.href);
const paths:Record<Scene,string>={story:'lifeline.html',opening:'sortie.html',hub:'hangar.html',battle:'game.html',harbor:'breakwater.html'};
const modules:Record<Scene,()=>Promise<Mount>>={story:()=>import('./lifeline-story').then(m=>m.mountStory),opening:()=>import('./op-v2/production').then(m=>m.mountProductionOpening),hub:()=>import('./hangar').then(m=>m.mountHub),harbor:()=>import('./breakwater/main').then(m=>m.mountBreakwater),battle:()=>import('./main').then(m=>m.mountBattle)};
const cache=new Map<Scene,Promise<Presentation>>();
// Warm inactive battle styles while the player is still in the Hub.
const warmedStyles=new Map<Scene,Promise<HTMLElement[]>>();
let scope:SceneScope|null=null,styles:HTMLElement[]=[],busy=false,serial=0;
const destination=(route:URL):Scene|null=>reviewLife&&route.origin===base.origin&&route.pathname===new URL(paths.story,base).pathname?'story':route.origin===base.origin&&route.pathname===new URL(paths.opening,base).pathname?'opening':route.origin===base.origin&&route.pathname===new URL(paths.hub,base).pathname?'hub':route.origin===base.origin&&route.pathname===new URL(paths.battle,base).pathname?'battle':route.origin===base.origin&&route.pathname===new URL(paths.harbor,base).pathname&&route.searchParams.get('deploy')==='hub'?'harbor':null;
function prepare(scene:Scene){
 const existing=cache.get(scene);if(existing)return existing;
 const task=(async()=>{
  if(scene==='story')return {body:'',styles:[],mount:await modules.story()};
  const url=new URL(paths[scene],base);url.searchParams.set('runtime-build',__SKYFRONT_VERSION__);
  const controller=new AbortController(),timer=window.setTimeout(()=>controller.abort(),15000);
  let html:string;
  try{const response=await fetch(url,{signal:controller.signal,credentials:'same-origin'});if(!response.ok)throw Error('Scene presentation '+response.status);html=await response.text();}finally{clearTimeout(timer);}
  const doc=new DOMParser().parseFromString(html,'text/html');
  if(doc.querySelector('meta[name="skyfront-release"]')?.getAttribute('content')!==__SKYFRONT_VERSION__)throw Error('Scene release mismatch');
  const presentation=Array.from(doc.head.querySelectorAll<HTMLLinkElement|HTMLStyleElement>('link[rel="stylesheet"],style')).filter(e=>e.id!=='scene-transit-style').map(e=>({href:e.tagName==='LINK'?new URL(e.getAttribute('href')!,url).href:undefined,text:e.tagName==='STYLE'?e.textContent??'':undefined,media:e.getAttribute('media')??'all',id:e.id,release:e.getAttribute('data-release')}));
  for(const e of doc.body.querySelectorAll('script'))e.remove();
  const mount=await modules[scene]();
  return {body:doc.body.innerHTML,styles:presentation,mount};
 })().catch(e=>{cache.delete(scene);throw e;});
 cache.set(scene,task);return task;
}
function hint(route:URL){
 const scene=destination(route);if(!scene)return;
 void prepare(scene).then(p=>{
  const fromHub=root.dataset.runtimeScene==='hub'&&(scene==='battle'||scene==='harbor');
  const fromFilm=root.dataset.runtimeScene==='story'&&(scene==='battle'||scene==='hub');
  if(fromHub||fromFilm){void warmStyles(scene,p).catch(()=>{});return;}for(const s of p.styles){if(!s.href||document.head.querySelector('link[data-runtime-hint="'+s.href+'"]'))continue;const link=document.createElement('link');link.rel='prefetch';link.href=s.href;link.dataset.runtimeHint=s.href;document.head.append(link);}}).catch(()=>{});
}
async function loadStyles(p:Presentation){
 const nodes:HTMLElement[]=[],jobs:Promise<void>[]=[];
 for(const s of p.styles){
  if(s.href){const el=document.createElement('link');el.rel='stylesheet';el.href=s.href;el.media='not all';el.dataset.runtimeMedia=s.media;
   const loaded=new Promise<void>((resolve,reject)=>{el.onload=()=>resolve();el.onerror=()=>reject(Error('Scene stylesheet unavailable'));});jobs.push(loaded);nodes.push(el);document.head.append(el);}
  else{const el=document.createElement('style');el.textContent=s.text??'';if(s.id)el.id=s.id;if(s.release)el.dataset.release=s.release;el.media='not all';el.dataset.runtimeMedia=s.media;nodes.push(el);document.head.append(el);}
 }
 let timer=0;
 try{await Promise.race([Promise.all(jobs),new Promise<never>((_,reject)=>{timer=window.setTimeout(()=>reject(Error('Scene stylesheet timed out')),12000);})]);return nodes;}
 catch(e){for(const el of nodes)el.remove();throw e;}finally{clearTimeout(timer);}
}
function warmStyles(scene:Scene,p:Presentation){
 const prior=warmedStyles.get(scene);if(prior)return prior;
 const task=loadStyles(p).catch(e=>{warmedStyles.delete(scene);throw e;});warmedStyles.set(scene,task);return task;
}
function recover(route:URL,error:unknown){
 const hub=document.getElementById('hangar');if(hub){delete hub.dataset.sortieCommand;const a=hub.querySelector('#sortie');a?.removeAttribute('aria-disabled');const sub=hub.querySelector('#hub-action-sub');if(sub)sub.textContent=hub.dataset.view==='simulator'?'START FREE PRACTICE':hub.dataset.battlefield==='breakwater'?'BREAKWATER / 2V2':'DEPLOY TO FRONTLINE';}delete root.dataset.sortieCommand;
 console.error('Skyfront scene transition',error);root.dataset.runtimeError='true';root.dataset.sceneTransit='revealed';
 const old=document.getElementById('runtime-recovery');old?.remove();
 const box=document.createElement('div');box.id='runtime-recovery';box.setAttribute('role','alert');
 const label=document.createElement('p');label.textContent='SCENE LINK LIMITED · RETRY';
 const retry=document.createElement('button');retry.textContent='RETRY';retry.onclick=()=>{
  box.remove();
  if(hub&&scope?.departureLink&&destination(route)==='harbor')root.dataset.runtimeDeparture='waiting';
  void navigate(route);
 };
 const classic=document.createElement('a');classic.textContent='OPEN DIRECT ENTRY ›';classic.href=reviewLife?location.href:route.href;classic.dataset.direct='true';
 box.append(label,retry,classic);document.body.append(box);
}
function hubWatchdog(owner:SceneScope){
 const hub=document.getElementById('hangar')!,status=document.getElementById('scene-status')!,recovery=document.getElementById('hub-recovery')!;
 let aborted=false;
 const check=(forced=false)=>{const state=hub.dataset.ready;
  if(aborted)return;
  if(hub.dataset.pvDeck==='true'&&state!=='true'&&(forced||state==='fallback')){
   aborted=true;observer.disconnect();
   owner.later(()=>transitionTo('./game.html?life=1&pvLaunch=skip'),0);return;
  }
  if(state==='true'){recovery.hidden=true;status.hidden=true;revealScene();}
  else if(state==='fallback'||forced){if(state!=='fallback')hub.dataset.ready='fallback';status.hidden=true;recovery.hidden=false;revealScene();}};
 const observer=new MutationObserver(()=>check());observer.observe(hub,{attributes:true,attributeFilter:['data-ready']});owner.own(()=>observer.disconnect());owner.later(()=>check(true),18000);check();
}
// Keep the actual outgoing Hub visible through the mount, then dissolve it
// only once the moving sortie has produced its first real frame.
function departureCover(owner:SceneScope,rail?:SceneScope['pvRail']){
 const cover=rail?.cover??captureHub(owner,styles);if(!cover)return null;
 // Keep the sky attached across the body replacement. Detaching even
 // for a moment would restart its compositor timeline at mount.
 if(rail||cover.dataset.source==='sky')root.append(cover);else document.body.append(cover);
 root.dataset.runtimeDepartureSource=cover.dataset.source??'hub-frame';
 let closed=false,timer=0;
 const remove=()=>{if(closed)return;closed=true;clearTimeout(timer);observer.disconnect();rail?.release();cover.remove();delete root.dataset.runtimeDeparture;};
 const observer=new MutationObserver(()=>{if(root.dataset.sceneTransit==='revealed'&&!closed){cover.dataset.state='revealed';rail?.release();if(!timer)timer=window.setTimeout(remove,820);}});
 observer.observe(root,{attributes:true,attributeFilter:['data-scene-transit']});
 return {cover,remove};
}
// Direct review mounts the real Hub, then uses its existing single-document handoff.
const reviewLife=campaignRelease||['lifeline','lifeline-valley','lifeline-pv'].includes(new URL(location.href).searchParams.get('preview')??'');
const reviewCampaign=reviewLife||new URL(location.href).searchParams.get('preview')==='campaign';
const reviewDeparture=new URL(location.href).searchParams.get('preview')==='bastion';
async function navigate(route:URL){
 let scene=destination(route);if(!scene||busy)return;
 if(reviewLife&&route.searchParams.get('campaignPrep')==='1')route.searchParams.set('life','1');
 if(reviewLife&&scene==='opening')route.searchParams.set('storyEntry','1');
 if(reviewCampaign&&scene==='opening')route.searchParams.set('campaignPreview','1');
 if(reviewDeparture&&scene==='hub'){
  route.searchParams.set('preview','bastion');
  route.searchParams.set('departure','1');
 }
 busy=true;delete root.dataset.runtimeError;
 let nodes:HTMLElement[]|null=null,swapped=false;
 let link:SceneScope['departureLink'];
 // Cold opening already has a matching Loading screen. Do not introduce a
 // differently colored scene cover during the synchronous bootstrap swap.
 const coldOpening=!scope&&scene==='opening'&&!!document.getElementById('entry-redirect');
 const hubDeparture=root.dataset.runtimeDeparture==='waiting'&&(scene==='battle'||scene==='harbor');
 let departure:ReturnType<typeof departureCover>=null;
 try{
  // A returning pilot needs one fade straight to the saved scene. Mounting
  // an empty story first would uncover a blank page and fade a second time.
  if(scene==='story'&&root.dataset.runtimeScene==='opening'){
   const resume=(await import('./lifeline-story')).prepareCampaign();
   if(resume){
    route=new URL(resume,base);scene=destination(route);
    if(!scene)throw Error('Unknown campaign destination');
   }
  }
  const rail=scene==='hub'&&root.dataset.runtimeScene==='story'&&route.searchParams.get('pvLaunch')==='deck'?scope?.pvRail:undefined;
  if(scope&&(rail||scope.departureLink&&!scope.departureLink.skipped&&hubDeparture)){
   departure=departureCover(scope,rail);
   if(rail)root.dataset.runtimeDeparture='cover';
   // Submit the layers before any synchronous work, including scene disposal.
   if(departure)await new Promise<void>(resolve=>{
    const timer=window.setTimeout(resolve,125);
    requestAnimationFrame(()=>requestAnimationFrame(()=>{clearTimeout(timer);resolve();}));
   });
  }
  const p=await prepare(scene);
  const warm=warmedStyles.get(scene);if(warm){try{nodes=await warm;}catch{nodes=await loadStyles(p);}warmedStyles.delete(scene);}else nodes=await loadStyles(p);
  if(scope&&hubDeparture){departure??=departureCover(scope);if(departure)root.dataset.runtimeDeparture='cover';}
  delete root.dataset.runtimeWaiting;
  if(scope)scope.keepReadyRoom=(root.dataset.runtimeScene==='hub'&&scene==='battle'&&route.searchParams.get('sim')==='1')||(root.dataset.runtimeScene==='battle'&&document.getElementById('game')?.dataset.training==='vr'&&scene==='hub');
  if(scope&&!departure){delete root.dataset.runtimeDeparture;scope.fadeDeparture();await new Promise<void>(resolve=>window.setTimeout(resolve,600));}
  root.dataset.sceneTransit=coldOpening?'revealed':'covered';swapped=true;
  if(departure)scope?.fadeDeparture(true);
  link=hubDeparture?scope?.departureLink:undefined;
  if(link&&scope)scope.departureLink=undefined;
  scope?.dispose();scope=null;
  for(const el of styles)el.remove();styles=nodes;nodes=null;
  for(const attr of Array.from(root.attributes))if(attr.name.startsWith('data-sortie-')||attr.name==='style')root.removeAttribute(attr.name);
  document.body.removeAttribute('style');document.body.innerHTML=p.body;if(departure&&!departure.cover.isConnected)document.body.append(departure.cover);
  for(const el of styles)(el as HTMLStyleElement|HTMLLinkElement).media=el.dataset.runtimeMedia??'all';
  root.dataset.runtimeScene=scene==='harbor'?'battle':scene;root.dataset.runtimeMount=String(++serial);delete root.dataset.sortieCommand;
  const owner=scope=new SceneScope(true);owner.departureLink=link;if(departure)owner.own(departure.remove);
  await p.mount(owner,route);
  if(!owner.active)return;
  if(scene==='hub'){hubWatchdog(owner);if(productionCommsProfile().enabled)void import('./live-comms').then(m=>m.prewarmComms(owner)).catch(()=>{});}
  else if(!rail&&(scene==='opening'||!route.searchParams.has('deploy')&&document.getElementById('game')?.dataset.simBuild!=='link'))revealScene();
  owner.later(revealScene,18000);
 }catch(e){if(!scope)link?.dispose();delete root.dataset.runtimeWaiting;departure?.remove();delete root.dataset.runtimeDeparture;if(nodes)for(const el of nodes)el.remove();if(swapped){scope?.dispose();scope=null;void import('./hub-music').then(m=>m.stopReadyRoom(false,.05)).catch(()=>{});}recover(route,e);}
 finally{busy=false;}
}
setRuntimeNavigation(url=>void navigate(url));
setRuntimePrefetch(hint);
root.dataset.skyfrontRuntime='single-document';
for(const event of ['pointerup','click','keydown'])document.addEventListener(event,e=>{if(e.isTrusted)activateAudio();},{capture:true,passive:true});
document.addEventListener('visibilitychange',()=>{if(document.hidden)suspendAudio();});
document.addEventListener('click',event=>{
 if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
 const a=event.target instanceof Element?event.target.closest<HTMLAnchorElement>('a[href]'):null;
 if(!a||a.dataset.direct==='true'||a.target==='_blank'||a.hasAttribute('download')||a.inert||a.getAttribute('aria-disabled')==='true')return;
 const route=new URL(a.href);if(!destination(route))return;
 event.preventDefault();transitionTo(route.href);
});
window.addEventListener('pagehide',e=>{if(!e.persisted){scope?.dispose();scope=null;}});
const opening=new URL(paths.opening,base);opening.searchParams.set('mode','game');
if(['title','operations','campaign','lifeline','lifeline-valley','lifeline-pv'].includes(new URL(location.href).searchParams.get('preview')??''))opening.searchParams.set('preview','title');
if(new URL(location.href).searchParams.get('preview')==='campaign')opening.searchParams.set('campaignPreview','1');
const harborPreview=new URL(location.href).searchParams.get('preview')==='breakwater';
void navigate(harborPreview?new URL(paths.hub+'?view=operation',base):reviewDeparture?new URL(paths.hub,base):opening);
