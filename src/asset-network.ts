// Runtime assets only; never fetch executable scripts or credentials from the mirror.
const primaryOrigin=()=>new URL(import.meta.env.BASE_URL,location.href);
const mirrorRef=import.meta.env.VITE_SKYFRONT_MIRROR_REF as string|undefined;
export function mirrorAssetUrl(url:string):string|null{
 if(!mirrorRef||!(/^[a-f0-9]{40}$/).test(mirrorRef))return null;
 const base=primaryOrigin(),asset=new URL(url,location.href);
 if(asset.origin!==base.origin||!asset.pathname.startsWith(base.pathname))return null;
 const path=asset.pathname.slice(base.pathname.length);
 if(!/^(op|ui|hub|audio)\/[a-zA-Z0-9._/-]+$/.test(path)||path.split('/').includes('..'))return null;
 return 'https://cnb.cool/heimdall-assistant/skyfront/-/git/raw/assets-'+mirrorRef+'/'+path;
}
export function bounded<T>(work:Promise<T>,ms:number):Promise<T>{
 let timer:ReturnType<typeof setTimeout>;
 return Promise.race([work,new Promise<never>((_,reject)=>{timer=setTimeout(()=>reject(new Error('Asset timed out')),ms);})]).finally(()=>clearTimeout(timer));
}
async function getBlob(url:string,ms:number,reload=false):Promise<Blob>{
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),ms);
 try{
  const r=await fetch(url,{signal:controller.signal,credentials:'omit',cache:reload?'reload':'default'});
  if(!r.ok||r.headers.get('content-type')?.includes('text/html'))throw Error('Asset unavailable');
  const blob=await r.blob();if(!blob.size)throw Error('Empty asset');return blob;
 }finally{clearTimeout(timer);}
}
export async function fetchAssetBlob(url:string,ms=6500):Promise<Blob>{
 try{return await getBlob(url,ms);}catch{
  const mirror=mirrorAssetUrl(url);
  if(mirror){try{return await getBlob(mirror,ms);}catch{/* mirror may be unavailable or reject CORS */}}
  return getBlob(url,ms,true);
 }
}
export async function decodeAssetImage(image:HTMLImageElement):Promise<void>{
 const original=image.src;
 try{await bounded(image.decode(),6500);return;}catch{/* retry without tainting canvas */}
 const mirror=mirrorAssetUrl(original);
 for(const url of mirror?[mirror,original]:[original]){
  let objectUrl:string|undefined;
  try{
   const blob=await getBlob(url,6500,url===original);
   // Raw servers may send octet-stream for SVG; retain the known image type.
   const typed=/\.svg(?:\?|$)/i.test(original)?new Blob([blob],{type:'image/svg+xml'}):blob;
   objectUrl=URL.createObjectURL(typed);image.src=objectUrl;
   await bounded(image.decode(),3500);return;
  }catch{if(objectUrl)URL.revokeObjectURL(objectUrl);}
 }
 throw Error('Image unavailable: '+original);
}

// The 2.44 MB official track needs a separate budget from small artwork.
// A cross-origin rejection must not consume or cancel the primary retry.
export async function fetchOpeningAudio(url:string):Promise<Blob>{
 try{return await getBlob(url,22000);}catch{
  const primary=getBlob(url,20000,true),mirror=mirrorAssetUrl(url);
  return mirror?Promise.any([primary,getBlob(mirror,20000)]):primary;
 }
}
