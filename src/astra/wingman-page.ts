import * as T from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {createVanguardAircraft} from '../vanguard-production';
import {flightStudy} from './flight-07';
import type {AceStripeLayout} from '../wing-markings';
import {poseAircraft} from '../vehicle';
import {createR7Wingman} from './wingman';
const scene=new T.Scene();
scene.background=new T.Color(0x687e95);
scene.add(new T.HemisphereLight(0xe7f3ff,0x526477,2.0));
const sun=new T.DirectionalLight(0xfff2dd,3.1);sun.position.set(-9,15,12);scene.add(sun);
const rim=new T.DirectionalLight(0xb1cfff,1.25);rim.position.set(9,5,-12);scene.add(rim);
const renderer=new T.WebGLRenderer({antialias:true,alpha:false});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.setSize(innerWidth,innerHeight);
renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.10;
document.querySelector('#stage')!.append(renderer.domElement);
const camera=new T.PerspectiveCamera(39,innerWidth/innerHeight,.1,180);
const orbit=new OrbitControls(camera,renderer.domElement);
orbit.enableDamping=true;orbit.enablePan=false;orbit.minDistance=4.5;orbit.maxDistance=52;
const left=createR7Wingman('02'),right=createR7Wingman('03');
scene.add(left,right);
const labels:Record<AceStripeLayout,string>={original:'ORIGINAL',swept:'PREVIOUS', 'edge-pair':'A · EDGE PAIR',single:'B · SINGLE + TICK',nose:'C · CLEAN WING','edge-flow':'A2 · EDGE FLOW'};
const requested=new URL(location.href).searchParams.get('stripes');
let mode='formation',burn=true,stripes:AceStripeLayout=requested&&Object.prototype.hasOwnProperty.call(labels,requested)?requested as AceStripeLayout:'edge-flow';
type PanelMode='old'|'refined'|'minimal'|'key';
const requestedPanels=new URL(location.href).searchParams.get('panels');
let panelMode:PanelMode=requestedPanels==='old'||requestedPanels==='refined'||requestedPanels==='minimal'?requestedPanels:'key';
const leads=new Map<string,T.Group>();
function getLead(){
 const key=stripes+(stripes==='edge-flow'?':'+panelMode:'');
 let lead=leads.get(key);
 if(!lead){lead=stripes==='original'?createVanguardAircraft(false,true):flightStudy(true,stripes,stripes==='edge-flow'?(panelMode==='key'?'key':panelMode==='minimal'?'minimal':panelMode==='refined'):false);leads.set(key,lead);scene.add(lead);}
 return lead;
}
const status=document.querySelector<HTMLElement>('#status')!;
function refreshStripes(){
 const show=mode==='formation'||mode==='lead';
 const selected=getLead();
 for(const lead of leads.values()){lead.visible=show&&lead===selected;lead.position.set(0,mode==='formation'?.45:0,mode==='formation'?3.8:0);}
 document.body.dataset.stripes=stripes;
 document.body.dataset.panels=panelMode;
 const panel=document.querySelector<HTMLButtonElement>('#panels')!;panel.disabled=stripes!=='edge-flow';panel.textContent='PANELS · '+panelMode.toUpperCase();panel.setAttribute('aria-pressed',String(panelMode!=='old'));
 document.querySelectorAll<HTMLButtonElement>('[data-stripes]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.stripes===stripes)));
 status.textContent=mode==='formation'?'VANGUARD / R7 02 / R7 03 · '+labels[stripes]:mode==='lead'?'VANGUARD · '+labels[stripes]:'R7 / '+mode+' · STANDARD ISSUE';
}
function view(next:string){
 mode=next;const formation=mode==='formation';
 left.visible=formation||mode==='02';right.visible=formation||mode==='03';
 left.position.set(formation?-5.3:0,formation?-.35:0,formation?-1.5:0);
 right.position.set(formation?5.3:0,formation?-.35:0,formation?-1.5:0);
 orbit.target.set(0,0,formation?.2:0);
 const d=formation?Math.max(24,25/camera.aspect):12;
 camera.position.set(d*.59,d*.58,d*.80);orbit.update();
 refreshStripes();
 document.body.dataset.view=mode;
 document.querySelectorAll<HTMLButtonElement>('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
}
document.querySelectorAll<HTMLButtonElement>('[data-mode]').forEach(b=>b.onclick=()=>view(b.dataset.mode!));
document.querySelector<HTMLButtonElement>('#burn')!.onclick=e=>{burn=!burn;(e.currentTarget as HTMLButtonElement).setAttribute('aria-pressed',String(burn));};
document.querySelector<HTMLButtonElement>('#reset')!.onclick=()=>view(mode);
document.querySelectorAll<HTMLButtonElement>('[data-stripes]').forEach(b=>b.onclick=()=>{stripes=b.dataset.stripes as AceStripeLayout;refreshStripes();});
document.querySelector<HTMLButtonElement>('#panels')!.onclick=()=>{panelMode=panelMode==='key'?'old':panelMode==='old'?'refined':panelMode==='refined'?'minimal':'key';refreshStripes();};
document.querySelector<HTMLButtonElement>('#close')!.onclick=()=>{view('lead');const d=Math.max(7.8,6/camera.aspect);camera.position.copy(orbit.target).add(new T.Vector3(d*.42,d*.72,d*.58));orbit.update();};
document.querySelector<HTMLButtonElement>('#top')!.onclick=()=>{const d=mode==='formation'?Math.max(26,25/camera.aspect):13;camera.position.copy(orbit.target).add(new T.Vector3(0,d,.001));orbit.update();};
window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);view(mode);});
view('formation');
renderer.setAnimationLoop(t=>{for(const plane of [...leads.values(),left,right])if(plane.visible){poseAircraft(plane,0,burn?19:0,t,burn);for(const plume of plane.userData.flightRig.plumes as T.Mesh[])plume.visible=burn;const close=camera.position.distanceTo(plane.position)<23;plane.traverse(o=>{if(o.name.startsWith('panel-seams-minimal-'))o.visible=close;});}orbit.update();renderer.render(scene,camera);});
document.body.dataset.ready='true';
