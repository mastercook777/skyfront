import {prepareGround} from './departure-ground';
import {DepartureLink} from './departure-link';
import {sortieSkip} from './sortie-skip';
import {transitionTo} from './scene-transit';
import {HarborMusic,prepareHarborTrack,fetchHarborMaster} from './breakwater/music';
import {activateAudio,audioContext} from './runtime-audio';
import {departureBoard,roseReviewEnd} from './departure-board';
import {renderThrottle} from './sortie-clearance';
import type * as T from 'three';
import type {SceneScope} from './scene-scope';
import type {buildBay} from './hangar-stage';
import type {createLift} from './hangar-lift';
import type {batchParkedRig} from './hangar-performance';
import {apronZ,conversionPose,formDuration,type createTransfer} from './hangar-transfer';
import {departureAt,ease,rise} from './departure-time';
import {launchExhaust} from './departure-exhaust';
import {launchDeck} from './departure-deck';
import {cloudEntry,diveAt,skyCut,wingDiveAt,framePair} from './departure-dive';
import {frameDeparture} from './departure-camera';
import {departureSound,kickTakes,kickReview,foldTakes,layeredFolds,heavyFolds} from './departure-sound';
import './hangar-departure.css';

type Setup={
 scope:SceneScope;linked:boolean;veteran:boolean;app:HTMLElement;renderer:T.WebGLRenderer;camera:T.PerspectiveCamera;
 bay:ReturnType<typeof buildBay>;lift:ReturnType<typeof createLift>;
 transfer:ReturnType<typeof createTransfer>;parked:ReturnType<typeof batchParkedRig>;
 cutIn:boolean;study:string|null;grip:boolean;duck:(active:boolean)=>void;busy:()=>boolean;settleArrival:()=>void;pause:()=>void;resume:()=>void;interfaceAt:(t:number)=>void;
};
export function installDeparture({scope,linked,veteran,app,renderer,camera,bay,lift,transfer,parked,cutIn,study,grip,duck,busy,settleArrival,pause,resume,interfaceAt}:Setup){
 const harbor=()=>app.dataset.battlefield==='breakwater';
 let master:ReturnType<typeof fetchHarborMaster>|undefined;
 function warmHarbor(){
  if(linked&&harbor())master??=fetchHarborMaster();
 }
 warmHarbor();
 let takeGround=linked&&!harbor()?prepareGround(scope):null;
 const storyboard=linked||study===null&&new URL(location.href).searchParams.get('board')==='1';
 let boardOn=storyboard;
 if(storyboard){cutIn=false;grip=false;}
 let kick=!storyboard&&study===null?kickReview(new URL(location.href).searchParams.get('kick')):null;
 const exhaust=storyboard?launchExhaust(bay.scene,linked):null;
 let wing:Awaited<ReturnType<typeof transfer.wing>>|undefined;
 let wingExhaust:ReturnType<typeof launchExhaust>|undefined;
 function prepareWing(){
  void transfer.wing(lift.frame,bay.scene).then(plane=>{
   if(!scope.active||committed||t>=departureAt(0,flight).release+skyCut)return;
   wing=plane;
   wingExhaust=launchExhaust(bay.scene,true,wingDiveAt);
  }).catch(e=>console.warn('Wing aircraft unavailable',e));
 }
 function flyWing(run:number){
  if(!wing||!wingExhaust||run<skyCut)return;
  framePair(camera,run);
  const {root,plumes}=wing,p=wingDiveAt(run);
  root.visible=run<=cloudEntry+.18;
  root.position.set(p.lateral,rise+1.45+p.altitude,apronZ+p.distance);
  root.rotation.set(-p.pitch,p.yaw,p.roll,'YXZ');
  const light=lift.frame==='bastion';
  if(!light)root.translateY(-3.32);
  for(const [i,jet] of plumes.entries()){
   const length=2.8+.16*Math.sin(36*run+i);
   jet.visible=true;jet.scale.set(1,length,1);
   jet.position.z=(light?-2.15:-1.474)-.725*length;
  }
  wingExhaust.update(run,root,plumes,light,camera.position);
 }
 const deck=launchDeck(bay.scene,linked?camera:undefined),sound=departureSound(study,kick,linked,veteran,!harbor());
 scope.events(app).addEventListener('battlefieldchange',()=>{
  sound.selectTrack(!harbor());
  warmHarbor();
  if(harbor()){takeGround?.();takeGround=null;}
  else if(linked&&!takeGround)takeGround=prepareGround(scope);
 });
 const reel=document.createElement('div');
 reel.className='departure-reel';reel.hidden=true;
 reel.innerHTML='<button class="dep-back">‹ HUB</button><div class="dep-controls" hidden><button>PLAY</button><input type="range" min="0" step=".01" aria-label="Preview time"><button class="dep-cut">2D</button></div>';
 app.append(reel);
 const controls=reel.querySelector<HTMLElement>('.dep-controls')!;
 const range=controls.querySelector('input')!,play=controls.querySelector('button')!;
 const back=reel.querySelector('button')!;
 const skip=linked?sortieSkip():null;
 let target='',committed=false,suspendedAt=0;
 const cloud=linked?document.createElement('canvas'):null;
 if(skip&&cloud){
  cloud.className='dep-board';cloud.width=1280;cloud.height=720;cloud.hidden=true;
  back.hidden=true;reel.append(cloud,skip);
 }
 const toggle=controls.querySelector<HTMLButtonElement>('.dep-cut')!;
 const inserts=(storyboard?[]:['ready','pressed']).map(frame=>{
  const image=scope.image(new Image());
  image.src=import.meta.env.BASE_URL+'op/sortie/release-'+frame+'.webp';
  image.alt='';image.className='dep-insert';image.hidden=true;reel.append(image);
  return image.decode().then(()=>image);
 });
 let art:HTMLImageElement[]=[];
 void Promise.all(inserts).then(images=>{art=images;}).catch(()=>{cutIn=false;});
 const panel=document.createElement('div'),lever=document.createElement('canvas');
 panel.className='dep-throttle';panel.hidden=true;
 lever.width=1280;lever.height=720;panel.append(lever);reel.prepend(panel);
 const ctx=lever.getContext('2d');
 let throttle:HTMLImageElement[]=[];
 let requested=false;
 function loadThrottle(){
  if(requested)return;
  requested=true;
  void Promise.all(['sortie/guide-painted','cockpit-frame','sortie/throttle-console','sortie/throttle-grip'].map(async name=>{
   const img=scope.image(new Image());
   img.src=import.meta.env.BASE_URL+'op/'+name+'.webp';
   await img.decode();return img;
  })).then(images=>{throttle=images;if(active&&!playing)redraw();}).catch(()=>{grip=false;requested=false;selectCut(cutIn);});
 }
 function selectCut(enabled:boolean){
  if(storyboard){
   toggle.textContent=boardOn?'看纯 3D':'看分镜';
   toggle.setAttribute('aria-label',toggle.textContent);
   toggle.setAttribute('aria-pressed',String(boardOn));return;
  }
  if(grip)loadThrottle();
  cutIn=enabled;toggle.setAttribute('aria-label','Cycle cockpit inserts');
  toggle.textContent=enabled&&!flight?(grip?'2D + PUSH':'2D'):grip?'PUSH':'3D';
 }
 let active=false,flight=false,playing=false,t=0,epoch=0,raf=0,finish=0;
 let until=Infinity,request=0;
 const weightReview=['F2',...heavyFolds];
 const takes=study&&weightReview.includes(study)?weightReview:
  study&&(layeredFolds.includes(study)||study==='M1')?[...layeredFolds,'M1']:foldTakes;
 let take=study?takes.indexOf(study):-1;
 const lab=document.createElement('div');
 if(take>=0){
  lab.className='dep-lab';
  lab.innerHTML='<button aria-label="上一条">‹</button><button></button><button aria-label="下一条">›</button><button>完整出击</button><a>试听页</a>';
  const [prev,replay,next,full]=lab.querySelectorAll('button');
  function updateTake(){
   replay.textContent='▶ '+takes[take];
   lab.querySelector('a')!.href=import.meta.env.BASE_URL+'sfx-lab/index.html?rev=341#'+takes[take];
  }
  async function audition(step:number,whole=false){
   if(!active||flight)return;
   freeze();
   const ticket=request;
   if(app.dataset.hubMusic!=='muted'){
    take=(take+step+takes.length)%takes.length;
    const link=new URL(location.href);
    link.searchParams.set('fold',takes[take]);
    history.replaceState(history.state,'',link);
   }
   updateTake();
   if(app.dataset.hubMusic==='muted'){replay.textContent='请先在 HUB 开声音';return;}
   replay.textContent=takes[take]+' …';
   const ready=await sound.switchFold(takes[take]);
   if(!scope.active||!active||ticket!==request||document.hidden)return;
   if(!ready){replay.textContent='重试 '+takes[take];return;}
   updateTake();
   t=whole?0:departureAt(0,false).lock-.45;
   until=whole?Infinity:t+2.45;
   run();
  }
  for(const [button,step] of [[prev,-1],[replay,0],[next,1],[full,0]] as const)
   scope.events(button).addEventListener('click',()=>void audition(step,button===full));
  updateTake();
  reel.append(lab);
 }
 // Keep the cinematic clean. Pause or finish to inspect the cue groups.
 let effectsOnly=false;
 const chapters=document.createElement('div');
 const stamp=document.createElement('output');
 const board=storyboard?departureBoard(scope,reel,()=>{if(active&&!playing)redraw();},veteran):null;
 function selectPilot(next:boolean){
  if(!linked||active||next===veteran)return;
  veteran=next;board?.selectPilot(next);sound.selectPilot(next);
 }
 if(board&&!linked){
  reel.classList.add('dep-story');
  if(veteran)reel.classList.add('dep-bastion');
  controls.insertBefore(stamp,toggle);
  chapters.className='dep-chapters';chapters.hidden=true;
  const spans=[[-4.46,.80],[-4.36,roseReviewEnd],[-2.04,-.61],[-.92,.66]];
  ['三镜连播','01  Rose',veteran?'02  Bastion':'02  Ash','03  推杆','全片'].forEach((label,i)=>{
   const button=document.createElement('button');
   button.textContent=label;chapters.append(button);
   scope.events(button).addEventListener('click',()=>{
    const {release}=departureAt(0,flight);
    t=i===4?0:release+spans[i][0];until=i===4?Infinity:release+spans[i][1];
    run();
   });
  });
  reel.append(chapters);
 }else if(!linked&&study===null){
  chapters.className='dep-chapters';
  chapters.hidden=true;
  chapters.innerHTML='<button aria-pressed="false">仅音效</button><button>进场</button><button>升台</button><button>变形</button><button>弹射</button><button>全片</button>';
  const [solo,...parts]=chapters.querySelectorAll('button');
  scope.events(solo).addEventListener('click',()=>{
   effectsOnly=!effectsOnly;
   solo.setAttribute('aria-pressed',String(effectsOnly));
  });
  parts.forEach((button,i)=>scope.events(button).addEventListener('click',()=>{
   const {lock,release}=departureAt(0,flight);
   const [from,to]=[[0,lock-2.25],[lock-2.48,lock+.38],[lock-.45,lock+2],
    [release-1.99,finish],[0,finish]][i];
   t=from;until=to;run();
  }));
  if(kick){
   const row=document.createElement('div');
   row.className='dep-kicks';
   const labels={R4:'原版',K1:'K1 重击',K2:'K2 加速'};
   for(const id of kickTakes){
    const button=document.createElement('button');
    button.textContent=labels[id];
    button.setAttribute('aria-pressed',String(id===kick));
    scope.events(button).addEventListener('click',()=>{
     kick=id;
     const url=new URL(location.href);
     url.searchParams.set('kick',id);
     history.replaceState(history.state,'',url);
     for(const b of row.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b===button));
     const {release}=departureAt(0,flight);
     t=release-1.9;until=release+2.16;run();
    });
    row.append(button);
   }
   chapters.append(row);
  }
  reel.append(chapters);
 }
 selectCut(cutIn);
 const styles=['ui','seat','room','zoom','x','y','red','flash'];
 function redraw(){
  const beat=departureAt(t,flight);
  const {form,height,red,ignition,lock,release,hit,inset,throttle:travel,cut,pressed}=beat;
  const run=t-release;
  const {distance,lateral,altitude,pitch,yaw,roll}=linked&&run>=skyCut?diveAt(run):beat;
  const flash=linked?Math.max(beat.flash,ease(run,skyCut-.12,skyCut)*(1-ease(run,skyCut,skyCut+.3))):beat.flash;
  if(board){
   board.draw(t,release,boardOn);
   if(!playing)stamp.textContent=t.toFixed(2)+' s';
  }
  for(const [i,image] of art.entries())image.hidden=!cutIn||!cut||i!==Number(pressed);
  panel.hidden=!(grip&&inset>0&&throttle.length&&ctx);
  if(!panel.hidden&&ctx){
   renderThrottle(ctx,throttle[0],throttle[1],throttle[2],throttle[3],travel,ignition>0);
   panel.style.transform='translateX('+((1-inset)*105)+'%)';
   panel.style.opacity=String(Math.min(1,inset*2));
  }
  const pass=ease(t,.29,1.62);
  const css=[1-ease(t,0,.32),125*ease(t,.18,1.02)+'%',1-ease(t,1.02,1.52),
   1+2.72*pass,7*(1-pass)+'%',-(1-pass)+'%',.31*red,flash+.105*hit];
  styles.forEach((k,i)=>app.style.setProperty('--dep-'+k,String(css[i])));
  if(t<1.6)interfaceAt(t);
  app.style.setProperty('--dep-glass',String(1-ease(t,.04,.51)));
  const pose=conversionPose(form);
  parked.enable(pose.deploy===0);
  const aircraft=transfer.sample(lift.frame,form,height,distance);
  if(aircraft){
   const {root,plumes}=aircraft;
   // Once below the last bank, never show the engines through a second
   // gap as the camera goes in. The detached wakes still disperse.
   if(linked&&run>cloudEntry+.18)root.visible=false;
   root.position.x=lateral;root.position.y+=altitude;
   root.rotation.set(-pitch,.05*(1-ease(t,release-1.12,release-.37))+yaw,roll,'YXZ');
   if(veteran&&linked&&run>=skyCut){
    // Rotate the folded fuselage about its flight pivot, not the mech feet.
    root.position.y+=3.32;
    root.translateY(-3.32);
   }
   for(const [i,jet] of plumes.entries()){
    if(ignition<=0)continue;
    const length=ignition*(3.12+1.6*hit+.19*Math.sin(37*t+i));
    jet.visible=true;jet.scale.set(1,length,1);
    jet.position.z=(lift.frame==='vanguard'?-2.15:-1.474)-.725*length;
   }
  }
  frameDeparture(camera,flight,t,linked);
  if(veteran&&linked&&run>=skyCut){
   // Give both outboard racks clearance during the bank, then follow the
   // leading cloud sheet into the same handoff frame as the shared camera.
   camera.translateZ(3.2*(1-ease(run,2.91,3.87)));
   camera.updateMatrixWorld(true);
  }
  if(veteran&&run> -2.35&&run<1.18){
   // Keep the wide wing fences inside frame before the camera turns broadside.
   const clearance=ease(run,-2.35,-1.05)*(1-ease(run,.34,1.18));
   camera.translateZ(.85*clearance);
   camera.updateMatrixWorld(true);
  }
  if(veteran&&run>0&&run<.66){
   // Camera lags the deck loading, then recovers before the fly-by.
   const weight=Math.sin(Math.PI*run/.66)**2;
   camera.translateZ(.30*weight);
   camera.translateY(-.115*weight);
   camera.updateMatrixWorld(true);
  }
  if(wing)flyWing(run);
  if(aircraft)exhaust?.update(t-release,aircraft.root,aircraft.plumes,lift.frame==='vanguard',camera.position);
  else exhaust?.reset();
  deck.update(t,height,distance,red,ignition,camera.position,t-release,t-lock);
  renderer.setScissorTest(false);
  // Past the bore the original dock light cannot reach the aircraft.
  renderer.shadowMap.needsUpdate=distance<86;
  renderer.render(bay.scene,camera);
  if(cloud)scope.departureLink?.drawCloud(cloud,t-finish);
  range.value=String(t);
 }
 function freeze(){
  request++;until=Infinity;scope.cancelFrame(raf);playing=false;sound.stop();
  if(board)stamp.textContent=t.toFixed(2)+' s';
  chapters.hidden=false;controls.hidden=false;play.textContent=t>=finish?'REPLAY':'PLAY';
 }
 function commit(skipped:boolean){
  if(!active||committed||!target)return;
  committed=true;playing=false;scope.cancelFrame(raf);
  if(skip)skip.hidden=true;
  if(skipped)scope.departureLink?.skip();
  else scope.departureLink?.cue();
  if(scope.departureLink)scope.departureLink.ground=takeGround?.();
  sound.stop();
  transitionTo(target);
 }
 function tick(now:number){
  if(!active||!playing)return;
  t=Math.max(0,Math.min(until,finish,(now-epoch)/1000));
  redraw();
  if(linked){
   scope.departureLink?.cue();
   if(t>=finish){commit(false);return;}
  }
  if(t>=Math.min(until,finish))freeze();else raf=scope.frame(tick);
 }
 function run(){
  request++;if(t>=finish)t=0;
  chapters.hidden=true;controls.hidden=true;playing=true;
  epoch=performance.now()-t*1000;
  if(app.dataset.hubMusic!=='muted')sound.play(t,departureAt(t,flight),effectsOnly,kick);
  tick(epoch+t*1000);
 }
 function exit(){
  if(!active)return;
  effectsOnly=false;
  if(!board)chapters.querySelector('button')?.setAttribute('aria-pressed','false');
  freeze();active=false;reel.hidden=true;delete app.dataset.departure;
  app.style.removeProperty('--dep-glass');
  styles.forEach(k=>app.style.removeProperty('--dep-'+k));
  duck(false);exhaust?.reset();deck.reset();
  const aircraft=transfer.sample(lift.frame,flight?formDuration:0);
  aircraft?.root.rotation.set(0,.05,0,'XYZ');parked.enable(!flight);
  resume();
 }
 function start(href?:string,pointer=false,inPoint=0){
  if(active||app.dataset.view==='simulator')return;
  settleArrival();
  if(busy()||lift.busy||transfer.active||app.dataset.ready!=='true')return;
  selectPilot(lift.frame==='bastion');
  board?.retry();
  pause();active=true;flight=transfer.flight;
  // A cockpit cut enters after the Hub UI has cleared, before lift travel.
  t=inPoint;
  lab.hidden=flight;duck(true);selectCut(cutIn);
  finish=departureAt(0,flight).finish;range.max=String(finish);
  app.dataset.departure=flight?'fighter':'mech';reel.hidden=false;
  if(linked){
   target=href??app.querySelector<HTMLAnchorElement>('#sortie')!.href;
   activateAudio();
   scope.departureLink=new DepartureLink(departureAt(0,flight).release,harbor()?undefined:sound.track,app.dataset.hubMusic==='muted',lift.frame,inPoint);
   if(harbor())prepareWing();
   if(harbor())try{
    const ctx=audioContext(),gain=ctx.createGain();
    scope.departureLink.launchHarbor(new HarborMusic(ctx,gain,prepareHarborTrack(master),app.dataset.hubMusic==='muted'));
    master=undefined;
   }catch{/* An unavailable audio device must not block the flight. */}
  }
  if(skip&&pointer)(document.activeElement as HTMLElement|null)?.blur();
  else (skip??back).focus({preventScroll:true});
  run();
 }
 scope.events(app).addEventListener('click',e=>{
  if(active&&!reel.contains(e.target as Node)){e.preventDefault();e.stopImmediatePropagation();return;}
  if(!(e.target instanceof Element&&e.target.closest('#sortie'))||app.dataset.view==='simulator'||e.button||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
  if(linked&&app.dataset.ready!=='true')return;
  e.preventDefault();e.stopImmediatePropagation();
  start(undefined,e.detail>0);
 },true);
 scope.events(window).addEventListener('keydown',e=>{
  if(!active)return;
  if(linked){
   if(e.key==='Escape'||e.code==='Space'){e.preventDefault();if(!e.repeat)commit(true);}
   return;
  }
  if(e.key==='Escape'){e.preventDefault();exit();}
  if(e.code==='Space'){e.preventDefault();if(!e.repeat)playing?freeze():run();}
 });
 scope.events(reel).addEventListener('click',e=>{
  if(skip){if(e.target instanceof Node&&skip.contains(e.target))commit(true);return;}
  if(e.target===back)exit();
  else if(board&&e.target===toggle){boardOn=!boardOn;selectCut(false);redraw();}
  else if(e.target===toggle){
   const full=grip&&!flight&&!cutIn&&art.length>0;
   grip=full||(!grip&&!cutIn);selectCut(full);redraw();
  }
  else if(e.target===play||e.target===reel)playing?freeze():run();
 });
 scope.events(range).addEventListener('input',()=>{t=+range.value;freeze();redraw();});
 scope.events(document).addEventListener('visibilitychange',()=>{
  if(!active||committed)return;
  if(!linked){if(document.hidden)freeze();return;}
  if(document.hidden){suspendedAt=performance.now();scope.cancelFrame(raf);}
  else if(suspendedAt){
   activateAudio();epoch+=performance.now()-suspendedAt;suspendedAt=0;raf=scope.frame(tick);
  }
 });
 scope.events(renderer.domElement).addEventListener('webglcontextlost',()=>linked?commit(true):exit());
 scope.own(()=>{if(active&&!committed)duck(false);sound.stop();exhaust?.dispose();wingExhaust?.dispose();wing?.root.removeFromParent();deck.dispose();reel.remove();});
 return {get active(){return active;},redraw,selectPilot,start};
}
