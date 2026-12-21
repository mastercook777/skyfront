import {symbols,icon,type SymbolId,frameFor,toneFor,ally as blue,hostile as amber,rescue as mint} from './insignia';
import {ground,routes} from './land';
import type {SceneScope} from '../scene-scope';
import type {Director} from '../lifeline-director';
import type {Point} from '../map';
import {dist,hub} from '../lifeline-map';
import {valleyChinese as zh} from '../lifeline-save';
import type {Order} from './bearing';

const tr=(en:string,cn:string)=>zh?cn:en;
const paper='#eff9ff';
const width=600,height=440;
const X=(p:Point)=>(p.x+190)*2,Y=(p:Point)=>(p.z+116)*2;
// Collapse nearby contacts at map scale only. Keep inbound loads separate
// from threats that have dismounted and can already take fire.
export function groups(contacts:Point[]){
 const result:(Point&{count:number})[]=[];
 for(const p of contacts){
  const row=result.find(q=>dist(q,p)<14);
  if(!row){result.push({x:p.x,z:p.z,count:1});continue;}
  row.count++;
  row.x+=(p.x-row.x)/row.count;
  row.z+=(p.z-row.z)/row.count;
 }
 return result;
}

function survey(){
 const sheet=document.createElement('canvas');
 sheet.width=width;sheet.height=height;
 const c=sheet.getContext('2d')!,data=c.createImageData(width,height);
 for(let j=0;j<height;j++){
  let last=0;
  for(let i=0;i<width;i++){
   const a=ground(346+(i/2-190)*6,(j/2-116)*6);
   const contour=Math.floor(a/28);
   const slope=ground(346+(i/2-191)*6,(j/2-117)*6)-a;
   const light=a*.19+Math.min(22,Math.max(-18,slope*3.8))+(contour!==last?22:0);
   data.data.set(a<=0?[7,31,51,255]:[10+light*.55,61+light,86+light*1.18,255],(j*width+i)*4);
   last=contour;
  }
 }
 c.putImageData(data,0,0);
 c.strokeStyle='#bdefff22';c.lineWidth=1;
 c.beginPath();
 for(let i=30;i<width;i+=50){c.moveTo(i,0);c.lineTo(i,height)}
 for(let i=32;i<height;i+=50){c.moveTo(0,i);c.lineTo(width,i)}
 c.stroke();
 routes.forEach((line,i)=>{
  c.strokeStyle=i?'#b1ccd37a':'#dce6de';c.lineWidth=i?3:5;c.beginPath();
  for(const [x,z] of line)c.lineTo((x-346)/3+380,z/3+232);
  c.stroke();
 });
 // Survey scale, bridge piers and edge ticks. Chart scale is two pixels per metre.
 c.fillStyle='#d2edf7';
 for(const x of [240,285]){
  c.fillRect(x-2,222,4,20);
  c.fillRect(x-5,217,10,6);c.fillRect(x-5,241,10,6);
 }
 for(let x=30;x<width;x+=50){c.fillRect(x,0,2,6);c.fillRect(x,height-6,2,6);}
 for(let z=32;z<height;z+=50){c.fillRect(0,z,6,2);c.fillRect(width-6,z,6,2);}
 c.fillRect(24,409,100,4);
 for(const x of [24,73,122])c.fillRect(x,403,2,10);
 c.font='bold 16px Arial';c.fillText('50 m',25,397);
 return sheet;
}

export function chart(game:HTMLElement,strip:HTMLElement,scope:SceneScope){
 const get=(id:string)=>game.querySelector<HTMLButtonElement>('#'+id)!;
 const panel=game.querySelector<HTMLElement>('#panel')!,toggle=get('lab');
 const button=document.createElement('button');
 button.id='life-map';button.type='button';button.setAttribute('aria-haspopup','dialog');
 button.innerHTML='<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M2 6l7-3 6 3 7-3v15l-7 3-6-3-7 3zM9 3v15m6-12v15"/><path d="M4 15l4-5 6 4 6-5" stroke="white" stroke-dasharray="2 1"/></svg>'+tr('MAP','地图');
 button.title=tr('Pause for tactical map (V)','暂停并打开战术地图 (V)');
 strip.appendChild(button);
 const board=document.createElement('section');
 board.id='life-chart';
 board.innerHTML='<canvas width="1200" height="880"></canvas><article><header id="chart-title"></header><strong><i></i><span></span></strong><div></div><section></section><aside></aside><footer></footer></article>';
 panel.prepend(board);
 const canvas=board.querySelector('canvas')!,c=canvas.getContext('2d')!;
 let base:HTMLCanvasElement|undefined;
 function draw(d:Director,p:Point,order:Order,garage:string,call:string,cargo:number){
  const b=d.battle!,{goal,title,hint,danger}=order;
  const text=(s:string,v:string)=>board.querySelector(s)!.textContent=v;
  text('strong span',title);
  board.querySelector('strong i')!.innerHTML=icon(order.mark);
  const color=toneFor(order.mark,danger);
  board.style.setProperty('--target',color);
  text('header',tr('RED SPAN   /   PAUSED','红桥河谷   /   暂停'));
  const range=document.createElement('b');range.textContent=Math.round(dist(p,goal))+' m';
  board.querySelector('header')!.append(range);
  text('div',hint);
  const [w,s]=d.valley!.slots.map(row=>row.filter(slot=>d.defender(slot)).length);
  text('section',tr('Rescued  ','获救  ')+d.rescued+' / 6   ·   '+tr('Aboard  ','载员  ')+cargo+
   (d.bays?'\n'+tr('West ','西侧 ')+w+tr('   South ','   南侧 ')+s+(garage?'   ·   '+garage:''):''));
  text('aside',call);
  const legend=board.querySelector('footer')!;
  legend.innerHTML='<b>▲</b> '+tr('Hostile','敌军')+'   <b>▽</b> '+tr('Inbound','增援')+'   <i>●</i> '+tr('You','本机');
  legend.append('    '+(game.querySelector('#version')?.textContent??''));
  c.setTransform(2,0,0,2,0,0);
  c.drawImage(base??=survey(),0,0);
  function tag(label:string,x:number,y:number,color=paper){
   c.font='bold 19px Arial';c.textAlign='center';c.lineWidth=5;c.lineJoin='round';c.strokeStyle='#081828';
   c.strokeText(label,x,y);c.fillStyle=color;c.fillText(label,x,y);
  }
  const occupied:{x:number,y:number}[]=[];
  function badge(site:Point,kind:SymbolId,tone:string,large=false){
   const x=X(site),y=Y(site),r=large?20:15;
   occupied.push({x,y});
   c.save();c.translate(x,y);c.beginPath();
   c.scale(r/17,r/17);c.translate(-12,-12);
   const frame=new Path2D(frameFor(kind,large&&danger));
   c.fillStyle='#081724';c.fill(frame);c.lineWidth=large?3:2;c.strokeStyle=tone;c.stroke(frame);
   if(large){
    c.save();c.translate(12,12);c.scale(1.34,1.34);c.translate(-12,-12);
    c.strokeStyle=tone+'88';c.lineWidth=1.4;c.stroke(frame);c.restore();
   }
   c.fillStyle=large?paper:tone;c.fill(new Path2D(symbols[kind]),'evenodd');c.restore();
  }
  function contacts(points:Point[],incoming:boolean){
   for(const contact of groups(points)){
    const a=X(contact),b=Y(contact);
    const offsets=[[0,0],[43,-14],[-44,-12],[38,33],[-39,33],[0,47],[0,-47],[64,0],[-64,0]];
    const [dx,dy]=offsets.find(([u,v])=>a+u>20&&a+u<width-20&&b+v>12&&b+v<height-12&&
     !occupied.some(q=>Math.abs(q.x-a-u)<41&&Math.abs(q.y-b-v)<34))??offsets[0];
    const x=a+dx,y=b+dy;
    if(dx||dy){
     c.strokeStyle='#ffa552ad';c.lineWidth=2;c.beginPath();c.moveTo(a,b);c.lineTo(x,y);c.stroke();
    }
    c.fillStyle='#281c19';c.fillRect(x-19,y-12,38,24);
    c.strokeStyle=amber;c.lineWidth=2;c.strokeRect(x-19,y-12,38,24);
    tag((incoming?'▽':'▲')+contact.count,x,y+7,amber);
    occupied.push({x,y});
   }
  }
  const active=(site:Point)=>dist(site,goal)<13;
  const gap=dist(p,goal);
  if(gap>9){
   c.lineWidth=3;c.strokeStyle=color;c.setLineDash([8,5]);c.beginPath();
   c.moveTo(X(p),Y(p));c.lineTo(X(goal),Y(goal));c.stroke();c.setLineDash([]);
  }

  if(!active(hub))badge(hub,'defend',d.garrison?blue:paper);
  if(!active(b.leader))badge(b.leader,'convoy',paper);
  if(d.waiting.length&&!active(d.pad))badge(d.pad,'rescue',mint);
  badge(goal,order.mark,color,true);
  if(gap>13){
   c.beginPath();c.arc(X(p),Y(p),9,0,Math.PI*2);
   c.strokeStyle='#071727';c.lineWidth=5;c.stroke();c.fillStyle=blue;c.fill();
   c.beginPath();c.arc(X(p),Y(p),4,0,Math.PI*2);c.fillStyle=paper;c.fill();
  }
  if(gap>13)occupied.push({x:X(p),y:Y(p)});
  contacts(b.live.map(e=>e.root.position),false);
  contacts(b.dispatch.traffic.filter(t=>!t.released&&t.age>=0),true);
  const labels:{x:number,y:number,w:number}[]=[];
  function place(label:string,x:number,y:number,tone=paper){
   c.font='bold 19px Arial';
   const w=c.measureText(label).width/2+4;
   x=Math.max(w+3,Math.min(width-w-3,x));
   for(const shift of [0,-26,26,-54,54,78,-78]){
    const v=y+shift;
    if(v<20||v>height-6||occupied.some(o=>Math.abs(o.x-x)<w+16&&Math.abs(o.y-v+7)<26)||
      labels.some(l=>Math.abs(l.x-x)<l.w+w&&Math.abs(l.y-v)<23))continue;
    labels.push({x,y:v,w});tag(label,x,v,tone);return;
   }
  }
  place(tr('YOU','本机'),X(p),gap<14?Y(goal)+47:Y(p)+34,blue);
  place(tr('CONVOY','车队'),X(b.leader)-30,202);
  place(tr('EAST FREIGHT','东货站'),456,205);
  place(tr('HIGHWATCH','雷达高地'),116,93);
  if(d.second)place(tr('FALLEN WING','林谷坠机点'),325,23);
  place(tr('RED SPAN','红桥'),260,278);
  place(tr('KILN','窑厂'),442,362);
  tag('↑ N',553,46);
 }
 // Share the game's pause, focus trap, clear-input and resume path.
 let paint:(()=>void)|undefined;
 button.onclick=()=>{
  if(!paint||!panel.hidden||!game.dataset.phase||!strip.offsetWidth)return;
  paint();panel.dataset.chart='true';toggle.click();
  panel.setAttribute('aria-labelledby','chart-title');
 };
 // A held stick consumes its touch gesture. Browsers can suppress the
 // synthetic click for a second finger, so accept that contact directly.
 button.addEventListener('touchstart',event=>{
  if(event.touches.length<2)return;
  event.preventDefault();button.click();
 },{passive:false});
 const observer=new MutationObserver(()=>{if(panel.hidden)delete panel.dataset.chart;});
 observer.observe(panel,{attributes:true,attributeFilter:['hidden']});
 scope.own(()=>observer.disconnect());
 scope.events(window).addEventListener('keydown',e=>{
  if(e.defaultPrevented||e.repeat||e.altKey||e.ctrlKey||e.metaKey||e.key.toLowerCase()!=='v')return;
  if(panel.dataset.chart)get('missionResume').click();
  else if(panel.hidden&&!strip.inert)button.click();
 });
 return (d:Director,p:Point,o:Order,garage:string,call:string,cargo:number)=>{
  paint=()=>draw(d,p,o,garage,call,cargo);
 };
}
