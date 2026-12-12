import * as T from 'three';
import './hud-clite.css';
import './hangar.css';
import {createMech,poseMech} from './mech';
import {landscapeSurface} from './immersive';
declare const __SKYFRONT_VERSION__:string;
const $=(id:string)=>document.getElementById(id)!;
const app=$('hangar'), host=$('hangar-scene'), status=$('scene-status');
$('version').textContent='v'+__SKYFRONT_VERSION__;
const touch=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0;
function layout(){const s=landscapeSurface(window.innerWidth,window.innerHeight,touch);app.dataset.rotation=s.rotated?'clockwise':'none';app.style.width=s.width+'px';app.style.height=s.height+'px';return s;}
layout();
function show(mech:boolean){$('mission').classList.toggle('active',!mech);$('unit').classList.toggle('active',mech);$('mission').setAttribute('aria-pressed',String(!mech));$('unit').setAttribute('aria-pressed',String(mech));$('info-kicker').innerHTML=(mech?'FRAME / 01':'MISSION / 01')+' <b>///</b>';$('info-title').innerHTML=mech?'VANGUARD':'FRONTLINE<br>SKIRMISH';$('info-copy').textContent=mech?'A transformable combat frame equipped for aerial support, ground combat and tactical airlift.':'Secure outposts, deploy your army and break the enemy HQ.';$('info-detail').innerHTML=mech?'<span>TYPE</span><strong>GENERAL PURPOSE</strong><span>FORMS</span><strong>MECH / FIGHTER</strong>':'<span>MODE</span><strong>1 VS 1</strong><span>DEPLOYMENT</span><strong>ARMY DECK</strong>';}
$('mission').onclick=()=>show(false);$('unit').onclick=()=>show(true);
function build(){
 const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'low-power'});
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.08;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 host.appendChild(renderer.domElement);
 const scene=new T.Scene();scene.background=new T.Color(0x182632);scene.fog=new T.Fog(0x202e38,29,55);
 scene.add(new T.HemisphereLight(0xd6e4f3,0x727068,1.55));
 const key=new T.DirectionalLight(0xffe7cc,2.6);key.position.set(-5,10,8);key.castShadow=true;key.shadow.mapSize.set(1024,1024);Object.assign(key.shadow.camera,{left:-7,right:7,top:8,bottom:-8,near:.5,far:30});key.shadow.camera.updateProjectionMatrix();key.shadow.normalBias=.025;key.shadow.bias=-.0003;scene.add(key);
 const rim=new T.DirectionalLight(0xa5d9ff,1.8);rim.position.set(4,6,-8);scene.add(rim);
 const mat=(color:number,metalness=.15,roughness=.8)=>new T.MeshStandardMaterial({color,metalness,roughness});
 const floor=mat(0x4a545b),wall=mat(0x354651),trim=mat(0x566674),dark=mat(0x1a2933),door=mat(0x43535e),steel=mat(0x75818a),amber=mat(0xb78c48),mark=mat(0x8d9a9d);
 const lamp=new T.MeshBasicMaterial({color:0xc7e6f4}),signal=new T.MeshBasicMaterial({color:0x7bc8ab});
 function box(w:number,h:number,d:number,m:T.Material,x:number,y:number,z:number,shadow=false){const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=shadow;o.receiveShadow=true;scene.add(o);return o;}
 box(64,.3,50,floor,0,-.16,0);box(64,15,.5,wall,0,7,-8);
 // A recessed heavy service shutter and structural bays, not a room-sized UI frame.
 for(let i=-2;i<=2;i++){
  const x=i*7.2;box(6.9,8,.22,dark,x,4.25,-7.64);box(6.3,7.45,.32,door,x,4.02,-7.4);
  for(let j=0;j<6;j++)box(6.24,.055,.06,dark,x,.65+j*1.21,-7.19);
  box(.11,7.1,.07,steel,x-2.92,4,-7.19);box(.11,7.1,.07,steel,x+2.92,4,-7.19);
  box(.45,13,.85,trim,x-3.6,6.5,-7.05);box(.2,3.6,.09,lamp,x-3.6,6.1,-6.57);
  box(6.7,.4,.8,dark,x,8.5,-7.0);box(5,.15,.1,lamp,x,8.48,-6.55);
 }
 box(60,.7,1.1,trim,0,11,-7.0);
 for(let x=-24;x<=24;x+=4){box(.035,.012,34,dark,x,.006,1);box(3.8,.012,.035,dark,x+1.9,.006,-3);}
 for(const side of [-1,1]){
  box(.10,.018,14,mark,side*4.2,.014,1);
  box(.11,.02,14,amber,side*4.65,.016,1);
  const x=side*5.8;box(2.05,.88,1.25,dark,x,.44,-3.8,true);box(1.92,.15,1.12,trim,x,.97,-3.8);
  for(let j=0;j<4;j++)box(.27,.055,.055,steel,x-.62+j*.39,.65,-3.14);
  box(.52,.16,.05,signal,x,.82,-3.13);
 }
 const pad=new T.Mesh(new T.CylinderGeometry(3.15,3.35,.24,8,1),dark);pad.position.y=.12;pad.receiveShadow=true;scene.add(pad);
 const top=new T.Mesh(new T.CylinderGeometry(3.03,3.03,.035,8),trim);top.position.y=.255;top.receiveShadow=true;scene.add(top);
 // Discrete painted safety markings, kept separated from the ground to avoid z-fighting.
 for(let j=0;j<8;j++){const a=j*Math.PI/4;const o=box(.7,.018,.14,amber,Math.sin(a)*2.76,.285,Math.cos(a)*2.76);o.rotation.y=a;}
 const mech=createMech();scene.add(mech.root);poseMech(mech,0,0,1,null);mech.root.updateMatrixWorld(true);
 // Plant the visible feet on the deck, without changing gameplay rig or bone proportions.
 const bounds=new T.Box3();for(const foot of mech.feet)bounds.union(new T.Box3().setFromObject(foot));
 if(Number.isFinite(bounds.min.y))mech.root.position.y=.275-bounds.min.y;
 const camera=new T.OrthographicCamera(-10,10,4.6,-4.6,.1,80);
 // Locked front three-quarter camera, near chest height. No orbit, close-up or wide-angle distortion.
 camera.position.set(9,7.0,18);camera.lookAt(0,2.85,0);
 function render(){const s=layout();if(s.width<1||s.height<1||document.hidden)return;const aspect=s.width/s.height,half=Math.max(4.55,7.25/aspect);camera.left=-half*aspect;camera.right=half*aspect;camera.top=half;camera.bottom=-half;camera.updateProjectionMatrix();renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));renderer.setSize(s.width,s.height);renderer.render(scene,camera);app.dataset.ready='true';status.hidden=true;}
 window.addEventListener('resize',render);document.addEventListener('visibilitychange',()=>{if(!document.hidden)render();});
 renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();app.dataset.ready='fallback';status.hidden=false;status.textContent='DISPLAY PAUSED · SORTIE AVAILABLE';});
 renderer.domElement.addEventListener('webglcontextrestored',render);render();
}
try{build();}catch(e){console.error('Hangar display',e);app.dataset.ready='fallback';status.textContent='3D DISPLAY UNAVAILABLE · SORTIE AVAILABLE';}
