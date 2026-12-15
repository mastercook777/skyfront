import * as T from 'three'
import {createVanguardDisplayMech} from '../vanguard-production'
import {poseStudy} from './balance'
import {GroundMotion} from './ground-motion'
import {channels,defaultRunKeys,keyNames,poseRunKey,sampleRun,runPresets,type RunKey,type RunPreset} from './run-keys'
import './run-studio.css'

const app=document.querySelector<HTMLElement>('#motionStudio')!
app.innerHTML=`<header><div><small>SKYFRONT / VANGUARD 07</small><h1>Motion Studio <span></span></h1></div><div><a href="./workspace.html">← 工作台</a> · <a href="./game-astra.html?airframe=07&motion=d4">进入 D4 实战实验室 ↗</a></div></header>
<main><section class="viewport"><div id="stage"></div><div class="viewTools"><div id="modes"><button data-mode="a">A 原版</button><button data-mode="b">B M2</button><button data-mode="c">C M3</button><button data-mode="d1">D1 原版</button><button data-mode="d2">D2 敏捷</button><button data-mode="d3">D3 力量</button><button data-mode="d4">D4 自然</button></div><div id="views"><button data-view="side">侧面</button><button data-view="three">斜前</button><button data-view="front">正面</button><button data-view="game">战斗视角</button></div></div><div id="poseStatus" class="poseStatus"></div></section>
<section class="tools"><div class="transport"><button id="play">播放</button><button id="prev">‹ 前一帧</button><button id="next">后一帧 ›</button><label>速度 <select id="rate"><option value="1">1×</option><option value=".5">0.5×</option><option value=".25">0.25×</option></select></label></div>
<p id="presetNote" class="presetNote"></p><div id="frames" class="frames"></div><input id="phase" type="range" min="0" max="0.999" step="0.001" value="0" aria-label="动作相位">
<details class="authoring"><summary>高级 · 关键帧编辑（可选）</summary><div class="editHead"><div><small>POSE AUTHORING / D</small><h2 id="keyTitle"></h2></div><button id="restore">恢复本帧</button></div>
<div id="editors"></div><div class="actions"><button id="resetAll">重置全部</button><button id="exportKeys">导出姿态 JSON</button></div><textarea id="exportText" hidden readonly aria-label="姿态 JSON"></textarea></details><p class="note">D1–D4 是全身姿态预演，不是已接入战斗的动作。脚底高度按实际模型校正；未实现世界空间脚锁。A/B/C 使用同一相位与机体。拖动视窗可转动相机。</p></section></main>`
const byId=<E extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as E
// The version replacement is done on HTML, not this module.
app.querySelector('h1 span')!.textContent='v'+(app.dataset.version||'dev')
let preset:RunPreset='d4'
function loadKeys(id:RunPreset):RunKey[]{
 try{
  const raw=JSON.parse(localStorage.getItem('skyfront-run-keys-'+id)||'null')
  if(Array.isArray(raw)&&raw.length===8&&raw.every(k=>k&&channels.every(([name,,min,max])=>typeof k[name]==='number'&&Number.isFinite(k[name])&&k[name]>=min&&k[name]<=max)))return raw as RunKey[]
 }catch{}
 return defaultRunKeys(id)
}
let keys=loadKeys(preset)
function save(){try{localStorage.setItem('skyfront-run-keys-'+preset,JSON.stringify(keys))}catch{}}
const scene=new T.Scene()
scene.background=new T.Color(0x142333)
scene.fog=new T.Fog(0x142333,22,65)
scene.add(new T.HemisphereLight(0xe8f2ff,0x67778c,2.5))
const sun=new T.DirectionalLight(0xfff4e1,3.4);sun.position.set(5,9,7);scene.add(sun)
const rim=new T.DirectionalLight(0x9ecbff,1.6);rim.position.set(-6,6,-5);scene.add(rim)
const floor=new T.Mesh(new T.PlaneGeometry(90,90),new T.MeshStandardMaterial({color:0x26394b,roughness:.93}));floor.rotation.x=-Math.PI/2;floor.position.y=-.025;scene.add(floor)
const grid=new T.GridHelper(60,60,0x59728a,0x405367);grid.position.y=-.012;scene.add(grid)
const center=new T.GridHelper(6,6,0x94b1c9,0x5a7185);center.position.y=-.008;scene.add(center)
const mech=createVanguardDisplayMech(false);scene.add(mech.root)
const renderer=new T.WebGLRenderer({antialias:true})
renderer.setPixelRatio(Math.min(devicePixelRatio,1.75))
renderer.outputColorSpace=T.SRGBColorSpace
renderer.toneMapping=T.ACESFilmicToneMapping
renderer.toneMappingExposure=1.15
byId('stage').append(renderer.domElement)
const camera=new T.PerspectiveCamera(36,1,.1,100)
let yaw=Math.PI/2,pitch=.10,distance=12,view='side'
const presets:Record<string,[number,number,number]>={side:[Math.PI/2,.10,12],three:[.70,.22,12],front:[0,.08,12],game:[.65,.86,25]}
function setView(v:string){view=v;[yaw,pitch,distance]=presets[v];dirty=true;refreshButtons()}
let mode:string=preset,playing=true,phase=0,selected=0,dirty=true,last=0
const comparison=new GroundMotion()
const phaseInput=byId<HTMLInputElement>('phase')
const frameBox=byId('frames'),editor=byId('editors')
const frameButtons=keyNames.map((name,i)=>{
 const b=document.createElement('button');b.innerHTML='<strong>K'+(i+1)+'</strong><span>'+name+'</span>';b.onclick=()=>selectKey(i);frameBox.append(b);return b
})
const controls=channels.map(([name,label,min,max,step],i)=>{
 const line=document.createElement('label');line.className='channel'
 const title=document.createElement('span');title.textContent=label
 const input=document.createElement('input');input.type='range';input.min=String(min);input.max=String(max);input.step=String(step)
 const num=document.createElement('output')
 input.oninput=()=>{if(mode!==preset)mode=preset;playing=false;phase=selected/8;keys[selected][name]=Number(input.value);num.value=input.value+(i<3?'':'°');save();dirty=true;refreshButtons()}
 line.append(title,input,num);editor.append(line)
 return {name,input,num,unit:i<3?'':'°'}
})
function refreshButtons(){
 app.querySelectorAll<HTMLButtonElement>('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)))
 app.querySelectorAll<HTMLButtonElement>('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===view)))
 frameButtons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===selected)))
 byId('play').textContent=playing?'暂停':'播放'
 byId('presetNote').textContent=mode in runPresets?runPresets[preset].description:'A/B/C 历史参考 · 同相位对照'
 byId('keyTitle').textContent='K'+(selected+1)+' · '+keyNames[selected]
 phaseInput.value=String(phase)
}
function refreshEditors(){for(const {name,input,num,unit} of controls){input.value=String(keys[selected][name]);num.value=input.value+unit}refreshButtons()}
function selectKey(i:number){selected=(i+8)%8;phase=selected/8;playing=false;dirty=true;refreshEditors()}
app.querySelectorAll<HTMLButtonElement>('[data-mode]').forEach(b=>b.onclick=()=>{
 mode=b.dataset.mode!
 if(mode in runPresets){preset=mode as RunPreset;keys=loadKeys(preset);byId('exportText').hidden=true}
 dirty=true;refreshEditors()
})
app.querySelectorAll<HTMLButtonElement>('[data-view]').forEach(b=>b.onclick=()=>setView(b.dataset.view!))
byId('play').onclick=()=>{playing=!playing;dirty=true;refreshButtons()}
byId('prev').onclick=()=>selectKey(selected-1)
byId('next').onclick=()=>selectKey(selected+1)
phaseInput.oninput=()=>{playing=false;phase=Number(phaseInput.value);selected=Math.floor(phase*8);dirty=true;refreshEditors()}
byId('restore').onclick=()=>{keys[selected]=defaultRunKeys(preset)[selected];mode=preset;selectKey(selected);save()}
byId('resetAll').onclick=()=>{keys=defaultRunKeys(preset);mode=preset;selectKey(0);save()}
byId('exportKeys').onclick=()=>{const out=byId<HTMLTextAreaElement>('exportText');out.hidden=false;out.value=JSON.stringify({schema:'vanguard-'+preset,duration:.71,keys},null,2);out.select()}
let drag=false,px=0,py=0
const canvas=renderer.domElement
canvas.onpointerdown=e=>{drag=true;px=e.clientX;py=e.clientY;canvas.setPointerCapture(e.pointerId)}
canvas.onpointermove=e=>{if(!drag)return;yaw-=(e.clientX-px)*.009;pitch=T.MathUtils.clamp(pitch+(e.clientY-py)*.009,-.05,1.3);px=e.clientX;py=e.clientY;view='';dirty=true;refreshButtons()}
canvas.onpointerup=canvas.onpointercancel=()=>{drag=false}
canvas.onwheel=e=>{e.preventDefault();distance=T.MathUtils.clamp(distance+e.deltaY*.015,8,35);dirty=true}
const resize=()=>{const stage=byId('stage'),w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();dirty=true}
new ResizeObserver(resize).observe(byId('stage'))
function draw(){
 mech.root.position.y=0
 if(mode in runPresets)poseRunKey(mech,sampleRun(keys,phase),phase)
 else if(mode==='a')poseStudy(mech,phase*Math.PI*2,8,1,null,-1,8,0,false,0)
 else{comparison.variant=mode==='b'?'m12':'m3';comparison.pose(mech,phase*Math.PI*2,8,1,null,-1,8,0,false,0)}
 grid.position.z=-(phase*5.68)%1
 const aim=new T.Vector3(0,2.55,0)
 camera.position.set(Math.sin(yaw)*Math.cos(pitch)*distance,aim.y+Math.sin(pitch)*distance,Math.cos(yaw)*Math.cos(pitch)*distance)
 camera.lookAt(aim)
 renderer.render(scene,camera)
 byId('poseStatus').textContent=mode.toUpperCase()+' / '+(phase*100).toFixed(1)+'% · '+(playing?'LOOP':keyNames[selected])
 app.dataset.mode=mode;app.dataset.phase=phase.toFixed(3)
}
function tick(now:number){
 const dt=last?Math.min(.05,(now-last)/1000):0;last=now
 if(playing){
  phase=(phase+dt*Number(byId<HTMLSelectElement>('rate').value)/.71)%1
  const i=Math.floor(phase*8)
  if(i!==selected){selected=i;refreshEditors()}else phaseInput.value=String(phase)
  dirty=true
 }
 if(dirty){dirty=false;draw()}
 requestAnimationFrame(tick)
}
refreshEditors();resize();requestAnimationFrame(tick)
