import * as T from 'three';
import {poseAircraft} from './vehicle';
import {createVanguardAircraft,createVanguardMech,createVanguardDisplayMech,poseVanguardMech,createVanguardBridge} from './vanguard-production';
import {createUnitModel} from './unit-art';
import {world} from './world';
import {OP_START,OP_DURATION,shotAt,shiftForm,wipePhase} from './op-timeline';
import {readTrack,writeTrack} from './op-local-audio';
import {PreviewAudio} from './op-audio-clock';
const $=<E extends HTMLElement>(id:string)=>document.getElementById(id) as E;
const stage=$('stage'),viewport=$('viewport'),backdrop=$('backdrop'),hangar=$<HTMLImageElement>('hangar-art'),skyplate=$<HTMLImageElement>('skyplate'),pilot=$('pilotcut'),pilotArt=$<HTMLImageElement>('pilot-art'),cockpit=$('cockpit'),cockpitArt=$<HTMLImageElement>('cockpit-art'),comms=$('comms'),operatorArt=$<HTMLImageElement>('operator-art'),logo=$('logo'),flash=$('flash'),light=$('light'),wipe=$('wipe'),status=$('status');
const seek=$<HTMLInputElement>('seek'),play=$<HTMLButtonElement>('play'),replay=$<HTMLButtonElement>('restart'),file=$<HTMLInputElement>('file'),clear=$<HTMLButtonElement>('clear');
const audio=new PreviewAudio();
const assets=[[hangar,'hangar.jpg'],[skyplate,'sky-horizon.jpg'],[pilotArt,'pilot-overlay.webp'],[operatorArt,'operator-overlay.webp'],[cockpitArt,'cockpit-frame.webp']] as const;
for(const [img,url] of assets)img.src=import.meta.env.BASE_URL+'op/'+url;
let renderer:T.WebGLRenderer;
try{renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'high-performance'});}catch(e){$('fallback').hidden=false;status.textContent='WebGL unavailable; opening preview cannot render.';throw e;}
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.13;renderer.setClearColor(0x000000,0);viewport.append(renderer.domElement);
const air=new T.Scene(),ground=new T.Scene(),camera=new T.PerspectiveCamera(40,16/9,.1,280);
function illuminate(scene:T.Scene,color:number){scene.background=new T.Color(color);scene.fog=new T.FogExp2(color,.008);scene.add(new T.HemisphereLight(0xcfeaff,0x4c5463,1.7));const sun=new T.DirectionalLight(0xffd6a0,3.4);sun.position.set(-30,32,-20);scene.add(sun);const rim=new T.DirectionalLight(0x8dc9ff,1.5);rim.position.set(20,12,30);scene.add(rim);}
illuminate(air,0x83a3c4);illuminate(ground,0x8899a9);
// Air uses the 2D distant backdrop and depth-sorted procedural clouds.
air.background=null;
const plane=createVanguardAircraft(),mech=createVanguardMech(),hero=new T.Group();air.add(hero);hero.add(plane,mech.root);const bridge=createVanguardBridge(plane,mech,hero);
const escorts=[createVanguardAircraft(),createVanguardAircraft()];escorts.forEach(o=>air.add(o));
const groundPlane=createVanguardAircraft(),groundMech=createVanguardDisplayMech();ground.add(groundPlane,groundMech.root);world(ground);
const units=[createUnitModel('heavyTank'),createUnitModel('tank'),createUnitModel('rocket'),createUnitModel('infantry'),createUnitModel('tank',true),createUnitModel('heavyTank',true)];
units.forEach(o=>ground.add(o));
const canvas=document.createElement('canvas');canvas.width=256;canvas.height=128;const ctx=canvas.getContext('2d')!;
for(let i=0;i<12;i++){const x=30+(i*71%196),y=36+(i*37%55),r=22+i%4*9;const g=ctx.createRadialGradient(x,y,3,x,y,r);g.addColorStop(0,'rgba(255,255,255,.77)');g.addColorStop(.5,'rgba(245,250,255,.46)');g.addColorStop(1,'rgba(236,245,255,0)');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r);}
const cloudTexture=new T.CanvasTexture(canvas);cloudTexture.colorSpace=T.SRGBColorSpace;
const cloudMaterial=new T.SpriteMaterial({map:cloudTexture,transparent:true,depthWrite:false,opacity:.86});
const clouds:T.Sprite[]=[];for(let i=0;i<64;i++){const c=new T.Sprite(cloudMaterial);const scale=15+(i*13%25);c.scale.set(scale*2,scale*.58,1);air.add(c);clouds.push(c);}
const trailMat=new T.MeshBasicMaterial({color:0xbbeeff,transparent:true,opacity:.30,depthWrite:false});
const shadowCanvas=document.createElement('canvas');shadowCanvas.width=shadowCanvas.height=128;const sh=shadowCanvas.getContext('2d')!;const sg=sh.createRadialGradient(64,64,8,64,64,62);sg.addColorStop(0,'rgba(0,0,0,.44)');sg.addColorStop(1,'rgba(0,0,0,0)');sh.fillStyle=sg;sh.fillRect(0,0,128,128);const shadowTex=new T.CanvasTexture(shadowCanvas);const hangarShadow=new T.Mesh(new T.PlaneGeometry(7,9),new T.MeshBasicMaterial({map:shadowTex,transparent:true,depthWrite:false,opacity:.8}));hangarShadow.rotation.x=-Math.PI/2;hangarShadow.position.y=-.65;air.add(hangarShadow);
const trails=[-1,1].map(()=>{const m=new T.Mesh(new T.CylinderGeometry(.025,.20,15,6),trailMat);m.rotation.x=Math.PI/2;air.add(m);return m;});
const burstMaterial=new T.MeshBasicMaterial({color:0xffd391,transparent:true,opacity:.8,depthWrite:false});
const bursts=Array.from({length:8},()=>{const m=new T.Mesh(new T.SphereGeometry(1,8,6),burstMaterial);ground.add(m);return m;});
const smokeMat=new T.SpriteMaterial({map:cloudTexture,color:0x665d54,transparent:true,opacity:.6,depthWrite:false});
const smoke=Array.from({length:12},()=>{const m=new T.Sprite(smokeMat);ground.add(m);return m;});
const tracerMaterial=new T.MeshBasicMaterial({color:0xffdd92});const tracers=Array.from({length:16},()=>{const m=new T.Mesh(new T.BoxGeometry(.045,.045,1.6),tracerMaterial);ground.add(m);return m;});
let local=0,playing=false,anchor=0,hasAudio=false,generation=0,sourceEpoch=0,ready=false,starting=false,loading=false;
let cachedMessage='SILENT PREVIEW · Import full Take 1 or the 20s local cut for music.';
function resize(){const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();if(ready&&!playing)view(local);}
new ResizeObserver(resize).observe(stage);resize();
const smooth=(x:number)=>T.MathUtils.smoothstep(x,0,1);
const clamp=(x:number)=>T.MathUtils.clamp(x,0,1);
function view(t:number){const {shot,elapsed,progress:p}=shotAt(OP_START+t);const id=shot.id,e=smooth(p);
 stage.dataset.shot=id;$('shotname').textContent=shot.name;
 const groundShot=id==='armor'||id==='strike'||id==='frontline',isHangar=id==='hangar',isPilot=id==='pilot',isComms=id==='operator'||(id==='strike'&&p<.56);
 const show=(element:HTMLElement,on:boolean)=>{element.style.display=on?'block':'none';};
 show(backdrop,!groundShot);show(hangar,isHangar);show(skyplate,!groundShot&&!isHangar);show(pilot,isPilot);show(cockpit,isPilot);show(comms,isComms);
 hangar.style.transform='scale('+(1.025+.045*e)+') translateX('+(-1.1*e)+'%)';
 skyplate.style.transform='translateX('+(-2+4*Math.sin(t*.24))+'%) scale(1.05)';
 pilotArt.style.transform='translateX('+(2.4*(1-e))+'%) scale('+(1+.055*e)+')';
 operatorArt.style.transform='scale('+(1.01+.035*e)+')';
 comms.style.opacity=String(isComms?smooth(elapsed/.13)*(id==='strike'?1-smooth((p-.38)/.18):1):0);
 comms.style.transform='translateX('+((1-smooth(elapsed/.16))*9)+'%)';
 for(const [i,b] of Array.from(comms.querySelectorAll('b')).entries())b.style.transform='scaleY('+(.45+.55*Math.abs(Math.sin(t*12+i*1.7)))+')';
 logo.style.display=id==='title'?'flex':'none';logo.style.opacity=String(smooth((p-.28)/.45));
 light.style.opacity=isPilot||isComms?String(.30*Math.sin(Math.PI*p)):'0';light.style.transform='translateX('+(-95+190*p)+'%)';
 const shiftAccent=id==='shift'?.52*Math.max(0,1-Math.abs(elapsed-.75)/.15):0;
 flash.style.opacity=String(Math.max(shiftAccent,(id==='wing'||id==='mech'||id==='strike')?.25*Math.max(0,1-elapsed/.13):0));
 const wp=wipePhase(OP_START+t);wipe.style.opacity=wp===null?'0':'1';wipe.style.transform='translateX('+(wp===null?-135:-135+270*wp)+'%) skewX(-15deg)';
 camera.filmOffset=0;
 if(id==='armor'||id==='strike'||id==='frontline'){
  camera.fov=id==='armor'?41:id==='strike'?55:42;
  const advance=clamp((OP_START+t-38.13392)/5.08987);
  groundPlane.visible=id!=='armor';groundPlane.position.set(-23+46*advance,7+2*Math.sin(advance*Math.PI),-6+10*advance);groundPlane.rotation.set(-.09,Math.PI/2,-.24);poseAircraft(groundPlane,0,26,t*1000,true);
  groundMech.root.visible=id==='frontline';groundMech.root.position.set(-7+6*p,0,5);groundMech.root.rotation.y=Math.PI/2;poseVanguardMech(groundMech,elapsed*6,4.2,1,.12);
  units.forEach((u,i)=>{const enemy=i>=4;u.position.set((enemy?15:-20)+(enemy?-11:15)*advance,0,((i%4)-1.5)*3.0);u.rotation.y=enemy?-Math.PI/2:Math.PI/2;});
  bursts.forEach((b,i)=>{const q=(advance*5+i*.163)%1;b.position.set(-4+i*2,1.2+q*1.5,(i%3-1)*3);b.scale.setScalar(.12+q*1.4);b.visible=q<.23;});
  smoke.forEach((m,i)=>{const q=(advance*1.5+i*.18)%1;m.position.set(-3+i%5*3+q*1.5,1.1+q*4,(i%3-1)*4);m.scale.set(2+q*6,1.5+q*3,1);});
  tracers.forEach((m,i)=>{const q=(advance*11+i*.129)%1;m.position.set(-13+q*25,1.1+i%3*.5,(i%4-1.5)*2.6);m.rotation.y=Math.PI/2;});
  if(id==='armor'){camera.position.set(-19+7*p,2.7+1.2*p,-10+1.8*p);camera.lookAt(-8+9*p,1.4,0);}
  else if(id==='strike'){camera.position.set(groundPlane.position.x-9,groundPlane.position.y+4,groundPlane.position.z-7);camera.lookAt(groundPlane.position.x+8,2.4,1);}
  else{camera.position.set(-14+6*p,3.1+p,10-1.2*p);camera.lookAt(-3+5*p,2.4,2);}
  camera.updateProjectionMatrix();renderer.render(ground,camera);
 }else{
  const shift=id==='shift',heroShot=id==='mech',final=id==='title',formation=id==='formation'||id==='pilot'||id==='operator',wing=id==='wing';
  const form=shift?shiftForm(elapsed):heroShot?1:0;
  const ap=clamp((OP_START+t-27.95679)/(33.04402-27.95679));
  hero.position.set(0,isHangar?.18:shift?4-1.6*form:heroShot?2.4:4,0);hero.rotation.set(0,isHangar?.65:formation?.12+.12*ap:wing?.25:shift?.35+.22*e:heroShot?.50:.15,formation?-.14-.13*Math.sin(ap*Math.PI):wing?-.26:shift?-.24*(1-form):0);
  hangarShadow.visible=isHangar;hangarShadow.rotation.z=-hero.rotation.y;
  poseAircraft(plane,form,isHangar?0:formation||wing?28:20,t*1000,!isHangar);poseVanguardMech(mech,elapsed*5,0,form,heroShot?.18:null);bridge.update(form);
  escorts.forEach((o,i)=>{o.visible=!isHangar&&(formation||final);o.position.set((i===0?-1:1)*(6.3+(formation?ap:e)*1.4),2.9+i*.8,-6-i*1.8);o.rotation.copy(hero.rotation);poseAircraft(o,0,24,t*1000);});
  clouds.forEach((c,i)=>{const x=(i*29%117)-58,z=((i*43-t*28)%160+160)%160-80;c.position.set(x,-4.7+(i%5)*.68,z);c.visible=!isHangar;});
  trails.forEach((m,i)=>{m.visible=!isHangar&&(formation||final);m.position.set(i===0?-1.1:1.1,3.9,-10.1);});
  if(isHangar){camera.fov=41;camera.filmOffset=2.3;camera.position.set(-13+1.8*e,3.8-.4*e,-15+1.4*e);camera.lookAt(0,.05,.5);}
  else if(formation){camera.fov=47;camera.filmOffset=id==='operator'?2.3:id==='pilot'?-3.3:0;camera.position.set(-11+5*ap,8.0-1.8*ap,-17+5*ap);camera.lookAt(0,4,2);}
  else if(wing){camera.fov=38;camera.position.set(8-3.7*e,4.9+.5*e,-5.8-2*e);camera.lookAt(.9,4,0.6);}
  else if(shift){camera.fov=44;camera.position.set(-8.7+1.8*e,5.2-2.0*e,-6.5-2*e);camera.lookAt(0,hero.position.y+1.2*form,.4);}
  else if(heroShot){camera.fov=40;camera.position.set(-9+2.1*e,2.5+.9*e,-8-1.5*e);camera.lookAt(0,4.6,0);}
  else{camera.fov=50;camera.position.set(-9-6*e,8+3*e,-16-13*e);camera.lookAt(0,4,6);}
  camera.updateProjectionMatrix();renderer.render(air,camera);
 }
 seek.value=String(t);stage.dataset.audioTime=t.toFixed(3);$('clock').textContent=t.toFixed(2)+' / '+OP_DURATION.toFixed(2);
}
function controls(){play.disabled=!ready||loading;replay.disabled=!ready||loading;}
function stop(){if(playing&&hasAudio)local=audio.time;generation++;starting=false;playing=false;audio.stop();play.textContent='▶ PLAY';}
function setTime(t:number){local=T.MathUtils.clamp(t,0,OP_DURATION);if(hasAudio&&playing)audio.playAt(local);anchor=performance.now()-local*1000;if(ready)view(local);}
async function start(){if(!ready||loading||starting)return;if(local>=OP_DURATION-.015)setTime(0);const ticket=++generation;starting=true;if(hasAudio){try{await audio.resume();if(ticket!==generation)return;audio.playAt(local);}catch{if(ticket===generation){stop();status.textContent='Audio playback blocked. Tap PLAY again, or remove local audio.';}return;}}if(ticket!==generation)return;starting=false;anchor=performance.now()-local*1000;playing=true;play.textContent='Ⅱ PAUSE';}
play.onclick=()=>{if(playing||starting)stop();else void start();};replay.onclick=()=>{stop();setTime(0);void start();};seek.oninput=()=>setTime(Number(seek.value));
$('full').onclick=()=>{if(document.fullscreenElement){void document.exitFullscreen();}else if(stage.requestFullscreen){void stage.requestFullscreen().catch(()=>{status.textContent='Fullscreen unavailable; rotate to landscape for a larger preview.';});}else status.textContent='Fullscreen unavailable; rotate to landscape for a larger preview.';};
function resetSource(){stop();hasAudio=false;loading=false;sourceEpoch++;audio.use(null);clear.hidden=true;file.value='';stage.dataset.audio='silent';controls();}
async function loadTrack(blob:Blob,save:boolean){resetSource();const epoch=sourceEpoch;loading=true;stage.dataset.audio='decoding';clear.hidden=false;controls();status.textContent='Decoding local music…';try{const decoded=await audio.decode(blob);if(epoch!==sourceEpoch)return;audio.use(decoded);hasAudio=true;loading=false;stage.dataset.audio='loaded';clear.hidden=false;controls();setTime(0);cachedMessage='TAKE 1 READY · Decoded locally. Tap PLAY.';status.textContent=cachedMessage;if(save){try{await writeTrack(blob);if(epoch===sourceEpoch){cachedMessage='TAKE 1 READY · Saved on this device. Tap PLAY.';status.textContent=cachedMessage;}}catch{if(epoch===sourceEpoch)status.textContent='TAKE 1 READY · Local cache unavailable; reload file next visit.';}}}catch(e){if(epoch!==sourceEpoch)return;resetSource();status.textContent=(e instanceof Error&&e.message.startsWith('Expected')?e.message:'Audio could not be decoded.')+' Silent preview available.';}}
file.onchange=()=>{const f=file.files?.[0];if(f)void loadTrack(f,true);};
clear.onclick=()=>{resetSource();status.textContent='SILENT PREVIEW · Local audio removed.';void writeTrack(null).catch(()=>{status.textContent='Audio removed for this session; browser storage could not be cleared.';});};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&(playing||starting))stop();});window.addEventListener('pagehide',stop);
seek.max=String(OP_DURATION);
async function init(){try{await Promise.all(assets.map(([img])=>img.decode()));}catch{status.textContent='One or more opening images could not load. Refresh the page.';return;}ready=true;controls();view(0);status.textContent=cachedMessage;const epoch=sourceEpoch;try{const saved=await readTrack();if(saved&&sourceEpoch===epoch&&!playing&&!starting)void loadTrack(saved,false);}catch{/* local picker remains usable */}}
void init();renderer.setAnimationLoop(()=>{if(!playing)return;if(hasAudio&&!audio.running){stop();status.textContent='Audio interrupted. Tap PLAY to resume.';return;}const t=hasAudio?audio.time:(performance.now()-anchor)/1000;local=T.MathUtils.clamp(t,0,OP_DURATION);view(local);if(local>=OP_DURATION-.008){stop();setTime(OP_DURATION);}});
