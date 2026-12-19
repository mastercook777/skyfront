// Runtime assets only. Foreign bytes must match the primary build's SHA-256.
import {HUB_MUSIC_PATH,HUB_MUSIC_BYTES,HUB_MUSIC_SHA256} from './hub-music-loop';
declare const __SKYFRONT_ASSET_HASHES__:Record<string,string>;
const primaryOrigin=()=>new URL(import.meta.env.BASE_URL,location.href);
const mirrorRef=import.meta.env.VITE_SKYFRONT_MIRROR_REF as string|undefined;
// Only the verified JSDMirror immutable-tag routes are enabled. Direct CNB Raw rejects browser CORS.
const mirrorEnabled=import.meta.env.VITE_SKYFRONT_MIRROR_ENABLED==='1';
const repo='heimdall-assistant/skyfront';
export function jsdMirrorCandidates(path:string,ref:string):string[]{
 if(!/^[a-f0-9]{40}$/.test(ref)||! /^(?:(?:op|ui|hub|audio)\/[a-zA-Z0-9._/-]+|comms\/(?:front-c01|win-c02|danger-c02)\.webp|voice-review\/p02-r7\/radio\/\d{2}-(?:op|pilot)\.[a-z0-9.]+\.mp3|voice-lab\/(?:rehearsal-r12\/report\.json|(?:p01-r\d+|rehearsal-r12)\/[a-zA-Z0-9._-]+-radio\.mp3))$/.test(path)||path.split('/').some(p=>p==='..'||p==='.'||!p))return [];
 const suffix='/cnb/'+repo+'@assets-'+ref+'/'+path;
 return ['https://cdn.jsdmirror.cn'+suffix,'https://cdn.jsdmirror.com'+suffix];
}
function assetRoute(url:string){
 if(!mirrorEnabled)return null;
 const base=primaryOrigin(),asset=new URL(url,location.href);
 if(asset.origin!==base.origin||!asset.pathname.startsWith(base.pathname))return null;
 const path=asset.pathname.slice(base.pathname.length);
 const hash=typeof __SKYFRONT_ASSET_HASHES__==='undefined'?undefined:__SKYFRONT_ASSET_HASHES__[path];
 if(!hash||!mirrorRef||!globalThis.crypto?.subtle)return null;
 const urls=jsdMirrorCandidates(path,mirrorRef);
 return urls.length?{hash,urls}:null;
}
export function mirrorAssetUrl(url:string):string|null{return assetRoute(url)?.urls[0]??null;}
export function bounded<T>(work:Promise<T>,ms:number):Promise<T>{
 let timer:ReturnType<typeof setTimeout>;
 return Promise.race([work,new Promise<never>((_,reject)=>{timer=setTimeout(()=>reject(new Error('Asset timed out')),ms);})]).finally(()=>clearTimeout(timer));
}
async function getBlob(url:string,ms:number,reload=false,expected?:string,outer?:AbortSignal):Promise<Blob>{
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),ms);
 const abort=()=>controller.abort();if(outer?.aborted)abort();else outer?.addEventListener('abort',abort,{once:true});
 try{
  const r=await fetch(url,{signal:controller.signal,credentials:'omit',cache:reload?'reload':'default',referrerPolicy:'no-referrer'});
  if(!r.ok||r.headers.get('content-type')?.includes('text/html'))throw Error('Asset unavailable');
  const blob=await r.blob();if(!blob.size)throw Error('Empty asset');
  if(expected){const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await blob.arrayBuffer())),v=>v.toString(16).padStart(2,'0')).join('');if(hash!==expected)throw Error('Asset integrity mismatch');}
  return blob;
 }finally{clearTimeout(timer);outer?.removeEventListener('abort',abort);}
}
// Prefer one CDN request; start the second only if the first fails or is still slow.
async function mirrorBlob(route:{hash:string;urls:string[]},ms:number,outer:AbortSignal):Promise<Blob>{
 const [first,second]=route.urls,controller=new AbortController();
 const abort=()=>controller.abort();if(outer.aborted)abort();else outer.addEventListener('abort',abort,{once:true});
 let timer:ReturnType<typeof setTimeout>|undefined;let startSecond:()=>void=()=>{};
 const alternate=new Promise<Blob>((resolve,reject)=>{let started=false;startSecond=()=>{if(started)return;started=true;if(timer!==undefined)clearTimeout(timer);getBlob(second,ms,false,route.hash,controller.signal).then(resolve,reject);};timer=setTimeout(startSecond,1800);});
 const preferred=getBlob(first,ms,false,route.hash,controller.signal).catch(e=>{startSecond();throw e;});
 try{return await firstAsset([preferred,alternate]);}finally{if(timer!==undefined)clearTimeout(timer);controller.abort();outer.removeEventListener('abort',abort);}
}
async function retryAsset(url:string,ms:number,expected?:string):Promise<Blob>{
 const route=assetRoute(url),controller=new AbortController();
 try{return await firstAsset([getBlob(url,ms,true,expected??route?.hash,controller.signal),...(route?[mirrorBlob(route,ms,controller.signal)]:[])]);}
 finally{controller.abort();}
}
export async function fetchAssetBlob(url:string,ms=6500):Promise<Blob>{
 try{return await getBlob(url,assetRoute(url)?Math.min(ms,3500):ms);}catch{return retryAsset(url,ms);}
}
// Older embedded WebViews may lack Promise.any and HTMLImageElement.decode.
export function firstAsset<T>(jobs:Promise<T>[]):Promise<T>{
 return new Promise((resolve,reject)=>{let remaining=jobs.length;if(!remaining){reject(Error('No asset source'));return;}jobs.forEach(job=>job.then(resolve,e=>{if(--remaining===0)reject(e);}));});
}
function imageReady(image:HTMLImageElement):Promise<void>{
 if(typeof image.decode==='function')return image.decode();
 if(image.complete)return image.naturalWidth?Promise.resolve():Promise.reject(Error('Image unavailable'));
 return new Promise((resolve,reject)=>{
  const cleanup=()=>{image.removeEventListener('load',loaded);image.removeEventListener('error',failed);};
  const loaded=()=>{cleanup();resolve();},failed=()=>{cleanup();reject(Error('Image unavailable'));};
  image.addEventListener('load',loaded);image.addEventListener('error',failed);
 });
}
// Optional same-origin content-addressed cache for the next scene.
export const HUB_WARM_PATHS=['hub/bridge-foreground-p10.webp','hub/service-bay-p5.webp','hub/projector-p19.webp','op/cast-v2/operator.webp','op/cast-v2/operator-ink.png','hub/seat-c2.webp','hub/operator-duty-c2.webp'] as const;
export const BATTLE_WARM_PATHS=['op/sortie/guide-painted.webp','op/audio/sortie-alert-b-bs05.wav','op/cockpit-frame.webp','op/sortie/throttle-grip.webp','op/sortie/throttle-console.webp','op/sortie/plane-layer.webp','op/sortie/sky-hd.webp','op/sortie/tunnel-painted.webp','op/sortie/release-ready.webp','op/sortie/release-pressed.webp','hub/service-bay-p5.webp','hub/bridge-foreground-p10.webp','op/title/operator-p3.10-open.webp','op/audio/break-through-r2-take1.mp3'] as const;
const HUB_CACHE='skyfront-hub-art-v1';
const warmMemory=new Map<string,Blob>();let warmBytes=0;const WARM_LIMIT=24*1024*1024;
function keepWarm(key:string,blob:Blob){if(blob.size>WARM_LIMIT)return;const old=warmMemory.get(key);if(old){warmBytes-=old.size;warmMemory.delete(key);}while(warmBytes+blob.size>WARM_LIMIT&&warmMemory.size){const first=warmMemory.keys().next().value!;warmBytes-=warmMemory.get(first)!.size;warmMemory.delete(first);}warmMemory.set(key,blob);warmBytes+=blob.size;}
const departurePath=/^(?:op\/direction\/(?:radio|pilot|ready|arm|panel)\.webp|sfx-lab\/(?:r4\/\w+|r3\/W2|r5\/K2)\.wav|bastion-departure\/[\w.-]+|voice-review\/p02-r7\/radio\/0[12]-[\w.-]+|audio\/breakwater\/operation-breakwater-a1\.mp3)$/;
function warmKey(url:string){
 if(!globalThis.crypto?.subtle||typeof __SKYFRONT_ASSET_HASHES__==='undefined')return null;
 const asset=new URL(url,location.href),base=primaryOrigin();
 if(asset.origin!==base.origin||!asset.pathname.startsWith(base.pathname))return null;
 const path=asset.pathname.slice(base.pathname.length);
 if(!(HUB_WARM_PATHS as readonly string[]).includes(path)&&path!==HUB_MUSIC_PATH&&!departurePath.test(path)&&!(BATTLE_WARM_PATHS as readonly string[]).includes(path))return null;
 const hash=__SKYFRONT_ASSET_HASHES__[path];if(!hash)return null;
 const key=new URL(asset.href);key.search='';key.hash='';key.searchParams.set('skyfront-sha256',hash);
 return {key:key.href,hash,path:asset.pathname};
}
async function verified(blob:Blob,hash:string){
 return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await blob.arrayBuffer())),v=>v.toString(16).padStart(2,'0')).join('')===hash;
}
async function readWarmAsset(url:string):Promise<Blob|null>{
 const entry=warmKey(url);if(!entry)return null;
 const memory=warmMemory.get(entry.key);if(memory){keepWarm(entry.key,memory);return memory;}
 if(!globalThis.caches)return null;
 try{return await bounded((async()=>{const cache=await caches.open(HUB_CACHE),res=await cache.match(entry.key);if(!res)return null;
  const blob=await res.blob();if(await verified(blob,entry.hash)){keepWarm(entry.key,blob);return blob;}await cache.delete(entry.key);return null;
 })(),650);}catch{return null;}
}
async function storeWarmAsset(url:string,blob:Blob,checked=false){
 const entry=warmKey(url);if(!entry)return false;
 try{if(!checked&&!await verified(blob,entry.hash))return false;keepWarm(entry.key,blob);if(!globalThis.caches)return true;
  return await bounded((async()=>{const cache=await caches.open(HUB_CACHE);await cache.put(entry.key,new Response(blob));
   for(const key of await cache.keys())if(new URL(key.url).pathname===entry.path&&key.url!==entry.key)await cache.delete(key);
   return true;
  })(),1800);
 }catch{return warmMemory.has(entry.key);}
}
// Share only compressed bytes across preload, frame changes and scene mounts.
// A rejected request never poisons the next sortie. Decoders stay scene-owned.
const departures=new Map<string,Promise<Blob>>();
export function fetchDepartureAsset(path:string){
 const url=new URL(path,location.href).href;
 const pending=departures.get(url);
 if(pending)return pending;
 const request=(async()=>{
  const cached=await readWarmAsset(url);
  if(cached)return cached;
  const hash=warmKey(url)?.hash;
  const music=/\/(break-through-r2-take1|operation-breakwater-a1)\.mp3$/.test(new URL(url).pathname);
  let blob:Blob;
  if(music){
   blob=await downloadOpeningAudio(url);
   if(hash&&!await verified(blob,hash))blob=await retryAsset(url,20000,hash);
  }else{
   try{blob=await getBlob(url,3200,false,hash);}
   catch{blob=await retryAsset(url,8000,hash);}
  }
  if(hash)void storeWarmAsset(url,blob,true);
  return blob;
 })().finally(()=>departures.delete(url));
 departures.set(url,request);
 return request;
}
export function prewarmFlightDeck(){
 if((navigator as Navigator&{connection?:{saveData?:boolean}}).connection?.saveData)return;
 for(const path of ['sfx-lab/r4/bay.wav','sfx-lab/r4/trolley.wav','op/audio/sortie-alert-b-bs05.wav','op/direction/radio.webp']){
  void fetchDepartureAsset(new URL(path,primaryOrigin()).href).catch(()=>{});
 }
}
export async function decodeDeparturePlate(image:HTMLImageElement,url:string){
 const blob=await fetchDepartureAsset(url);
 if(releasedImages.has(image))throw Error('Image disposed');
 image.src=URL.createObjectURL(blob.type==='image/webp'?blob:new Blob([blob],{type:'image/webp'}));
 try{await bounded(imageReady(image),3500);}
 catch{
  if(releasedImages.has(image))throw Error('Image disposed');
  URL.revokeObjectURL(image.src);
  image.src=url;
  await bounded(imageReady(image),3500);
 }
 return image;
}
let warming:Promise<void>|null=null;
// After critical OP art and audio settle, warm sequentially without
// gating the opening clock or navigation.
export function prewarmHub(progress:(done:number,total:number)=>void=()=>{}){
 if(warming)return warming;
 warming=(async()=>{
  let done=0;const total=HUB_WARM_PATHS.length;
  if((navigator as Navigator&{connection?:{saveData?:boolean}}).connection?.saveData){progress(0,total);return;}
  for(const path of HUB_WARM_PATHS){
   const url=new URL(path,primaryOrigin()).href;if(!warmKey(url))continue;
   try{
    let blob=await readWarmAsset(url);
    if(!blob){const entry=warmKey(url)!;
     try{blob=await getBlob(url,1800,false,entry.hash);}catch{blob=await retryAsset(url,8500);}
     if(!await storeWarmAsset(url,blob))continue;
    }
    progress(++done,total);
   }catch{/* next scene can still recover normally */}
  }
  // Music follows the critical images; it cannot delay entry or their progress.
  void fetchHubMusic().catch(()=>{});
 })();return warming;
}
let battleWarming:Promise<void>|null=null;
export function prewarmBattle(progress:(done:number,total:number)=>void=()=>{},wanted=()=>true){
 if(battleWarming)return battleWarming;
 battleWarming=(async()=>{
  let done=0;const total=BATTLE_WARM_PATHS.length;
  if((navigator as Navigator&{connection?:{saveData?:boolean}}).connection?.saveData){progress(0,total);return;}
  for(const path of BATTLE_WARM_PATHS){
   if(document.hidden||!wanted())break;
   const url=new URL(path,primaryOrigin()).href,entry=warmKey(url);if(!entry)continue;
   try{
    if(!await readWarmAsset(url)){
     const audio=path.endsWith('.mp3')||path.endsWith('.wav');
     let blob:Blob;try{blob=await getBlob(url,audio?2500:1800,false,entry.hash);}catch{blob=await retryAsset(url,audio?20000:8500);}
     if(!await storeWarmAsset(url,blob))continue;
    }
    progress(++done,total);
   }catch{/* no impact on launch */}
  }
 })().finally(()=>{battleWarming=null;});return battleWarming;
}
const releasedImages=new WeakSet<HTMLImageElement>();
export function releaseAssetImage(image:HTMLImageElement){releasedImages.add(image);if(image.src.startsWith('blob:'))URL.revokeObjectURL(image.src);image.removeAttribute('src');}
export async function decodeAssetImage(image:HTMLImageElement):Promise<void>{
 if(releasedImages.has(image))throw Error('Image disposed');
 const original=image.src;
 let blob=await readWarmAsset(original);
 if(blob){
  image.dataset.assetSource='warm-cache';
 }else{
  try{await bounded(imageReady(image),assetRoute(original)?3500:6500);return;}catch{/* keep a readable, verified canvas source */}
  if(releasedImages.has(image))throw Error('Image disposed');
  blob=await bounded(retryAsset(original,8500),12000);
  void storeWarmAsset(original,blob);
 }

 if(releasedImages.has(image))throw Error('Image disposed');
 const ext=new URL(original).pathname.split('.').pop()?.toLowerCase();
 const mime:Record<string,string>={svg:'image/svg+xml',webp:'image/webp',png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg'};
 const typed=ext&&mime[ext]?new Blob([blob],{type:mime[ext]}):blob;
 const objectUrl=URL.createObjectURL(typed);image.src=objectUrl;
 try{await bounded(imageReady(image),3500);}catch(e){URL.revokeObjectURL(objectUrl);throw e;}
}
// Give the healthy primary its full budget while hedging early on a slow connection.
async function downloadOpeningAudio(url:string):Promise<Blob>{
 const route=assetRoute(url);if(!route){try{return await getBlob(url,22000);}catch{return getBlob(url,20000,true);}}
 const controller=new AbortController();let timer:ReturnType<typeof setTimeout>|undefined;
 const primary=getBlob(url,22000,false,undefined,controller.signal).catch(()=>getBlob(url,20000,true,route.hash,controller.signal));
 const mirror=new Promise<Blob>((resolve,reject)=>{timer=setTimeout(()=>mirrorBlob(route,20000,controller.signal).then(resolve,reject),2500);});
 try{return await firstAsset([primary,mirror]);}finally{if(timer!==undefined)clearTimeout(timer);controller.abort();}
}

export async function fetchOpeningAudio(url:string):Promise<Blob>{
 const cached=await readWarmAsset(url);if(cached)return cached;
 const blob=await downloadOpeningAudio(url);void storeWarmAsset(url,blob);return blob;
}

// Optional, hash-verified Hub music, shared by prewarm and the Hub loader.
let hubMusicLoad:Promise<Blob>|null=null;
export function fetchHubMusic():Promise<Blob>{
 if(hubMusicLoad)return hubMusicLoad;
 const url=new URL(HUB_MUSIC_PATH,primaryOrigin()).href;
 const valid=async(b:Blob)=>b.size===HUB_MUSIC_BYTES&&(!globalThis.crypto?.subtle||await verified(b,HUB_MUSIC_SHA256));
 hubMusicLoad=(async()=>{
  const cached=await readWarmAsset(url);if(cached&&await valid(cached))return cached;
  let blob=await fetchOpeningAudio(url);
  if(!await valid(blob)){blob=await retryAsset(url,20000);if(!await valid(blob))throw Error('Hub music integrity mismatch');}
  void storeWarmAsset(url,blob);return blob;
 })().finally(()=>{hubMusicLoad=null;});return hubMusicLoad;
}
