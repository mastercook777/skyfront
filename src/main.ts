import * as T from 'three';
import {aircraft,tank,world} from './world';
import {defaults,start,step,type Config,type Vec} from './sim';
import './style.css';
const app=document.querySelector<HTMLDivElement>('#app')!;
app.innerHTML=`<main id="game"><div id="viewport"></div>
<header class="top"><div class="brand"><span class="mark">S</span><div><strong>SKYFRONT</strong><small>FIELD PROTOTYPE / 001</small></div></div><div class="status"><span class="dot"></span> BATTLE LAB <span class="muted">•</span> <span id="version">v0.0.1</span></div><button id="lab" aria-expanded="false">⚙ <span>LAB</span></button></header>
<div class="objective"><small>TRAINING SECTOR 01</small><strong>Flight systems online</strong><span>Explore the field • Tune your aircraft</span></div>
<div class="telemetry"><small>FLIGHT MODE</small><div><strong id="speed">0</strong><span> M/S</span></div><div class="meter"><i id="speedbar"></i></div><span>ALT <b id="alt">5.0</b> M · <b id="fps">--</b> FPS</span></div>
<div id="stick" aria-label="Movement joystick"><div id="knob"></div></div>
<div class="actions"><button id="overview" aria-pressed="false">⌖<small>MAP</small></button><button id="reset">↻<small>RESET</small></button></div>
<div class="hint">WASD / ARROWS · MOVE &nbsp; | &nbsp; M · MAP &nbsp; | &nbsp; R · RESET</div>
<aside id="panel" hidden><div class="panelHead"><div><small>DEVELOPMENT TOOLS</small><h2>Battle Lab</h2></div><button id="close" aria-label="Close settings">×</button></div><p>Live flight parameters</p><div id="settings"></div><div class="panelButtons"><button id="spawn">+ Spawn target</button><button id="clear">Clear targets</button><button id="restore">Restore defaults</button><button id="export">Export config</button></div><label class="toggle"><input type="checkbox" id="grid"> Show field grid</label><p id="notice" role="status"></p><small>Prototype: movement only. Combat, transformation and airlift are not implemented yet.</small></aside>
<div id="error" hidden role="alert"></div></main>`;
const el=<E extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id)! as E;
let renderer:T.WebGLRenderer;
try{renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});}
catch(e){el('error').hidden=false;el('error').textContent='WebGL could not start. Try another browser or enable hardware acceleration.';throw e;}
renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.5));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.35;
el('viewport').appendChild(renderer.domElement);renderer.domElement.setAttribute('aria-label','3D battlefield');
const scene=new T.Scene();scene.background=new T.Color(0x253d40);scene.fog=new T.Fog(0x253d40,115,230);
scene.add(new T.HemisphereLight(0xd6efff,0x7a7252,2.1));
const sun=new T.DirectionalLight(0xffe3bf,2.6);sun.position.set(-36,65,-28);sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);Object.assign(sun.shadow.camera,{left:-65,right:65,top:60,bottom:-60,near:1,far:150});sun.shadow.bias=-.0004;sun.shadow.normalBias=.045;scene.add(sun);
world(scene);
const plane=aircraft();scene.add(plane);
const marker=new T.Mesh(new T.RingGeometry(2.55,2.67,48),new T.MeshBasicMaterial({color:0x9fe9ff,transparent:true,opacity:.8,side:T.DoubleSide,depthWrite:false}));marker.rotation.x=-Math.PI/2;scene.add(marker);
const grid=new T.GridHelper(100,25,0xd0e5cc,0x9bb9a2);grid.position.y=.13;grid.visible=false;scene.add(grid);
const camera=new T.OrthographicCamera(-20,20,15,-15,.1,240);
const config:Config={...defaults};let pilot=start(),map=false,acc=0;let camX=pilot.x,camZ=pilot.z;
const keys=new Set<string>(),joystick:Vec={x:0,z:0};const targets:T.Group[]=[];
function resize(){const w=el('viewport').clientWidth,h=el('viewport').clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);updateCameraFrustum(w/h);}
function updateCameraFrustum(aspect=el('viewport').clientWidth/Math.max(1,el('viewport').clientHeight)){const half=map?51:20/config.zoom;camera.left=-half*aspect;camera.right=half*aspect;camera.top=half;camera.bottom=-half;camera.updateProjectionMatrix();}
window.addEventListener('resize',resize);resize();
const clearInput=()=>{keys.clear();joystick.x=joystick.z=0;el('knob').style.transform='translate(0px,0px)';};
function reset(){pilot=start();camX=pilot.x;camZ=pilot.z;clearInput();acc=0;}
function toggleMap(){map=!map;el('overview').setAttribute('aria-pressed',String(map));updateCameraFrustum();}
window.addEventListener('keydown',e=>{if(e.target instanceof HTMLInputElement||e.target instanceof HTMLButtonElement)return;const k=e.key.toLowerCase();if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright','m','r'].includes(k)){e.preventDefault();keys.add(k);if(!e.repeat&&k==='m')toggleMap();if(!e.repeat&&k==='r')reset();}});
window.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
window.addEventListener('blur',clearInput);document.addEventListener('visibilitychange',()=>{if(document.hidden)clearInput();});
let pointer:number|null=null;const stick=el('stick');
function moveStick(e:PointerEvent){const r=stick.getBoundingClientRect();let x=(e.clientX-r.left-r.width/2)/(r.width*.34),z=(e.clientY-r.top-r.height/2)/(r.height*.34);const mag=Math.max(1,Math.hypot(x,z));joystick.x=x/mag;joystick.z=z/mag;el('knob').style.transform='translate('+joystick.x*r.width*.28+'px,'+joystick.z*r.height*.28+'px)';}
stick.addEventListener('pointerdown',e=>{if(pointer!==null)return;pointer=e.pointerId;stick.setPointerCapture(pointer);moveStick(e);});
stick.addEventListener('pointermove',e=>{if(e.pointerId===pointer)moveStick(e);});
function endStick(e:PointerEvent){if(e.pointerId!==pointer)return;pointer=null;joystick.x=joystick.z=0;el('knob').style.transform='translate(0px,0px)';}
stick.addEventListener('pointerup',endStick);stick.addEventListener('pointercancel',endStick);stick.addEventListener('lostpointercapture',endStick);
el('overview').onclick=toggleMap;el('reset').onclick=reset;
function setPanel(open:boolean){el('panel').hidden=!open;el('lab').setAttribute('aria-expanded',String(open));}
el('lab').onclick=()=>setPanel(el('panel').hidden);el('close').onclick=()=>setPanel(false);
const settings:{key:keyof Config;label:string;min:number;max:number;step:number}[]=[{key:'speed',label:'Max speed',min:4,max:35,step:1},{key:'acceleration',label:'Response',min:1,max:20,step:1},{key:'altitude',label:'Flight height',min:2,max:12,step:.5},{key:'zoom',label:'Camera zoom',min:.7,max:1.6,step:.05}];
function renderSettings(){el('settings').innerHTML=settings.map(s=>`<label class="setting"><span>${s.label}<b id="val-${s.key}">${config[s.key]}</b></span><input aria-label="${s.label}" id="param-${s.key}" type="range" min="${s.min}" max="${s.max}" step="${s.step}" value="${config[s.key]}"></label>`).join('');for(const s of settings){el<HTMLInputElement>('param-'+s.key).oninput=e=>{config[s.key]=Number((e.target as HTMLInputElement).value);el('val-'+s.key).textContent=String(config[s.key]);if(s.key==='zoom')updateCameraFrustum();};}}
renderSettings();
function spawn(){if(targets.length>=20){el('notice').textContent='Target limit reached (20).';return;}const g=tank(true);g.position.set(T.MathUtils.clamp(pilot.x+Math.sin(pilot.heading)*6+Math.random()*2,-45,45),0,T.MathUtils.clamp(pilot.z+Math.cos(pilot.heading)*6+Math.random()*2,-31,31));g.rotation.y=pilot.heading+Math.PI;scene.add(g);targets.push(g);el('notice').textContent='Training targets: '+targets.length;}
el('spawn').onclick=spawn;el('clear').onclick=()=>{for(const g of targets){scene.remove(g);g.traverse(o=>{if(o instanceof T.Mesh)o.geometry.dispose();});}targets.length=0;el('notice').textContent='Targets cleared.';};
el('restore').onclick=()=>{Object.assign(config,defaults);renderSettings();updateCameraFrustum();};
el('export').onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(config,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='skyfront-flight.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);el('notice').textContent='Configuration exported.';};
el<HTMLInputElement>('grid').onchange=e=>{grid.visible=(e.target as HTMLInputElement).checked;};
let last=performance.now(),fpsT=0,frames=0,tilt=0;
function frame(now:number){
 const dt=Math.min(.08,(now-last)/1000);last=now;acc+=dt;
 const x=joystick.x+Number(keys.has('d')||keys.has('arrowright'))-Number(keys.has('a')||keys.has('arrowleft'));
 const z=joystick.z+Number(keys.has('s')||keys.has('arrowdown'))-Number(keys.has('w')||keys.has('arrowup'));
 while(acc>=1/60){step(pilot,{x,z},config,1/60);acc-=1/60;}
 plane.position.set(pilot.x,config.altitude+Math.sin(now*.004)*.12,pilot.z);
 plane.rotation.y=pilot.heading;tilt+=(T.MathUtils.clamp(-x*.12,-.2,.2)-tilt)*(1-Math.exp(-8*dt));plane.rotation.z=tilt;
 marker.position.set(pilot.x,.16,pilot.z);
 camX+=(pilot.x-camX)*(1-Math.exp(-5*dt));camZ+=(pilot.z-camZ)*(1-Math.exp(-5*dt));
 const cx=map?0:camX,cz=map?0:camZ;camera.position.set(cx,65,cz+48);camera.lookAt(cx,0,cz);
 renderer.render(scene,camera);
 const speed=Math.hypot(pilot.vx,pilot.vz);el('speed').textContent=speed.toFixed(0);el('speedbar').style.width=Math.min(100,speed/config.speed*100)+'%';el('alt').textContent=config.altitude.toFixed(1);
 fpsT+=dt;frames++;if(fpsT>.5){el('fps').textContent=Math.round(frames/fpsT).toString();fpsT=0;frames=0;}
 requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
