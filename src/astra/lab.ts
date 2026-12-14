import {flightStudy,matchShoulders,packNose} from './flight'
import {defaults} from '../sim'
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js'
import {balance,idlePulse,poseStudy,redistribute} from './balance'
import {refine} from './refine'
import {ready} from './ready'
import * as T from 'three'
import {createMech,poseMech} from '../mech'
import {createAircraft,poseAircraft,type FlightRig} from '../vehicle'
import {TransformationRig} from '../transformation'
import {configureBattleLighting,configureSurfaceSampling} from '../render-style'
import {world} from '../world'
import {trainingCameraHalf} from '../simulator-arena'
import {bayCamera,buildBay} from '../hangar-stage'
import {refit} from './armor'

const host=document.querySelector('main')!, output=document.querySelector('output')!
const view=document.querySelector<HTMLSelectElement>('#view')!,pose=document.querySelector<HTMLSelectElement>('#pose')!
const button=(id:string)=>document.querySelector<HTMLButtonElement>('#'+id)!
const flight=document.documentElement.hasAttribute('data-flight')||new URLSearchParams(location.search).has('flight')
const slider=document.createElement('input'),percent=document.createElement('span')
slider.type='range';slider.id='phase';slider.min='0';slider.max='1000';slider.value='0'
slider.setAttribute('aria-label','变形进度')
if(flight){
 document.title='Vanguard · Astra 07 飞行研究'
 const buildLabel=document.querySelector('small')!
 buildLabel.textContent=buildLabel.textContent!.split('/')[0]+'/ ASTRA 07'
 view.replaceChildren(...[['studio','前侧展示'],['top','正俯视'],['high','45° 俯视'],['front','正面'],['side','侧面'],['back','尾部'],['rear','侧后方'],['belly','机腹'],['cockpit','座舱'],['grille','肩部散热口'],['jet','双发舱'],['battle','战斗跟随'],['bay','机库']].map(([v,t])=>new Option(t,v)))
 pose.replaceChildren(...[['plane','战机'],['fold','变形'],['idle','人形'],['compare','双形态']].map(([v,t])=>new Option(t,v)))
 button('stance').hidden=true
 button('stance').before(slider,percent)
 percent.style.cssText='font:12px monospace;min-width:38px'
 slider.style.cssText='accent-color:#6cd6ff;width:clamp(80px,12vw,180px)'
}
const renderer=new T.WebGLRenderer({alpha:true,antialias:true})
host.insertBefore(renderer.domElement,host.querySelector('label'))
renderer.toneMapping=T.ACESFilmicToneMapping
renderer.shadowMap.type=T.PCFSoftShadowMap
renderer.setPixelRatio(Math.min(devicePixelRatio,2))
const studio=new T.Scene(), clay=new T.MeshStandardMaterial({color:0xbac2cb,roughness:.65})
const room=new RoomEnvironment(),pmrem=new T.PMREMGenerator(renderer)
studio.environment=pmrem.fromScene(room,.025).texture
studio.environmentIntensity=.32
pmrem.dispose();room.dispose()
studio.add(new T.HemisphereLight(0xddecff,0x9992a2,.72))
function key(color:number,intensity:number,x:number,y:number,z:number){
 const l=new T.DirectionalLight(color,intensity)
 l.position.set(x,y,z)
 studio.add(l)
 return l
}
// A transparent contact plane belongs only to the turntable, shared by A and B.
const floor=new T.Mesh(new T.PlaneGeometry(26,26),new T.ShadowMaterial({opacity:.34}))
floor.rotation.x=-Math.PI/2
floor.position.y=-.017
floor.receiveShadow=true
studio.add(floor)
const light=key(0xffebcf,1.95,-4,7,4)
light.castShadow=true
light.shadow.mapSize.set(1536,1536)
Object.assign(light.shadow.camera,{left:-4,right:4,top:5.5,bottom:-3,near:.2,far:17})
light.shadow.camera.updateProjectionMatrix()
light.shadow.normalBias=.012
light.shadow.bias=-.00018
key(0x95c9ff,3.2,3,4,-4)
key(0xa8c7ff,.58,4,1,3)
function build(m:ReturnType<typeof createMech>,candidate=false,near=true){
 const group=new T.Group(),plane=candidate?flightStudy(near):createAircraft()
 group.add(m.root,plane)
 if(candidate)matchShoulders(plane,m)
 const bridge=new TransformationRig(plane,m,group)
 if(candidate)packNose(bridge)
 return {group,m,plane,bridge}
}
const makeRig=(i:number,near:boolean)=>build((flight||i?refine:refit)(createMech(),near),flight&&i===1,near)
const rigs=[makeRig(0,true),makeRig(1,true)]
const distant:ReturnType<typeof build>[]=[],paired:ReturnType<typeof build>[]=[]
function active(i:number){
 if(flight&&pose.value==='compare'){
  const far=view.value==='battle'
  if(i)return paired[Number(far)]??=makeRig(1,!far)
  i=1
 }
 if(view.value==='battle')return distant[i]??=makeRig(i,false)
 return rigs[i]
}
let bay:ReturnType<typeof buildBay>|undefined,field:T.Scene|undefined
let orbit=false,yaw=0,zoom=1,time=0,playing=false,gray=false,busy=false,last=0
const cam=new T.PerspectiveCamera(23,1,.1,360)

function sceneForView(){
 if(view.value==='bay'){
  if(!bay){
   bay=buildBay()
   bay.mech.root.removeFromParent()
  }
  return bay.scene
 }
 if(view.value==='battle'){
  if(!field){
   field=new T.Scene()
   configureBattleLighting(field)
   world(field)
   configureSurfaceSampling(field,renderer.capabilities.getMaxAnisotropy())
  }
  return field
 }
 return studio
}
const phase=()=>pose.value==='plane'?0:pose.value==='fold'?(flight?Number(slider.value)/1000:.5+.5*Math.sin(time*1.7)):1
function animate(i:number,t:number){
 const {m,plane,bridge,group}=active(i),p=pose.value
 const f=p==='compare'?i:phase()
 const a=p==='aim'
 group.position.z=view.value==='battle'?7:0
 group.rotation.y=yaw+(view.value==='bay'?-.10:view.value==='battle'?-.7:0)
 m.root.position.y=plane.position.y=(1-f)*(view.value==='battle'&&flight?defaults.altitude:2.65)
 poseAircraft(plane,f,0,t*1000,false)
 m.equipment.reset()
 m.aimBlend=a?1:0
 const poseRig=flight||i?poseStudy:poseMech
 poseRig(m,t*(p==='walk'?4.9:8)+.7,p==='run'?8:p==='walk'?2.7:0,f,a?.18:null,p==='slash'?(t+.32)%1:-1)
 if(p==='idle'||p==='compare'&&i){
  if(flight||i&&button('stance').ariaPressed==='true')balance(m)
  else {
   ready(m)
   if(i)redistribute(m)
  }
  if(t)idlePulse(m,t)
 }
 const inspecting=p!=='fold'&&p!=='plane'&&button('inspect').ariaPressed==='true'
 m.gun.visible=!(view.value.startsWith('grip')&&inspecting)
 for(const arm of m.arms)arm.visible=!(view.value.startsWith('head')&&inspecting)
 bridge.update(f)
 bridge.stowedNose.visible=view.value!=='bay'
}
function camera(aspect:number){
 const v=view.value
 if(v==='bay')return bayCamera(aspect)
 if(flight){
  const battle=v==='battle',plane=pose.value==='plane',close=plane&&(v==='cockpit'||v==='jet'||v==='grille')
  const angles:Record<string,number[]>={
   top:[0,89.99],front:[0,1],side:[90,1],back:[180,2],studio:[-38,plane?31:pose.value==='compare'?22:9],
   high:[-35,45],rear:[143,plane?27:7],belly:[33,-41],grille:[-22,15],cockpit:[-35,24],jet:[153,19],battle:[0,50]
  }
  const [yawDeg,tilt]=angles[v]
  cam.aspect=aspect;cam.fov=battle?22:23
  const half=battle?trainingCameraHalf(pose.value==='compare'?0:phase(),false):close?(v==='grille'?.79:v==='jet'?2.04:1.48):plane?4.67:pose.value==='idle'?3.6:5.1
  const d=half/Math.tan(T.MathUtils.degToRad(cam.fov/2))/zoom/(battle?1:Math.min(1,aspect))
  const target=close&&v==='grille'?new T.Vector3(-1.17,3.05,.9):new T.Vector3(0,battle?0:close&&v==='cockpit'?3.08:2.73,battle?7:close?v==='jet'?-2.12:1.67:plane?.32:0)
  if(close)target.applyAxisAngle(new T.Vector3(0,1,0),yaw)
  cam.position.setFromSphericalCoords(d,T.MathUtils.degToRad(90-tilt),T.MathUtils.degToRad(yawDeg)).add(target)
  cam.lookAt(target);cam.updateProjectionMatrix()
  return cam
 }
 const battle=v==='battle',fold=pose.value==='fold'||pose.value==='plane',head=v.startsWith('head')&&!fold
 const detail=!fold&&['fist','fistSide','fistRear','grip','gripSide','gripRear','pod'].includes(v)
 const pitch=T.MathUtils.degToRad(battle?50:v==='high'?45:head?5:v==='studio'?5:1)
 const azimuth=v==='headFront'?0:v==='headSide'?Math.PI/2:v==='headQuarter'||v==='quarter'?Math.PI/4:v==='gripSide'||v==='pod'?Math.PI/2:v==='fistSide'?-Math.PI/2:v.endsWith('Rear')?Math.PI:detail?0:v==='rear'?2.58:v==='right'?.65:battle||v==='front'?0:v==='back'?Math.PI:v==='side'?Math.PI/2:head?-.27:-.54
 const focus=new T.Vector3(0,battle?0:head?4.83:2.73,battle?7:0)
 if(detail){
  focus.set(0,0,0)
  for(const i of [0,1]){
   const {m}=active(i)
   const wrist=m.hands[v.startsWith('fist')?0:1]
   focus.addScaledVector(wrist.localToWorld(new T.Vector3(0,-.135,0)),v==='pod'?.27:.5)
   if(v==='pod')focus.addScaledVector(m.muzzle.getWorldPosition(new T.Vector3()),.23)
  }
 }
 const half=battle?trainingCameraHalf(1,false):detail?(v==='pod'?1.53:.62):head?.735:fold?5.6:pose.value==='slash'?4.75:pose.value==='aim'?4.64:3.32
 cam.aspect=aspect
 cam.fov=battle?22:23
 const d=half/Math.tan(T.MathUtils.degToRad(cam.fov/2))/zoom/(battle?1:Math.min(1,aspect/(head?1.3:.83)))
 cam.position.setFromSphericalCoords(d,Math.PI/2-pitch,azimuth)
 cam.position.add(focus)
 cam.lookAt(focus)
 cam.updateProjectionMatrix()
 return cam
}
// Tint by pivot. Resolve once on a mode change, never per frame.
const parts=document.createElement('button')
parts.id='parts';parts.textContent='部件';parts.ariaPressed='false'
if(flight)button('clay').after(parts)
let tint=false
const marked=new WeakSet<T.Group>(),paint=new WeakMap<T.Mesh,T.Material|T.Material[]>()
const palette=[0x556274,0x1fbfff,0xffad22,0x27d591,0xe54488].map(color=>new T.MeshStandardMaterial({color}))
function trace({group,m,plane,bridge}:ReturnType<typeof build>,on:boolean){
 if(marked.has(group)===on)return
 const r=plane.userData.flightRig as FlightRig
 const sources:T.Object3D[][]=[[],[...r.wings,...m.wings],[...r.missileRacks,...m.missileRacks],
  [...r.pods,...m.legs,...m.mainEngines],[r.nose,bridge.stowedNose]]
 const tags=[/^$/, /^wing-\d-/,/^magazine-\d-/,/^(leg|engine)-\d-/,/^nose-cockpit-/]
 function visit(o:T.Object3D,parent:number){
  const id=sources.findIndex((list,i)=>i>0&&(list.includes(o)||tags[i].test(o.name)))
  const part=id<0?parent:id
  if(o instanceof T.Mesh){
   if(on){paint.set(o,o.material);o.material=palette[part]}
   else if(paint.has(o)){o.material=paint.get(o)!;paint.delete(o)}
  }
  for(const child of o.children)visit(child,part)
 }
 visit(group,0)
 if(on)marked.add(group)
 else marked.delete(group)
}
function draw(){
 if(busy)return
 const w=Math.floor(host.clientWidth/2),h=host.clientHeight
 if(!w||!h)return
 animate(0,time);animate(1,time)
 const scene=sceneForView(),eye=camera(w/h)
 renderer.toneMappingExposure=view.value==='bay'?1.04:1.13
 renderer.shadowMap.enabled=true
 floor.visible=!gray&&view.value!=='belly'
 if(flight)percent.textContent=pose.value==='compare'?'A / B':Math.round(phase()*100)+'%'
 scene.overrideMaterial=gray?clay:null
 renderer.setScissorTest(true)
 const stats=rigs.map((_,i)=>{
  const rig=active(i),{group}=rig
  if(flight)trace(rig,tint)
  scene.add(group)
  renderer.setViewport(i*w,0,w,h);renderer.setScissor(i*w,0,w,h)
  renderer.render(scene,eye)
  group.removeFromParent()
  const {calls,triangles}=renderer.info.render
  return calls+' calls · '+triangles+' tris'
 })
 output.textContent=tint?'蓝 · 主翼　金 · 肩舱　绿 · 双发 / 腿　粉 · 机鼻 / 背包':(view.value==='battle'?'远景 · ':'')+'A  '+stats[0]+'     /     B  '+stats[1]
 host.dataset.frame=view.value+'-'+pose.value
 host.dataset.seconds=time.toFixed(3)
}
function labels(){
 const tags=host.querySelectorAll('label'),pair=pose.value==='compare'
 tags[0].textContent=pair?'A　Astra 07 · 战机':pose.value==='idle'?'A　Astra 06.1':'A　现役战机'
 tags[1].textContent=pair?'B　06.1 · 联动人形':'B　Astra 07'
 slider.disabled=pair
}
slider.oninput=()=>{
 if(playing)play()
 pose.value='fold';time=Math.acos(1-2*phase())/1.7
 labels();draw()
}
function reset(e?:Event){
 yaw=time=0;zoom=1;orbit=false;button('orbit').ariaPressed='false'
 if(playing)play()
 if(flight){
  if(e?.target!==view)slider.value=pose.value==='fold'?'500':pose.value==='plane'?'0':'1000'
  if(pose.value==='fold')time=Math.acos(1-2*phase())/1.7
  labels()
 }
 button('play').textContent='播放'
 button('inspect').hidden=['plane','fold'].includes(pose.value)||!view.value.startsWith('grip')&&!view.value.startsWith('head')
 button('inspect').textContent=view.value.startsWith('head')?'隐藏肩臂':'隐藏机炮'
 button('inspect').ariaPressed='false'
 button('stance').disabled=pose.value!=='idle'
 host.classList.toggle('bay',view.value==='bay')
 draw()
}
function resize(){
 if(busy)return
 renderer.setSize(host.clientWidth,host.clientHeight,false)
 draw()
}
let raf=0
function tick(now:number){
 if(!playing)return
 const dt=Math.min(.06,(now-last)/1000);last=now
 time+=dt
 if(flight&&pose.value==='fold')slider.value=String(Math.round(500-500*Math.cos(time*1.7)))
 if(orbit)yaw+=dt*.53
 draw();raf=requestAnimationFrame(tick)
}
function play(){
 playing=!playing
 button('play').textContent=playing?'暂停':'播放'
 if(playing){last=performance.now();raf=requestAnimationFrame(tick)}else cancelAnimationFrame(raf)
}
button('inspect').onclick=()=>{const b=button('inspect');b.ariaPressed=String(b.ariaPressed!=='true');draw()}
button('stance').onclick=()=>{const b=button('stance');b.ariaPressed=String(b.ariaPressed!=='true');draw()}
button('play').onclick=play
button('orbit').onclick=()=>{
 orbit=!orbit
 button('orbit').ariaPressed=String(orbit)
 if(orbit&&!playing)play()
}
function displayMode(clay:boolean,highlight:boolean){
 gray=clay;tint=highlight
 button('clay').ariaPressed=String(gray)
 parts.ariaPressed=String(tint)
 draw()
}
button('clay').onclick=()=>displayMode(!gray,false)
parts.onclick=()=>displayMode(false,!tint)
button('reset').onclick=view.onchange=pose.onchange=reset
const pointers=new Map<number,[number,number]>()
function distance(){const [a,b]=[...pointers.values()];return Math.hypot(a[0]-b[0],a[1]-b[1])}
function magnify(k:number){if(view.value!=='bay')zoom=T.MathUtils.clamp(zoom*k,.55,5)}
host.onpointerdown=e=>{if(busy)return;host.setPointerCapture(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY])}
host.onpointerup=host.onpointercancel=e=>{pointers.delete(e.pointerId)}
host.onpointermove=e=>{
 const p=pointers.get(e.pointerId)
 if(!p)return
 const d=pointers.size===2?distance():0
 pointers.set(e.pointerId,[e.clientX,e.clientY])
 if(d)magnify(distance()/d)
 else yaw+=(e.clientX-p[0])*.012
 draw()
}
host.onwheel=e=>{e.preventDefault();if(busy)return;magnify(Math.exp(-e.deltaY*.001));draw()}
new ResizeObserver(resize).observe(host)
if(flight)labels()
resize()

// Alternate order to reduce warm-up / throttling bias. Measure one visible rig at a time.
const frame=()=>new Promise<number>(resolve=>requestAnimationFrame(resolve))
async function measure(){
 if(busy)return
 if(playing)play()
 busy=true
 const inspect=button('inspect').ariaPressed
 button('inspect').ariaPressed='false'
 const prev=pose.value,oldView=view.value,oldYaw=yaw,oldZoom=zoom,oldOrbit=orbit
 orbit=false
 yaw=0;zoom=1
 document.querySelector('nav')!.inert=true
 const gl=renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info')
 const gpu=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)
 const rows:{i:number,calls:number,triangles:number,times:number[],cpu:number[]}[]=[]
 try{
  pose.value=flight?'plane':'run';view.value='battle'
  if(flight)for(const rig of [...rigs,...distant])if(rig)trace(rig,false)
  const eye=camera(844/390),scene=new T.Scene()
  configureBattleLighting(scene)
  renderer.setScissorTest(false)
  renderer.shadowMap.enabled=false
  renderer.toneMappingExposure=1.13
  renderer.setPixelRatio(1)
  renderer.setSize(844,390,false)
  for(const i of [0,1,1,0]){
   const {group}=active(i)
   scene.add(group)
   const times:number[]=[],cpu:number[]=[]
   let before=0
   for(let n=0;n<=70;n++){
    const start=await frame(),now=performance.now()
    animate(i,n/60)
    renderer.render(scene,eye)
    if(n>10){times.push(start-before);cpu.push(performance.now()-now)}
    before=start
   }
   const {calls,triangles}=renderer.info.render
   group.removeFromParent()
   rows.push({i,calls,triangles,times,cpu})
  }
  const stats=rigs.map((_,i)=>{
   const samples=rows.filter(r=>r.i===i),{calls,triangles}=samples[0]
   const ts=samples.flatMap(r=>r.times).sort((a,b)=>a-b)
   const cpu=samples.flatMap(r=>r.cpu).sort((a,b)=>a-b)
   const mean=ts.reduce((a,b)=>a+b,0)/ts.length
   return {calls,triangles,n:ts.length,ms:mean,fps:1000/mean,p95:ts[Math.ceil(ts.length*.95)-1],cpu50:cpu[Math.floor(cpu.length/2)]}
  })
  const describe=({m,plane}:ReturnType<typeof build>)=>{
   const materials=new Set<T.Material>()
   let calls=0,triangles=0
   const subject=flight?plane:m.root
   subject.traverseVisible(o=>{
    if(!(o instanceof T.Mesh))return
    const list:T.Material[]=Array.isArray(o.material)?o.material:[o.material]
    for(const mat of list)materials.add(mat)
    calls+=Array.isArray(o.material)?o.geometry.groups.length:1
    triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3
   })
   return {calls,triangles,materials:materials.size}
  }
  view.value='studio'
  animate(0,0);animate(1,0)
  return {gpu,stats,near:rigs.map(describe),combat:distant.map(describe)}
 }finally{
  button('inspect').ariaPressed=inspect
  pose.value=prev;view.value=oldView
  renderer.setPixelRatio(Math.min(devicePixelRatio,2))
  orbit=oldOrbit;yaw=oldYaw;zoom=oldZoom;busy=false;document.querySelector('nav')!.inert=false;resize()
 }
}
Object.assign(window,{measureVanguard:measure})
button('bench').onclick=async()=>{
 if(busy)return
 output.textContent='测量中 · 单机体 844 × 390'
 const result=await measure()
 if(result)output.textContent=result.stats.map((s,i)=>(i?'B ':'A ')+s.fps.toFixed(1)+' fps · P95 '+s.p95.toFixed(1)+' ms').join('  /  ')
}
