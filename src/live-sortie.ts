import type {DepartureLink} from './departure-link';
import {sortieSkip} from './sortie-skip';
import {productionCommsProfile} from './comms-profile';
import {bounded,decodeAssetImage,fetchOpeningAudio,releaseAssetImage} from './asset-network';
import {revealScene} from './scene-transit';
import {BattlePreviewAudio,warningDurationValid} from './battle-sortie-audio';
import {BATTLE_GO,BATTLE_BEAT,battleShot,battleOptics} from './battle-sortie-timeline';
import {EntryFrameClock} from './live-entry-clock';
import {LIVE_REVEAL,LIVE_END,entryCloudOpacity,entrySkyOpacity} from './live-entry-pose';
import {renderHubExit,renderLaunchVeil} from './battle-sortie-optics';
import {renderGuide,renderThrottle} from './sortie-clearance';
import {launch as launchVanguard} from './op-v2/catapult';
import {prepareLaunch,renderLayeredLaunch} from './sortie-launch';
import {catapultImpact,prelitLaunchThrust,LAUNCH_END,SORTIE_SHOTS} from './sortie-timeline';
import {SortieAnimatic} from './sortie-animatic';
import {readTrack,writeTrack} from './op-local-audio';
import {C06,C06_END,C07_BLEND,C07_SETTLE,C07_WARNING,C08_WARNING,c06Enabled,c07Enabled,c08Enabled,c06Alarm,c06ActualTime,c06SceneTime,r12CompositionEnabled,cutinExitOpacity} from './comms-sortie-timing';
import {audioContext} from './runtime-audio';
const base=import.meta.env.BASE_URL;
const TRACK='op/audio/break-through-r2-take1.mp3',KEY='battle-sortie-official-5d2c337c268ff4d846d340e72d04025b0932c9fb';
const img=(path:string)=>{const i=new Image();i.src=base+path;return i;};
export class LiveSortie{
 readonly root=document.createElement('section');
 private readonly stage=document.createElement('div');
 private readonly skyGroup=document.createElement('div');
 private readonly plate=document.createElement('img');
 private readonly back=this.canvas();private air=this.canvas();private readonly veil=this.canvas();private readonly paint=this.canvas();private readonly cloud=this.canvas();
 private readonly skip=sortieSkip();
 private link?:DepartureLink;
 private mix=0;
 get fromDeck(){return !!this.link;}
 private disposed=false;private fromHub=false;private soundEnabled=true;private musicPending=false;private gestureResume=false;private lateMusicOffset=BATTLE_GO;
 private readonly c06:boolean;
 private readonly c07:boolean;
 private readonly c08:boolean;
 private readonly diagonal:boolean;
 private readonly impactPolish:boolean;
 private readonly reduceMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
 private readonly go:number;
 private readonly end:number;
 private readonly audio:BattlePreviewAudio;
 private readonly throttleCut=this.canvas();
 private readonly standbyFrame=this.canvas();
 private readonly guideEnd=this.canvas();
 private standbyPrepared=false;
 private standbyTick=-1;
 private throttleSeen=false;
 actualTime(t:number){return this.c06&&t>=0?c06ActualTime(t):t;}
 // Read the current hardware position, even when a render frame took time.
 voiceClock(){return this.active&&this.playing&&this.clock&&this.audio.running?this.audio.time:null;}
 private assets:ReturnType<LiveSortie['images']>|null=null;
 private animatic:SortieAnimatic|null=null;
 private preparePromise:Promise<boolean>|null=null;
 private audioPromise:Promise<void>|null=null;
 private alarmPromise:Promise<void>|null=null;private skyFrozen=false;
 private readonly visualClock=new EntryFrameClock();private rawTime=0;private trackBuffer:AudioBuffer|null=null;private alarmBuffer:AudioBuffer|null=null;private trackReady=false;private playing=false;private generation=0;private time=0;private wall=0;private clock=false;private waiting=0;private skipRequested=false;
 active=false;music=false;
 constructor(private game:HTMLElement,enabled=productionCommsProfile().enabled,private campaign=false){
  if(campaign)enabled=false;
  this.c06=enabled&&c06Enabled();this.c07=enabled&&c07Enabled();this.c08=enabled&&c08Enabled();this.diagonal=enabled&&r12CompositionEnabled();this.impactPolish=this.c08&&productionCommsProfile().pool==='r12'&&new URL(location.href).searchParams.get('impact')!=='legacy';this.go=this.c06?C06.go:BATTLE_GO;this.end=this.c06?C06_END:LIVE_END;this.audio=new BattlePreviewAudio(this.end,this.go);
  this.root.id='live-sortie';if(this.diagonal)this.root.dataset.composition='diagonal';this.root.hidden=true;this.root.setAttribute('aria-label','Battle sortie');this.stage.className='live-sortie-stage';
  this.air.addEventListener('webglcontextlost',e=>{e.preventDefault();this.game.dataset.sortieSkyContextLost='true';if(this.active&&this.time<LIVE_REVEAL)this.skipRequested=true;});
  this.plate.alt='';this.plate.hidden=true;this.skyGroup.className='live-sortie-sky';this.skyGroup.hidden=true;this.skyGroup.append(this.plate,this.back,this.air,this.veil);this.stage.append(this.skyGroup,this.paint,this.cloud);
  this.skip.onclick=()=>{this.skipRequested=true;};
  this.throttleCut.className='c06-throttle-cut';this.throttleCut.hidden=true;this.root.append(this.stage,this.throttleCut);game.append(this.root);
 }
 private canvas(){const c=document.createElement('canvas');c.width=1280;c.height=720;c.hidden=true;return c;}
 private images(){return {guide:img('op/sortie/guide-painted.webp'),cockpit:img('op/cockpit-frame.webp'),grip:img('op/sortie/throttle-grip.webp'),consoleArt:img('op/sortie/throttle-console.webp'),plane:img(this.campaign?'op/direction/airframe.webp':'op/sortie/plane-layer.webp'),sky:img('op/sortie/sky-hd.webp'),launchBase:img(this.campaign?'op/direction/astern.webp':'op/sortie/tunnel-painted.webp'),hubBay:img('hub/service-bay-p5.webp'),hubRoom:img('hub/bridge-foreground-p10.webp'),operator:img('op/title/operator-p3.10-open.webp'),releaseReady:img('op/sortie/release-ready.webp'),releasePressed:img('op/sortie/release-pressed.webp')};}
 prewarm(){
  if(!this.preparePromise){
   const assets=this.assets??=this.images();
   this.preparePromise=bounded(Promise.all(Object.values(assets).map(decodeAssetImage)),22000).then(()=>{this.game.dataset.sortieWarmHits=String(Object.values(assets).filter(i=>i.dataset.assetSource==='warm-cache').length);return true;}).catch(()=>{this.preparePromise=null;this.assets=null;return false;});
  }
  this.prewarmAudio();
  return this.preparePromise;
 }
 private prewarmAudio(){
  if(!this.alarmPromise)this.alarmPromise=(async()=>{try{const b=await fetchOpeningAudio(base+'op/audio/sortie-alert-b-bs05.wav');const original=await bounded(this.audio.decode(b,warningDurationValid),12000);this.alarmBuffer=this.c06?c06Alarm(original,audioContext(),this.c07,this.c08):original;}catch{/* no substituted alarm */}})();
  if(!this.audioPromise)this.audioPromise=Promise.all([
   this.alarmPromise,
   (async()=>{try{let b:Blob|null=null;try{b=await bounded(readTrack(KEY),1200);}catch{}if(b?.size!==4034603)b=await fetchOpeningAudio(base+TRACK);if(b.size!==4034603)throw Error('Track size');this.trackBuffer=await bounded(this.audio.decode(b,d=>Math.abs(d-178.8)<.35),15000);void writeTrack(b,KEY).catch(()=>{});}catch{/* silent fallback */}})()
  ]).then(()=>{if(!this.disposed)this.attachAvailableAudio();else this.audio.dispose();});
 }
 /** Standalone field review uses the same decoded production battle track, without a false launch cinematic. */
 startFieldMusic(){if(this.active||this.music)return;this.musicPending=true;this.lateMusicOffset=this.go;this.prewarmAudio();this.resumeOnGesture();}
 setMix(enabled:boolean,volume:number,musicScale=1){this.soundEnabled=enabled;this.mix=enabled?volume*.48*musicScale:0;this.link?.mix(this.mix);this.audio.setMix(enabled?volume:0,enabled?volume*.48*musicScale:0);if(enabled)this.resumeOnGesture();}
 begin(fromHub=false,link?:DepartureLink){
  this.cancel();this.fromHub=fromHub;this.active=true;this.musicPending=true;this.root.hidden=false;this.game.dataset.sortieActive='true';this.game.dataset.sortiePhase='loading';this.game.dataset.sortieOptics='single-edge-veil';this.game.style.setProperty('--sortie-hud','0');
  for(const e of [this.paint,this.air,this.back,this.plate,this.veil,this.cloud,this.skyGroup])e.hidden=true;this.skyGroup.style.opacity='1';this.skyFrozen=false;delete this.game.dataset.sortieSkySnapshot;this.paint.style.opacity='1';
  this.standbyPrepared=false;this.standbyTick=-1;delete this.game.dataset.sortieStandbyThrust;delete this.game.dataset.sortieLaunchThrust;delete this.game.dataset.sortieThrottleMotionSeen;this.throttleSeen=false;delete this.game.dataset.sortieThrottleSeen;delete this.game.dataset.sortieTransitionSeen;delete this.game.dataset.sortieImpactSeen;delete this.game.dataset.sortieThrottleGreenSeen;delete this.game.dataset.sortieDustSeen;if(this.c07)this.game.dataset.sortieImpactMode=this.impactPolish?'translation':'legacy-scale';
  this.stage.style.transform='';this.throttleCut.style.transform='';this.throttleCut.style.opacity='';if(this.c07)this.game.dataset.sortieWarningCount=String(this.c08?C08_WARNING.length:C07_WARNING.length);
  this.skipRequested=false;this.waiting=performance.now();this.wall=this.waiting;this.time=0;this.rawTime=0;this.visualClock.reset();const g=++this.generation;
  if(link){
   // The Hub has already played every launch cue. Enter the real map
   // directly at the existing descent, or use the normal skip end frame.
   this.link=link;this.musicPending=false;this.music=true;link.mix(this.mix);
   this.game.dataset.sortieAudio='carried';
   this.game.dataset.sortieSource='flight-deck';
   this.skipRequested=link.skipped;this.playing=true;this.time=LIVE_REVEAL;
   return;
  }
  // The Hub owns SKIP through the dive. Only an independent cinematic
  // needs a button here. Never mount or focus it over the live map.
  this.root.append(this.skip);this.skip.focus({preventScroll:true});
  delete this.game.dataset.sortieSource;
  // Resume from the trusted confirmation gesture before awaiting assets.
  const unlocked=this.soundEnabled?bounded(this.audio.resume(),900).then(()=>true).catch(()=>false):Promise.resolve(false);
  const visuals=this.prewarm();
  void Promise.all([visuals,unlocked,bounded(this.alarmPromise!,650).catch(()=>{})]).then(([ok,clock])=>{
   if(g!==this.generation||!this.active)return;
   if(!ok){this.skipRequested=true;return;}
   try{const a=this.assets!;this.animatic??=new SortieAnimatic(this.air,a.sky,this.plate,this.veil,this.back,a.consoleArt,a.releaseReady,a.releasePressed,true,true);prepareLaunch(matchMedia('(pointer:coarse)').matches);this.animatic.render('formation',.35,16.96385);
    if(this.c06){renderLayeredLaunch(this.standbyFrame.getContext('2d')!,a.plane,a.sky,a.launchBase,0,0,matchMedia('(pointer:coarse)').matches,true,this.c07,this.c08,undefined,this.diagonal);this.standbyPrepared=true;if(this.c07)renderGuide(this.guideEnd.getContext('2d')!,a.guide,1,false,1);renderThrottle(this.throttleCut.getContext('2d')!,a.guide,a.cockpit,a.consoleArt,a.grip,0,false);}
   }
   catch{this.skipRequested=true;return;}
   this.audio.setAlarm(this.alarmBuffer);this.audio.use(this.trackBuffer);this.trackReady=!!this.trackBuffer;
   if(this.skipRequested)return;
   // Autoplay may be blocked in a new document. Never gate launch.
   this.clock=clock&&!!this.audio.running&&this.soundEnabled&&!!(this.alarmBuffer||this.trackBuffer);this.wall=performance.now();this.playing=true;
   this.game.dataset.sortieAudio=this.clock?'running':this.soundEnabled?'deferred':'muted';
   this.rawTime=this.time=0;
   if(this.clock){this.audio.playAt(0,true,0);this.music=this.trackReady;}
   this.renderEarly(0);revealScene();

  });
 }
 // Rejoin the already-running sequence, never replay the warning from zero.
 private attachAvailableAudio(){
  if(this.disposed||!this.soundEnabled||!this.audio.running||!this.musicPending)return;
  if(this.active){
   if(!this.playing||this.skipRequested)return;
   if(this.clock&&(!this.trackBuffer||this.music||this.rawTime<this.go))return;
   if(!this.alarmBuffer&&!this.trackBuffer)return;
   this.audio.setAlarm(this.alarmBuffer);this.audio.use(this.trackBuffer);
   this.audio.playAt(this.rawTime,true,.15);this.clock=true;this.music=!!this.trackBuffer;this.trackReady=!!this.trackBuffer;
   this.game.dataset.sortieAudio='running';
  }else if(this.trackBuffer&&!this.music){
   this.audio.use(this.trackBuffer);this.audio.playAt(this.lateMusicOffset,true,.22);this.music=true;
   this.game.dataset.sortieAudio='running';
  }
 }
 resumeOnGesture(){
  if(!this.soundEnabled||!this.musicPending||this.gestureResume)return;
  if(this.audio.running){this.attachAvailableAudio();return;}
  this.gestureResume=true;
  void bounded(this.audio.resume(),900).then(()=>this.attachAvailableAudio(),()=>{}).finally(()=>{this.gestureResume=false;});
 }
 // Return time to the existing game RAF; no independent animation loop.
 advance(now:number){
  if(!this.active)return LIVE_END;
  if(this.skipRequested||!this.playing&&now-this.waiting>8500)return LIVE_END;
  if(!this.playing)return -1;
  if(this.link){
   const dt=Math.max(0,Math.min(.1,(now-this.wall)/1000));this.wall=now;
   if(this.game.dataset.sortiePhase==='live-entry')this.time=Math.min(LIVE_END,this.time+dt);
   return this.time;
  }
  if(this.clock&&!this.audio.running)this.clock=false;
  if(!this.clock||!this.music&&this.rawTime>=this.go)this.attachAvailableAudio();
  const dt=Math.max(0,(now-this.wall)/1000);this.wall=now;
  if(this.clock&&this.audio.running)this.rawTime=Math.max(this.rawTime,this.audio.time);else this.rawTime=Math.min(this.end,this.rawTime+Math.min(.1,dt));
  this.time=this.visualClock.advance(this.c06?c06SceneTime(this.rawTime):this.rawTime,dt,this.diagonal?BATTLE_GO+.075:undefined);return this.time;
 }
 render(t:number){
  this.game.dataset.sortiePhase=t<LIVE_REVEAL?'cinematic':'live-entry';
  if(this.link){
   this.link.drawCloud(this.cloud,t-LIVE_REVEAL);
   revealScene();return;
  }
  if(t>=LIVE_REVEAL&&this.skip.isConnected)this.skip.remove();
  if(this.c06){this.game.dataset.sortieActualTime=this.actualTime(t).toFixed(3);this.game.dataset.sortieGreen=String(t>=BATTLE_GO);if(t>=BATTLE_GO)this.throttleCut.hidden=true;
   if(this.c07){const u=this.actualTime(t)-C06.go;this.stage.style.transform='';this.throttleCut.style.transform='';this.throttleCut.style.opacity='';if(u>=0&&u<.42){this.game.dataset.sortieImpactSeen='true';if(!this.reduceMotion&&!this.impactPolish){const k=Math.exp(-u*9)*(1-Math.min(1,u/.42)),dx=-.78*k*Math.cos(u*36),dy=.34*k*Math.cos(u*27);this.stage.style.transform='translate('+dx+'%,'+dy+'%) scale('+(1+.032*k)+')';}}}}
  if(t<LIVE_REVEAL){
   this.renderEarly(t);
   // Snapshot while the submitted WebGL pixels are still valid.
   if(t>=LIVE_REVEAL-.00002)this.freezeSky();
  }else{
   this.paint.style.opacity=String(entrySkyOpacity(t));this.paint.hidden=false;
   this.cloud.hidden=false;
  }
  if(t>=LIVE_REVEAL-.54){const opacity=entryCloudOpacity(t)*.82;this.cloud.hidden=false;this.cloud.style.opacity='1';this.animatic?.drawEntryCloud(this.cloud.getContext('2d')!,t-LIVE_REVEAL+.54,opacity);}
 }
 private freezeSky(){
  if(this.skyFrozen)return;
  const c=this.paint.getContext('2d')!;c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';c.filter='none';
  c.fillStyle='#a7c7dc';c.fillRect(0,0,1280,720);
  if(!this.plate.hidden&&this.plate.complete&&this.plate.naturalWidth)c.drawImage(this.plate,0,0,1280,720);
  if(!this.back.hidden)c.drawImage(this.back,0,0,1280,720);
  c.drawImage(this.air,0,0,1280,720);if(!this.veil.hidden)c.drawImage(this.veil,0,0,1280,720);
  this.paint.style.opacity='1';this.paint.hidden=false;this.skyGroup.hidden=true;this.skyFrozen=true;this.game.dataset.sortieSkySnapshot='true';
 }
 private renderEarly(time:number){
  const a=this.assets;if(!a)return;
  if(this.c06&&time<BATTLE_GO){const t=this.actualTime(time),c=this.paint.getContext('2d')!;this.skyGroup.hidden=true;this.cloud.hidden=true;this.paint.hidden=false;this.paint.style.opacity='1';this.air.hidden=this.veil.hidden=this.back.hidden=this.plate.hidden=true;
   if(t<C06.standby){renderGuide(c,a.guide,Math.min(1,Math.max(0,(t-.76)/2.25)),false,Math.min(1,t/C06.standby));this.game.dataset.sortieShot='warning';}
   else{if(this.diagonal&&this.standbyPrepared){const tick=Math.floor(t*24);if(tick!==this.standbyTick){this.standbyTick=tick;renderLayeredLaunch(this.standbyFrame.getContext('2d')!,a.plane,a.sky,a.launchBase,0,this.reduceMotion?0:time,matchMedia('(pointer:coarse)').matches,true,this.c07,this.c08,undefined,true);}this.game.dataset.sortieStandbyThrust=String(prelitLaunchThrust(0,true));}if(this.standbyPrepared){c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.drawImage(this.standbyFrame,0,0);if(this.c07&&t<C06.standby+C07_BLEND){const x=Math.max(0,Math.min(1,(t-C06.standby)/C07_BLEND)),q=x*x*(3-2*x),zoom=this.reduceMotion?1:1+.035*q;this.game.dataset.sortieTransitionSeen='true';c.save();c.globalAlpha=1-q;c.translate(640,360);c.scale(zoom,zoom);c.drawImage(this.guideEnd,-640,-360);c.restore();}}else renderLayeredLaunch(c,a.plane,a.sky,a.launchBase,0,t,matchMedia('(pointer:coarse)').matches,true,this.c07,this.c08,undefined,this.diagonal);this.game.dataset.sortieShot='red-standby';}
   if(t>=(this.diagonal?C06.pilot:C06.throttle)){if(!this.throttleSeen){this.throttleSeen=true;this.game.dataset.sortieThrottleSeen='true';}this.throttleCut.hidden=false;const p=.70*Math.max(0,Math.min(1,(t-C06.throttle)/(C06.go-C06.throttle-(this.c07?.14:0))));if(p>.05)this.game.dataset.sortieThrottleMotionSeen='true';renderThrottle(this.throttleCut.getContext('2d')!,a.guide,a.cockpit,a.consoleArt,a.grip,p,false);if(this.c07&&!this.reduceMotion&&!this.impactPolish){const u=t-(C06.go-.14);if(u>=0){const k=Math.exp(-u*15);this.throttleCut.style.transform='translate('+(.5*Math.cos(u*42)*k)+'%,'+(.7*k)+'%) scale('+(1+.025*k)+')';}}}
   return;
  }
  let visual=time;if(this.c06&&time>=BATTLE_GO&&time<BATTLE_GO+10*BATTLE_BEAT){const u=time-BATTLE_GO;visual=u<C06.flight?BATTLE_GO+2*BATTLE_BEAT+u/C06.flight*4*BATTLE_BEAT:BATTLE_GO+6*BATTLE_BEAT+(u-C06.flight)/(10*BATTLE_BEAT-C06.flight)*4*BATTLE_BEAT;}
  const {shot,progress}=battleShot(visual),id=shot.id,opt=battleOptics(visual),live=id==='flight'||id==='dive',overlap=id==='flight'&&opt.blend<.999,c=this.paint.getContext('2d')!;
  if(this.c06||this.campaign)this.game.dataset.sortieShot=id;
  // Lifeline uses U4's paired tail and exterior plates with their own rig.
  // Map to the original battle clock through the overlap with live flight.
  if(this.campaign&&(id==='launch'||overlap)){
   launchVanguard(c,a.launchBase,a.guide,a.plane,a.sky,opt.launch*(LAUNCH_END-SORTIE_SHOTS[5].at),true);
  }
  this.skyGroup.hidden=!live;this.skyGroup.style.opacity='1';this.cloud.hidden=opt.cloud<=.001;this.cloud.style.opacity='1';this.paint.hidden=live&&!overlap;this.paint.style.opacity=overlap?String(1-opt.blend):'1';this.air.hidden=!live;this.veil.hidden=!live;if(!live){this.back.hidden=true;this.plate.hidden=true;}
  if(id==='menu'||id==='standby'){renderGuide(c,a.guide,opt.red,false,opt.guideCamera);if(opt.red<.2){c.fillStyle='rgba(3,9,16,'+(.19*(1-opt.red/.2))+')';c.fillRect(0,0,1280,720);}if(opt.menu>.001&&!this.fromHub)renderHubExit(c,a.hubBay,a.hubRoom,a.operator,opt.menu);}
  else if(id==='clearance')renderGuide(c,a.guide,1,true,opt.guideCamera);
  else if(id==='throttle')renderThrottle(c,a.guide,a.cockpit,a.consoleArt,a.grip,progress,true);
  else if(id==='launch'&&!this.campaign){const impact=this.impactPolish?{elapsed:this.actualTime(time)-C06.go,motion:!this.reduceMotion}:undefined;renderLayeredLaunch(c,a.plane,a.sky,a.launchBase,opt.launch,time,matchMedia('(pointer:coarse)').matches,false,this.c07,this.c08,impact,this.diagonal);if(this.diagonal)this.game.dataset.sortieLaunchThrust=String(prelitLaunchThrust(opt.launch,false));if(impact&&catapultImpact(impact.elapsed).dust>.05)this.game.dataset.sortieDustSeen='true';if(this.c07){const u=this.actualTime(time)-C06.go;if(u>=0&&(u<C07_SETTLE||(!this.diagonal&&!this.game.dataset.sortieThrottleGreenSeen&&u<.45))){this.throttleCut.hidden=false;this.game.dataset.sortieThrottleGreenSeen='true';this.throttleCut.style.opacity=String(this.diagonal?cutinExitOpacity(this.actualTime(time)):Math.max(.18,1-Math.pow(u/C07_SETTLE,2)));renderThrottle(this.throttleCut.getContext('2d')!,a.guide,a.cockpit,a.consoleArt,a.grip,.86,true);if(!this.reduceMotion){if(this.impactPolish){const hit=catapultImpact(u);this.throttleCut.style.transform='translate('+(hit.x/640*100)+'%,'+(hit.y/360*100)+'%)';}else{const k=Math.exp(-u*18);this.throttleCut.style.transform='translate('+(-.7*k)+'%,'+(.6*k)+'%) scale('+(1+.025*k)+')';}}}}}
  else if(id==='flight'){const q=.35+.65*progress;this.animatic?.render('formation',q,16.07306+(18.61817-16.07306)*q);if(overlap&&!this.campaign)renderLayeredLaunch(c,a.plane,a.sky,a.launchBase,opt.launch,time,matchMedia('(pointer:coarse)').matches,false,this.c07,this.c08);if(opt.cloud>.001)renderLaunchVeil(this.cloud.getContext('2d')!,progress,opt.cloud*.24);}
  else if(id==='dive')this.animatic?.render('descent',Math.min(.499999,progress),18.61817+(20.31690-18.61817)*progress);
 }
 finish(){
  if(!this.active)return;
  // Skipping before clearance starts the approved music once at its head;
  // normal completion leaves the very same scheduled source playing.
  if((!this.playing||this.time<BATTLE_GO)&&this.audio.running&&this.trackBuffer){this.audio.use(this.trackBuffer);this.audio.playAt(this.go,true);this.music=true;}
  this.lateMusicOffset=this.playing&&this.time>=BATTLE_GO?this.end:this.go;
  this.releaseVisuals();this.active=false;this.root.hidden=true;revealScene();delete this.game.dataset.sortieActive;this.game.dataset.sortiePhase='playing';this.game.style.removeProperty('--sortie-hud');this.generation++;
 }
 private releaseVisuals(){this.skip.remove();this.stage.style.transform='';this.throttleCut.style.transform='';this.throttleCut.style.opacity='';this.throttleCut.hidden=true;this.stage.style.backgroundColor='';// Retain the single sky renderer across rematches. No context loss, canvas resize or GPU teardown at handoff.
  for(const e of [this.paint,this.air,this.back,this.plate,this.veil,this.cloud,this.skyGroup])e.hidden=true;this.skyGroup.style.opacity='1';this.playing=false;this.clock=false;}
 cancel(){this.link?.dispose();this.link=undefined;this.generation++;this.audio.stop();this.music=false;this.musicPending=false;if(this.active)this.releaseVisuals();this.active=false;this.root.hidden=true;delete this.game.dataset.sortieActive;delete this.game.dataset.sortiePhase;this.game.style.removeProperty('--sortie-hud');}
 dispose(){this.disposed=true;this.cancel();this.animatic?.dispose();this.animatic=null;for(const i of Object.values(this.assets??{}))releaseAssetImage(i);this.assets=null;this.trackBuffer=null;this.alarmBuffer=null;this.audio.dispose();}
 visibility(visible:boolean){if(this.active)this.wall=performance.now();if(this.link)this.link.visibility(visible);else void this.audio.visibility(visible);}
 fadeDeparture(){this.link?.fade();this.musicPending=false;this.audio.retire();this.music=false;}
 stopMusic(){this.link?.fade();this.musicPending=false;if(this.music){this.audio.fadeStop();this.music=false;}}
}
