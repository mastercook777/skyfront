import {drawing} from './drawing'
import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {createStudy} from './rig'
import type {DisplayKit} from './kit'

const el=(id:string)=>document.getElementById(id)!
const stage=document.querySelector('main')!
const renderer=new T.WebGLRenderer({antialias:true,alpha:true})
renderer.setPixelRatio(Math.min(2,Math.max(1.35,devicePixelRatio)))
stage.append(renderer.domElement)
const scene=new T.Scene(),camera=new T.PerspectiveCamera(27,1,.075,220)
const orbit=new OrbitControls(camera,renderer.domElement)
orbit.minDistance=1.35;orbit.maxDistance=185
orbit.autoRotateSpeed=1.22
scene.add(new T.HemisphereLight(0xf4f7ff,0xdfdfff,1.81))
function light(color:number,power:number,x:number,y:number,z:number){
 const l=new T.DirectionalLight(color,power)
 l.position.set(x,y,z);scene.add(l)
}
light(0xfff1e2,2.31,-5,8,6)
light(0xc7e5ff,2.22,4,4,-6)
light(0xe0ecff,.88,6,2,5)
const pad=new T.Group(),rings=new T.Group()
pad.add(rings)
scene.add(pad)
const tex=document.createElement('canvas')
tex.width=tex.height=512
const ctx=tex.getContext('2d')!
const gradient=ctx.createRadialGradient(256,256,0,256,256,256)
gradient.addColorStop(0,'#0309179f');gradient.addColorStop(.54,'#08132049');gradient.addColorStop(1,'#08101c00')
ctx.fillStyle=gradient;ctx.fillRect(0,0,512,512)
const contact=new T.MeshBasicMaterial({map:new T.CanvasTexture(tex),transparent:true,depthWrite:false})
for(const x of [0,-.84,.84]){
 const shadow=new T.Mesh(new T.PlaneGeometry(x?1.59:7,x?1.71:4.8),contact)
 shadow.rotation.x=-Math.PI/2;shadow.position.set(x,.002,.13);pad.add(shadow)
}
for(const r of [2.62,2.69]){
 const ring=new T.Mesh(new T.RingGeometry(r,r+.01,144),new T.MeshBasicMaterial({color:0xb4cee3,transparent:true,opacity:.36,depthWrite:false,side:T.DoubleSide}))
 ring.rotation.x=-Math.PI/2;rings.add(ring)
}

const current=createStudy()
scene.add(current.root)
scene.children.forEach(node=>{if(node instanceof T.Light)node.layers.enable(1)})
current.mech.head.traverse(node=>node.layers.enable(1))
let previous:ReturnType<typeof createStudy>|undefined
const params=new URLSearchParams(location.search)
const slider=el('form') as HTMLInputElement
const buttons=[...document.querySelectorAll<HTMLButtonElement>('[data-view]')]
const pressed=(e:HTMLElement,yes:boolean)=>e.setAttribute('aria-pressed',String(yes))
let form=T.MathUtils.clamp(Number(params.get('form')??1)||0,0,1)
let view=params.get('view')||'three',direction=0,resume=0,manual=false,dirty=true
const draw=drawing(renderer)
let isolated=view==='profile'
let paper=params.get('studio')!=='1'
const kit=params.get('kit')
let gear:DisplayKit=kit==='saber'||kit==='rifle'?kit:view==='kit'?'rifle':'empty'
let compare=false,gray=false,slow=false
const clay=new T.MeshStandardMaterial({color:0xadb8c6,roughness:.61})
const finishes=new Map<T.Mesh,T.Material|T.Material[]>()
function finish(){
 for(const rig of [current,previous])rig?.root.traverse(o=>{
  if(!(o instanceof T.Mesh))return
  if(!finishes.has(o))finishes.set(o,o.material)
  o.material=gray?clay:finishes.get(o)!
 })
 dirty=true
}
function frame(){
 const t=T.MathUtils.smoothstep(form,.28,.95)
 const light=gear==='saber'
 const rifle=gear==='rifle'
 // yaw, elevation, vertical span, horizontal span, focal point y and z.
 const presets:Record<string,number[]>={
  kit:[-.61,.052,6.6,6.49,2.755,.33],chest:[-.29,.045,3.288,3.74,4.185,.19],calf:[-.786,.034,3.29,3.53,1.191,0],
  three:[-.30,.001,6.49,light?6.51:rifle?5.72:5.14,2.755,gear==='empty'?-.36:.24],front:[0,.021,6.51,light?6.27:5.04,2.74,0],
  side:[Math.PI/2,.051,6.51,gear==='empty'?3.81:4.97,2.74,rifle ? .716 : light ? .32 : 0],rear:[Math.PI,.045,6.51,light?6.28:5.1,2.74,0],
  top:[0,1.568,5.8,5.78,2.7,0],head:[-.46,.034,1.41,1.68,5.012,.02],
  face:[0,.025,1.38,1.62,4.963,.02],profile:isolated?[Math.PI/2,0,1.334,1.36,5.082,.153]:[Math.PI/2,.182,1.54,1.85,5.036,.03],pack:[Math.PI-.32,.14,3.37,4.66,3.94,-.53],game:[Math.PI-.61,.88,14.5,11,2.55,0]
 }
 const [yaw,angle,h,w,y,z]=Object.prototype.hasOwnProperty.call(presets,view)?presets[view]:presets.three
 const mix=(a:number,b:number)=>T.MathUtils.lerp(a,b,t)
 camera.fov=mix(27,view==='side'||view==='profile'?5.8:view==='three'?17:22)
 camera.updateProjectionMatrix()
 const pitch=mix(view==='top'?1.568:view==='game'?.88:view==='side'?.05:.47,angle)
 const fullSaber=light&&['kit','three','front','side','rear'].includes(view)
 const span=Math.max(mix(view==='game'?16:9,h+(fullSaber ? .18 : 0)),mix(view==='side'?9.5:12.2,w)/camera.aspect)+1.75*Math.sin(form*Math.PI)**4
 const radius=span/(2*Math.tan(camera.fov*Math.PI/360))
 const offsets:Record<string,number>={kit:.34,three:light ? .415 : 0,front:light ? .24 : 0,rear:light ? .24 : 0}
 const centerX=Object.prototype.hasOwnProperty.call(offsets,view)?offsets[view]:0
 orbit.target.set(t*centerX,mix(3.32,y+(fullSaber ? .084 : 0)),mix(.26,z))
 camera.position.setFromSphericalCoords(radius,Math.PI/2-pitch,yaw).add(orbit.target)
 orbit.update(0)
 manual=false;dirty=true
 el('details').hidden=form<1||!['head','profile','face'].includes(view)
 buttons.forEach(b=>pressed(b,b.dataset.view===view))
}
function pose(){
 current.root.visible=!compare
 if(previous)previous.root.visible=compare
 const selected=compare?previous!:current
 selected.update(form,gear)
 slider.value=String(Math.round(form*1000))
 document.querySelector('output')!.textContent=Math.round(form*100)+'%'
 el('label').textContent=compare?'ASTRA 07  /  现役':'R4.3  /  造型研究'
 for(const [key,state] of Object.entries({jet:form===0,mech:form===1,compare,rifle:gear==='rifle',saber:gear==='saber',gray,slow,spin:orbit.autoRotate}))pressed(el(key),state)
 el('play').textContent=direction?'暂停':resume?'继续':'变形'
 pad.visible=form>.83;pad.scale.setScalar(T.MathUtils.smoothstep(form,.83,1))
 if(!manual)frame()
 dirty=true
}
function seek(f:number){form=f;resume=direction=0;manual=false;pose()}
el('jet').onclick=()=>seek(0)
el('mech').onclick=()=>seek(1)
el('play').onclick=()=>{
 if(direction){resume=direction;direction=0}
 else{direction=resume||(form>=.5?-1:1);resume=0;manual=false}
 pose()
}
slider.oninput=()=>{direction=resume=0;form=+slider.value/1000;manual=false;pose()}
for(const b of buttons)b.onclick=()=>{
 view=b.dataset.view!
 isolated=view==='profile'
 if(view==='kit'){if(gear==='empty')gear='rifle';seek(1)}
 else if(['head','pack','profile','face','chest','calf'].includes(view))seek(1)
 else frame()
}
el('isolate').onclick=()=>{isolated=!isolated;frame()}
el('compare').onclick=()=>{
 if(!previous){previous=createStudy(true);previous.mech.head.traverse(node=>node.layers.enable(1));scene.add(previous.root);finish()}
 compare=!compare;pose()
}
el('slow').onclick=()=>{slow=!slow;pose()}
for(const id of ['rifle','saber'] as const)el(id).onclick=()=>{
 gear=gear===id?'empty':id
 if(gear!=='empty'&&['head','face','profile','chest','calf','pack'].includes(view))view='three'
 seek(1)
}
el('spin').onclick=()=>{orbit.autoRotate=!orbit.autoRotate;pressed(el('spin'),orbit.autoRotate)}
el('paper').onclick=()=>{paper=!paper;dirty=true}
el('gray').onclick=()=>{gray=!gray;pressed(el('gray'),gray);finish()}
orbit.addEventListener('change',()=>{dirty=true})
orbit.addEventListener('start',()=>{manual=true;buttons.forEach(b=>pressed(b,false))})
new ResizeObserver(()=>{
 const w=stage.clientWidth,h=stage.clientHeight
 if(!w||!h)return
 renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();frame()
}).observe(stage)
pose()
let last=0
function render(now:number){
 const dt=Math.min(.06,(now-last)/1000);last=now
 if(direction){
  form=T.MathUtils.clamp(form+direction*dt/(slow?7.95:2.65),0,1)
  if(form===0||form===1)direction=0
  pose()
 }
 if(orbit.autoRotate)orbit.update(dt)
 if(dirty){
  // Maintain decal precision even in the long-lens profile views.
  camera.near=Math.max(.075,camera.position.distanceTo(orbit.target)-8)
  camera.updateProjectionMatrix()
  // Layer one contains the same live head meshes. No duplicate model
  // or shoulder edits are needed to study the true side contour.
  const solo=isolated&&!el('details').hidden
  camera.layers.set(solo?1:0)
  pressed(el('isolate'),solo)
  rings.visible=!paper
  pressed(el('paper'),paper);stage.classList.toggle('paper',paper)
  if(!paper)renderer.render(scene,camera)
  const {calls,triangles}=paper?draw(scene,camera):renderer.info.render
  dirty=false
  el('meter').textContent='拖动旋转 · 滚轮或双指缩放　/　'+triangles.toLocaleString()+' TRI　'+calls+' DRAW'
 }
 requestAnimationFrame(render)
}
requestAnimationFrame(render)
