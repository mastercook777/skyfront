import type * as T from 'three';
import type {SceneScope} from './scene-scope';
import type {buildBay} from './hangar-stage';
import type {createLift} from './hangar-lift';
import type {batchParkedRig} from './hangar-performance';
import {conversionPose,formDuration,type createTransfer} from './hangar-transfer';
import {departureAt,ease} from './departure-time';
import {launchDeck} from './departure-deck';
import {frameDeparture} from './departure-camera';
import {departureSound} from './departure-sound';
import './hangar-departure.css';

type Setup={
 scope:SceneScope;app:HTMLElement;renderer:T.WebGLRenderer;camera:T.PerspectiveCamera;
 bay:ReturnType<typeof buildBay>;lift:ReturnType<typeof createLift>;
 transfer:ReturnType<typeof createTransfer>;parked:ReturnType<typeof batchParkedRig>;
 cutIn:boolean;duck:(active:boolean)=>void;busy:()=>boolean;pause:()=>void;resume:()=>void;interfaceAt:(t:number)=>void;
};
export function installDeparture({scope,app,renderer,camera,bay,lift,transfer,parked,cutIn,duck,busy,pause,resume,interfaceAt}:Setup){
 const deck=launchDeck(bay.scene),sound=departureSound();
 const reel=document.createElement('div');
 reel.className='departure-reel';reel.hidden=true;
 reel.innerHTML='<button class="dep-back">‹ HUB</button><div class="dep-controls" hidden><button>PLAY</button><input type="range" min="0" step=".01" aria-label="Preview time"><button class="dep-cut">2D</button></div>';
 app.append(reel);
 const controls=reel.querySelector<HTMLElement>('.dep-controls')!;
 const range=controls.querySelector('input')!,play=controls.querySelector('button')!;
 const back=reel.querySelector('button')!;
 const toggle=controls.querySelector<HTMLButtonElement>('.dep-cut')!;
 const inserts=['ready','pressed'].map(frame=>{
  const image=scope.image(new Image());
  image.src=import.meta.env.BASE_URL+'op/sortie/release-'+frame+'.webp';
  image.alt='';image.className='dep-insert';image.hidden=true;reel.append(image);
  return image.decode().then(()=>image);
 });
 let art:HTMLImageElement[]=[];
 void Promise.all(inserts).then(images=>{art=images;}).catch(()=>{toggle.disabled=true;});
 function selectCut(enabled:boolean){
  cutIn=enabled;toggle.setAttribute('aria-pressed',String(enabled));
  toggle.textContent=enabled?'2D ON':'2D OFF';
 }
 selectCut(cutIn);
 let active=false,flight=false,playing=false,t=0,epoch=0,raf=0,finish=0;
 const styles=['ui','seat','room','zoom','x','y','red','flash'];
 function redraw(){
  const {form,height,distance,red,ignition,lock,release,flash,lateral,altitude,pitch,yaw,roll,cut,pressed}=departureAt(t,flight);
  for(const [i,image] of art.entries())image.hidden=!cutIn||!cut||i!==Number(pressed);
  const pass=ease(t,.29,1.62);
  const css=[1-ease(t,0,.32),125*ease(t,.18,1.02)+'%',1-ease(t,1.02,1.52),
   1+2.72*pass,7*(1-pass)+'%',-(1-pass)+'%',.31*red,flash];
  styles.forEach((k,i)=>app.style.setProperty('--dep-'+k,String(css[i])));
  if(t<1.6)interfaceAt(t);
  app.style.setProperty('--dep-glass',String(1-ease(t,.04,.51)));
  const pose=conversionPose(form);
  parked.enable(pose.deploy===0);
  const aircraft=transfer.sample(lift.frame,form,height,distance);
  if(aircraft){
   const {root,plumes}=aircraft;
   root.position.x=lateral;root.position.y+=altitude;
   root.rotation.set(-pitch,.05*(1-ignition)+yaw,roll,'YXZ');
   for(const [i,jet] of plumes.entries()){
    if(ignition<=0)continue;
    const length=ignition*(3.12+.19*Math.sin(37*t+i));
    jet.visible=true;jet.scale.set(1,length,1);
    jet.position.z=(lift.frame==='vanguard'?-2.15:-1.474)-.725*length;
   }
  }
  frameDeparture(camera,flight,t);
  deck.update(t,height,distance,red,ignition,camera.position,t-release,t-lock);
  renderer.setScissorTest(false);
  // Past the bore the original dock light cannot reach the aircraft.
  renderer.shadowMap.needsUpdate=distance<86;
  renderer.render(bay.scene,camera);
  range.value=String(t);
 }
 function freeze(){
  scope.cancelFrame(raf);playing=false;sound.stop();
  controls.hidden=false;play.textContent=t>=finish?'REPLAY':'PLAY';
 }
 function tick(now:number){
  if(!active||!playing)return;
  t=Math.max(0,Math.min(finish,(now-epoch)/1000));
  redraw();
  if(t>=finish)freeze();else raf=scope.frame(tick);
 }
 function run(){
  if(t>=finish)t=0;
  controls.hidden=true;playing=true;
  epoch=performance.now()-t*1000;
  if(app.dataset.hubMusic!=='muted')sound.play(t,departureAt(t,flight));
  tick(epoch+t*1000);
 }
 function exit(){
  if(!active)return;
  freeze();active=false;reel.hidden=true;delete app.dataset.departure;
  app.style.removeProperty('--dep-glass');
  styles.forEach(k=>app.style.removeProperty('--dep-'+k));
  duck(false);deck.reset();
  const aircraft=transfer.sample(lift.frame,flight?formDuration:0);
  aircraft?.root.rotation.set(0,.05,0,'XYZ');parked.enable(!flight);
  resume();
 }
 scope.events(app).addEventListener('click',e=>{
  if(active&&!reel.contains(e.target as Node)){e.preventDefault();e.stopImmediatePropagation();return;}
  if(!(e.target instanceof Element&&e.target.closest('#sortie'))||app.dataset.view==='simulator'||e.button||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
  e.preventDefault();e.stopImmediatePropagation();
  if(busy()||lift.busy||transfer.active||app.dataset.ready!=='true')return;
  pause();active=true;flight=transfer.flight;t=0;
  duck(true);toggle.hidden=flight;
  finish=departureAt(0,flight).finish;range.max=String(finish);
  app.dataset.departure=flight?'fighter':'mech';reel.hidden=false;
  back.focus({preventScroll:true});run();
 },true);
 scope.events(window).addEventListener('keydown',e=>{
  if(!active)return;
  if(e.key==='Escape'){e.preventDefault();exit();}
  if(e.code==='Space'){e.preventDefault();if(!e.repeat)playing?freeze():run();}
 });
 scope.events(reel).addEventListener('click',e=>{
  if(e.target===back)exit();
  else if(e.target===toggle){selectCut(!cutIn);redraw();}
  else if(e.target===play||e.target===reel)playing?freeze():run();
 });
 scope.events(range).addEventListener('input',()=>{t=+range.value;freeze();redraw();});
 scope.events(document).addEventListener('visibilitychange',()=>{if(document.hidden&&active)freeze();});
 scope.events(renderer.domElement).addEventListener('webglcontextlost',exit);
 scope.own(()=>{if(active)duck(false);sound.stop();deck.dispose();reel.remove();});
 return {get active(){return active;},redraw};
}
