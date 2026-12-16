import * as T from 'three';
import {mountBattle,type PracticeReview} from './main';
import {r43Visual,installReview} from './vanguard-lab/driver';
import {SceneScope} from './scene-scope';
import {createMech,poseMech} from './mech';
import {createBastion} from './bastion/rig';
import {RetreatController} from './astra/backstep';
import {createAircraft} from './vehicle';
import {refine} from './astra/refine';
import {MotionTrial,installTrial,runPaces,type RunPace} from './astra/motion-trial';
import {vanguardVisual,createVanguardAircraft} from './vanguard-astra';
import {poseStudy} from './astra/balance';
import {refitFlightR4} from './astra/flight';
import {matchShoulders,packNose} from './astra/flight-07';
import {refitFlightR5} from './astra/flight-r5';
import {refitFlightR6,refitFlightR7,type R6Study} from './astra/flight-r6';

// Dedicated development entry. Neither the production scene nor game.html imports this adapter.
const route=new URL(location.href);
const r43=route.searchParams.get('model')==='r43';
const review:PracticeReview={rate:route.searchParams.get('slow')==='1'?.3:1};
const bastionMode=route.searchParams.get('model')==='bastion';
const action=route.searchParams.get('action');
const bastionReview=bastionMode&&(action==='idle'||action==='fire'||action==='demo')&&route.searchParams.get('battle')!=='1';
review.bastionDemo=bastionReview&&action==='demo';
const legacy=route.searchParams.get('model')==='legacy';
const flightAstra=!legacy&&route.searchParams.get('airframe')==='astra';
const flightR2=!legacy&&route.searchParams.get('airframe')==='r2';
const flightR3=!legacy&&route.searchParams.get('airframe')==='r3';
const flightR4=!legacy&&route.searchParams.get('airframe')==='r4';
const flightR5=!legacy&&route.searchParams.get('airframe')==='r5';
const flightR6=!legacy&&route.searchParams.get('airframe')==='r6';
const flightR7=!legacy&&route.searchParams.get('airframe')==='r7';
const flight07=!legacy&&route.searchParams.get('airframe')==='07';
const motionMode=route.searchParams.get('motion');
const trial=flight07&&(motionMode==='m12'||motionMode==='m3'||motionMode==='d4')?new MotionTrial(motionMode!=='m12',motionMode==='d4'):undefined;
const pace=route.searchParams.get('pace');if(trial?.fourWay&&pace&&Object.hasOwn(runPaces,pace))trial.setPace(pace as RunPace);

const studyParam=route.searchParams.get('study');const study:R6Study=studyParam==='hull'||studyParam==='engine'||studyParam==='magazine'?studyParam:'combined';
const gray=!legacy&&route.searchParams.get('gray')==='1';
function reviewAircraft(){const plane=flight07?createVanguardAircraft():createAircraft(false,flightR5||(!flightR2&&!flightR3&&!flightR4&&!flightAstra)?'legacy':flightR3?'astra-r3':flightR2?'astra-r2':'astra');if(flightR4)refitFlightR4(plane);if(flightR5)refitFlightR5(plane);if(flightR6)refitFlightR6(plane,study);if(flightR7)refitFlightR7(plane);if(gray){const material=new T.MeshStandardMaterial({color:0xb9c0c7,roughness:.72,metalness:.08});plane.traverse(o=>{if(o instanceof T.Mesh){if(o.material instanceof T.MeshBasicMaterial)return;if(/markings|panel-lines|panel-seams|insignia|identification|access-panels|service-panels/i.test(o.name)){o.visible=false;return;}o.material=material;}});}return plane;}
// Prevent the review URL from becoming a Hub launch; a full test match can still be started in the Lab.
for(const key of ['deploy','prepare','army','rival','sim','course'])route.searchParams.delete(key);
mountBattle(new SceneScope(),route,r43?r43Visual(review,route.searchParams):bastionMode?{frame:'bastion',review:bastionReview?review:undefined,create:createMech,pose:poseMech,createRetreat:()=>new RetreatController(),createPlayable:()=>createBastion(!matchMedia('(pointer:coarse)').matches)}:trial?{...vanguardVisual,trial,aircraft:gray?reviewAircraft:vanguardVisual.aircraft}:flight07?{...vanguardVisual,backstepPreview:motionMode==='backstep',aircraft:reviewAircraft}:legacy?{create:createMech,pose:poseMech}:{create:()=>refine(createMech(),false),pose:poseStudy,aircraft:flightAstra||flightR2||flightR3||flightR4||flightR5||flightR6||flightR7||flight07||gray?reviewAircraft:undefined,matchForms:flight07?matchShoulders:undefined,packForm:flight07?packNose:undefined});
const game=document.querySelector<HTMLElement>('#game')!;
game.dataset.vanguardModel=legacy?'legacy':flight07?'astra-07':'astra-06.1';
game.dataset.airframe=flight07?'07':flightR7?'r7':flightR6?'r6':flightR5?'r5':flightR4?'r4':flightR3?'r3':flightR2?'r2':flightAstra?'astra':'legacy';
const title=document.querySelector<HTMLElement>('#panelTitle')!;
title.textContent=legacy?'Vanguard Lab · Legacy':flight07?'Vanguard Lab · Astra 07':'Vanguard Lab · Astra 06.1';
const panel=document.querySelector<HTMLElement>('#panel')!;
const section=document.createElement('section');
section.className='labQuick';
const h=document.createElement('h3');
h.textContent=legacy?'MODEL: PRODUCTION BASELINE':flight07?'MODEL: ASTRA 07':'MODEL: ASTRA 06.1';
const switcher=document.createElement('button');
switcher.type='button';switcher.id='vanguardModelSwitch';
switcher.textContent=legacy?'Switch to Astra 06.1 (reset)':'Switch to legacy Vanguard (reset)';
switcher.onclick=()=>{const next=new URL(location.href);if(legacy)next.searchParams.delete('model');else next.searchParams.set('model','legacy');location.assign(next.href);};
const bastion=document.createElement('button');
bastion.type='button';
bastion.id='bastionLab';
bastion.textContent='VF-02 BASTION · 独立变形预览 ↗';
bastion.onclick=()=>location.assign('./bastion.html');
const bastionDuel=document.createElement('button');bastionDuel.type='button';bastionDuel.textContent='VANGUARD vs BASTION · 实战 ↗';bastionDuel.onclick=()=>location.assign('./game.html?prepare=1&rival=bastion');
const bastionPlayable=document.createElement('button');bastionPlayable.id='bastionPlayable';bastionPlayable.type='button';bastionPlayable.textContent='VF-02 BASTION · 驾驶体验 ↗';bastionPlayable.onclick=()=>location.assign('./game-astra.html?model=bastion');
const vanguard=document.createElement('button');
vanguard.id='vanguardLab';vanguard.type='button';
vanguard.textContent='VF-01 VANGUARD · R4.3 独立变形预览 ↗';
vanguard.onclick=()=>location.assign('./vanguard.html');
const driver=document.createElement('button');
driver.id='vanguardPlayable';driver.type='button';
driver.textContent='VF-01 VANGUARD · R4.3 驾驶训练 ↗';
driver.onclick=()=>location.assign('./game-astra.html?model=r43');
section.append(h,driver,vanguard,bastionPlayable,bastionDuel,bastion,switcher);
if(!legacy){const flight=document.createElement('button');flight.type='button';flight.id='airframeSwitch';flight.textContent=flightAstra?'Flight: ASTRA R1 · switch to legacy (reset)':'Flight: LEGACY · switch to ASTRA R1 (reset)';flight.onclick=()=>{const next=new URL(location.href);if(flightAstra)next.searchParams.delete('airframe');else next.searchParams.set('airframe','astra');location.assign(next.href);};section.append(flight);}
if(!legacy){const r2=document.createElement('button');r2.type='button';r2.id='airframeR2Switch';r2.textContent=flightR2?'Flight: ASTRA R2 · switch to legacy (reset)':'Flight: switch to ASTRA R2 (reset)';r2.onclick=()=>{const next=new URL(location.href);next.searchParams.delete('gray');if(flightR2)next.searchParams.delete('airframe');else next.searchParams.set('airframe','r2');location.assign(next.href);};section.append(r2);if(flightR2){const g=document.createElement('button');g.type='button';g.textContent=gray?'R2: painted skin (reset)':'R2: gray model (reset)';g.onclick=()=>{const next=new URL(location.href);if(gray)next.searchParams.delete('gray');else next.searchParams.set('gray','1');location.assign(next.href);};section.append(g);}}
if(!legacy){const b=document.createElement('button');b.type='button';b.id='airframeR3Switch';b.textContent=flightR3?'Flight: ASTRA R3 · switch to legacy (reset)':'Flight: switch to ASTRA R3 (reset)';b.onclick=()=>{const next=new URL(location.href);next.searchParams.delete('gray');if(flightR3)next.searchParams.delete('airframe');else next.searchParams.set('airframe','r3');location.assign(next.href);};section.append(b);if(flightR3){const g=document.createElement('button');g.type='button';g.textContent=gray?'R3: painted skin (reset)':'R3: gray model (reset)';g.onclick=()=>{const next=new URL(location.href);if(gray)next.searchParams.delete('gray');else next.searchParams.set('gray','1');location.assign(next.href);};section.append(g);}}
if(!legacy){const b=document.createElement('button');b.type='button';b.id='airframeR4Switch';b.textContent=flightR4?'Flight: ASTRA R4 · compare R1 (reset)':'Flight: switch to ASTRA R4 (reset)';b.onclick=()=>{const next=new URL(location.href);next.searchParams.delete('gray');next.searchParams.set('airframe',flightR4?'astra':'r4');location.assign(next.href);};section.append(b);if(flightR4){const g=document.createElement('button');g.type='button';g.textContent=gray?'R4: painted skin (reset)':'R4: gray model (reset)';g.onclick=()=>{const next=new URL(location.href);if(gray)next.searchParams.delete('gray');else next.searchParams.set('gray','1');location.assign(next.href);};section.append(g);}}
if(!legacy){const b=document.createElement('button');b.type='button';b.id='airframeR5Switch';b.textContent=flightR5?'Flight: R5 · compare original (reset)':'Flight: switch to R5 (reset)';b.onclick=()=>{const next=new URL(location.href);if(flightR5)next.searchParams.delete('airframe');else next.searchParams.set('airframe','r5');location.assign(next.href);};section.append(b);if(flightR5||(!flightAstra&&!flightR2&&!flightR3&&!flightR4)){const g=document.createElement('button');g.type='button';g.textContent=gray?'Painted model (reset)':'Gray model (reset)';g.onclick=()=>{const next=new URL(location.href);if(gray)next.searchParams.delete('gray');else next.searchParams.set('gray','1');location.assign(next.href);};section.append(g);}}
if(!legacy){const b=document.createElement('button');b.type='button';b.id='airframeR6Switch';b.textContent=flightR6?'Flight: R6 · compare original (reset)':'Flight: switch to R6 (reset)';b.onclick=()=>{const next=new URL(location.href);next.searchParams.delete('study');if(flightR6)next.searchParams.delete('airframe');else next.searchParams.set('airframe','r6');location.assign(next.href);};section.append(b);}
if(!legacy){const b=document.createElement('button');b.type='button';b.id='airframeR7Switch';b.textContent=flightR7?'Flight: R7 · compare R6 (reset)':'Flight: switch to R7 (reset)';b.onclick=()=>{const next=new URL(location.href);next.searchParams.delete('study');next.searchParams.set('airframe',flightR7?'r6':'r7');location.assign(next.href);};section.append(b);}
if(!legacy){const b=document.createElement('button');b.type='button';b.id='airframe07Switch';b.textContent=flight07?'Flight: ASTRA 07 · compare R7 (reset)':'Flight: switch to ASTRA 07 (reset)';b.onclick=()=>{const next=new URL(location.href);next.searchParams.delete('study');next.searchParams.set('airframe',flight07?'r7':'07');location.assign(next.href);};section.append(b);}
const escort=document.createElement('button');escort.type='button';escort.id='r7WingmanReview';escort.textContent='R7 WINGMAN · formation review';escort.onclick=()=>location.assign('./wingman.html');section.append(escort);
const motionStudio=document.createElement('button');motionStudio.type='button';motionStudio.textContent='MOTION STUDIO · 全身关键帧 D';motionStudio.onclick=()=>location.assign('./motion.html');section.append(motionStudio);
const naturalTrial=document.createElement('button');naturalTrial.type='button';naturalTrial.textContent='D4 · 自然跑步实战测试';naturalTrial.onclick=()=>location.assign('./game-astra.html?airframe=07&motion=d4');section.append(naturalTrial);
const backstep=document.createElement('button');backstep.type='button';backstep.textContent=motionMode==='backstep'?'BACKSTEP · 返回普通训练':'BACKSTEP · 锁敌后撤专用训练';backstep.onclick=()=>location.assign('./game-astra.html?airframe=07'+(motionMode==='backstep'?'':'&motion=backstep'));section.append(backstep);
panel.querySelector('.panelHead')?.insertAdjacentElement('afterend',section);
if(r43){
 game.dataset.vanguardModel='vf01-r43';game.dataset.airframe='07';title.textContent='Vanguard Lab · R4.3';
 h.textContent='VF-01 VANGUARD R4.3';
 switcher.textContent='旧版 Astra 07 · 驾驶对照 ↗';switcher.onclick=()=>location.assign('./game-astra.html?airframe=07');
 section.replaceChildren(h,vanguard,switcher,bastionPlayable,bastionDuel);
 installReview(game,review,route.searchParams);
}
if(trial&&!bastionMode&&!r43)installTrial(section,game,trial);
if(bastionMode){
 if(bastionReview){
  review.run?.(action==='fire'?10:0);
  if(route.searchParams.get('camera')==='close')game.querySelector<HTMLInputElement>('#inspectMech')!.click();
 }
 game.dataset.vanguardModel='bastion-r3';game.dataset.airframe='bastion';title.textContent='BASTION Lab · R3';h.textContent='VF-02 BASTION R3 / FIELD TEST';
 const back=document.createElement('button');back.type='button';back.textContent='VF-01 VANGUARD · 驾驶体验 ↗';back.onclick=()=>location.assign('./game-astra.html?airframe=07');
 section.replaceChildren(h,back,bastion);
 const field=document.createElement('button');field.type='button';field.textContent='VF-02 BASTION · 实战测试 ↗';field.onclick=()=>location.assign('./game-astra.html?model=bastion&battle=1&camera=battle');section.insertBefore(field,back);section.insertBefore(bastionDuel,back);
 const portrait=document.querySelector<HTMLElement>('#heroHud .cl-portrait')!;portrait.replaceChildren(Object.assign(document.createElement('span'),{textContent:'VF-02'}));portrait.classList.add('bastionIdentity');portrait.setAttribute('aria-label','BASTION');
 const desktopHint=document.querySelector<HTMLElement>('.battleKeys')!;desktopHint.innerHTML='<kbd>LMB / C</kbd> Load (hold) · <kbd>E</kbd> Drop · <kbd>RMB / F</kbd> Hold aim · release Full Salvo · <kbd>G</kbd> Skill · <kbd>Q</kbd> Upgrade · <kbd>1–5</kbd> Toggle units';
 const formation=document.querySelector<HTMLButtonElement>('#formationDemo')!;formation.disabled=true;
  document.querySelector('.practiceKicker')!.textContent='BASTION / TRAINING';
}
