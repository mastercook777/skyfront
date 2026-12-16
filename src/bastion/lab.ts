import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {createBastion} from './rig'
import {bastionMelee} from '../melee'

const stage=document.querySelector('main')!
const renderer=new T.WebGLRenderer({antialias:true,alpha:true})
renderer.setPixelRatio(Math.min(devicePixelRatio,1.7))
renderer.toneMapping=T.ACESFilmicToneMapping
renderer.toneMappingExposure=1.09
stage.append(renderer.domElement)
const scene=new T.Scene()
scene.add(new T.HemisphereLight(0xe7f3ff,0x8d94af,1.95))
function light(color:number,power:number,x:number,y:number,z:number){
 const l=new T.DirectionalLight(color,power)
 l.position.set(x,y,z)
 scene.add(l)
}
light(0xffedd0,3.03,6,10,8)
light(0xb2d1ff,2.07,-8,4,-5)
light(0xffefda,.68,-5,2,4)
const camera=new T.PerspectiveCamera(32,1,.07,110)
const orbit=new OrbitControls(camera,renderer.domElement)
orbit.enablePan=false
orbit.minDistance=2.5
orbit.maxDistance=54
const params=new URLSearchParams(location.search)
const near=params.get('detail')==='high'||(!matchMedia('(pointer:coarse)').matches&&params.get('detail')!=='low')
const rig=createBastion(near)
scene.add(rig.root)
const clay=new T.MeshStandardMaterial({color:0xabb5c1,roughness:.63})
const mat=new Map<T.Mesh,T.Material>()
rig.root.traverse(m=>{if(m instanceof T.Mesh)mat.set(m,m.material)})

const pad=new T.Group()
scene.add(pad)
const tex=document.createElement('canvas')
tex.width=tex.height=512
const ctx=tex.getContext('2d')!
const gradient=ctx.createRadialGradient(256,256,0,256,256,256)
gradient.addColorStop(0,'#060811ef');gradient.addColorStop(.48,'#0c121fcc');gradient.addColorStop(1,'#0c162500')
ctx.fillStyle=gradient;ctx.fillRect(0,0,512,512)
const shade=new T.Mesh(new T.PlaneGeometry(8,6),new T.MeshBasicMaterial({map:new T.CanvasTexture(tex),transparent:true,depthWrite:false}))
shade.rotation.x=-Math.PI/2;pad.add(shade)
for(const r of [3.14,3.22]){
 const band=new T.Mesh(new T.RingGeometry(r,r+.012,128),new T.MeshBasicMaterial({color:0xb7cded,transparent:true,opacity:.25,side:T.DoubleSide}))
 band.rotation.x=-Math.PI/2;pad.add(band)
}
const el=(id:string)=>document.getElementById(id)!
const slider=el('form') as HTMLInputElement
const percent=document.querySelector('output')!
const buttons=[...document.querySelectorAll<HTMLButtonElement>('[data-view]')]
const pressed=(e:HTMLElement,yes:boolean)=>e.setAttribute('aria-pressed',String(yes))
let form=T.MathUtils.clamp(Number(params.get('form')??1)||0,0,1)
let resume=0
let bashPreview=params.get('action')==='bash',bashPlaying=bashPreview,bashTime=0,slow=params.get('slow')==='1'
if(bashPreview)form=1
let view=params.get('view')||'three',direction=0,dirty=true,manual=false
function frame(){
 const t=T.MathUtils.smoothstep(form,.29,.91)
 const aspect=camera.aspect
 const views:Record<string,number[]>={
  three:[.53,.361-.338*t,8.58,6.71],front:[0,.073,6,6.51],side:[Math.PI/2,.069,5.7,6.44],
  rear:[Math.PI-.42,.225,8.42,6.62],top:[0,1.57,8.23,6.49],close:[.28,.245-.22*t,3.26,2.21],game:[.65,.86,15.8,13.9]}
 const [yaw,pitch,air,mech]=views[view]??views.three
 const wide=view==='close'?4.25:view==='side'?8.21:12.56
 const span=Math.max(T.MathUtils.lerp(air,mech,t),T.MathUtils.lerp(wide,view==='close'?3.8:6.27,t)/aspect)
 const radius=(span+1.95*Math.pow(Math.sin(form*Math.PI),4))/(2*Math.tan(camera.fov*Math.PI/360))
 orbit.target.set(0,view==='close'?3.59+t*1.1:3.39-t*.639,view==='close'?1.18-t: .29*(1-t))
 camera.position.setFromSphericalCoords(radius,Math.PI/2-pitch,yaw).add(orbit.target)
 orbit.update(0)
 manual=false
 buttons.forEach(b=>pressed(b,b.dataset.view===view))
 dirty=true
}
function pose(){
 const progress=Math.min(1,bashTime/bastionMelee.duration)
 rig.update(form,0,0,null,bashPreview?{bash:progress,fire:0,spin:0,recoil:0,speed:0,now:0}:undefined)
 slider.value=String(Math.round((bashPreview?progress:form)*1000))
 slider.setAttribute('aria-label',bashPreview?'近战进度':'变形进度')
 percent.textContent=Math.round((bashPreview?progress:form)*100)+'%'
 pressed(el('bash'),bashPreview)
 el('bash').textContent=bashPreview?(bashPlaying?'暂停近战':'播放近战'):'近战'
 el('slow').hidden=!bashPreview
 pressed(el('slow'),slow)
 pressed(el('jet'),form===0)
 pressed(el('mech'),form===1)
 el('play').textContent=direction?'暂停':'变形'
 pad.visible=form>.79
 pad.scale.setScalar(T.MathUtils.smoothstep(form,.79,1))
 if(!manual&&!bashPreview)frame()
 dirty=true
}
function seek(f:number){
 direction=resume=0;bashPreview=bashPlaying=false;form=f;manual=false;pose()
}
el('jet').onclick=()=>seek(0)
el('mech').onclick=()=>seek(1)
el('play').onclick=()=>{
 if(bashPreview){bashPreview=bashPlaying=false;form=1}
 if(direction){resume=direction;direction=0}
 else{
  direction=resume||(form>=.5?-1:1);resume=0
  manual=false
  if(view==='close')view='three'
 }
 pose()
}
el('bash').onclick=()=>{
 if(bashPreview){bashPlaying=!bashPlaying;if(bashPlaying&&bashTime>=bastionMelee.duration)bashTime=0}
 else{direction=resume=0;form=1;bashPreview=bashPlaying=true;bashTime=0;if(!manual)frame()}
 pose()
}
el('slow').onclick=()=>{slow=!slow;pose()}
slider.oninput=()=>{direction=resume=0;if(bashPreview){bashPlaying=false;bashTime=+slider.value/1000*bastionMelee.duration}else form=+slider.value/1000;pose()}
for(const b of buttons)b.onclick=()=>{view=b.dataset.view!;frame()}
orbit.addEventListener('change',()=>{dirty=true})
orbit.addEventListener('start',()=>{manual=true;buttons.forEach(b=>pressed(b,false))})
el('spin').onclick=()=>{orbit.autoRotate=!orbit.autoRotate;pressed(el('spin'),orbit.autoRotate)}
el('gray').onclick=()=>{
 const gray=el('gray').getAttribute('aria-pressed')!=='true'
 for(const [m,original] of mat)m.material=gray?clay:original
 pressed(el('gray'),gray)
 dirty=true
}
new ResizeObserver(()=>{
 const w=stage.clientWidth,h=stage.clientHeight
 if(!w||!h)return
 renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();frame()
}).observe(stage)
pose()
let last=0
function render(now:number){
 const dt=Math.min(.055,(now-last)/1000);last=now
 if(direction){
  form=T.MathUtils.clamp(form+direction*dt/2.65,0,1)
  if(form===0||form===1)direction=0
  pose()
 }
 if(bashPreview&&bashPlaying){
  bashTime=(bashTime+dt*(slow?.3:1))%(bastionMelee.duration+.65)
  pose()
 }
 if(orbit.autoRotate)orbit.update(dt)
 if(dirty){
  renderer.render(scene,camera);dirty=false
  const {calls,triangles}=renderer.info.render
  el('meter').textContent='拖动旋转 · 滚轮或双指缩放　/　'+triangles.toLocaleString()+' TRI　'+calls+' DRAW'
 }
 requestAnimationFrame(render)
}
requestAnimationFrame(render)
