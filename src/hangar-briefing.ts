import {courseInfo,type CourseId} from './simulator-courses';
import type {Card} from './army';

const lessons=['flight','ground','weapons','airlift'] as const;
export function lessonSample(course:CourseId,seconds:number){
 const phase=Math.max(0,seconds)/7;
 const id=course==='free'?lessons[Math.floor(phase)%lessons.length]:course;
 const u=phase%1;
 return {course:courseInfo(id),kind:id==='weapons'?'lock':id,u,
  fade:Math.min(1,u*9,(1-u)*9),cycling:course==='free'};
}

// Mirror only the applied lineup. Draft changes belong to the loadout panel.
export function lineupSummary(root:HTMLElement,cards:readonly Card[],name:string){
 const detail=root.querySelector<HTMLElement>('#info-detail')!;
 const label=document.createElement('span');
 label.textContent=name.toUpperCase();
 const strip=document.createElement('div');strip.className='lineup-strip';
 strip.setAttribute('role','img');strip.setAttribute('aria-label',cards.map(c=>c.name).join(', '));
 for(const card of cards){
  const icon=document.createElement('i');
  icon.className='hub-deck-art icon-'+card.id;icon.title=card.name;
  strip.append(icon);
 }
 detail.replaceChildren(label,strip);
}

export function programSummary(root:HTMLElement,id:CourseId,completed:readonly CourseId[]){
 const program=courseInfo(id),free=id==='free';
 const text=(selector:string,value:string)=>root.querySelector(selector)!.textContent=value;
 text('#info-kicker',free?'VIRTUAL TRAINING':'TRAINING PROGRAM / '+program.number);
 text('#info-title',free?'FREE TRAINING':program.title);
 text('#info-copy',free?'Open practice with no time limit.':program.detail);
 text('#hub-action-sub',free?'START FREE PRACTICE':'START COURSE');
 text('#info-detail span',free?'COURSES':completed.includes(id)?'COMPLETED':'SELECTED');
 text('#info-detail strong',free?completed.length+' / 4 COMPLETE':'VR / '+program.number);
}
