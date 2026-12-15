// Review controls belong only to explicit Astra 07 motion trial routes.
// Demo uses the normal input path, including acceleration, blockers and footfall FX.
import {GroundMotion} from './ground-motion'

const loop=[
 [1.2,0,.32],[.92,0,1],[.53,0,0],[.84,0,-1],
 [.64,-1,0],[.64,1,0],[.464,0,-1],[.85,0,0]
]
export class MotionTrial{
 readonly motion=new GroundMotion()
 private sample?:Parameters<GroundMotion['pose']>
 private shown:string
 constructor(readonly threeWay=false,readonly fourWay=false){
  if(fourWay)this.motion.variant='d4'
  else if(threeWay)this.motion.variant='m3'
  this.shown=this.mode
 }
 get mode(){return this.motion.enabled?this.motion.variant:'original'}
 cycle(){
  this.motion.resetContact()
  if(!this.threeWay){this.motion.enabled=!this.motion.enabled;return}
  if(this.mode==='original'){this.motion.enabled=true;this.motion.variant='m12'}
  else if(this.mode==='m12'){this.motion.variant='m3'}
  else if(this.mode==='m3'&&this.fourWay){this.motion.variant='d4'}
  else this.motion.enabled=false
 }
 readonly plant:GroundMotion['plant']=(...args)=>this.motion.plant(...args)
 readonly pose:GroundMotion['pose']=(...args)=>{
  this.sample=args
  this.shown=this.mode
  this.motion.pose(...args)
 }
 // Only resample the pose. Do not step simulation, consume input or replay shot events.
 redraw(){
  if(!this.sample||this.shown===this.mode)return false
  this.shown=this.mode
  const [m,phase,speed,form,aim,melee=-1,max,cd,twin,,equipment]=this.sample
  if(form!==1||melee>=0)return false
  this.motion.pose(m,phase,speed,form,aim,melee,max,cd,twin,0,equipment,null)
  return true
 }
 readonly start={x:-21,z:0}
 rate=1
 playing=false
 private index=0
 private elapsed=0
 private readonly stick={x:0,z:0}
 refresh=()=>{}
 reset(){
  this.motion.resetContact()
  this.sample=undefined
  this.playing=false
  this.index=this.elapsed=0
  this.rate=1
  this.refresh()
 }
 input(dt:number,manual:boolean,ground:boolean,ready:boolean){
  if(!this.playing)return
  if(manual||!ground){
   this.playing=false
   this.refresh()
   return
  }
  if(!ready)return
  // Integrate across segment boundaries to avoid drift at different refresh rates.
  let remain=dt
  this.stick.x=this.stick.z=0
  while(remain>0){
   const [duration,x,z]=loop[this.index]
   const sample=Math.min(duration-this.elapsed,remain)
   this.stick.x+=x*sample/dt
   this.stick.z+=z*sample/dt
   this.elapsed+=sample
   remain-=sample
   if(this.elapsed>=duration-1e-8){
    this.index=(this.index+1)%loop.length
    this.elapsed=0
   }
  }
  return this.stick
 }
}

export function installTrial(section:HTMLElement,game:HTMLElement,trial:MotionTrial){
 const {motion}=trial
 const controls=document.createElement('section')
 controls.className='labQuick'
 controls.dataset.labPlayground=''
 controls.innerHTML='<h3>GROUND MOTION · '+(trial.fourWay?'A / B / C / D4':trial.threeWay?'A / B / C':'M1 + M2')+'</h3><div class="motionButtons"></div>'
 section.before(controls)
 const row=controls.querySelector<HTMLElement>('.motionButtons')!
 row.style.cssText='display:flex;gap:6px;flex-wrap:wrap'
 const el=(id:string)=>document.getElementById(id)!
 const add=(id:string,action:()=>void)=>{
  const button=document.createElement('button')
  button.type='button'
  button.id=id
  button.onclick=()=>{action();trial.refresh();el('close').click()}
  row.append(button)
  return button
 }
 const toggle=add('motionSwitch',()=>trial.cycle())
 const camera=add('motionCamera',()=>{
  const angle=el('inspectAngle') as HTMLSelectElement
  angle.value='three';angle.dispatchEvent(new Event('change'))
  el('inspectMech').click()
 })
 camera.textContent='跟随 / 斜前方'
 const demo=add('motionDemo',()=>{
  if(trial.playing){trial.playing=false;return}
  const rate=trial.rate
  el('reset').click()
  trial.playing=true
  trial.rate=rate||1
 })
 const slow=add('motionSlow',()=>{trial.rate=trial.rate===.35?1:.35})
 const pause=add('motionPause',()=>{trial.rate=trial.rate===0?1:0})
 const kicker=document.querySelector<HTMLElement>('.practiceKicker')!
 trial.refresh=()=>{
  game.dataset.motion=trial.mode
  kicker.textContent=(trial.playing?'DEMO':'VANGUARD')+' / '+(trial.mode==='d4'?'D4':trial.mode==='m3'?'M3':motion.enabled?'M1+2':'BASE')+(trial.rate===0?' Ⅱ':trial.rate<1?' ×.35':'')
  toggle.textContent=trial.fourWay&&trial.mode==='d4'?'D4 · 自然 → A 原版':trial.fourWay&&trial.mode==='m3'?'C · M3 → D4 自然':trial.threeWay?(trial.mode==='m3'?'C · M3 → A 原版':trial.mode==='m12'?'B · M1 + M2 → C M3':'A · 原版 → B M1 + M2'):motion.enabled?'B · M1 + M2 → A 原版':'A · 原版 → B 新版'
  toggle.setAttribute('aria-pressed',String(motion.enabled))
  demo.textContent=trial.playing?'停止演示':'复位并自动演示'
  slow.textContent=trial.rate===.35?'恢复原速':'慢放 ×0.35'
  pause.textContent=trial.rate===0?'继续':'定格'
 }
 trial.refresh()
}
