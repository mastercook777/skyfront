import {SceneScope} from './scene-scope';
import {continuousHubTilt} from './hangar-motion';
type PermissionOrientation=typeof DeviceOrientationEvent & {requestPermission?:()=>Promise<'granted'|'denied'>};
export function installHubTilt(root:HTMLElement,button:HTMLButtonElement,reduce:MediaQueryList,touch:boolean,scope=new SceneScope()){
 let lastDraw=0;const tracker=continuousHubTilt();
 let enabled=false,allowed=false,pending=false,target={x:0,y:0},current={x:0,y:0};
 const sensor=typeof DeviceOrientationEvent==='undefined'?null:DeviceOrientationEvent as PermissionOrientation;
 const eligible=()=>touch&&!!sensor&&window.isSecureContext&&!reduce.matches;
 const paint=(x:number,y:number)=>{
  root.style.setProperty('--hub-tilt-x',x.toFixed(2)+'px');root.style.setProperty('--hub-tilt-y',y.toFixed(2)+'px');
  root.style.setProperty('--hub-bay-x',(-x*.60).toFixed(2)+'px');root.style.setProperty('--hub-bay-y',(-y*.70).toFixed(2)+'px');
  root.style.setProperty('--hub-ui-yaw',(x*1.6).toFixed(2)+'deg');root.style.setProperty('--hub-ui-pitch',(-y*1.75).toFixed(2)+'deg');
 };
 const reset=()=>{lastDraw=0;tracker.reset();target={x:0,y:0};current={x:0,y:0};paint(0,0);};
 const receive=(e:DeviceOrientationEvent)=>{
  if(!enabled||document.hidden||reduce.matches||e.beta===null||e.gamma===null||!Number.isFinite(e.beta)||!Number.isFinite(e.gamma))return;
  const legacy=(window as Window & {orientation?:number}).orientation;
  const angle=screen.orientation?.angle??(typeof legacy==='number'?legacy:0);
  target=tracker.sample(e.beta,e.gamma,angle,root.dataset.rotation==='clockwise');root.dataset.tilt='live';
 };
 const off=()=>{enabled=false;window.removeEventListener('deviceorientation',receive);reset();button.setAttribute('aria-pressed','false');button.title='Enable motion parallax';root.dataset.tilt='off';};
 const sync=()=>{button.hidden=!eligible();if(!eligible())off();};
 button.addEventListener('click',async()=>{
  if(!eligible()||pending)return;if(enabled){off();return;}pending=true;
  try{if(!allowed&&sensor?.requestPermission){allowed=await sensor.requestPermission()==='granted';if(!allowed){root.dataset.tilt='denied';button.title='Motion access denied';return;}}else allowed=true;
   if(!scope.active||!eligible()||document.hidden)return;reset();enabled=true;button.setAttribute('aria-pressed','true');root.dataset.tilt='waiting';button.title='Disable motion parallax';scope.events(window).addEventListener('deviceorientation',receive);
  }catch{root.dataset.tilt='unavailable';button.title='Motion access unavailable';}finally{pending=false;}
 });
 if(typeof reduce.addEventListener==='function')scope.events(reduce).addEventListener('change',sync);else{reduce.addListener(sync);scope.own(()=>reduce.removeListener(sync));}scope.own(off);scope.events(document).addEventListener('visibilitychange',()=>{reset();if(enabled)root.dataset.tilt='waiting';});scope.events(window).addEventListener('pagehide',off);sync();
 return {reset,draw(now=performance.now()){
  if(!enabled||document.hidden||reduce.matches)return {x:0,y:0};
  // Same time constant as .16 at 24 Hz, independent of display cadence.
  const dt=lastDraw?Math.max(0,Math.min(80,now-lastDraw)):1000/24;lastDraw=now;
  const a=1-Math.pow(.84,dt/(1000/24));
  const approach=(v:number,t:number)=>Math.abs(t-v)<.005?t:v+(t-v)*a;
  const x=approach(current.x,target.x),y=approach(current.y,target.y);
  if(x!==current.x||y!==current.y){current={x,y};paint(x,y);}return current;
 }};
}