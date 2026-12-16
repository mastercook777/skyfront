import {programSummary} from './hangar-briefing';
import {courses,courseInfo,parseCourse,simHref,type CourseId} from './simulator-courses';
import type {HubMode} from './hangar-modes';
import {slashes} from './hud-clite';
import {readCompleted} from './simulator-objectives';
import {courseDiagram} from './simulator-course-art';
export function installHubCourses(root:HTMLElement,route:URL,preview?:(id:CourseId)=>void){
 let selected=parseCourse(route.searchParams.get('course')),draft=selected,mode:HubMode='hangar',opened=false;
 const launch=root.querySelector<HTMLAnchorElement>('#sortie')!,operator=root.querySelector<HTMLElement>('.operator')!;
 const entry=document.createElement('button');entry.id='hub-course-edit';entry.type='button';entry.hidden=true;entry.setAttribute('aria-expanded','false');entry.setAttribute('aria-controls','hub-course');
 entry.innerHTML='<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M5 7H27V24H5ZM10 12H22M10 16H19M10 20H16" fill="none" stroke="currentColor" stroke-width="1.7"/></svg><span><b>COURSES</b><small></small></span>'+slashes();
 const panel=document.createElement('section');panel.id='hub-course';panel.className='cl-scope';panel.hidden=true;panel.setAttribute('aria-label','Simulator course configuration');
 panel.innerHTML='<header class="hub-deck-head"><div><small>SIMULATOR / TRAINING CONFIGURATION</small><h2>TRAINING <i>COURSES</i></h2></div><span class="hub-deck-ready"><b>VR / 01</b><small>FREE ACCESS</small></span><button type="button" id="hub-course-cancel" class="hub-deck-close" aria-label="Cancel course selection">×</button></header><div class="hub-deck-label">01 / SELECT PROGRAM <span>NO TIME LIMIT</span></div><div id="hub-course-list"></div><section id="hub-course-intel" aria-live="polite"></section><div class="hub-deck-footer"><div id="hub-course-status">All courses available · no score or unlock requirements</div><button type="button" id="hub-course-done"><span>CONFIRM</span><small>APPLY COURSE ›</small></button></div>';
 root.append(entry,panel);
 const el=(id:string)=>panel.querySelector<HTMLElement>('#'+id)!;
 function sync(){const completed=readCompleted();entry.querySelector('small')!.textContent=courseInfo(selected).title+(completed.includes(selected)?' ✓':'');if(mode!=='simulator')return;launch.setAttribute('href',simHref(selected));root.dataset.course=selected;
  if(root.dataset.briefing==='c2'){
   programSummary(root,selected,completed);preview?.(selected);return;
  }
  root.querySelector('#info-detail strong')!.textContent=courseInfo(selected).title;root.querySelector('#info-copy')!.textContent=selected==='free'?'Practice flight, transformation and weapons. · '+completed.length+'/4 complete':courseInfo(selected).detail+(completed.includes(selected)?' · COMPLETED ✓':'');}
 function render(){const completed=readCompleted();el('hub-course-list').innerHTML=courses.map(c=>'<button type="button" class="hub-course-card" data-course="'+c.id+'" data-complete="'+completed.includes(c.id)+'" aria-label="'+c.title+(completed.includes(c.id)?', completed':'')+'" aria-pressed="'+(draft===c.id)+'"><small>'+c.number+' / VR</small>'+(completed.includes(c.id)?'<span class="course-check" aria-label="Completed">✓</span>':'')+'<span class="hub-course-art">'+courseDiagram(c.id)+'</span><b>'+c.title+'</b></button>').join('');const c=courseInfo(draft);
  if(root.dataset.briefing==='c2')panel.querySelector('.hub-deck-ready b')!.textContent='VR / '+c.number;
  el('hub-course-intel').innerHTML='<small>PROGRAM '+c.number+' / '+c.detail+(completed.includes(c.id)?' · COMPLETED ✓':'')+'</small><strong>'+c.title+'</strong><p>'+c.brief+'</p>';el('hub-course-status').textContent=completed.length+' / 4 PROGRAMS COMPLETE · all courses unlocked';}
 function close(focus=false){if(!opened)return;opened=false;panel.hidden=true;root.dataset.coursePanel='closed';entry.setAttribute('aria-expanded','false');launch.inert=false;launch.removeAttribute('aria-disabled');operator.inert=false;if(focus&&!entry.hidden)entry.focus({preventScroll:true});}
 function show(){if(mode!=='simulator')return;if(opened){close(true);return;}draft=selected;opened=true;panel.hidden=false;root.dataset.coursePanel='open';entry.setAttribute('aria-expanded','true');launch.inert=true;launch.setAttribute('aria-disabled','true');operator.inert=true;render();el('hub-course-done').focus({preventScroll:true});}
 entry.onclick=show;
 panel.addEventListener('click',e=>{const b=(e.target as Element).closest<HTMLButtonElement>('button');if(!b)return;if(b.id==='hub-course-cancel')close(true);else if(b.id==='hub-course-done'){selected=draft;sync();close(true);}else if(b.dataset.course){draft=parseCourse(b.dataset.course);render();panel.querySelector<HTMLElement>('[data-course="'+draft+'"]')?.focus({preventScroll:true});}});
 panel.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();close(true);}});
 return {mode(next:HubMode){close();mode=next;entry.hidden=next!=='simulator';sync();}};
}
