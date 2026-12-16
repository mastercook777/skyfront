import type {SceneScope} from './scene-scope';

// Capture on the group so a slide can end on a different button. The
// release target is activated once, through the existing click handlers.
export function installHubTouch(root:HTMLElement,nav:HTMLElement,foot:HTMLElement,scope:SceneScope){
 const launch=foot.querySelector<HTMLAnchorElement>('#sortie')!;
 let pressed:HTMLElement|null=null;
 let gesture:{host:HTMLElement,id:number}|null=null;

 function clear(){
  pressed?.removeAttribute('data-contact');
  pressed=null;
 }
 function cancel(){
  gesture?.host.removeAttribute('data-tracking');
  gesture=null;
  clear();
 }
 function preview(host:HTMLElement,e:PointerEvent){
  // Hit testing includes the projected buttons and virtual landscape rotation.
  const hit=document.elementFromPoint(e.clientX,e.clientY);
  const key=host===nav?hit?.closest<HTMLElement>('.hangar-button'):hit?.closest<HTMLElement>('#sortie');
  if(!key||!host.contains(key)||key.matches(':disabled,[inert],[aria-disabled=true]')){
   clear();return;
  }
  if(pressed!==key){clear();pressed=key;key.dataset.contact='true';}
  const spot=key.querySelector<HTMLElement>('.mr-spot');
  if(!spot)return;
  const box=key.getBoundingClientRect();
  const x=(e.clientX-box.left)/box.width,y=(e.clientY-box.top)/box.height;
  const rotated=root.dataset.rotation==='clockwise';
  spot.style.setProperty('--spot',((rotated?y:x)*100).toFixed(1)+'% '+((rotated?1-x:y)*100).toFixed(1)+'%');
 }

 // Some browsers retarget the synthetic click after pointer capture ends.
 // Arm only for handled touches and let the next pointerdown clear it.
 // Keyboard, gamepad and explicit click() activations have detail zero.
 let handledTouch=false;
 scope.events(root).addEventListener('pointerdown',()=>{handledTouch=false;},true);
 scope.events(root).addEventListener('click',e=>{
  if(!handledTouch||!e.detail)return;
  handledTouch=false;
  e.preventDefault();e.stopImmediatePropagation();
 },true);
 for(const host of [nav,foot]){
  const events=scope.events(host);
  events.addEventListener('pointerdown',e=>{
   if(e.pointerType!=='touch'||e.button!==0)return;
   if(host===foot&&(launch.inert||!launch.contains(e.target as Node)))return;
   host.setPointerCapture(e.pointerId);
   handledTouch=true;
   if(!e.isPrimary||gesture){cancel();return;}
   gesture={host,id:e.pointerId};host.dataset.tracking='true';
   preview(host,e);
  });
  events.addEventListener('pointermove',e=>{
   if(gesture?.id===e.pointerId)preview(host,e);
  },{passive:true});
  events.addEventListener('pointerup',e=>{
   if(gesture?.id!==e.pointerId)return;
   preview(host,e);
   const target=pressed;
   cancel();
   if(!target||document.documentElement.dataset.sceneTransit==='leaving')return;
   target.click();
   if(target===launch&&root.dataset.sortieCommand==='confirmed'){
    try{navigator.vibrate?.(16);}catch{/* Optional hardware feedback. */}
   }
  });
  for(const type of ['pointercancel','lostpointercapture'] as const){
   events.addEventListener(type,e=>{if(gesture?.id===e.pointerId)cancel();});
  }
 }
 scope.events(window).addEventListener('blur',cancel);
 scope.events(window).addEventListener('resize',cancel);
 scope.events(document).addEventListener('visibilitychange',cancel);
 scope.own(cancel);
}
