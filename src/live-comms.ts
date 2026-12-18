import {bastionRadio,bastionResults,sharedRoseLine} from './bastion-radio';
import {bastionFaces} from './bastion-face';
import {resultBuffer,resultVoices} from './result-voice';
import {productionCommsProfile,useBattleRadio,useDebrief} from './comms-profile';
import {fetchAssetBlob,decodeAssetImage,releaseAssetImage} from './asset-network';
import {audioContext} from './runtime-audio';
import {LIVE_REVEAL} from './live-entry-pose';
import {C06,C06_REVEAL,commsCut,C07_SETTLE,r12CompositionEnabled,cutinExitOpacity,sortieVoiceSchedule} from './comms-sortie-timing';
import {mouthDefaults,paintedSpeakingCel,type Role,type MouthCel} from './dialogue-motion';
import {paintedOperatorUrl,drawPaintedOperator} from './dialogue-painted-cels';
import {pilotMouthUrl,drawPaintedPilot} from './dialogue-pilot-cels';
import type {SceneScope} from './scene-scope';
import './live-comms.css';
import {battleVoicePool,BattleVoicePicker} from './battle-voice-pool';
import {arrivalCall,calls,radioCel,type Call} from './battle-radio';
import {radioFrames,type RadioFrames} from './radio-face';
type Cue={id:string;eventId?:string;role:Role;text:string;phase:'sortie'|'battle'|'result';window:{start:number;end:number}|null;priority:number;encoded_seconds:{radio:number};files:{radio:string}};
type Portraits=Record<Role,HTMLCanvasElement[]>;
type Assets={cues:Map<string,Cue>;buffers:Map<string,AudioBuffer>;portraits:Partial<Portraits>;radio?:RadioFrames;veteran?:RadioFrames['pilot'];calls:Map<string,Call>};
const base=import.meta.env.BASE_URL;
const poolVersion=()=>productionCommsProfile().pool;
const poolEnabled=()=>poolVersion()==='r8'||poolVersion()==='r12';
const voiceCatalog=()=>poolVersion()==='r12'?'rehearsal-r12':poolEnabled()?'p01-r8':'p01-r4';
const cutVersion=commsCut;
const dialogueClock=()=>cutVersion()==='c06'||cutVersion()==='c07'||cutVersion()==='c08';
// P01-R3 Pilot ends at 5.478s. Begin on the late catapult shot, not after the battlefield is visible.
const BRIEF_START=5.5;
const sortieStart=(c:Cue)=>dialogueClock()?(c.id==='op.launch'?C06.operator:c.id==='pilot.launch'?C06.pilot:C06.go+C06.brief):c.id==='op.arrival'&&cutVersion()==='c05'?BRIEF_START:c.window!.start;

const loadImage=async(src:string)=>{const img=new Image();img.src=src;await decodeAssetImage(img);return img;};
let preload:Promise<Assets>|null=null;
async function frames(role:Role){
 const [art,atlas]=await Promise.all([loadImage(base+(role==='operator'?'op/title/operator-p3.10-open.webp':'op/sortie/pilot-helmet.webp')),loadImage(role==='operator'?paintedOperatorUrl:pilotMouthUrl)]);
 const canvas=document.createElement('canvas'),patch=document.createElement('canvas');canvas.width=art.naturalWidth;canvas.height=art.naturalHeight;
 const ctx=canvas.getContext('2d',{willReadFrequently:true})!,pctx=patch.getContext('2d',{willReadFrequently:true})!;
 ctx.drawImage(art,0,0);const neutral=ctx.getImageData(0,0,canvas.width,canvas.height),p=mouthDefaults[role],x=p.x*canvas.width,y=p.y*canvas.height,span=p.width*canvas.width,angle=p.angle*Math.PI/180;
 const results:HTMLCanvasElement[]=[];
 for(const cel of [0,1,2,3] as MouthCel[]){
  ctx.putImageData(neutral,0,0);
  if(cel){if(role==='operator')drawPaintedOperator(ctx,patch,pctx,atlas,neutral,cel,x,y,span,angle);else drawPaintedPilot(ctx,patch,pctx,atlas,neutral,cel,x,y,span,angle);}
  const frame=document.createElement('canvas'),ch=Math.min(canvas.height*.62,canvas.width/1.45),cw=ch*1.45,cx=Math.max(0,Math.min(canvas.width-cw,x-cw*.5)),cy=Math.max(0,Math.min(canvas.height-ch,y-ch*.63));frame.width=(cutVersion()==='c05'||dialogueClock())?Math.round(cw):640;frame.height=(cutVersion()==='c05'||dialogueClock())?Math.round(ch):Math.round(640/1.45);const out=frame.getContext('2d')!;out.imageSmoothingQuality='high';out.drawImage(canvas,cx,cy,cw,ch,0,0,frame.width,frame.height);results.push(frame);
 }
 canvas.width=canvas.height=patch.width=patch.height=1;releaseAssetImage(art);releaseAssetImage(atlas);return results;
}
// Never mutate the cached Vanguard roster: the player can return to the Hub
// and swap pilots repeatedly within one document. The carrier owns launch.
let heavy:Promise<Assets>|undefined;
async function heavyComms(scope:SceneScope):Promise<Assets>{
 const pilot=[...bastionRadio,...bastionResults];
 const [common,faces,buffers]=await Promise.all([
  prewarmComms(scope),bastionFaces().catch(()=>undefined),
  Promise.all(pilot.map(line=>resultBuffer(line).catch(()=>undefined)))
 ]);
 const a:Assets={...common,veteran:faces,cues:new Map(),calls:new Map(),buffers:new Map()};
 for(const [id,cue] of common.cues){
  if(!sharedRoseLine(cue))continue;
  a.cues.set(id,cue);
  const call=common.calls.get(id),buffer=common.buffers.get(id);
  if(call)a.calls.set(id,call);
  if(buffer)a.buffers.set(id,buffer);
 }
 pilot.forEach((line,i)=>{
  const buffer=buffers[i];if(!buffer)return;
  const result=bastionResults.includes(line),down=line.id.startsWith('pilot.shotdown');
  a.buffers.set(line.id,buffer);a.calls.set(line.id,line);
  a.cues.set(line.id,{id:line.id,role:'pilot',text:line.text,phase:result?'result':'battle',
   eventId:result?line.id:down?'pilot.shotdown':'pilot.takedown',priority:result?2:down?5:3,
   window:result?{start:3.8,end:7}:null,encoded_seconds:{radio:buffer.duration},files:{radio:line.path}});
 });
 if(!faces||buffers.some(b=>!b))heavy=undefined;
 return a;
}
export function prewarmComms(scope:SceneScope,bastion=false):Promise<Assets>{
 if(bastion)return heavy??=heavyComms(scope);
 if(preload)return preload;
 preload=(async()=>{
  const a:Assets={cues:new Map(),buffers:new Map(),portraits:{},calls:new Map()};
  const front=useBattleRadio(),debrief=useDebrief(new URL(location.href));
  const deckBrief=front&&scope.runtime;
  const portraitJobs=(['operator','pilot'] as const).map(async role=>{try{a.portraits[role]=await frames(role);}catch(e){console.warn('Comms portrait',role,e);}});
  try{const response=await fetchAssetBlob(base+'voice-lab/'+voiceCatalog()+'/report.json');const rows=JSON.parse(await response.text()) as Cue[];if(rows.length!==(poolEnabled()?23:15))throw Error('voice count');for(const row of rows)a.cues.set(row.id,row);
   const ctx=audioContext();
   if(front)portraitJobs.push(radioFrames().then(f=>{a.radio=f;}).catch(e=>console.warn('Radio art',e)));
   await Promise.all(rows.map(async row=>{
    try{
     if(debrief&&row.phase==='result'){
      const line=resultVoices.find(l=>l.id===row.id);
      if(line)a.buffers.set(row.id,await resultBuffer(line));
      return;
     }
     const call=deckBrief&&row.id==='op.arrival'?arrivalCall:
      front&&row.phase==='battle'?calls.find(c=>c.id===row.id):undefined;
     const r=await fetchAssetBlob(base+(call?.url??'voice-lab/'+row.files.radio));
     const b=await ctx.decodeAudioData(await r.arrayBuffer());
     if(call){
      a.calls.set(row.id,call);
      a.cues.set(row.id,{...row,text:call.text,encoded_seconds:{radio:b.duration}});
     }
     if(call||Math.abs(b.duration-row.encoded_seconds.radio)<.2)a.buffers.set(row.id,b);
    }catch(e){console.warn('Comms cue',row.id,e);}
   }));
   if(front)for(const row of rows)if(row.phase==='battle'&&!a.calls.has(row.id))a.cues.delete(row.id);
  }catch(e){console.warn('Comms catalog',e);}
  // Separate from the locked P01 battle pools. The stand can interrupt a normal HQ warning.
  if(front)await Promise.all([
   ['rally','All units, regroup at HQ! Prepare for a counterattack!'],
   ['charge','Counterattack! Now!']
  ].map(async ([take,text])=>{
   const id='op.'+take,url='last-stand/'+take+'.mp3';
   try{
    const file=await fetchAssetBlob(base+url),buffer=await audioContext().decodeAudioData(await file.arrayBuffer());
    const keys:[number,number][]=[];
    const samples=buffer.getChannelData(0),step=Math.round(buffer.sampleRate*.04);
    for(let i=0;i<samples.length;i+=step){
     let power=0;
     for(let j=i;j<Math.min(i+step,samples.length);j++)power+=samples[j]**2;
     const rms=Math.sqrt(power/step);
     keys.push([keys.length,rms<.018?0:rms<.06?1:rms<.13?2:3]);
    }
    a.buffers.set(id,buffer);
    a.calls.set(id,{id,take:id,label:text,role:'operator',mood:'danger',text,url,keys});
    a.cues.set(id,{id,role:'operator',phase:'battle',priority:6,text,window:null,files:{radio:url},encoded_seconds:{radio:buffer.duration}});
   }catch(e){console.warn('Last Stand radio',e);}
  }));
  await Promise.all(portraitJobs);return a;
 })();return preload;
}
type Snapshot={stand?:'rally'|'charge';captures:number;losses:number;hq:number;hero:number;heroMax:number;rivalKills:number};
const initial=():Snapshot=>({captures:0,losses:0,hq:800,hero:100,heroMax:100,rivalKills:0});
type Playing={cue:Cue;start:number;end:number;kind:'sortie'|'battle'|'result';audioStart?:number};
export class LiveComms{
 private picker=new BattleVoicePicker();private assets:Assets|null=null;private current:Playing|null=null;private source:AudioBufferSourceNode|null=null;private gain:GainNode|null=null;private prior=initial();private lastOrdinary=-Infinity;private ordinaryCount=0;private lastHQ=-Infinity;private criticalHQ=false;private criticalHero=false;private resultStart=-1;private resultIds:string[]=[];private fired=new Set<string>();private enabled=true;private volume=.85;private lastFrame='';private closed=false;
 private readonly diagonal=r12CompositionEnabled();
 private sortieSources=new Map<string,AudioBufferSourceNode>();private sortieGain:GainNode|null=null;private scheduledSortie=new Set<string>();
 private stopSortieAudio(){for(const source of this.sortieSources.values()){try{source.stop();}catch{}source.disconnect();}this.sortieSources.clear();this.scheduledSortie.clear();this.sortieGain?.disconnect();this.sortieGain=null;}
 private scheduleSortie(position:number){if(!this.assets)return;try{const ctx=audioContext();if(ctx.state!=='running')return;for(const cue of this.assets.cues.values()){if(cue.phase!=='sortie'||!cue.window||this.scheduledSortie.has(cue.id)||this.fired.has(cue.id))continue;const buffer=this.assets.buffers.get(cue.id);if(!buffer)continue;const plan=sortieVoiceSchedule(sortieStart(cue),buffer.duration,position,ctx.currentTime);if(!plan)continue;if(!this.sortieGain){this.sortieGain=ctx.createGain();this.sortieGain.gain.value=this.enabled?this.volume:0;this.sortieGain.connect(ctx.destination);}const source=ctx.createBufferSource();source.buffer=buffer;source.connect(this.sortieGain);source.start(plan.at,plan.offset);this.scheduledSortie.add(cue.id);this.sortieSources.set(cue.id,source);source.onended=()=>{source.disconnect();if(this.sortieSources.get(cue.id)===source)this.sortieSources.delete(cue.id);};this.game.dataset.sortieVoiceScheduled=[...this.scheduledSortie].join(',');}}catch{/* ordinary visual/voice fallback remains available */}}

 private root=document.createElement('div');private image=document.createElement('canvas');private text=document.createElement('p');private face=document.createElement('div');
 constructor(private game:HTMLElement,private sortie:HTMLElement,private result:HTMLElement,private scope:SceneScope,private duck:(active:boolean)=>void){
  this.root.className='lc-card';const query=new URL(location.href).searchParams;this.root.dataset.cut=cutVersion();this.root.dataset.mirror=String(!dialogueClock()&&query.get('pilotMirror')!=='0');this.root.hidden=true;this.root.setAttribute('aria-hidden','true');this.face.className='lc-face';this.face.append(this.image);this.text.className='lc-subtitle';this.root.append(this.face,this.text);game.append(this.root);
  game.dataset.commsExperiment='loading';void prewarmComms(scope,game.dataset.playerFrame==='bastion').then(a=>{if(this.closed)return;this.assets=a;game.dataset.commsExperiment='ready';game.dataset.commsVoices=String(a.buffers.size);game.dataset.commsPortraits=String(Object.keys(a.portraits).length);});
  scope.own(()=>this.dispose());scope.onDeparture(()=>this.stop());scope.events(document).addEventListener('visibilitychange',()=>{if(document.hidden)this.stop();});scope.events(window).addEventListener('pagehide',()=>this.stop());
 }
 setMix(enabled:boolean,volume:number){this.enabled=enabled;this.volume=volume;if(this.gain){const ctx=audioContext();this.gain.gain.setTargetAtTime(enabled?volume:0,ctx.currentTime,.035);}if(this.sortieGain){const ctx=audioContext();this.sortieGain.gain.setTargetAtTime(enabled?volume:0,ctx.currentTime,.035);}if(!enabled)this.duck(false);}
 reset(){this.stop();delete this.game.dataset.sortieVoiceScheduled;this.prior=initial();this.lastOrdinary=this.lastHQ=-Infinity;this.ordinaryCount=0;this.criticalHQ=this.criticalHero=false;this.resultStart=-1;this.resultIds=[];this.fired.clear();this.picker.reset();}
 stop(keepSortieAudio=false){if(!keepSortieAudio)this.stopSortieAudio();if(this.source){try{this.source.stop();}catch{}this.source.disconnect();this.source=null;}this.gain?.disconnect();this.gain=null;this.current=null;this.root.hidden=true;this.root.style.removeProperty('opacity');this.text.hidden=false;this.lastFrame='';delete this.game.dataset.commsCue;delete this.game.dataset.commsVariant;delete this.game.dataset.commsCueStart;delete this.game.dataset.commsCueEnd;this.duck(false);}
 private begin(id:string,kind:Playing['kind'],now:number,elapsed=0){
  const cue=this.assets?.cues.get(id),call=this.assets?.calls.get(id);
  const heavy=cue?.role==='pilot'&&this.game.dataset.playerFrame==='bastion';
  const frames=call?this.assets?.radio:cue&&this.assets?.portraits[cue.role];
  if(!cue||(!frames&&!heavy)||elapsed>=cue.encoded_seconds.radio)return false;
  this.stop(kind==='sortie');this.current={cue,kind,start:now-elapsed,end:now-elapsed+cue.encoded_seconds.radio};
  this.root.dataset.kind=kind;this.root.dataset.role=cue.role;this.root.dataset.brief=String(id==='op.arrival');this.face.hidden=heavy?!this.assets?.veteran:kind==='sortie'&&id==='op.arrival'&&this.root.dataset.cut!=='c03';
  this.root.dataset.take=call?.take??id;
  // CSS consumes this variable from a bundled stylesheet under assets/.
  // Resolve public art against the game document before passing it to CSS.
  const plate=new URL(base+(cue.role==='operator'?'hub/bridge-foreground-p10.webp':'op/cockpit-frame.webp'),document.baseURI);
  this.face.style.setProperty('--lc-scene-plate','url("'+plate.href+'")');
  this.root.style.removeProperty('left');this.root.style.removeProperty('top');this.root.style.removeProperty('width');this.root.style.removeProperty('max-height');this.root.dataset.urgent=String(kind==='battle'&&cue.priority>=3&&(!poolEnabled()||cue.eventId!=='pilot.takedown'));this.text.textContent=cue.text;
  const parent=kind==='sortie'?this.sortie:kind==='result'?this.result:this.game;
  if(this.root.parentElement!==parent){if(kind==='result')parent.querySelector('.resultHeader')!.after(this.root);else parent.append(this.root);}
  this.root.style.visibility='';this.root.hidden=false;this.game.dataset.commsCue=cue.eventId??id;this.game.dataset.commsVariant=id;this.game.dataset.commsCueStart=this.current.start.toFixed(3);this.game.dataset.commsCueEnd=this.current.end.toFixed(3);
  const buffer=this.assets?.buffers.get(id);
  if(kind==='sortie'&&this.scheduledSortie.has(id)){if(this.enabled&&id==='op.arrival')this.duck(true);}
  else if(buffer&&this.enabled){try{const ctx=audioContext();if(ctx.state==='running'&&elapsed<buffer.duration){const source=ctx.createBufferSource(),gain=ctx.createGain();source.buffer=buffer;gain.gain.value=this.volume;source.connect(gain);gain.connect(ctx.destination);
   const at=ctx.currentTime;source.start(at,elapsed);
   if(call)this.current.audioStart=at-elapsed;
   this.source=source;this.gain=gain;if(!((cutVersion()==='c07'||cutVersion()==='c08')&&kind==='sortie'&&id!=='op.arrival'))this.duck(true);}}catch{/* visual fallback */}}
  this.paint(now);return true;
 }
 private paint(now:number){
  const p=this.current;if(!p)return;
  const elapsed=p.audioStart===undefined?now-p.start:audioContext().currentTime-p.audioStart;
  if(elapsed>=p.end-p.start){this.stop(p.kind==='sortie');return;}
  if(p.kind==='battle'){
   const fits=this.rail();
   if(!fits&&p.cue.id!=='op.rally'&&p.cue.id!=='op.charge'&&p.cue.id!=='op.arrival'&&!(p.cue.role==='pilot'&&this.game.dataset.playerFrame==='bastion')){this.stop();return;}
   // Very short landscapes have no safe portrait rail. Keep the brief
   // audible without covering movement controls or restarting the source.
   this.root.style.visibility=fits?'':'hidden';
   if(!fits)return;
  }
  if(this.face.hidden)return;
  const role=p.cue.role,call=this.assets?.calls.get(p.cue.id);
  const cel=call?radioCel(call,elapsed):paintedSpeakingCel(elapsed,mouthDefaults[role].tempo);
  const key=role+':'+cel;
  const frames=role==='pilot'&&this.game.dataset.playerFrame==='bastion'?this.assets?.veteran:this.assets?.radio?.[role];
  const f=call?frames?.[call.mood][cel]:this.assets?.portraits[role]?.[cel];
  if(!f||key===this.lastFrame)return;
  this.face.dataset.mood=call?.mood??'';
  this.face.dataset.cel=String(cel);
  this.lastFrame=key;this.image.width=f.width;this.image.height=f.height;this.image.getContext('2d')!.drawImage(f,0,0);
 }
 private rail(){
  const hero=this.game.querySelector<HTMLElement>('#heroHud');if(!hero)return false;
  const h=this.game.clientHeight,w=hero.offsetWidth,x=hero.offsetLeft,y=hero.offsetTop+hero.offsetHeight+6;
  const lower=this.game.querySelector<HTMLElement>(this.game.classList.contains('touch-layout')?'#stick':'.telemetry');
  const bottom=lower&&lower.offsetHeight>0?lower.offsetTop-6:h*.68;
  const room=bottom-y;if(room<38||w<60)return false;
  this.root.style.left=x+'px';this.root.style.top=y+'px';this.root.style.width=w+'px';this.root.style.maxHeight=room+'px';
  // Measure the actual wrapped subtitle at its final font size. A taller
  // first layout used to discard the arrival call, including its audio.
  const font=Math.max(10,Math.min(this.root.dataset.brief==='true'&&room<110?11.5:15,w*.097));
  this.root.style.setProperty('--lc-font',font+'px');
  if(this.root.dataset.brief==='true'&&this.text.scrollHeight+24>room)
   this.root.style.setProperty('--lc-font','10px');
  // Leave space for the VF-02 chin guard when the spoken line wraps.
  const pilot=this.root.dataset.role==='pilot'&&this.game.dataset.playerFrame==='bastion';
  const height=Math.max(18,Math.min(w*.65,room*(pilot?.68:.48),room-this.text.scrollHeight-4));
  this.root.style.setProperty('--lc-face-height',height+'px');
  this.image.style.objectFit=pilot&&height<w*.42?'contain':'';
  return this.root.scrollHeight<=room+2;
 }
 sortieAt(t:number,clock:number|null=null){if(t<0){this.stop();return;}if(this.diagonal&&clock!==null)this.scheduleSortie(clock);
  // Pilot audio ends exactly at go. Retain only a neutral visual frame during
  // the shared 180ms action-panel exit; never extend/restart the spoken cue.
  if(this.diagonal&&this.current?.kind==='sortie'&&this.current.cue.id==='pilot.launch'&&t>=C06.go&&t<C06.go+C07_SETTLE){
   this.text.hidden=true;this.root.style.opacity=String(cutinExitOpacity(t));const f=this.assets?.portraits.pilot?.[0];if(f&&this.lastFrame!=='pilot:0'){this.lastFrame='pilot:0';this.image.width=f.width;this.image.height=f.height;this.image.getContext('2d')!.drawImage(f,0,0);}return;
  }if((cutVersion()==='c05'&&t>=LIVE_REVEAL)||(dialogueClock()&&t>=C06_REVEAL)){if(this.current?.kind==='sortie')this.stop();return;}const cue=Array.from(this.assets?.cues.values()??[]).find(c=>c.phase==='sortie'&&c.window&&t>=sortieStart(c)&&t<sortieStart(c)+c.encoded_seconds.radio);
  if(!cue){if(this.current?.kind==='sortie')this.stop(true);return;}
  if(this.current?.cue.id!==cue.id&&!this.fired.has(cue.id)){if(this.begin(cue.id,'sortie',t,t-sortieStart(cue)))this.fired.add(cue.id);}this.paint(t);
 }
 battleAt(t:number,s:Snapshot,blocked:boolean,fromDeck=false){
  const before=this.prior;this.prior=s;
  if(blocked){if(this.current?.kind==='battle')this.stop();return;}
  this.paint(t);
  if(s.stand&&s.stand!==before.stand&&this.begin('op.'+s.stand,'battle',t)){
   this.lastHQ=t;return;
  }
  const hqCritical=s.hq<=200&&s.hq>0,heroCritical=s.hero>0&&s.hero<=s.heroMax*.25;
  if(s.hq>260)this.criticalHQ=false;if(s.hero>s.heroMax*.4||s.hero<=0)this.criticalHero=false;
  const ids:string[]=[];if(before.hero>0&&s.hero<=0)ids.push('pilot.shotdown');else if(s.rivalKills>before.rivalKills&&s.hero>0)ids.push('pilot.takedown');if(hqCritical&&!this.criticalHQ){this.criticalHQ=true;ids.push('op.hq.critical');}if(heroCritical&&!this.criticalHero){this.criticalHero=true;ids.push('op.hero.critical');}if(s.hq<before.hq&&t-this.lastHQ>=20&&!hqCritical){this.lastHQ=t;ids.push('op.hq.attack');}if(s.losses>before.losses)ids.push('op.post.lost');if(s.captures>before.captures)ids.push('op.capture');
  // The objective is optional. A live report takes precedence, including
  // on its very first frame. Never replay a cut-off or superseded brief.
  if(fromDeck&&ids.length)this.fired.add('op.arrival');
  for(const id of ids){const pool=battleVoicePool(this.assets?.cues.values()??[],id);const available=pool.filter(row=>this.assets?.buffers.has(row.id));const cue=this.picker.pick(id,available.length?available:pool);if(!cue)continue;const urgent=cue.priority>=3;if(this.current&&this.current.cue.id!=='op.arrival'&&(!urgent||this.current.cue.priority>=cue.priority))continue;if(!urgent&&(this.ordinaryCount>=5||t-this.lastOrdinary<15))continue;if(this.begin(cue.id,'battle',t)){this.picker.played(id,cue.id);if(!urgent){this.ordinaryCount++;this.lastOrdinary=t;}break;}}
  if(fromDeck&&!this.current&&t>=.8&&t<3&&!this.fired.has('op.arrival')&&this.begin('op.arrival','battle',t)){
   this.fired.add('op.arrival');
  }
 }
 resultAt(now:number,outcome:string,timeout:boolean){
  if(this.resultStart<0){this.stop();this.resultStart=now;this.resultIds=outcome==='draw'?(timeout?['op.draw']:[]):['op.'+outcome,'pilot.'+outcome];}
  const t=(now-this.resultStart)/1000;
  const cue=this.resultIds.map(id=>this.assets?.cues.get(id)).find(c=>c&&c.window&&t>=c.window.start&&t<c.window.start+c.encoded_seconds.radio);
  if(!cue){if(this.current?.kind==='result')this.stop();return;}
  if(this.current?.cue.id!==cue.id&&!this.fired.has(cue.id)&&t-cue.window!.start<.6){if(this.begin(cue.id,'result',t,t-cue.window!.start))this.fired.add(cue.id);}this.paint(t);
 }
 dispose(){if(this.closed)return;this.closed=true;this.stop();this.root.remove();}
}
