import {ground,routes} from './land';
import type {SceneScope} from '../scene-scope';
import type {Director} from '../lifeline-director';
import type {Point} from '../map';
import {dist,hub} from '../lifeline-map';
import {valleyChinese as zh} from '../lifeline-save';
import type {Order} from './bearing';

const tr=(en:string,cn:string)=>zh?cn:en;
const blue='#6cefff',amber='#ffb667',paper='#f0f8fa';
const width=600,height=440;
const X=(p:Point)=>(p.x+190)*2,Y=(p:Point)=>(p.z+116)*2;
function survey(){
 const sheet=document.createElement('canvas');
 sheet.width=width;sheet.height=height;
 const c=sheet.getContext('2d')!,data=c.createImageData(width,height);
 for(let j=0;j<height;j++){
  let last=0;
  for(let i=0;i<width;i++){
   const a=ground(346+(i/2-190)*6,(j/2-116)*6);
   const contour=Math.floor(a/28);
   const light=a*.19+(contour!==last?18:0);
   data.data.set(a<=0?[10,61,85,255]:[26+light,46+light,53+light,255],(j*width+i)*4);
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
 return sheet;
}

export function chart(game:HTMLElement,strip:HTMLElement,scope:SceneScope){
 const get=(id:string)=>game.querySelector<HTMLButtonElement>('#'+id)!;
 const panel=game.querySelector<HTMLElement>('#panel')!,toggle=get('lab');
 const button=document.createElement('button');
 button.id='life-map';button.type='button';button.setAttribute('aria-haspopup','dialog');
 button.innerHTML='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M2 6l7-3 6 3 7-3v15l-7 3-6-3-7 3zM9 3v15m6-12v15"/></svg>'+tr('MAP','地图');
 button.title=tr('Pause for tactical map (V)','暂停并打开战术地图 (V)');
 strip.appendChild(button);
 const board=document.createElement('section');
 board.id='life-chart';
 board.innerHTML='<canvas width="600" height="440"></canvas><article><header id="chart-title"></header><strong></strong><div></div><section></section><aside></aside><footer></footer></article>';
 panel.prepend(board);
 const canvas=board.querySelector('canvas')!,c=canvas.getContext('2d')!;
 let base:HTMLCanvasElement|undefined;
 function draw(d:Director,p:Point,order:Order,garage:string,call:string,cargo:number){
  const b=d.battle!,{goal,title,hint,danger}=order;
  const text=(s:string,v:string)=>board.querySelector(s)!.textContent=v;
  text('strong',title);
  text('header',tr('RED SPAN   /   PAUSED','红桥河谷   /   暂停')+'   ·   '+Math.round(dist(p,goal))+' m');
  text('div',hint);
  const [w,s]=d.valley!.slots.map(row=>row.filter(slot=>d.defender(slot)).length);
  text('section',tr('Rescued  ','获救  ')+d.rescued+' / 6   ·   '+tr('Aboard  ','载员  ')+cargo+
   (d.bays?'\n'+tr('West ','西侧 ')+w+tr('   South ','   南侧 ')+s+(garage?'   ·   '+garage:''):''));
  text('aside',call);
  text('footer',tr('◆ Objective   ▲ Hostile   ● You','◆ 目标    ▲ 敌人    ● 本机')+'    '+(game.querySelector('#version')?.textContent??''));
  c.drawImage(base??=survey(),0,0);
  function tag(label:string,x:number,y:number,color=paper){
   c.font='bold 19px Arial';c.textAlign='center';c.lineWidth=5;c.lineJoin='round';c.strokeStyle='#081828';
   c.strokeText(label,x,y);c.fillStyle=color;c.fillText(label,x,y);
  }
  function icon(pos:Point,fill:string,shape:'diamond'|'dot'|'enemy'|'square',size:number){
   const x=X(pos),y=Y(pos);
   c.beginPath();c.strokeStyle='#031622';c.lineWidth=3;c.fillStyle=fill;
   if(shape==='dot')c.arc(x,y,size,0,2*Math.PI);
   else if(shape==='square')c.rect(x-size,y-size,size*2,size*2);
   else{
    c.moveTo(x,y-size);c.lineTo(x+size,y+(shape==='enemy'?size:0));c.lineTo(x,y+size);
    c.lineTo(x-size,y+(shape==='enemy'?size:0));c.closePath();
   }
   c.stroke();c.fill();
  }
  tag('↑ N',555,38);tag(tr('RED SPAN','红桥'),260,272);
  tag(tr('EAST FREIGHT','东货站'),450,213);
  tag(tr('HIGHWATCH','雷达高地'),115,94);
  if(d.second)tag(tr('FALLEN WING','林谷坠机点'),326,30);
  tag(tr('KILN','窑厂'),442,362);
  tag(tr('CONVOY','车队'),X(b.leader)-24,208);
  icon(hub,d.garrison?blue:paper,'square',7);
  icon(b.leader,blue,'square',6);
  if(d.waiting.length)icon(d.pad,paper,'square',6);
  for(const e of b.live)icon(e.root.position,amber,'enemy',7);
  for(const t of b.dispatch.traffic)if(!t.released&&t.age>=0)icon(t,amber,'enemy',6);
  const color=danger?amber:blue;
  c.lineWidth=3;c.strokeStyle=color;c.setLineDash([7,5]);c.beginPath();
  c.moveTo(X(p),Y(p));c.lineTo(X(goal),Y(goal));c.stroke();c.setLineDash([]);
  icon(goal,color,'diamond',14);icon(goal,'#081725','diamond',8);
  icon(p,blue,'dot',9);icon(p,paper,'dot',5);
  tag(tr('YOU','本机'),Math.max(28,Math.min(width-28,X(p))),Y(p)+(p.z>80?-18:30),blue);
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
