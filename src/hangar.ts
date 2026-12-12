import * as T from 'three';
import './hud-clite.css';
import './hangar.css';
import {bayCamera,buildBay,BAY_PITCH} from './hangar-stage';
import {landscapeSurface} from './immersive';
import {TitleCast} from './sortie-title-cast';
import {TITLE_ANCHOR} from './sortie-timeline';
import {HubDisplays} from './hangar-displays';
declare const __SKYFRONT_VERSION__:string;
const $=(id:string)=>document.getElementById(id)!;
const app=$('hangar'),host=$('hangar-scene'),status=$('scene-status');
$('version').textContent='v'+__SKYFRONT_VERSION__;
const touch=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0;
function layout(){const s=landscapeSurface(window.innerWidth,window.innerHeight,touch);app.dataset.rotation=s.rotated?'clockwise':'none';app.style.width=s.width+'px';app.style.height=s.height+'px';app.style.setProperty('--physical-width',window.innerWidth+'px');return s;}
layout();
function show(mech:boolean){app.dataset.view=mech?'mech':'operation';$('mission').classList.toggle('active',!mech);$('unit').classList.toggle('active',mech);$('mission').setAttribute('aria-pressed',String(!mech));$('unit').setAttribute('aria-pressed',String(mech));$('frame-marker').setAttribute('aria-pressed',String(mech));$('marker-action').textContent=mech?'SELECTED':'VIEW FRAME';$('info-kicker').textContent=mech?'ASSIGNED FRAME':'CURRENT OPERATION';$('info-title').textContent=mech?'VANGUARD':'FRONTLINE SKIRMISH';$('info-copy').textContent=mech?'Airlift troops. Fight on land or in air.':'Capture outposts. Destroy enemy HQ.';$('info-detail').innerHTML=mech?'<span>DUAL FORM</span><strong>FIGHTER / MECH</strong>':'<span>1 VS 1</span><strong>5 UNIT SLOTS</strong>';}
$('mission').onclick=()=>show(false);$('unit').onclick=()=>show(true);$('frame-marker').onclick=()=>show(true);
const plate=$('hangar-plate') as HTMLImageElement;
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
const displayCanvas=$('hub-displays') as HTMLCanvasElement,displays=new HubDisplays(displayCanvas,$('hub-glass') as HTMLCanvasElement);
const operatorCanvas=$('operator-live') as HTMLCanvasElement;
const operatorCast=new TitleCast(operatorCanvas,1,import.meta.env.BASE_URL);
let operatorReady=false,uiTime=0;
void operatorCast.prepare().then(()=>{operatorReady=true;operatorCast.draw(TITLE_ANCHOR+uiTime,reduce.matches);app.dataset.operatorLive='ready';}).catch(()=>{app.dataset.operatorLive='static';});
function drawInterface(t:number){uiTime=t;if(app.dataset.room==='painted-p10')displays.draw(t,reduce.matches);if(operatorReady)operatorCast.draw(TITLE_ANCHOR+t,reduce.matches);}
async function loadPaintedRoom(){
 // Producer accepted the P10 composition. Keep the prior vector room as an explicit comparison.
 if(new URLSearchParams(location.search).get('room')==='p9')return;
 const room=$('painted-room') as HTMLImageElement;
 let timeout=0;
 try{
  room.src='./hub/bridge-foreground-p10.webp';
  await Promise.race([room.decode(),new Promise<never>((_,reject)=>{timeout=window.setTimeout(()=>reject(Error('Room art timeout')),6500);})]);
  if(room.naturalWidth!==1672||room.naturalHeight!==941)throw Error('Room art dimensions');
  room.hidden=false;app.dataset.room='painted-p10';
 }catch{app.dataset.room='vector-fallback';room.removeAttribute('src');room.hidden=true;}
 finally{window.clearTimeout(timeout);}
}
async function build(){
 const paintedRoom=loadPaintedRoom();
 const legacy=new URLSearchParams(location.search).get('bay')==='p3';
 if(legacy)plate.src='./hub/service-bay-p3.webp';
 try{await plate.decode();app.dataset.plate=legacy?'painted-p3':'painted-p5';}catch{if(!legacy){plate.src='./hub/service-bay-p3.webp';try{await plate.decode();app.dataset.plate='painted-p3';}catch{app.dataset.plate='failed';}}else app.dataset.plate='failed';}
 await paintedRoom;
 const renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'});
 renderer.setClearColor(0x000000,0);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.04;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;host.appendChild(renderer.domElement);
 const bay=buildBay();if(app.dataset.room==='painted-p10')displays.setModels(bay.mech.root);let camera=bayCamera(),raf=0,last=0,nextFrame=0,elapsed=0,frame=0,active=true;
 const samplePoint=new T.Vector3();
 app.dataset.pitch=String(BAY_PITCH);
 function draw(){drawInterface(elapsed);renderer.render(bay.scene,camera);app.dataset.frameCount=String(++frame);}
 function resize(){const s=layout();if(s.width<1||s.height<1)return;camera=bayCamera(s.width/s.height);
  samplePoint.set(0,2.65,0).project(camera);
  // Exactly the same screen-space transform is applied to the painted bay and live canvas.
  const style=getComputedStyle(app),scale=Number(style.getPropertyValue('--bay-scale')),shiftX=parseFloat(style.getPropertyValue('--bay-shift-x'))/100,shiftY=parseFloat(style.getPropertyValue('--bay-shift-y'))/100;
  const fx=.5+samplePoint.x*.5*scale+shiftX,fy=.5-samplePoint.y*.5*scale+shiftY;
  app.dataset.frameX=fx.toFixed(3);app.dataset.frameY=fy.toFixed(3);
  app.style.setProperty('--frame-x',(fx*100)+'%');app.style.setProperty('--frame-y',(fy*100)+'%');
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.25,1440/s.width,810/s.height));renderer.setSize(s.width,s.height);
  if(active&&!document.hidden)draw();}
 function pause(){if(raf)cancelAnimationFrame(raf);raf=0;last=0;nextFrame=0;}
 function loop(now:number){raf=0;if(!active||document.hidden)return;
  if(reduce.matches){drawInterface(0);return;}
  const interval=1000/(touch?24:30);
  if(!nextFrame||now>=nextFrame-1){elapsed+=last?Math.min(.16,(now-last)/1000):0;last=now;nextFrame=nextFrame?Math.max(nextFrame+interval,now+1):now+interval;const pose=bay.update(elapsed);if(frame%5===0){app.dataset.crewPose=pose;app.dataset.crewDuty=bay.scene.userData.crewDuty;}draw();}
  raf=requestAnimationFrame(loop);}
 function start(){if(active&&!document.hidden&&!reduce.matches&&!raf)raf=requestAnimationFrame(loop);}
 app.dataset.crewPose=bay.update(0);resize();app.dataset.ready='true';status.hidden=true;
 window.addEventListener('resize',resize);window.addEventListener('pagehide',pause);window.addEventListener('pageshow',()=>{resize();start();});
 document.addEventListener('visibilitychange',()=>{app.dataset.suspended=String(document.hidden);if(document.hidden)pause();else{resize();start();}});
 reduce.addEventListener('change',()=>{if(reduce.matches){pause();drawInterface(0);}else start();});
 renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();active=false;pause();app.dataset.ready='fallback';status.hidden=false;status.textContent='DISPLAY PAUSED · SORTIE AVAILABLE';});
 renderer.domElement.addEventListener('webglcontextrestored',()=>{active=true;resize();app.dataset.ready='true';status.hidden=true;start();});start();
}
void build().catch(e=>{console.error('Hangar display',e);app.dataset.ready='fallback';status.textContent='3D DISPLAY UNAVAILABLE · SORTIE AVAILABLE';});
