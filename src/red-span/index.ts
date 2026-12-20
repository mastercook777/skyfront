import * as T from 'three';
import {createVanguardAircraft} from '../vanguard-astra';
import {poseAircraft} from '../vehicle';
import {battleAudio} from '../audio';
import {sites,ground,clamp,reach,routes,step} from './land';
import {Kit} from './kit';
import {landscape} from './landscape';
import {woods} from './woods';
import {buildRoads,crossings} from './crossings';
import {freight,industry,highwatch} from './stations';
import {incident} from './incident';
import {advance,departure,wrap} from './flight';
import './view.css';

const sortie=new URLSearchParams(location.search).get('mission')==='lifeline';
let mission:ReturnType<typeof import('./sortie').startSortie>|undefined;
const el=(id:string)=>document.getElementById(id)!;
const frame=el('frame'),chart=el('chart'),hud=el('overlay'),dpr=Math.min(1.65,window.devicePixelRatio||1);
const portrait=()=>matchMedia('(orientation:portrait)').matches;
let ship=departure(0),view=0,sound=true,timer=0,time=0,looking=false,lookX=0,lookY=0;
let sx=0,sz=0,joy=-1,drag=-1,dragX=0,dragY=0;
const keys=new Set<string>(),buttons=new Map<number,string>();
const stick=el('stick'),lever=stick.firstElementChild as HTMLElement;
const touch=()=>frame.classList.add('touch');
if(matchMedia('(pointer:coarse)').matches||portrait())touch();
const point=(e:PointerEvent)=>portrait()?[e.clientY,innerWidth-e.clientX]:[e.clientX,e.clientY];
function moveStick(e:PointerEvent){
 const r=stick.getBoundingClientRect(),x=2*(e.clientX-r.left)/r.width-1,y=2*(e.clientY-r.top)/r.height-1;
 let [a,b]=portrait()?[y,-x]:[x,y];
 const m=Math.max(.71,Math.hypot(a,b));a/=m;b/=m;
 sx=Math.abs(a)<.12?0:a;sz=-b;
 lever.style.transform='translate('+a*69+'%,'+b*69+'%)'
}
function release(){
 keys.clear();buttons.clear();drag=joy=-1;looking=false;sx=sz=0;lever.style.transform='';
 for(const b of ['up','down','boost'])el(b).classList.remove('on');
}
function hint(label:string){timer=time+2.4;el('hint').textContent=label;el('hint').style.opacity='1'}
const quiet=()=>battleAudio.flight(0,false);
function panel(on:boolean){chart.hidden=!on;hud.hidden=on;release();quiet();if(on){drawMap();mission?.chart()}}
let approach=0;
function locate(index:number){
 if(sortie)return;
 approach=index;
 ship=departure(index);lookX=lookY=0;view=0;panel(false);hint(sites[index].name);
}
function cameraMode(){view=(view+1)%3;lookX=lookY=0;hint(['Chase','Wide angle','Tactical'][view])}
function audio(){sound=!sound;battleAudio.setEnabled(sound);el('sound').setAttribute('aria-pressed',String(sound))}
el('sound').onclick=audio;el('map').onclick=()=>panel(true);el('back').onclick=()=>panel(false);el('cam').onclick=cameraMode;
sites.forEach((s,i)=>{
 const b=document.createElement('button');b.innerHTML='<b>'+s.code+'</b>'+s.name;b.onclick=()=>locate(i);
 el('sites').append(b)
});
const atlas=el('atlas') as HTMLCanvasElement;
function drawMap(){
 const ctx=atlas.getContext('2d')!,w=840,h=w/2,scale=.48;
 ctx.fillStyle='#112e42';ctx.fillRect(0,0,w,w);
 for(let j=0;j<w;j+=3)for(let i=0;i<w;i+=3){
  const x=(i-h)/scale,z=(j-h)/scale,y=ground(x,z);
  if(Math.hypot(x,z)>reach+40)continue;
  const shade=(ground(x+7,z+4)-y)*.64+y*.088+12;
  ctx.fillStyle=y<=0?'#35869c':'hsl('+(154-y*.09)+',22%,'+(shade+Math.floor(y/28)%2*2)+'%)';ctx.fillRect(i,j,3,3)
 }
 ctx.lineWidth=1;ctx.strokeStyle='#bce8f42b';ctx.beginPath();
 for(let i=0;i<w;i+=70){ctx.moveTo(i,0);ctx.lineTo(i,w);ctx.moveTo(0,i);ctx.lineTo(w,i)}ctx.stroke();
 ctx.lineWidth=3;ctx.strokeStyle='#ced8b385';
 for(const line of routes){ctx.beginPath();for(const [x,z] of line)ctx.lineTo(h+x*scale,h+z*scale);ctx.stroke()}
 ctx.fillStyle='#ef6843';ctx.fillRect(311,417,218,6);
 ctx.textAlign='center';ctx.font='bold 24px monospace';ctx.fillStyle='white';ctx.fillText('N',h,32);
 for(const s of sites){
  const x=h+s.x*scale,y=h+s.z*scale;
  ctx.beginPath();ctx.arc(x,y,24,0,Math.PI*2);ctx.fillStyle='#102234';ctx.fill();ctx.strokeStyle='#ffe097';ctx.lineWidth=2;ctx.stroke();
  ctx.fillStyle='#ffe097';ctx.fillText(s.code,x,y+8)
 }
 mission?.paint(ctx,h,scale);
 ctx.save();ctx.translate(h+ship.x*scale,h+ship.z*scale);ctx.rotate(ship.yaw);ctx.beginPath();ctx.moveTo(0,-20);ctx.lineTo(12,16);ctx.lineTo(0,10);ctx.lineTo(-12,16);ctx.closePath();ctx.strokeStyle='#0a3349';ctx.lineWidth=4;ctx.stroke();ctx.fillStyle='#94ffff';ctx.fill();ctx.restore()
}
atlas.onclick=e=>{
 const r=atlas.getBoundingClientRect(),x=840*(e.clientX-r.left)/r.width,y=840*(e.clientY-r.top)/r.height;
 const [u,v]=portrait()?[y,840-x]:[x,y];
 const i=sites.findIndex(s=>Math.hypot(420+s.x*.48-u,420+s.z*.48-v)<43);
 if(i>=0)locate(i)
};
let unlocked=false;
function unlock(){if(sound&&!unlocked){unlocked=true;void battleAudio.unlock().then(on=>{unlocked=on}).catch(()=>{unlocked=false})}}
window.addEventListener('keydown',e=>{
 if(e.repeat||mission?.op.ended)return;
 if(e.code==='KeyM'||e.code==='Escape'){panel(chart.hidden);return}
 if(!chart.hidden){if(/^[1-7]$/.test(e.key))locate(+e.key-1);return}
 if(sortie&&(e.code==='Space'||e.code==='KeyF')){e.preventDefault();unlock();mission?.op.action();return}
 if(sortie&&e.code==='KeyG'){unlock();mission?.op.navigate();return}
 if(e.code==='KeyC')cameraMode();if(e.code==='KeyR')locate(0);if(e.code==='KeyH')hud.hidden=!hud.hidden;
 if(e.code==='KeyV')audio();keys.add(e.code);unlock();
});
window.addEventListener('keyup',e=>keys.delete(e.code));
window.addEventListener('pointerdown',e=>{
 if(e.pointerType==='touch')touch();
 unlock();if(!chart.hidden)return;
 const target=(e.target as HTMLElement).closest('button') as HTMLElement|null;
 if(target&&['up','down','boost'].includes(target.id)){
  buttons.set(e.pointerId,target.id);target.setPointerCapture(e.pointerId);target.classList.add('on')
 }else if(stick.contains(e.target as Node)&&joy===-1){
  joy=e.pointerId;stick.setPointerCapture(joy);moveStick(e)
 }else if(e.target===el('screen').firstElementChild&&drag===-1){
  drag=e.pointerId;[dragX,dragY]=point(e);looking=true;el('screen').setPointerCapture(drag)
 }
});
window.addEventListener('pointermove',e=>{
 if(e.pointerId===joy)moveStick(e);
 if(e.pointerId===drag){
  const [x,y]=point(e);
  lookX-=(x-dragX)*5/frame.clientWidth;lookY=clamp(lookY+(y-dragY)*1.45/frame.clientHeight,-.28,.82);
  dragX=x;dragY=y
 }
});
function up(e:PointerEvent){
 if(e.pointerId===joy){sx=sz=0;joy=-1;lever.style.transform=''}
 if(e.pointerId===drag){drag=-1;looking=false;lookX=wrap(lookX)}
 const b=buttons.get(e.pointerId);if(b){buttons.delete(e.pointerId);el(b).classList.remove('on')}
}
for(const ev of ['pointerup','pointercancel','lostpointercapture'] as const)window.addEventListener(ev,up);
window.addEventListener('blur',()=>{release();quiet()});document.addEventListener('visibilitychange',()=>{release();quiet()});
const tape=Array.from({length:72},(_,i)=>{
 const t=document.createElement('span');el('tape').append(t);
 if(i%3===0)t.textContent=i%9===0?['N','NE','E','SE','S','SW','W','NW'][i/9]:String(i*5);return t
});
function instrument(heading:number){
 const deg=(heading*180/Math.PI+360)%360;
 for(let i=0;i<72;i++){
  const d=(i*5-deg+540)%360-180,t=tape[i];if(Math.abs(d)>39){if(!t.hidden)t.hidden=true;continue}
  t.hidden=false;t.style.left=50+d*1.29+'%'
 }
 el('degrees').textContent=String(Math.round(deg)%360).padStart(3,'0')+'°';
 el('height').textContent=String(Math.round(ship.y)).padStart(3,'0');el('speed').textContent=String(Math.round(ship.speed*3.6)).padStart(3,'0');
 if(sortie){if(time>timer)el('hint').style.opacity='0';return}
 let name='Red Span',dist=290;
 for(const s of sites){const d=Math.hypot(s.x-ship.x,s.z-ship.z);if(d<dist){name=s.name;dist=d}}
 const start=sites[approach].from;
  if(Math.hypot(ship.x-start[0],ship.z-start[2])<68)name=sites[approach].name;
  el('name').textContent=name.toUpperCase();
 if(ship.edge)hint('Valley perimeter  /  banking in');else if(time>timer)el('hint').style.opacity='0'
}
async function run(){
 const mod=sortie?await import('./sortie'):null;
 const renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
 el('screen').append(renderer.domElement);
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,1,.55,6200);
 function resize(){
  const w=frame.clientWidth,h=frame.clientHeight;
  camera.aspect=w/h;camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(dpr,2048/w));renderer.setSize(w,h)
 }
 new ResizeObserver(resize).observe(frame);resize();
 const kit=new Kit(scene);buildRoads(kit);
 const sky=landscape(scene);woods(scene);
 const convoy=new T.Group(),trucks=new Kit(convoy);
 crossings(kit);freight(kit,sortie?trucks:kit);industry(kit);
 if(sortie){trucks.bake(false);scene.add(convoy)}
 const towers=highwatch(kit,scene),smoke=incident(scene,kit);kit.bake();
 const plane=createVanguardAircraft(false,true);
 plane.scale.setScalar(1.85);plane.traverse(o=>{o.castShadow=false});scene.add(plane);
 if(mod)mission=mod.startSortie(scene,plane,ship,convoy);
 let fireHeld=false,guideHeld=false;
 let last=performance.now(),prev=0,hidden=false;
 const held=(key:string)=>keys.has(key)||Array.from(buttons.values()).includes(key);
 function loop(now:number){
  requestAnimationFrame(loop);
  const dt=clamp((now-last)/1000,0,.09);last=now;
  if(document.hidden||!chart.hidden)return;
  time+=dt;
  const pad=Array.from(navigator.getGamepads?.()??[]).find(p=>p?.connected);
  const press=(i:number)=>!!pad?.buttons[i]?.pressed;
  const axis=(i:number)=>Math.abs(pad?.axes[i]??0)>.15?pad!.axes[i]:0;
  const dir=+held('KeyD')-+held('KeyA')+ +held('ArrowRight')-+held('ArrowLeft')+axis(0)+sx;
  const f=+held('KeyW')+ +held('ArrowUp')-+held('KeyS')-+held('ArrowDown')+sz-axis(1);
  const lift=+(held('KeyE')||held('up')||press(5))-+(held('KeyQ')||held('down')||press(4));
  const boost=held('boost')||held('ShiftLeft')||held('ShiftRight')||press(7);
  if(mission){
   if(press(0)&&!fireHeld)mission.op.action();if(press(3)&&!guideHeld)mission.op.navigate();
   fireHeld=press(0);guideHeld=press(3);
  }
  const c={turn:clamp(dir,-1,1),forward:boost&&f>=0?1:f,lift,boost};
  for(let remaining=dt;remaining>0;remaining-=1/90){
   const d=Math.min(1/90,remaining);
   if(mission)mission.op.steer(c,d);else advance(ship,c,d)
  }
  if(!looking){lookX*=Math.exp(-dt*4);lookY*=Math.exp(-dt*4)}
  const p=ship;
  plane.position.set(p.x,p.y+.19*Math.sin(time*1.7),p.z);
  plane.rotation.set(-p.pitch,Math.PI-p.yaw,p.bank,'YXZ');poseAircraft(plane,0,p.speed*.36,now,boost);
  if(mission)mission.tick(dt);
  if(sound&&unlocked&&!mission?.op.ended)battleAudio.flight(p.speed*.34,true);
  const yaw=p.yaw+lookX+axis(2)*1.6;
  let tilt=clamp([.246,.43,1.055][view]+lookY+axis(3)*.42-p.pitch*.46,-.1,1.35);
  // Keep the chase camera below the deck until the tail has cleared it.
  const close=(1-step(49,62,p.y))*(1-step(110,150,Math.abs(p.x)))*(1-step(58,152,Math.abs(p.z)));
  const range=(32+[0,22,112][view]*(1-close))*(1+.11*p.speed/88);
  const offset=view===0?.225:.137+close*.088;
  tilt+=close*(Math.min(tilt,.246,Math.asin(clamp((52-p.y)/range))-offset)-tilt);
  const v=tilt+offset;
  const xx=p.x-Math.sin(yaw)*range*Math.cos(v),zz=p.z+Math.cos(yaw)*range*Math.cos(v);
  const yy=p.y+range*Math.sin(v);
  let rise=0;
  for(let i=1;i<=9;i++){
   const q=i/9;
   rise=Math.max(rise,(ground(p.x+(xx-p.x)*q,p.z+(zz-p.z)*q)+5-p.y)/q-(yy-p.y))
  }
  camera.position.set(xx,yy+rise,zz);camera.rotation.set(-tilt-Math.atan2(rise,range)*.8,-yaw,-p.bank*.065,'YXZ');
  if(mission)mission.render(camera,dt,frame.clientHeight,view===0&&!looking);
  sky(camera,time);smoke(time);towers(time);renderer.render(scene,camera);
  if(time-prev>.067||!hidden){instrument(yaw);prev=time}
  if(!hidden){el('loading').hidden=true;frame.dataset.ready='true';hidden=true}
 }
 renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();el('loading').hidden=false;quiet()});
 renderer.domElement.addEventListener('webglcontextrestored',()=>{renderer.shadowMap.needsUpdate=true;hidden=false});
 requestAnimationFrame(loop)
}
run().catch(error=>{el('loading').innerHTML='<strong>RED SPAN</strong><span>Graphics unavailable</span><button onclick="location.reload()">Retry</button>';console.error(error)})
