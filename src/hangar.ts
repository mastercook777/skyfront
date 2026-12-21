import {wayfarer} from './wayfarer';
import {refitCamera} from './refit-camera';
import {campaignRelease} from './campaign-release';
import {sceneCanvas} from './scene-webgl';
import './hangar-briefing.css';
import {installMrMenu} from './hangar-mr';
import * as T from 'three';
import {bounded,decodeAssetImage,prewarmBattle,prewarmFlightDeck} from './asset-network';
import {revealScene,prefetchScene} from './scene-transit';
import {initialMute,installHubMusic} from './hub-music';
import {bayCamera,buildBay,BAY_PITCH} from './hangar-stage';
import {batchParkedRig,instanceServiceParts,dockShadowClock,glassScissor,nextBayFrame} from './hangar-performance';
import {dockKey} from './hangar-dock-key';
import {createTransfer} from './hangar-transfer';
import {antennaTips} from './hangar-lift';
import {prepareArrivalSound} from './hangar-arrival-sound';
import {dryDock,installServiceDeck} from './hangar-service';
import {landscapeSurface} from './immersive';
import {PortraitCast} from './op-v2/portrait-cast';
import {installBridgeOfficer} from './hangar-officer';
import {TITLE_ANCHOR} from './sortie-timeline';
import {HubDisplays} from './hangar-displays';
import {HubProjection} from './hangar-projection';
import {buildLampLayers,roomLighting} from './hangar-lighting';
import {installHubFrames} from './hangar-frames';
import {installHubTilt} from './hangar-tilt';
import {installCampaignPrep} from './campaign-prep';
import {installHubConfig} from './hangar-config';
import {parseRematchLaunch,rematchHref} from './decks';
import {installHubCourses} from './hangar-courses';
import {hubBrief,type HubMode} from './hangar-modes';
declare const __SKYFRONT_VERSION__:string;
import {SceneScope} from './scene-scope';
import {PadInput,connectedPad,padKeys,padFocus,padConfirm,padClearSelection} from './gamepad';
import './gamepad.css';
// Session only: returning to edit the army must not change the active pilot.
import {parseHarbor,harborHref} from './operation';
let assignedBastion=false;
export function mountHub(scope:SceneScope,route=new URL(location.href)){
const hubRoot=document.getElementById('hangar')!;
const $=(id:string)=>(id==='hangar'?hubRoot:hubRoot.querySelector('#'+id)) as HTMLElement;
const app=$('hangar'),host=$('hangar-scene'),status=$('scene-status');
$('version').textContent='v'+__SKYFRONT_VERSION__;app.dataset.boot='module';
const touch=matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0;
function layout(){const s=landscapeSurface(window.innerWidth,window.innerHeight,touch);app.dataset.rotation=s.rotated?'clockwise':'none';app.style.width=s.width+'px';app.style.height=s.height+'px';app.style.setProperty('--physical-width',window.innerWidth+'px');return s;}
layout();
const plate=scope.image($('hangar-plate') as HTMLImageElement);
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
// Standalone and mounted arrivals share a default, including returns from battle.
const operator=route.searchParams.get('operator');
const seated=route.searchParams.get('room')!=='p9'&&
 (operator==='c2'||(operator===null&&!route.searchParams.has('bay')));
const mr=seated&&route.searchParams.get('ui')!=='p313'&&!route.searchParams.has('bay');
const mobileDock=mr&&touch;
if(mr)app.dataset.ui='mr';
const refreshFrames=installHubFrames(app,scope);
if(seated)app.dataset.briefing='c2';else delete app.dataset.briefing;
const tilt=installHubTilt(app,$('hub-tilt') as HTMLButtonElement,reduce,touch,scope);
const projection=new HubProjection($('hub-projection') as HTMLCanvasElement,$('hub-window-tint'),app,scope);
const rematch=scope.runtime?parseRematchLaunch(route.searchParams):null;
const campaignPrep=route.searchParams.get('campaignPrep')==='1';
const operations=mr&&scope.runtime&&!campaignPrep;
const pvDeck=operations&&route.searchParams.get('pvLaunch')==='deck'&&(campaignRelease||new URL(location.href).searchParams.get('preview')==='lifeline-pv');
if(pvDeck){
 app.dataset.pvDeck='true';
 // No Ready Room cue between Ash's reply and the deck klaxon.
 if(initialMute())app.dataset.hubMusic='muted';
}
const replay=operations&&route.searchParams.get('rematch')==='1'?parseHarbor(route.searchParams):null;
const warmDestination=()=>{
 if(!scope.active||campaignPrep)return;
 if(app.dataset.battlefield==='breakwater')prefetchScene('./breakwater.html?deploy=hub');
 else {prefetchScene('./game.html');if(!operations)void prewarmBattle((done,total)=>{if(scope.active)app.dataset.battlePrewarm=done+'/'+total;},()=>scope.active&&app.dataset.battlefield!=='breakwater');}
};
const carrier=campaignRelease&&campaignPrep&&route.searchParams.has('life');
const configuration=carrier?wayfarer(app,scope):campaignPrep?installCampaignPrep(app,scope,route.searchParams.has('life')):installHubConfig(app,scope,rematch?.setup,operations&&!pvDeck,replay??undefined,harbor=>{
 projection.changeMap(performance.now(),reduce.matches);
 app.dispatchEvent(new Event('battlefieldchange'));warmDestination();
});
const courseConfig=installHubCourses(app,route,id=>projection.setCourse(id,performance.now(),reduce.matches));
if(mr)installMrMenu(app,scope);
let fallbackRAF=0;
 // Start identification only after a live bay frame and clear glass; leaving
 // Hangar cancels the CSS sequence. Repeated selection/resize cannot replay it.
 function syncOpticalID(){
  const visible=app.dataset.ready==='true'&&app.dataset.view==='hangar'&&app.dataset.glass==='clear'&&app.dataset.hubArrival!=='rising';
  const next=visible?(reduce.matches?'steady':'scan'):'waiting';
  if(app.dataset.opticalId!==next)app.dataset.opticalId=next;
 }
let refreshDock=()=>{};
let settleArrival=()=>{};
function show(next:HubMode){
 if(next!=='hangar')settleArrival();
 if(mr&&app.dataset.view!==next&&!reduce.matches){
  for(const id of ['hub-system','info-title','info-copy']){
   $(id).animate([{opacity:.36,transform:'translateY(3px)'},{opacity:1,transform:'none'}],
    {duration:190,easing:'ease-out'});
  }
 }
 app.dataset.view=next;const light=roomLighting[next];app.style.setProperty('--room-brightness',String(light.brightness));app.style.setProperty('--room-saturation',String(light.saturation));
 for(const [id,value] of [['mission','operation'],['unit','hangar'],['training','simulator']] as const){const el=$(id);el.classList.toggle('active',next===value);el.setAttribute('aria-pressed',String(next===value));}
 const b=hubBrief[next];$('info-kicker').textContent=b.kicker;$('info-title').textContent=b.title;$('info-copy').textContent=b.copy;
 $('info-detail').innerHTML='<span>'+b.detail+'</span><strong>'+b.value+'</strong>';$('hub-system').textContent=b.system;
 $('hub-action').textContent=b.action;$('hub-action-sub').textContent=b.sub;($('sortie') as HTMLAnchorElement).setAttribute('href',b.href);
 configuration.mode(next);courseConfig.mode(next);projection.select(next,performance.now(),reduce.matches);syncOpticalID();refreshFrames();refreshDock();
 if(app.dataset.ready!=='true'&&!reduce.matches){scope.cancelFrame(fallbackRAF);const end=performance.now()+650;const step=(t:number)=>{projection.draw(t,false);if(t<end&&app.dataset.ready!=='true'&&!document.hidden)fallbackRAF=scope.frame(step);};fallbackRAF=scope.frame(step);}
}
$('mission').onclick=()=>show('operation');$('unit').onclick=()=>show('hangar');$('training').onclick=()=>show('simulator');
const initial=route.searchParams.get('view');
show(initial==='simulator'||initial==='operation'?initial:'hangar');
if(route.searchParams.get('loadout')==='1')configuration.open();
const duckHubMusic=pvDeck?()=>{}:installHubMusic(app,$('hub-music') as HTMLButtonElement,scope);
const hasArrival=!carrier&&!rematch&&!replay&&mr&&initial!=='operation'&&initial!=='simulator'&&route.searchParams.get('departure')!=='1';
const arrivalSound=hasArrival&&!reduce.matches?prepareArrivalSound(scope,app):null;
const hubPadHelp=document.createElement('div');hubPadHelp.id='hubPadHelp';hubPadHelp.className='pad-help';hubPadHelp.setAttribute('aria-hidden','true');hubPadHelp.innerHTML='<span>◀ ▶ / LS</span><span class="pad-help-item"><span class="pad-key" data-pad-key="A">A</span><span>SELECT</span></span><span class="pad-help-item"><span class="pad-key" data-pad-key="B">B</span><span>BACK</span></span>';app.append(hubPadHelp);
const hubPad=new PadInput();let hubPadFocused=true;
scope.events(window).addEventListener('blur',()=>{hubPadFocused=false;hubPad.reset();});
scope.events(window).addEventListener('focus',()=>{hubPadFocused=true;hubPad.reset();});
scope.events(window).addEventListener('pointerdown',()=>{hubPadFocused=true;delete app.dataset.gamepad;padClearSelection(app);});
scope.events(window).addEventListener('keydown',()=>{delete app.dataset.gamepad;padClearSelection(app);});
scope.events(document).addEventListener('visibilitychange',()=>hubPad.reset());
function hubPadFrame(){
 const p=hubPad.read(connectedPad(),!document.hidden&&hubPadFocused);
 if(!p.connected){delete app.dataset.gamepad;padClearSelection(app);}
 if(p.active&&!app.dataset.departure){app.dataset.gamepad='true';const k=padKeys;
  const shown=(id:string)=>{const node=app.querySelector<HTMLElement>('#'+id);return node&&!node.hidden?node:null;};
  const target=shown('hub-deck-choices')??shown('hub-deck')??shown('hub-course')??app;
  hubPadHelp.querySelector<HTMLElement>('.pad-help-item:last-child')!.style.display=target===app?'none':'';
  if(p.pressed(k.load)){const cancel=target.querySelector<HTMLElement>('[data-close-choices],#hub-deck-cancel,#hub-course-cancel');if(target!==app)cancel?.click();else if(campaignPrep)app.querySelector<HTMLAnchorElement>('.back')?.click();}
  else{
   if(p.pressed(k.up)||p.pressed(k.left)||p.navStep<0)padFocus(target,-1);
   else if(p.pressed(k.down)||p.pressed(k.right)||p.navStep>0)padFocus(target,1);
   else if(!target.querySelector('[data-pad-selected]'))padFocus(target,0);
   if(p.pressed(k.confirm))padConfirm(target);
  }
 }
 scope.frame(hubPadFrame);
}
scope.frame(hubPadFrame);
const displayCanvas=$('hub-displays') as HTMLCanvasElement,displays=new HubDisplays(displayCanvas,$('hub-glass') as HTMLCanvasElement);
const operatorCanvas=$('operator-live') as HTMLCanvasElement;
const operatorArt=scope.image($('operator-art') as HTMLImageElement);
const still=decodeAssetImage(operatorArt).then(()=>{app.dataset.operatorStill='ready';});
void still.catch(()=>{app.dataset.operatorStill='unavailable';});
// Reuse the approved production U4.1 Rose rig, including its worker and inline fallback.
const operatorCast=new PortraitCast(operatorCanvas,true,!seated,seated);scope.own(()=>operatorCast.dispose());
let operatorReady=false,uiTime=0;
const live=operatorCast.prepare().then(()=>{if(!scope.active)return;operatorReady=true;operatorCast.draw(TITLE_ANCHOR+uiTime,reduce.matches);app.dataset.operatorLive='ready';});
void live.catch(()=>{if(scope.active)app.dataset.operatorLive='static';});
if(seated)void installBridgeOfficer(app,scope,Promise.any([still,live]));
function drawOptics(now:number){const pose=tilt.draw(now);projection.setTilt(pose.x,pose.y);projection.draw(now,reduce.matches);syncOpticalID();}
function drawInterface(t:number){
 uiTime=t;
 if(app.dataset.room==='painted-p10')displays.draw(t,reduce.matches,app.dataset.view as HubMode,projection.drill);
 const covered=app.dataset.deck==='open'||app.dataset.coursePanel==='open';
 if(operatorReady&&!(mobileDock&&covered))operatorCast.draw(TITLE_ANCHOR+t,reduce.matches);
}
async function loadPaintedRoom(){
 // Producer accepted the P10 composition. Keep the prior vector room as an explicit comparison.
 if(route.searchParams.get('room')==='p9')return;
 const room=scope.image($('painted-room') as HTMLImageElement);
 try{
  room.src='./hub/bridge-foreground-p10.webp';
  await decodeAssetImage(room);
  if(room.naturalWidth!==1672||room.naturalHeight!==941)throw Error('Room art dimensions');
  room.hidden=false;app.dataset.room='painted-p10';
  try{displays.setGlassSource(room);}catch(e){console.warn('Observation glass mask unavailable',e);}
  try{buildLampLayers(room,$('hub-lamps-operation') as HTMLCanvasElement,$('hub-lamps-simulator') as HTMLCanvasElement);app.dataset.lampFit='source-mask';}catch(e){console.warn('Cabin lamp mask unavailable',e);app.dataset.lampFit='ambient-only';}
 }catch{app.dataset.room='vector-fallback';room.removeAttribute('src');room.hidden=true;}
}
async function loadPlate(){
 const legacy=route.searchParams.get('bay')==='p3';
 if(legacy)plate.src='./hub/service-bay-p3.webp';
 try{await decodeAssetImage(plate);app.dataset.plate=legacy?'painted-p3':'painted-p5';}catch{if(!legacy){plate.src='./hub/service-bay-p3.webp';try{await decodeAssetImage(plate);app.dataset.plate='painted-p3';}catch{app.dataset.plate='failed';}}else app.dataset.plate='failed';}
}
async function build(){
 app.dataset.boot='assets';
 const art=Promise.all([loadPaintedRoom(),loadPlate()]);
 if(operations)prewarmFlightDeck();
 // Scene art is cosmetic, not a prerequisite to playing. Cap the join;
 // late successful resources can still promote the vector fallback.
 await bounded(art,12000).catch(()=>{app.dataset.artBudget='expired';});
 if(!scope.active)return;app.dataset.boot='renderer';

 const service=seated&&!route.searchParams.has('bay');
 const powerPreference=service?'high-performance':'low-power';
 const canvas=await sceneCanvas(scope,'hub',powerPreference);
 if(!canvas||!scope.active)return;
 const renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference});scope.own(()=>{renderer.dispose();renderer.forceContextLoss();});
 renderer.setClearColor(0x000000,0);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.04;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;host.appendChild(renderer.domElement);
 const linked=operations;
 const rehearse=!campaignPrep&&(linked||mr&&route.searchParams.get('departure')==='1');
 const veteran=pvDeck?false:linked?(replay?replay.frame==='bastion':rematch?rematch.frame==='bastion':assignedBastion||route.searchParams.get('preview')==='bastion'):
  rehearse&&route.searchParams.get('pilot')==='bastion'&&(await import('./bastion-departure')).bastionReview(route,linked);
 if(!scope.active)return;
 const bay=buildBay(service,rehearse);
 const refreshShadows=dockShadowClock();
 if(mobileDock){
  scope.own(instanceServiceParts(bay.scene,bay.serviceActors,bay.boxGeo));
  renderer.shadowMap.autoUpdate=false;
 }
 app.dataset.bayDetail='standard';
 bay.scene.updateMatrixWorld(true);
 const deck=service?installServiceDeck(bay.scene,bay.mech.root,bay.mech.feet,bay.escorts):undefined;
 const transfer=deck&&bay.conversion?createTransfer(bay.conversion,deck.lift):undefined;
 if(transfer)scope.own(transfer.dispose);
 if(deck){scope.own(deck.dispose);app.dataset.bayDetail='dock';}
 app.dataset.vanguardModel=String(bay.mech.root.userData.vanguardModel);app.dataset.escortSerials=bay.escorts.map(o=>o.userData.escortSerial).join(',');displays.setModels(bay.mech.root,seated);projection.setModels(displays.diagnosticModels);let camera=bayCamera(undefined,service),raf=0,last=0,nextFrame=0,elapsed=0,frame=0,active=true;
 // Bake only after the diagnostic cameras have captured the original rig.
 if(deck)for(const escort of bay.escorts)scope.own(batchParkedRig(escort).dispose);
 const parked=deck?batchParkedRig(bay.mech.root):undefined;
 if(parked)scope.own(parked.dispose);
 // Queue material programs together. Poll only while mounted so leaving the
 // Hub during a cold start never touches an already disposed WebGL context.
 if(deck){
  const gl=renderer.getContext(),parallel=gl.getExtension('KHR_parallel_shader_compile');
  if(parallel){
   const deadline=performance.now()+3500;
   renderer.compile(bay.scene,camera);
   const pending=renderer.info.programs?.slice()??[];
   while(pending.length&&performance.now()<deadline&&!gl.isContextLost()){
    if(gl.getProgramParameter(pending[pending.length-1].program,parallel.COMPLETION_STATUS_KHR))pending.pop();
    else await new Promise<void>(resolve=>scope.later(resolve,16));
    if(!scope.active)return;
   }
  }
 }
 let departure:ReturnType<typeof import("./hangar-departure").installDeparture>|undefined;
 let tickLift=()=>{};
 let arrivalStartedAt=0;
 const inspect=carrier&&parked?refitCamera(app,scope,bay,renderer,parked,reduce):null;
 if(inspect)scope.events(app).addEventListener('inspection',()=>{if(app.dataset.ready==='true')draw()});
 const samplePoint=new T.Vector3(),chestPoint=new T.Vector3(),otherTip=new T.Vector3();
 app.dataset.pitch=String(service?dryDock.pitch:BAY_PITCH);
 function renderBay(force:boolean){
  if(mobileDock)renderer.shadowMap.needsUpdate=refreshShadows(elapsed,!!(deck?.lift.busy||transfer?.active),force);
  if(!inspect?.(camera))renderer.render(bay.scene,camera);
 }
 function draw(force=true){
  if(departure?.active)return;
  if(app.dataset.refit!=='bench')drawInterface(elapsed);
  if(app.dataset.inspect||app.dataset.refit||app.dataset.glass!=='dark')renderBay(force);
  app.dataset.frameCount=String(++frame);
 }
 scope.onSnapshot(()=>{if(active&&!document.hidden){if(departure?.active)departure.redraw();else draw();}});
 function resize(){const s=layout();refreshFrames();if(s.width<1||s.height<1)return;bayCamera(s.width/s.height,service,transfer?.pose,camera);
  placeMarker();
  const fullHD=service&&!touch;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.25,(fullHD?1920:1440)/s.width,(fullHD?1080:810)/s.height));renderer.setSize(s.width,s.height);
  if(deck&&app.dataset.room==='painted-p10'){
   const clip=glassScissor(s.width,s.height);
   renderer.setScissor(clip.x,clip.y,clip.width,clip.height);renderer.setScissorTest(true);
  }
  if(departure?.active)departure.redraw();else if(active&&!document.hidden){drawOptics(performance.now());draw();}}
 function placeMarker(){
  const alternate=deck?.lift.frame==='bastion'?deck.lift.bastion:undefined;
  const head=alternate?.getObjectByName('head')??bay.mech.head;
  // Actual antenna loft tip, not a screen offset from the face. Pick the
  // viewer-right antenna after camera projection so portrait/cover keep it right.
  const a=head.getObjectByName('astra-antenna-tip--1')!,b=head.getObjectByName('astra-antenna-tip-1')!;
  a.getWorldPosition(samplePoint).project(camera);
  b.getWorldPosition(otherTip).project(camera);
  if(otherTip.x>samplePoint.x){const swap=samplePoint.clone();samplePoint.copy(otherTip);otherTip.copy(swap);}
  chestPoint.set(0,2.65,0).project(camera);
  // Exactly the same screen-space transform is applied to the painted bay and live canvas.
  const style=getComputedStyle(app),scale=Number(style.getPropertyValue('--bay-scale')),shiftX=parseFloat(style.getPropertyValue('--bay-shift-x'))/100,shiftY=parseFloat(style.getPropertyValue('--bay-shift-y'))/100;
  const fx=.5+samplePoint.x*.5*scale+shiftX,fy=.5-samplePoint.y*.5*scale+shiftY;
  app.dataset.frameX=fx.toFixed(3);app.dataset.frameY=fy.toFixed(3);app.dataset.frameAnchor='right-antenna';app.dataset.otherAntennaX=(.5+otherTip.x*.5*scale+shiftX).toFixed(3);app.dataset.chestY=(.5-chestPoint.y*.5*scale+shiftY).toFixed(3);
  app.style.setProperty('--frame-x',(fx*100)+'%');app.style.setProperty('--frame-y',(fy*100)+'%');
 }
 let loading=false;
 if(deck&&transfer){
  const {lift}=deck;
  const marker=app.querySelector<HTMLElement>('.frame-marker')!;
  const fields=['.marker-id','strong','.marker-class','.marker-loadout'].map(s=>marker.querySelector<HTMLElement>(s)!);
  const original=fields.map(e=>e.textContent!);
  const alternate=['OPTICAL ID / 02','BASTION','HEAVY ASSAULT FRAME','DUAL GATLING / FULL SALVO'];
  const swapKey=dockKey(false),formKey=dockKey(true);
  const preview=swapKey.button,form=formKey.button;
  const formHint=document.createElement('span');
  formHint.className='mr-form-hint';
  formHint.textContent='Return to mech form to switch frames.';
  app.dataset.lift='ready';
  settleArrival=()=>{
   if(app.dataset.hubArrival!=='rising')return;
   arrivalSound?.stop();
   app.dataset.lift=lift.update(0,true);
   app.dataset.hubArrival='settled';
   refreshDock();placeMarker();syncOpticalID();
  };
  refreshDock=()=>{
   const second=lift.frame==='bastion';
   if(app.dataset.dockFrame!==lift.frame){
    app.dataset.dockFrame=lift.frame;
    if(linked)assignedBastion=second;
    configuration.updateHref();
   }
   if(!campaignPrep&&app.dataset.view==='operation'&&app.dataset.battlefield!=='breakwater')$('hub-action-sub').textContent=second?'DEPLOY BASTION':hubBrief.operation.sub;
   fields.forEach((field,i)=>field.textContent=(second?alternate:original)[i]);
   if(carrier||app.dataset.view!=='hangar')return;
   const brief=hubBrief.hangar;
   if(mr&&!campaignPrep)$('hub-action-sub').textContent=app.dataset.battlefield==='breakwater'?'BREAKWATER / 2V2':veteran&&!linked?'BASTION / CUT-IN 01':second?'DEPLOY BASTION':brief.sub;
   $('info-kicker').textContent=second?'ASSIGNED FRAME / 02':brief.kicker;
   $('info-title').textContent=second?'BASTION':brief.title;
   const busy=lift.busy||loading||transfer.active;
   if(transfer.flight)$('info-kicker').textContent='FLIGHT FORM / '+(second?'02':'01');
   if(mr){
    const state=document.createElement('span');
    state.textContent=transfer.active?'TRANSFORMING':transfer.flight?'FIGHTER':'MECH';
    const detail=second?'Heavy assault':transfer.flight?'Air superiority':'Assault frame';
    $('info-copy').replaceChildren(state,transfer.active?'':'  /  '+detail);
   }else{
    $('info-copy').textContent=second?'Heavy assault. Dual Gatlings. Full Salvo.':transfer.flight?'Flight configuration preview.':brief.copy;
   }
   formKey.set(transfer.active?'IN TRANSIT':mr?'SWITCH TO':'FORM',transfer.flight?'MECH':'FIGHTER',transfer.flight?'mech':'fighter');
   form.disabled=busy;
   preview.hidden=campaignPrep||veteran&&!linked||transfer.flight||transfer.active;
   preview.disabled=busy;
   swapKey.set(busy?(loading?'LOADING':'LIFT ACTIVE'):'SELECT',second?'VANGUARD':'BASTION','lift');
   if(!preview.isConnected)$('info-detail').replaceChildren(form,preview);
   if(mr){
    if((linked||!veteran)&&preview.hidden&&!formHint.isConnected)preview.after(formHint);
    else if(!preview.hidden)formHint.remove();
   }
  };
  const carriage=transfer;
  function advanceLift(){
   if(app.dataset.hubArrival==='rising'){
    app.dataset.lift=lift.update((performance.now()-arrivalStartedAt)/1000);
    if(!lift.busy){app.dataset.hubArrival='settled';refreshDock();placeMarker();syncOpticalID();}
    return;
   }
   if(carriage.active){
    carriage.update(lift.frame,elapsed,reduce.matches);
    app.dataset.lift=carriage.active?'transfer':carriage.flight?'flight':'ready';
    parked?.enable(carriage.pose.deploy===0);
    bayCamera(camera.aspect,true,carriage.pose,camera);
    if(!carriage.active){refreshDock();placeMarker();}
    return;
   }
   if(!lift.busy)return;
   app.dataset.lift=lift.update(elapsed,reduce.matches);
   if(!lift.busy){refreshDock();placeMarker();}
  }
  tickLift=advanceLift;
  scope.events(form).addEventListener('click',()=>{
   if(loading||lift.busy||transfer.active||app.dataset.view!=='hangar')return;
   transfer.begin(elapsed);advanceLift();refreshDock();draw();
  });
  const swapFrame=async(initial=false)=>{
   if(loading||lift.busy||transfer.active||transfer.flight||(!initial&&app.dataset.view!=='hangar'))return;
   loading=true;refreshDock();
   try{
    let other=lift.bastion;
    if(!other){
     const {createBastion}=await import('./bastion/rig');
     if(!scope.active)return;
     const rig=createBastion(true);
     rig.root.rotation.y=.05;rig.update(1);antennaTips(rig.head);transfer.register(rig);other=rig.root;
     other.updateMatrixWorld(true);
    }
    const next=lift.frame==='vanguard'?'bastion':'vanguard';
    departure?.selectPilot(next==='bastion');
    if(next==='bastion'&&linked&&new URL(location.href).searchParams.get('comms')!=='0')void import('./live-comms').then(m=>m.prewarmComms(scope,true)).catch(()=>{});
    lift.begin(next,elapsed,other);
    if(initial)lift.update(elapsed,true);
    advanceLift();draw();
   }catch(e){if(initial)throw e;console.warn('Dock switch unavailable',e);}
   finally{loading=false;if(scope.active)refreshDock();}
  }
  if(veteran){
   await swapFrame(true);
   if(!scope.active)return;
  }
  if(!campaignPrep&&(linked||!veteran))scope.events(preview).addEventListener('click',()=>void swapFrame());
  refreshDock();
 }
 function pause(){if(raf)scope.cancelFrame(raf);raf=0;last=0;nextFrame=0;}
 function loop(now:number){raf=0;if(!active||document.hidden)return;
  if(reduce.matches){drawOptics(now);drawInterface(0);return;}
  drawOptics(now);
  // Pointer capabilities should not slow down the dock on touch-capable PCs.
  const hz=app.dataset.refit==='bench'?30:app.dataset.refit||deck&&app.dataset.glass!=='dark'?60:(touch?24:30);
  if(!nextFrame||now>=nextFrame-1){
   elapsed+=last?Math.min(.16,(now-last)/1000):0;last=now;
   nextFrame=nextBayFrame(now,nextFrame,hz);
   const report=frame%(hz===60?10:5)===0;
   const pose=bay.update(elapsed,report);tickLift();
   if(report){app.dataset.crewPose=pose;app.dataset.crewDuty=bay.scene.userData.crewDuty;}
   draw(false);
  }
  raf=scope.frame(loop);}
 function start(){if(!departure?.active&&active&&!document.hidden&&!reduce.matches&&!raf)raf=scope.frame(loop);}
 if(rehearse&&deck&&transfer&&parked){
  const {installDeparture}=await import('./hangar-departure');
  if(!scope.active)return;
  departure=installDeparture({scope,linked,veteran,app,renderer,bay,camera,lift:deck.lift,transfer,parked,duck:duckHubMusic,study:route.searchParams.get('fold'),grip:route.searchParams.get('grip')==='1',cutIn:route.searchParams.get('cut')==='1',busy:()=>loading,settleArrival,pause,
   resume(){resize();start();},interfaceAt(t){drawOptics(performance.now());drawInterface(elapsed+t);}});
 }
 const arrival=hasArrival&&app.dataset.view==='hangar'&&!!deck&&!!transfer;
 if(arrival){
  app.dataset.hubArrival=reduce.matches||document.hidden?'settled':'rising';
  if(app.dataset.hubArrival==='rising'){deck.lift.beginArrival();app.dataset.lift='up';refreshDock();}
 }
 app.dataset.crewPose=bay.update(0);resize();app.dataset.ready='true';app.dataset.boot='ready';status.hidden=true;syncOpticalID();revealScene();
 // The result button is the confirmation; start the same flight-deck reel
 // from its ready scene, without needing another click in the Hub.
 if(pvDeck&&departure)departure.start('./game.html?life=1&deploy=hub&pvLaunch=deck',true,1.65);
 if(replay&&departure)departure.start(harborHref(replay));
 if(rematch&&departure)departure.start(rematchHref(rematch,'battle'));
 if(app.dataset.hubArrival==='rising'){arrivalStartedAt=performance.now();arrivalSound?.play(arrivalStartedAt);}
 scope.later(warmDestination,350);
 scope.events(window).addEventListener('resize',resize);scope.events(window).addEventListener('pagehide',pause);scope.events(window).addEventListener('pageshow',()=>{resize();start();});
 scope.events(document).addEventListener('visibilitychange',()=>{app.dataset.suspended=String(document.hidden);if(document.hidden){settleArrival();pause();}else{resize();start();}});
 const motionChanged=()=>{if(reduce.matches){pause();settleArrival();tickLift();drawOptics(performance.now());drawInterface(0);if(deck&&active&&!document.hidden)renderBay(true);}else{syncOpticalID();start();}};if(typeof reduce.addEventListener==='function')scope.events(reduce).addEventListener('change',motionChanged);else{reduce.addListener(motionChanged);scope.own(()=>reduce.removeListener(motionChanged));}
 scope.events(renderer.domElement).addEventListener('webglcontextlost',e=>{e.preventDefault();active=false;pause();settleArrival();app.dataset.ready='fallback';syncOpticalID();status.hidden=false;status.textContent='DISPLAY PAUSED · SORTIE AVAILABLE';});
 scope.events(renderer.domElement).addEventListener('webglcontextrestored',()=>{active=true;resize();app.dataset.ready='true';status.hidden=true;syncOpticalID();start();});start();
}
void build().catch(e=>{console.error('Hangar display',e);app.dataset.ready='fallback';app.dataset.boot='renderer-failed';status.hidden=false;status.textContent='3D DISPLAY UNAVAILABLE · SORTIE AVAILABLE';if(!pvDeck)revealScene();});
scope.events(window).addEventListener('resize',()=>{if(app.dataset.ready!=='true'){layout();refreshFrames();}});

}
