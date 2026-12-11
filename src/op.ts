import * as T from 'three';
import {createAircraft,poseAircraft} from './vehicle';
import {createMech,poseMech} from './mech';
import {TransformationRig} from './transformation';
import {createUnitModel} from './unit-art';
import {world} from './world';
import {OP_START,OP_END,OP_DURATION,shotAt} from './op-timeline';
const $=<E extends HTMLElement>(id:string)=>document.getElementById(id) as E;
const stage=$('stage'), viewport=$('viewport'), cockpit=$('cockpit'), logo=$('logo'), flash=$('flash'), caption=$('caption'), status=$('status');
const audio=$<HTMLAudioElement>('audio'),seek=$<HTMLInputElement>('seek'),play=$<HTMLButtonElement>('play'),file=$<HTMLInputElement>('file');
let renderer:T.WebGLRenderer;
try{renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});}catch(e){$('fallback').hidden=false;status.textContent='WebGL unavailable; opening preview cannot render.';throw e;}
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.25;viewport.append(renderer.domElement);
const air=new T.Scene(),ground=new T.Scene(),camera=new T.PerspectiveCamera(40,16/9,.1,300);
function illuminate(scene:T.Scene,color:number){scene.background=new T.Color(color);scene.fog=new T.FogExp2(color,.009);scene.add(new T.HemisphereLight(0xcfeaff,0x556070,2.0));const sun=new T.DirectionalLight(0xffe1ba,3);sun.position.set(-20,35,15);scene.add(sun);const rim=new T.DirectionalLight(0x93cdff,1.3);rim.position.set(20,10,-30);scene.add(rim);}
illuminate(air,0x789bbf);illuminate(ground,0x8495a5);
const plane=createAircraft(),mech=createMech(),hero=new T.Group();air.add(hero);hero.add(plane,mech.root);const bridge=new TransformationRig(plane,mech,hero);
const escorts=[createAircraft(),createAircraft()];escorts.forEach(o=>air.add(o));
const groundPlane=createAircraft();ground.add(groundPlane);world(ground);
const units=[createUnitModel('heavyTank'),createUnitModel('tank'),createUnitModel('rocket'),createUnitModel('infantry'),createUnitModel('tank',true),createUnitModel('heavyTank',true)];
units.forEach(o=>ground.add(o));
const canvas=document.createElement('canvas');canvas.width=canvas.height=128;const ctx=canvas.getContext('2d')!;const gradient=ctx.createRadialGradient(64,64,6,64,64,64);gradient.addColorStop(0,'rgba(255,255,255,.87)');gradient.addColorStop(.45,'rgba(240,249,255,.45)');gradient.addColorStop(1,'rgba(236,245,255,0)');ctx.fillStyle=gradient;ctx.fillRect(0,0,128,128);
const cloudTexture=new T.CanvasTexture(canvas);cloudTexture.colorSpace=T.SRGBColorSpace;
const cloudMaterial=new T.SpriteMaterial({map:cloudTexture,transparent:true,depthWrite:false,opacity:.75});
const clouds:T.Sprite[]=[];for(let i=0;i<55;i++){const c=new T.Sprite(cloudMaterial);const scale=9+(i*13%23);c.scale.set(scale*1.8,scale*.54,1);air.add(c);clouds.push(c);}
const trailMat=new T.MeshBasicMaterial({color:0xbbeeff,transparent:true,opacity:.38,depthWrite:false});
const trails=[-1,1].map(()=>{const m=new T.Mesh(new T.CylinderGeometry(.025,.23,12,6),trailMat);m.rotation.x=Math.PI/2;air.add(m);return m;});
const burstMaterial=new T.MeshBasicMaterial({color:0xffdc91,transparent:true,opacity:.85,depthWrite:false});
const bursts=Array.from({length:8},()=>{const m=new T.Mesh(new T.SphereGeometry(1,10,8),burstMaterial);ground.add(m);return m;});
const tracerMaterial=new T.MeshBasicMaterial({color:0xffdf9a});const tracers=Array.from({length:12},()=>{const m=new T.Mesh(new T.BoxGeometry(.055,.055,1.3),tracerMaterial);ground.add(m);return m;});
let local=0,playing=false,anchor=0,hasAudio=false,audioURL='',generation=0;
function resize(){const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();}
new ResizeObserver(resize).observe(stage);resize();
const smooth=(x:number)=>T.MathUtils.smoothstep(x,0,1);
function view(t:number){const {index,shot,elapsed,progress:p}=shotAt(OP_START+t);
 const e=smooth(p);cockpit.style.display=index===0?'block':'none';logo.style.display=index===4?'flex':'none';logo.style.opacity=String(smooth(Math.min(1,p*3)));caption.style.display=index===4?'none':'block';$('chapter').textContent=shot.chapter;$('title').textContent=shot.title;$('subtitle').textContent=shot.subtitle;
 cockpit.style.transform='scale('+String(1.03+.14*e)+') translateX('+String(-2*e)+'%)';flash.style.opacity=String(index===0?0:.45*Math.max(0,1-elapsed/.19));
 const flight=index===1,shift=index===2,final=index===4;
 if(index===3){groundPlane.position.set(-18+36*p,7+2*Math.sin(p*Math.PI),-5+9*p);groundPlane.rotation.set(-.04,Math.PI/2,-.22);poseAircraft(groundPlane,0,23,t*1000,true);
  units.forEach((u,i)=>{const enemy=i>=4;u.position.set((enemy?15:-20)+(enemy?-9:11)*p,(0),((i%4)-1.5)*3.0);u.rotation.y=enemy?-Math.PI/2:Math.PI/2;});
  bursts.forEach((b,i)=>{const q=(elapsed*.8+i*.163)%1;b.position.set(-3+i*2,1.3+q*2,(i%3-1)*3);b.scale.setScalar(.15+q*1.65);b.visible=q<.36;});
  tracers.forEach((m,i)=>{const q=(elapsed*2.4+i*.129)%1;m.position.set(-13+q*25,1.1+i%3*.5,(i%4-1.5)*2.6);m.rotation.y=Math.PI/2;});
  camera.position.set(-16+13*p,4+3*p,-15+5*p);camera.lookAt(2+8*p,3,1);renderer.render(ground,camera);
 }else if(index!==0){
  hero.position.set(0,shift?4-3.8*e:4,0);hero.rotation.set(0,flight?-.23+.38*e:shift?-.25+.65*e:.38,flight?-.16+.25*Math.sin(p*4):0);
  const form=shift?smooth((p-.08)/.76):0;
  poseAircraft(plane,form,flight?24:14,t*1000,true);poseMech(mech,elapsed*4,0,form,null);bridge.update(form);
  escorts.forEach((o,i)=>{o.visible=flight||final;o.position.set((i===0?-1:1)*(6.5+e*1.5),2.6+i*.6,-8-e*2);o.rotation.set(0,hero.rotation.y,hero.rotation.z*.6);poseAircraft(o,0,20,t*1000);});
  clouds.forEach((c,i)=>{const x=(i*29%93)-46,z=((i*43+t*18)%145)-72;c.position.set(x,-2.5+(i%5)*.75,z);c.visible=!shift||i%3===0;});
  trails.forEach((m,i)=>{m.visible=flight||final;m.position.set(i===0?-1.1:1.1,3.9,-8);});
  if(flight){camera.position.set(11-7*e,8-1.5*e,15-5*e);camera.lookAt(0,4,-2);}
  else if(shift){camera.position.set(9-3*e,7-3*e,12-2*e);camera.lookAt(0,hero.position.y+1.5*form,0);}
  else{camera.position.set(-11+3*e,7+2*e,15+9*e);camera.lookAt(0,4,-1);}
  renderer.render(air,camera);
 }
 seek.value=String(t);$('clock').textContent=t.toFixed(2)+' / '+OP_DURATION.toFixed(2);
}
function stop(){generation++;playing=false;audio.pause();play.textContent='▶ PLAY';}
function setTime(t:number){local=T.MathUtils.clamp(t,0,OP_DURATION);if(hasAudio&&audio.readyState>=1)audio.currentTime=OP_START+local;anchor=performance.now()-local*1000;view(local);}
async function start(){if(local>=OP_DURATION-.015)setTime(0);const ticket=++generation;if(hasAudio){try{audio.currentTime=OP_START+local;await audio.play();}catch{if(ticket===generation){stop();status.textContent='Audio could not play. Choose the full Take 1 file again or clear it to preview silently.';}return;}}if(ticket!==generation){if(!playing)audio.pause();return;}anchor=performance.now()-local*1000;playing=true;play.textContent='Ⅱ PAUSE';}
play.onclick=()=>{if(playing){stop();}else void start();};$('restart').onclick=()=>{stop();setTime(0);void start();};
seek.oninput=()=>setTime(Number(seek.value));
$('full').onclick=()=>{if(document.fullscreenElement){void document.exitFullscreen();}else if(stage.requestFullscreen){void stage.requestFullscreen().catch(()=>{status.textContent='Fullscreen unavailable; rotate to landscape for a larger preview.';});}else status.textContent='Fullscreen unavailable; rotate to landscape for a larger preview.';};
file.onchange=()=>{const f=file.files?.[0];if(!f)return;stop();hasAudio=false;if(audioURL)URL.revokeObjectURL(audioURL);audioURL=URL.createObjectURL(f);audio.src=audioURL;status.textContent='Checking audio…';audio.onloadedmetadata=()=>{hasAudio=audio.duration>=OP_END&&Math.abs(audio.duration-104.68)<5;status.textContent=hasAudio?'Take 1 loaded locally — music clock active. Press Play.':'Expected full Take 1 (~104.68s). File duration does not match; silent preview available.';setTime(0);};audio.onerror=()=>{hasAudio=false;status.textContent='Audio could not be decoded; silent preview available.';};audio.load();};
audio.onended=()=>{if(playing){stop();setTime(OP_DURATION);}};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing)stop();});
window.addEventListener('pagehide',()=>{stop();if(audioURL)URL.revokeObjectURL(audioURL);});
seek.max=String(OP_DURATION);view(0);
renderer.setAnimationLoop(()=>{if(!playing)return;const t=hasAudio?audio.currentTime-OP_START:(performance.now()-anchor)/1000;local=T.MathUtils.clamp(t,0,OP_DURATION);view(local);if(local>=OP_DURATION-.008){stop();setTime(OP_DURATION);}});
