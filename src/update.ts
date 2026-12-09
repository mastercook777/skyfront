// Release checks deliberately use the network; never clear player storage.
export function newerVersion(candidate:unknown,current:string):string|null {
 if(typeof candidate!=='string'||!/^\d+\.\d+\.\d+$/.test(candidate)||!/^\d+\.\d+\.\d+$/.test(current))return null;
 const a=candidate.split('.').map(Number),b=current.split('.').map(Number);
 if(![...a,...b].every(Number.isSafeInteger))return null;
 for(let i=0;i<3;i++){if(a[i]>b[i])return candidate;if(a[i]<b[i])return null;}
 return null;
}
export const UPDATE_PARAM='skyfront-update';
export function updateUrl(href:string,version:string,nonce:number):string{
 const url=new URL(href);
 url.searchParams.set(UPDATE_PARAM,version);
 url.searchParams.set('skyfront-reload',String(nonce));
 return url.href;
}
export function updateAction(input:{pending:string|null;dismissed:string|null;attempted:string|null;startup:boolean;playing:boolean;inResult:boolean;visible:boolean}):'none'|'defer'|'reload'|'prompt'|'result'{
 if(!input.pending||input.pending===input.dismissed)return 'none';
 if(input.playing||!input.visible)return 'defer';
 if(input.inResult)return 'result';
 if(input.startup&&input.attempted!==input.pending)return 'reload';
 return 'prompt';
}
export async function fetchRelease(base:string,nonce=Date.now(),signal?:AbortSignal):Promise<unknown>{
 const url=new URL('version.json',base);url.searchParams.set('_',String(nonce));
 const response=await fetch(url,{cache:'no-store',signal,headers:{Accept:'application/json'}});
 if(!response.ok)throw new Error('Version check failed');
 const data:unknown=await response.json();
 if(!data||typeof data!=='object'||!('version' in data))throw new Error('Invalid version manifest');
 return data.version;
}
