import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js'
import {ready} from './ready'
import * as T from 'three'
import {createMech,poseMech} from '../mech'
import {createAircraft,poseAircraft} from '../vehicle'
import {TransformationRig} from '../transformation'
import {configureBattleLighting,configureSurfaceSampling} from '../render-style'
import {world} from '../world'
import {trainingCameraHalf} from '../simulator-arena'
import {bayCamera,buildBay} from '../hangar-stage'
import {refit} from './armor'

const host=document.querySelector('main')!, output=document.querySelector('output')!
const view=document.querySelector<HTMLSelectElement>('#view')!,pose=document.querySelector<HTMLSelectElement>('#pose')!
const button=(id:string)=>document.querySelector<HTMLButtonElement>('#'+id)!
const renderer=new T.WebGLRenderer({alpha:true,antialias:true})
host.append(renderer.domElement)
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
function build(m:ReturnType<typeof createMech>){
 const group=new T.Group(),plane=createAircraft()
 group.add(m.root,plane)
 const bridge=new TransformationRig(plane,m,group)
 return {group,m,plane,bridge}
}
const rigs=[build(createMech()),build(refit(createMech()))]
let distant:ReturnType<typeof build>|undefined
function active(i:number){
 if(i===1&&view.value==='battle')return distant??=build(refit(createMech(),false))
 return rigs[i]
}
let bay:ReturnType<typeof buildBay>|undefined,field:T.Scene|undefined
let yaw=0,zoom=1,time=0,playing=false,gray=false,busy=false,last=0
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
function animate(i:number,t:number){
 const {m,plane,bridge,group}=active(i),p=pose.value
 const f=p==='fold'?.5+.5*Math.sin(t*1.7+.83):1
 const a=p==='aim'
 group.position.z=view.value==='battle'?7:0
 group.rotation.y=yaw+(p==='idle'?t*.53:0)+(view.value==='bay'?-.10:view.value==='battle'?-.7:0)
 m.root.position.y=plane.position.y=(1-f)*2.65
 poseAircraft(plane,f,0,t*1000,false)
 m.equipment.reset()
 m.aimBlend=a?1:0
 poseMech(m,t*8+.7,p==='run'?8:0,f,a?.18:null,p==='slash'?(t+.32)%1:-1)
 if(i===1&&p==='idle'&&button('stance').ariaPressed==='true')ready(m)
 bridge.update(f)
 bridge.stowedNose.visible=view.value!=='bay'
}
function camera(aspect:number){
 const v=view.value
 if(v==='bay')return bayCamera(aspect)
 const battle=v==='battle',fold=pose.value==='fold',head=v==='head'&&!fold
 const pitch=T.MathUtils.degToRad(battle?50:v==='high'?45:head?5:v==='studio'?5:1)
 const azimuth=v==='rear'?2.58:v==='right'?.65:battle||v==='front'?0:v==='back'?Math.PI:v==='side'?Math.PI/2:head?-.27:-.54
 const cy=battle?0:head?4.76:2.73
 const half=battle?trainingCameraHalf(1,false):head?1.22:fold?5.6:pose.value==='slash'?4.75:pose.value==='aim'?4.64:3.32
 cam.aspect=aspect
 cam.fov=battle?22:23
 const d=half/Math.tan(T.MathUtils.degToRad(cam.fov/2))/zoom/(battle?1:Math.min(1,aspect/(head?1.3:.83)))
 cam.position.setFromSphericalCoords(d,Math.PI/2-pitch,azimuth)
 cam.position.y+=cy
 if(battle)cam.position.z+=7
 cam.lookAt(0,cy,battle?7:0)
 cam.updateProjectionMatrix()
 return cam
}
function draw(){
 if(busy)return
 const w=Math.floor(host.clientWidth/2),h=host.clientHeight
 if(!w||!h)return
 const scene=sceneForView(),eye=camera(w/h)
 renderer.toneMappingExposure=view.value==='bay'?1.04:1.13
 renderer.shadowMap.enabled=true
 floor.visible=!gray
 scene.overrideMaterial=gray?clay:null
 renderer.setScissorTest(true)
 const stats=rigs.map((_,i)=>{
  const {group}=active(i)
  animate(i,time)
  scene.add(group)
  renderer.setViewport(i*w,0,w,h);renderer.setScissor(i*w,0,w,h)
  renderer.render(scene,eye)
  group.removeFromParent()
  const {calls,triangles}=renderer.info.render
  return calls+' calls · '+triangles+' tris'
 })
 output.textContent=(view.value==='battle'?'B 远景 · ':'')+'A  '+stats[0]+'     /     B  '+stats[1]
 host.dataset.frame=view.value+'-'+pose.value
}
function reset(){
 yaw=time=0;zoom=1
 if(playing)play()
 button('play').textContent=pose.value==='idle'?'环视':'播放'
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
 time+=Math.min(.06,(now-last)/1000);last=now
 draw();raf=requestAnimationFrame(tick)
}
function play(){
 playing=!playing
 button('play').textContent=playing?'暂停':pose.value==='idle'?'环视':'播放'
 if(playing){last=performance.now();raf=requestAnimationFrame(tick)}else cancelAnimationFrame(raf)
}
button('stance').onclick=()=>{const b=button('stance');b.ariaPressed=String(b.ariaPressed!=='true');draw()}
button('play').onclick=play
button('clay').onclick=()=>{gray=!gray;button('clay').setAttribute('aria-pressed',String(gray));draw()}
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
resize()

// Alternate order to reduce warm-up / throttling bias. Measure one visible rig at a time.
const frame=()=>new Promise<number>(resolve=>requestAnimationFrame(resolve))
async function measure(){
 if(busy)return
 if(playing)play()
 busy=true
 const prev=pose.value,oldView=view.value,oldYaw=yaw,oldZoom=zoom
 yaw=0;zoom=1
 document.querySelector('nav')!.inert=true
 const gl=renderer.getContext(),ext=gl.getExtension('WEBGL_debug_renderer_info')
 const gpu=ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)
 const rows:{i:number,calls:number,triangles:number,times:number[],cpu:number[]}[]=[]
 try{
  pose.value='run';view.value='battle'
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
  return {gpu,stats}
 }finally{
  pose.value=prev;view.value=oldView
  renderer.setPixelRatio(Math.min(devicePixelRatio,2))
  yaw=oldYaw;zoom=oldZoom;busy=false;document.querySelector('nav')!.inert=false;resize()
 }
}
Object.assign(window,{measureVanguard:measure})
button('bench').onclick=async()=>{
 if(busy)return
 output.textContent='测量中 · 单机体 844 × 390'
 const result=await measure()
 if(result)output.textContent=result.stats.map((s,i)=>(i?'B ':'A ')+s.fps.toFixed(1)+' fps · P95 '+s.p95.toFixed(1)+' ms').join('  /  ')
}
