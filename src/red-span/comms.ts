import {audioContext} from '../runtime-audio';
import {fetchAssetBlob} from '../asset-network';
import {radioCel} from '../battle-radio';
import {radioFrames,type RadioFrames} from '../radio-face';
import {bastionFaces} from '../bastion-face';
import type {SceneScope} from '../scene-scope';
import type {Director} from '../lifeline-director';
import {valleyChinese as zh} from '../lifeline-save';
import {dist} from '../lifeline-map';
import {escortEnd} from './operation';
import type {Point} from '../map';
import {dialogue,type Line} from './dialogue';
import {Exchanges} from './exchanges';
import './comms.css';

type Area='field'|'guns'|'wreck'|'final';
const names={
 Rose:['ROSE','罗丝'],Ash:['ASH','阿什'],Duncan:['DUNCAN','邓肯'],
 Highwatch:['HIGHWATCH','雷达高地'],'Lifter 06':['LIFTER 06','运输六号']
};
const channels={
 Rose:'072',Ash:'VANGUARD',Duncan:'BASTION',Highwatch:'RADAR','Lifter 06':'MAYDAY'
};
const signals=`<svg viewBox="0 0 96 56" fill="none" stroke="currentColor" aria-hidden="true">
 <path opacity=".3" d="M0 14H96M0 28H96M0 42H96M24 0V56M48 0V56M72 0V56"/>
 <g class="relay-dish"><circle cx="48" cy="28" r="24" opacity=".32"/><circle cx="48" cy="28" r="16" opacity=".44"/>
 <path class="relay-sweep" fill="currentColor" stroke="none" opacity=".35" d="M48 28L48 4A24 24 0 0 1 68 15Z"/>
 <path d="M33 17L57 33Q38 41 33 17Z" fill="currentColor" stroke="none"/>
 <path stroke-width="2.2" d="M46 32L42 42H54L49 33M38 42H58M45 26L54 15M59 15Q60 19 56 21M64 14Q66 22 58 25"/><circle cx="54" cy="15" r="2" fill="currentColor"/></g>
 <g class="relay-air"><path d="M48 7Q52 9 52 20L78 31V36L52 30L51 40L60 46V49L48 46L36 49V46L45 40L44 30L18 36V31L44 20Q44 10 48 7Z" fill="currentColor"/>
 <path stroke-width="2" d="M23 9H14V18M73 9H82V18M14 39V48H23M82 39V48H73"/></g></svg>`;

export class ValleyComms{
 private flow=new Exchanges();
 private panel=document.createElement('section');
 private canvas=document.createElement('canvas');
 private bars:HTMLElement[]=[];
 private buffers=new Map<Line,AudioBuffer>();
 private faces?:RadioFrames;
 private veteran?:RadioFrames['pilot'];
 private active?:{line:Line;area:Area;start:number;position:number};
 private output?:{node:AudioBufferSourceNode;gain:GainNode;zero:number};
 private level=0;
 private holds=new Set<string>();
 private get paused(){return this.holds.size>0;}
 private closed=false;
 private lastFrame=-1;
 private lastTick=-1;
 private site?:'guns'|'wreck';
 private duck=(on:boolean)=>{void on;};
 private caption='';
 constructor(private game:HTMLElement,scope:SceneScope){
  const p=this.panel;
  p.className='relay-card';p.hidden=true;
  p.innerHTML=`<div class="relay-window">${signals}</div>
    <div class="relay-copy"><div><b></b><small></small><i aria-hidden="true"></i></div><span></span></div>`;
  this.canvas.width=480;this.canvas.height=288;
  p.querySelector('.relay-window')!.append(this.canvas);
  for(let i=0;i<13;i++)this.bars.push(p.querySelector('i')!.appendChild(document.createElement('em')));
  game.append(p);
  void radioFrames().then(x=>{if(!this.closed)this.faces=x;}).catch(()=>{});
  void bastionFaces().then(x=>{if(!this.closed)this.veteran=x;}).catch(()=>{});
  for(const id of Object.keys(dialogue) as Line[])void this.load(id);
  scope.events(document).addEventListener('visibilitychange',()=>this.pause(document.hidden,'hidden'));
  scope.events(window).addEventListener('pagehide',()=>this.pause(true,'page'));
  scope.events(window).addEventListener('pageshow',()=>this.pause(false,'page'));
  scope.onDeparture(()=>this.close());
  scope.own(()=>this.close());
 }
 private async load(id:Line){
  try{
   const row=dialogue[id],asset=await fetchAssetBlob(import.meta.env.BASE_URL+'comms/lifeline/'+row.file);
   if(this.closed)return;
   const buffer=await audioContext().decodeAudioData(await asset.arrayBuffer());
   if(this.closed||Math.abs(buffer.duration-row.duration)>.12)return;
   this.buffers.set(id,buffer);
   this.game.dataset.relayBuffers=String(this.buffers.size);
  }catch{/* Missing audio never stalls the mission or removes its caption. */}
 }
 setMix(volume:number,duck:(on:boolean)=>void){
  this.level=volume;this.duck=duck;
  if(this.output){
   this.output.gain.gain.setTargetAtTime(volume,audioContext().currentTime,.025);
   this.duck(volume>0);
  }
 }
 reset(){this.stop();this.flow=new Exchanges();this.site=undefined;}
 private close(){
  if(this.closed)return;
  this.closed=true;this.stop();this.panel.remove();this.buffers.clear();
  this.faces=this.veteran=undefined;
 }
 private silence(){
  const out=this.output;if(!out)return;
  this.output=undefined;out.node.onended=null;
  out.node.stop();out.node.disconnect();out.gain.disconnect();this.duck(false);
 }
 stop(){
  this.silence();this.active=undefined;this.panel.hidden=true;
  this.caption='';delete this.game.dataset.relay;
 }
 pause(value:boolean,reason:string){
  const prior=this.paused;
  if(value)this.holds.add(reason);else this.holds.delete(reason);
  if(this.paused===prior)return;
  if(!this.active)return;
  const a=this.active;
  if(value){
   if(this.output)a.position=Math.max(0,audioContext().currentTime-this.output.zero);
   this.silence();this.panel.hidden=true;
  }else{
   this.panel.hidden=false;
   this.play(a.line,a.position);
  }
 }
 private play(id:Line,offset:number){
  const buffer=this.buffers.get(id);
  if(!buffer||this.paused||this.closed||offset>=buffer.duration)return;
  try{
   const ctx=audioContext();if(ctx.state!=='running')return;
   const node=ctx.createBufferSource(),gain=ctx.createGain();
   gain.gain.value=this.level;
   node.buffer=buffer;node.connect(gain);gain.connect(ctx.destination);
   const t=ctx.currentTime;
   node.start(t,offset);this.output={node,gain,zero:t-offset};
   this.duck(this.level>0);
   node.onended=()=>{if(this.output?.node===node)this.duck(false);};
  }catch{/* Keep running on the scene clock. */}
 }
 private begin(id:Line|undefined,area:Area,t:number){
  if(!id||this.closed||this.paused)return;
  const row=dialogue[id],p=this.panel;
  this.active={line:id,area,start:t,position:0};
  const station=id==='answer'||id==='defense';
  const name=station?(zh?'东货站':'EAST FREIGHT'):names[row.speaker][zh?1:0];
  const body=zh?row.zh:row.text;
  this.caption=name+' / '+body;
  p.querySelector('b')!.textContent=name;
  p.querySelector('small')!.textContent=id==='answer'?'ONLINE':id==='defense'?'RED SPAN':channels[row.speaker];
  p.querySelector('span')!.textContent=body;
  p.dataset.line=id;p.dataset.area=area;p.dataset.mood=row.mood;
  p.dataset.visual='signal';delete p.dataset.cel;p.hidden=false;
  this.lastFrame=this.lastTick=-1;
  this.game.dataset.relay=id;
  this.play(id,0);
  this.paint(0);
 }
 private paint(seconds:number){
  const id=this.active!.line,row=dialogue[id],p=this.panel;
  const tick=Math.floor(seconds*25);
  if(this.lastTick!==tick){
   this.lastTick=tick;
   for(let i=0;i<this.bars.length;i++){
    const v=Number(row.levels[tick-12+i]||0);
    this.bars[i].style.transform='scaleY('+(.1+.112*v)+')';
   }
   p.style.opacity=String(Math.min(1,Math.max(0,(row.duration-seconds)/.13)));
  }
  const frames=row.speaker==='Duncan'?this.veteran:row.speaker==='Rose'?this.faces?.operator:
   row.speaker==='Ash'?this.faces?.pilot:undefined;
  if(!frames)return;
  const cel=radioCel(row,seconds);
  if(cel===this.lastFrame)return;
  this.lastFrame=cel;
  const c=this.canvas.getContext('2d')!;
  c.clearRect(0,0,480,288);c.drawImage(frames[row.mood][cel],0,0);
  p.dataset.visual='face';p.dataset.cel=String(cel);
 }
 private advance(t:number){
  const a=this.active;if(!a||this.paused)return;
  const out=this.output;
  a.position=out?audioContext().currentTime-out.zero:Math.max(a.position,t-a.start);
  const duration=out?.node.buffer?.duration??dialogue[a.line].duration;
  if(a.position>=duration){
   this.flow.finish(a.line,t);
   this.stop();return;
  }
  this.paint(a.position);
 }
 holdWreck(d:Director,p:Point,hp:number){
  const b=d.battle!;
  // If the player has already reached the tail or needs urgent help,
  // release the channel. Even a disconnected audio clock cannot hold a shot.
  return b.beat==='wreck'&&b.seconds<7&&d.powered&&hp>30&&dist(p,d.pad)>24&&
   this.flow.holdWreck(d.elapsed);
 }
 insert(site:'guns'|'wreck',t:number){
  if(!this.site){this.stop();this.site=site;}
  this.advance(t);
  if(!this.active)this.begin(this.flow.insert(site,t),site,t);
 }
 leaveInsert(t:number){
  if(!this.site)return;
  // A late frame can cross the end of both the MP3 and the shot.
  if(this.output)this.advance(t);
  this.flow.resume(this.site,t);
  this.stop();this.site=undefined;
 }
 field(d:Director,p:Point,cargo:number,capacity:number,hp:number){
  const b=d.battle!;
  if(hp<=0||d.lost>0){if(this.active)this.stop();return '';}
  const line=this.active?.line;
  if((line==='answer'||line==='hear')&&!d.powered||
     (line==='lift'||line==='call')&&cargo>0||
     (line==='escort'||line==='cabs')&&b.beat!=='convoy'||
     line==='defense'&&(!d.powered||b.beat!=='stand'||d.wave!==1)||
     line==='trucks'&&(hp<=30||b.beat!=='exit'))this.stop();
  this.advance(d.elapsed);
  if(!this.active){
   const incoming=b.dispatch.incoming;
   const line=this.flow.field({
    wave:d.wave,bridgeAge:incoming?.via==='bridge'?incoming.age:undefined,
    elapsed:d.elapsed,beat:b.beat,moving:b.moving,remaining:escortEnd-b.lead,team:d.waiting.length===3,
    seats:capacity-cargo,empty:cargo===0,rescued:d.rescued,powered:d.powered,
    distance:dist(p,d.pad),blocked:hp<=30
   });
   this.begin(line,'field',d.elapsed);
  }
  return this.caption;
 }
 finale(t:number){
  if(this.active?.area==='field')this.stop();
  this.advance(t);
  if(!this.active)this.begin(this.flow.finale(t),'final',t);
 }
}
