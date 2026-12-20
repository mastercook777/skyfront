import {Vector3,type Camera} from 'three';
import {groundY,type Point} from '../map';
import {dist} from '../lifeline-map';
import type {Mark,orders} from './orders';

export type Order=ReturnType<typeof orders>;
const glyph:Record<Mark,string>={
 convoy:'M4 8h10v8H4z M14 11h3l3 3v2h-6 M7 16v2 M17 16v2',
 escort:'M4 8h10v8H4z M14 11h3l3 3v2h-6 M7 16v2 M17 16v2',
 rescue:'M9 5h6v4h4v6h-4v4H9v-4H5V9h4z',
 home:'M6 6v12M18 6v12M6 12h12',
 defend:'M12 4l6 3v6q0 3-6 7-6-4-6-7V7z',
 attack:'M12 4v5m0 6v5M4 12h5m6 0h5M7 7a7 7 0 1 1-.01.01',
 inbound:'M6 7l6 4 6-4M6 13l6 4 6-4'
};
// Intersect one ray with the clear part of the screen. A separate clamp
// on each axis would drag far, slightly diagonal targets into the corners.
export function bearing(x:number,y:number,w:number,h:number,voice:boolean){
 const r=Math.min(w*.43,w/2-40),top=Math.max(44,h/2-95),bottom=h*(voice ? .21 : .31);
 // Cut the bottom corners out of the navigation area for both thumbs.
 const thumb=(Math.abs(x)/r+Math.max(0,y)/bottom)/1.36;
 const k=Math.max(1,thumb,Math.abs(x)/r,-y/top,y/bottom);
 return {x:w/2+x/k,y:h/2+y/k,edge:k>1};
}
export function beacon(game:HTMLElement,node:HTMLElement){
 node.innerHTML='<svg viewBox="-5 -5 34 34" aria-hidden="true"><path class="rim" d="M12 0L24 12 12 24 0 12Z"/><path class="symbol"/><path class="course" d="M4 -2L12 -10 20 -2 12 -5Z"/></svg><span></span>';
 const sym=node.querySelector('.symbol')!,label=node.querySelector('span')!;
 const q=new Vector3(),pilot=new Vector3();
 return ({goal,mark,danger}:Order,p:Point,camera:Camera,voice:boolean,down:boolean)=>{
  const w=game.clientWidth,h=game.clientHeight,range=dist(goal,p);
  const a=Math.atan2(goal.z-p.z,goal.x-p.x);
  const distance=Math.round(range);
  // On the far side of a cliff use the horizontal bearing. Blend into
  // the actual beacon projection over the last part of the approach.
  q.set(goal.x,groundY(goal.x,goal.z)+.6,goal.z).project(camera);
  pilot.set(p.x,groundY(p.x,p.z)+.6,p.z).project(camera);
  const k=Math.min(1,Math.max(0,(range-15)/18));
  const x=q.x*w/2,y=-q.y*h/2;
  const v=bearing(x*(1-k)+(goal.x-p.x)*h/48*k,y*(1-k)+(goal.z-p.z)*h/60*k,w,h,voice);
  const near=range<(danger?6:mark==='escort'?8:mark==='home'?4.4:mark==='rescue'?2.6:5);
  const crowded=range<12&&Math.hypot(x-pilot.x*w/2,y+pilot.y*h/2)<24;
  node.hidden=down||near||crowded;
  if(node.dataset.mark!==mark){
   node.dataset.mark=mark;node.dataset.danger=String(danger);
   sym.setAttribute('d',glyph[mark]);
  }
  node.dataset.edge=String(v.edge);
  // Give the pointer clearance above the distance label on southern legs.
  node.dataset.south=String(v.edge&&Math.sin(a)>.52);
  node.style.left=v.x+'px';node.style.top=v.y+'px';
  node.style.setProperty('--heading',(a+Math.PI/2)+'rad');
  const meters=distance+' m';
  if(label.textContent!==meters)label.textContent=meters;
 };
}
