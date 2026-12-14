const key='skyfront.sceneArrival';
let runtimeNavigation:((url:URL)=>void)|null=null,runtimePrefetch:((url:URL)=>void)|null=null;
export function setRuntimePrefetch(prefetch:(url:URL)=>void){runtimePrefetch=prefetch;}
export function setRuntimeNavigation(navigate:(url:URL)=>void){runtimeNavigation=navigate;}
export function revealScene(){if(document.documentElement.dataset.sceneTransit==='covered')document.documentElement.dataset.sceneTransit='revealed';}
export function transitionTo(href:string,fade:()=>void=()=>{}){
 const root=document.documentElement;if(root.dataset.sceneTransit==='leaving')return;
 const url=new URL(href,location.href);if(url.origin!==location.origin){location.assign(url.href);return;}
 if(!runtimeNavigation)try{sessionStorage.setItem(key,JSON.stringify({path:url.pathname,at:Date.now()}));}catch{/* optional */}
 // Persistent runtime prepares the destination before fading the source.
 if(runtimeNavigation){
  root.dataset.runtimeWaiting='true';
  if(root.dataset.runtimeScene==='hub'&&url.searchParams.get('deploy')==='hub'){root.dataset.runtimeDeparture='waiting';root.dataset.sortieCommand='confirmed';}
  root.dataset.sceneTransit='leaving';
  if(root.dataset.runtimeDeparture==='waiting'){
   // Guarantee a painted confirmation before expensive synchronous mount work.
   let sent=false;const send=()=>{if(sent)return;sent=true;runtimeNavigation?.(url);};
   requestAnimationFrame(()=>requestAnimationFrame(send));window.setTimeout(send,100);
  }else runtimeNavigation(url);return;
 }
 root.dataset.sceneTransit='leaving';fade();
 window.setTimeout(()=>{try{location.assign(url.href);}catch{root.dataset.sceneTransit='revealed';}},600);
}
// HTTP cache hint only; no hidden game instance or additional GPU context.
export function prefetchScene(path:string){
 const href=new URL(path,location.href).href;if(document.head.querySelector('link[data-scene-prefetch="'+href+'"]'))return;
 if((navigator as Navigator&{connection?:{saveData?:boolean}}).connection?.saveData)return;
 if(runtimePrefetch){runtimePrefetch(new URL(href));return;}
 const link=document.createElement('link');link.rel='prefetch';link.href=href;link.dataset.scenePrefetch=href;document.head.append(link);
}
