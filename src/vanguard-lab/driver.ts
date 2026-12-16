import type {PracticeReview,BattleMechVisual} from '../main'
import {vanguardVisual} from '../vanguard-production'
import {createR43} from './rig'
import {closedHand} from './arms'
import {createActionMotion} from './action'
import './driver.css'

function bladeLength(params:URLSearchParams){
 const value=params.get('blade')
 return value==='125'?1.25:value==='115'?1.15:1
}

export function r43Visual(review:PracticeReview,params:URLSearchParams):BattleMechVisual{
 const length=bladeLength(params)
 return {...vanguardVisual,review,createGroundMotion:()=>createActionMotion('forward',length),create:()=>{
  const m=createR43()
  closedHand(m.hands[0],-1)('empty')
  return m
 }}
}

export function installReview(game:HTMLElement,review:PracticeReview,params:URLSearchParams){
 const controls=document.createElement('div')
 controls.id='r43-actions'
 const button=(text:string,action:()=>void)=>{
  const b=document.createElement('button')
  b.type='button';b.textContent=text;b.onclick=()=>{action();b.blur()}
  controls.append(b)
  return b
 }
 const run=(action:string|null)=>review.run?.(action==='slash'?3.35:action==='fire'?9:0,action==='saber')
 button('射击',()=>run('fire'))
 button('拔刀横斩',()=>run('slash'))
 button('持剑',()=>run('saber'))
 button('清场',()=>run(null))
 const inspect=game.querySelector<HTMLInputElement>('#inspectMech')!
 const cam=button('近景',()=>inspect.click())
 function status(){
  cam.textContent=inspect.checked?'战场':'近景'
  slow.textContent=review.rate===1?'1×':'0.3×'
  slow.setAttribute('aria-pressed',String(review.rate<1))
 }
 const slow=button('',()=>{review.rate=review.rate===1?.3:1;status()})
 slow.title='切换常速与慢放'
 inspect.addEventListener('change',status)
 game.append(controls)
 const length=bladeLength(params)
 game.querySelector('.practiceKicker')!.textContent=length===1?'VF-01 R4.3 / LAB':`R4.3 / ${Math.round(length*100)}%`
 if(params.get('camera')==='close')inspect.click()
 status()
 run(params.get('action'))
}
