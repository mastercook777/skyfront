import {Vector3,type Camera} from 'three';
import {groundY,type Point} from '../map';
import {dist} from '../lifeline-map';
import {symbols,toneFor,frameFor} from './insignia';
import type {orders} from './orders';

export type Order=ReturnType<typeof orders>;

// Intersect one ray with the clear part of the screen. A separate clamp
// on each axis would drag far, slightly diagonal targets into the corners.
export function bearing(x:number,y:number,w:number,h:number,voice:boolean){
 const r=Math.min(w*.43,w/2-40),top=Math.max(44,h/2-Math.max(102,Math.min(148,w*.129))),bottom=h*(voice ? .21 : .31);
 // Cut the bottom corners out of the navigation area for both thumbs.
 const thumb=(Math.abs(x)/r+Math.max(0,y)/bottom)/1.36;
 const k=Math.max(1,thumb,Math.abs(x)/r,-y/top,y/bottom);
 return {x:w/2+x/k,y:h/2+y/k,edge:k>1};
}
export function beacon(game:HTMLElement,node:HTMLElement){
 node.innerHTML='<svg viewBox="-7 -7 38 38" aria-hidden="true"><path class="rim"/><path class="symbol" fill-rule="evenodd" transform="translate(2 2) scale(.8333)"/><path class="course" d="M1 -5L12 -14 23 -5 12 -8Z"/></svg><span></span><i></i>';
 const rim=node.querySelector('.rim')!;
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
  const style=danger?'threat':mark==='rescue'?'rescue':mark==='home'?'landing':'ally';
  if(node.dataset.mark!==mark||node.dataset.style!==style){
   rim.setAttribute('d',frameFor(mark,danger));
   node.style.setProperty('--bearing',toneFor(mark,danger));
   node.dataset.style=style;
   node.dataset.mark=mark;node.dataset.danger=String(danger);
   sym.setAttribute('d',symbols[mark]);
  }
  // Keep the target itself visible below the stem. At the top of
  // the screen there is room for a bearing, but no room for a label above it.
  const edge=v.edge||v.y<Math.max(127,Math.min(174,w*.158));
  node.dataset.edge=String(edge);
  node.dataset.close=String(!edge&&range<(danger?14:11));
  // Give the pointer clearance above the distance label on southern legs.
  node.dataset.south=String(edge&&Math.sin(a)>.48);
  node.style.left=v.x+'px';node.style.top=v.y+'px';
  node.style.setProperty('--heading',(a+Math.PI/2)+'rad');
  const meters=distance+' m';
  if(label.textContent!==meters)label.textContent=meters;
 };
}
