import {installHubTouch} from './hangar-touch';
import type {SceneScope} from './scene-scope';
import './hangar-mr.css';

// Same controls, handlers and accessible labels as the original Hub. Keep
// keyboard/pad traversal in the same order as the controls on the new strip.
const symbols:Record<string,string>={
 mission:`<path d="M16 3v7m0 12v7M3 16h7m12 0h7"/>
 <circle cx="16" cy="16" r="10" stroke-dasharray="12.7 3" stroke-dashoffset="-1.5"/><path fill="currentColor" stroke="none" d="m16 11 4 5-4 5-4-5Z"/>`,
 unit:`<path class="mr-door" style="--door-x:4px" d="M3 26V12L16 5M6 13l10-5"/>
 <path class="mr-door" style="--door-x:-4px" d="M29 26V12L16 5M26 13 16 8"/>
 <path class="mr-plane" stroke="none" fill="currentColor" d="m16 11 1.6 2.8.7 4.2 8.4 3.8v1.6L18 22l-.7 3.1 2.6 1.7v1L16 27l-4 .8v-1l2.7-1.7L14 22l-8.7 1.4v-1.6l8.4-3.8.7-4.2Z"/>`,
 training:`<path d="M3 8l2-2h24v16l-2 2H3ZM16 24v4m-6 0h12"/>
 <path class="mr-project" d="m8 18 8-8 8 8m-12 1 4-4 4 4"/>`
};
export function installMrMenu(root:HTMLElement,scope:SceneScope){
 const find=(selector:string)=>root.querySelector<HTMLElement>(selector)!;
 const nav=find('.hangar-nav'),brief=find('.hangar-info'),foot=find('.hangar-foot');
 const strip=document.createElement('div');strip.className='mr-strip';
 const entries=[find('#hub-deck-edit'),find('#hub-course-edit')];
 const restore:Array<()=>void>=[];
 function move(el:HTMLElement,parent:HTMLElement){
  const marker=document.createComment('Hub control');el.before(marker);
  parent.append(el);restore.push(()=>marker.replaceWith(el));
 }
 // Keep the live scene name with the title. The music and tilt controls
 // stay in their original parent so their input and focus order survive.
 const location=find('.location'),back=find('.back'),title=back.textContent;
 move(find('#hub-system'),location);
 back.textContent='TITLE';
 restore.push(()=>{back.textContent=title;});
 brief.before(strip);move(brief,strip);move(foot,strip);
 entries.forEach(el=>move(el,brief));
 const arrow=foot.querySelector('.sortie-icon')!,originalArrow=arrow.innerHTML;
 arrow.innerHTML='<path d="M2 5h6l9 11-9 11H2l9-11Z" opacity=".55"/><path d="M13 5h8l9 11-9 11h-8l9-11Z"/>';
 restore.push(()=>{arrow.innerHTML=originalArrow;});
 for(const key of nav.querySelectorAll<HTMLButtonElement>('button')){
  const icon=key.querySelector('svg')!,original=icon.innerHTML;
  icon.innerHTML=symbols[key.id];
  const lens=document.createElement('i');lens.className='mr-lens';lens.setAttribute('aria-hidden','true');
  const spot=document.createElement('i');spot.className='mr-spot';lens.append(spot);
  // Children ignore pointer events, so offsets stay in the local tilted plane.
  scope.events(key).addEventListener('pointermove',e=>{
   if(e.pointerType==='mouse')spot.style.setProperty('--spot',e.offsetX+'px '+e.offsetY+'px');
  },{passive:true});
  key.prepend(lens);
  restore.push(()=>{icon.innerHTML=original;lens.remove();});
 }
 installHubTouch(root,nav,foot,scope);
 scope.own(()=>{restore.reverse().forEach(fn=>fn());strip.remove();delete root.dataset.ui;});
}
