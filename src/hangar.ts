import * as T from 'three';
import './hud-clite.css';
import './hangar.css';
import {createMech,poseMech} from './mech';
import {landscapeSurface} from './immersive';
declare const __SKYFRONT_VERSION__:string;
const $=(id:string)=>document.getElementById(id)!;
const app=$('hangar'),host=$('hangar-scene'),status=$('scene-status');
$('version').textContent='v'+__SKYFRONT_VERSION__;
const touch=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0;
function layout(){const s=landscapeSurface(window.innerWidth,window.innerHeight,touch);app.dataset.rotation=s.rotated?'clockwise':'none';app.style.width=s.width+'px';app.style.height=s.height+'px';app.style.setProperty('--physical-width',window.innerWidth+'px');return s;}
layout();
function show(mech:boolean){app.dataset.view=mech?'mech':'operation';$('mission').classList.toggle('active',!mech);$('unit').classList.toggle('active',mech);$('mission').setAttribute('aria-pressed',String(!mech));$('unit').setAttribute('aria-pressed',String(mech));$('info-kicker').innerHTML=(mech?'FRAME / 01':'MISSION / 01')+' <b>///</b>';$('info-title').textContent=mech?'VANGUARD':'FRONTLINE SKIRMISH';$('info-copy').textContent=mech?'Frame standing by. Aerial support, ground combat and tactical airlift.':'All systems are standing by. Secure the outposts and deploy your army.';$('info-detail').innerHTML=mech?'<span>GENERAL PURPOSE</span><strong>MECH / FIGHTER</strong>':'<span>1 VS 1</span><strong>ARMY DECK</strong>';}
$('mission').onclick=()=>show(false);$('unit').onclick=()=>show(true);
function build(){
 const renderer=new T.WebGLRenderer({antialias:true,powerPreference:'low-power'});
 renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.02;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 host.appendChild(renderer.domElement);
 const scene=new T.Scene();scene.background=new T.Color(0x243844);scene.fog=new T.FogExp2(0x314b58,.019);
 scene.add(new T.HemisphereLight(0xb6d0dc,0x394047,1.05));
 const key=new T.DirectionalLight(0xffe9cd,2.7);key.position.set(-10,15,-11);key.target.position.set(-2,0,-4);key.castShadow=true;key.shadow.mapSize.set(1024,1024);Object.assign(key.shadow.camera,{left:-14,right:14,top:14,bottom:-14,near:.5,far:60});key.shadow.camera.updateProjectionMatrix();key.shadow.normalBias=.035;key.shadow.bias=-.0003;scene.add(key,key.target);
 const rim=new T.DirectionalLight(0x9dc6df,.75);rim.position.set(8,9,12);scene.add(rim);
 const mat=(color:number)=>new T.MeshStandardMaterial({color,metalness:.1,roughness:.86});
 const floor=mat(0x4f6269),wall=mat(0x344955),trim=mat(0x536971),dark=mat(0x23343d),door=mat(0x3a4f58),steel=mat(0x77878a),amber=mat(0xa88b50),mark=mat(0x9aa7a4),rust=mat(0x594b3b);
 const lamp=new T.MeshBasicMaterial({color:0xc0dbe4}),signal=new T.MeshBasicMaterial({color:0x90bd9f}),orange=new T.MeshBasicMaterial({color:0xcaa66e});
 function box(w:number,h:number,d:number,m:T.Material,x:number,y:number,z:number,shadow=false){const o=new T.Mesh(new T.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=shadow;o.receiveShadow=true;scene.add(o);return o;}
 function beam(a:T.Vector3,b:T.Vector3,w:number,m:T.Material){const d=b.clone().sub(a);const o=box(w,d.length(),w,m,(a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return o;}
 box(68,.35,70,floor,0,-.19,-10);box(68,22,.6,wall,0,10,-26);box(.7,22,60,wall,-25,10,-6);box(.7,22,60,wall,25,10,-6);
 // Recessed rear service openings, overhead catwalk and structural depth.
 for(let i=-2;i<=2;i++){const x=i*9.4;box(8.5,10,.5,dark,x,5,-25.45);box(7.8,9.4,.25,door,x,4.8,-25.08);for(let j=0;j<7;j++)box(7.5,.07,.08,dark,x,.8+j*1.3,-24.92);for(const s of [-1,1]){box(.55,17,1.05,trim,x+s*4.4,8.5,-24.7);box(.19,4,.13,lamp,x+s*4.4,10.2,-24.1);}box(7.5,.26,.5,trim,x,10.7,-24.7);box(5.6,.12,.1,lamp,x,10.7,-24.38);}
 box(48,.45,2.6,trim,0,10,-23);box(48,.12,.14,steel,0,11.1,-21.7);box(48,.08,.1,steel,0,10.65,-21.7);for(let i=-12;i<=12;i++)box(.08,1.1,.08,steel,i*2,10.67,-21.7);
 for(let z=-24;z<=12;z+=9){for(const s of [-1,1]){box(.85,19,1.1,trim,s*23,9.5,z);box(.16,3.5,.2,lamp,s*22.5,13,z);beam(new T.Vector3(s*23,15,z),new T.Vector3(s*18,19,z),.4,steel);}box(46,.65,.7,dark,0,19,z);for(const x of [-14,-5,5,14])box(5,.13,.36,lamp,x,18.62,z);}
 // Runways, segmented panels and rails recede into the hangar.
 for(let x=-24;x<=24;x+=4)box(.038,.014,58,dark,x,.004,-7);
 for(let z=-24;z<=16;z+=4)for(let x=-22;x<=22;x+=4)box(3.75,.014,.038,dark,x,.004,z);
 for(const x of [-9,4,11]){box(.095,.025,48,steel,x,.022,-6);box(.095,.025,48,amber,x+.48,.022,-6);}
 // Vanguard is placed inside a functional maintenance cell, not on a trophy plinth.
 const mx=-3.4,mz=-7.4;
 box(8.1,.30,8.5,dark,mx,.15,mz,true);box(7.8,.055,8.2,trim,mx,.326,mz);
 for(const s of [-1,1]){
  const x=mx+s*3.8;box(.74,.42,8.6,steel,x,.30,mz,true);
  for(let j=0;j<7;j++){const o=box(.38,.022,.50,amber,x,.535,mz-3.4+j*1.05);o.rotation.y=.3;}
  const gx=mx+s*3.45,gz=mz-2.25;box(.58,7.8,.68,dark,gx,4,gz,true);box(.20,6.3,.10,steel,gx,4.1,gz+.40);
  box(1.8,.22,2.2,trim,gx,3.1,gz+1.0,true);for(let j=0;j<3;j++)box(.07,.85,.07,steel,gx+(j-1)*.78,3.65,gz+2.05);
  box(1.7,.09,.10,steel,gx,4.05,gz+2.05);
  // Parked articulated service arm and hydraulic linkages.
  const a=new T.Vector3(gx,5.55,gz+.1),b=new T.Vector3(gx-s*1.05,5.95,gz+1.1),c=new T.Vector3(gx-s*1.62,4.85,gz+1.6);
  beam(a,b,.30,trim);beam(b,c,.21,steel);box(.35,.4,.35,amber,c.x,c.y,c.z);box(.11,.38,.11,signal,gx,6.7,gz+.39);
 }
 box(7.4,.42,.60,dark,mx,7.95,mz-2.25,true);box(5.6,.10,.25,lamp,mx,7.67,mz-2.1);
 const mech=createMech();scene.add(mech.root);poseMech(mech,0,0,1,null);mech.root.rotation.y=-.19;mech.root.updateMatrixWorld(true);
 const bounds=new T.Box3();for(const foot of mech.feet)bounds.union(new T.Box3().setFromObject(foot));mech.root.position.set(mx,Number.isFinite(bounds.min.y)?.36-bounds.min.y:.36,mz);
 // Service carts, crates and tiny human silhouettes provide a scale cue.
 for(const [x,z] of [[-12,-9],[3,-11],[9,-17],[-15,-19]]){box(2,.72,1.25,dark,x,.36,z,true);box(1.8,.14,1.1,trim,x,.78,z);box(.45,.14,.06,signal,x,.64,z+.66);for(const s of [-1,1])box(.36,.27,.32,steel,x+s*.68,.17,z+.54);}
 for(const [x,z] of [[-7.9,-3.4],[.7,-5.3],[7,-13],[-12,-16]]){box(.18,.41,.15,wall,x,.25,z);box(.26,.37,.18,rust,x,.61,z);const h=new T.Mesh(new T.SphereGeometry(.12,8,6),steel);h.position.set(x,.91,z);scene.add(h);box(.10,.31,.12,rust,x-.19,.59,z);box(.10,.31,.12,rust,x+.19,.59,z);}
 // Fixed elevated perspective with the chassis at mid-distance and the bay visible around it.
 const camera=new T.PerspectiveCamera(35,1,.1,100);camera.position.set(6.5,10.7,18.5);camera.lookAt(1.2,2.9,-8.4);
 const point=new T.Vector3();function render(){const s=layout();if(s.width<1||s.height<1||document.hidden)return;camera.aspect=s.width/s.height;camera.fov=35;camera.updateProjectionMatrix();camera.updateMatrixWorld(true);
  point.set(mx,3.05,mz).project(camera);app.dataset.frameX=((point.x+1)/2).toFixed(3);app.dataset.frameY=((1-point.y)/2).toFixed(3);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));renderer.setSize(s.width,s.height);renderer.render(scene,camera);app.dataset.ready='true';status.hidden=true;}
 window.addEventListener('resize',render);document.addEventListener('visibilitychange',()=>{if(!document.hidden)render();});renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();app.dataset.ready='fallback';status.hidden=false;status.textContent='DISPLAY PAUSED · SORTIE AVAILABLE';});renderer.domElement.addEventListener('webglcontextrestored',render);render();
}
try{build();}catch(e){console.error('Hangar display',e);app.dataset.ready='fallback';status.textContent='3D DISPLAY UNAVAILABLE · SORTIE AVAILABLE';}
