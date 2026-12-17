import {activateAudio,audioContext} from './runtime-audio';
import {decodeAssetImage,releaseAssetImage} from './asset-network';
import {radioCel} from './battle-radio';
import {bastionPortrait,drawBastionFace} from './bastion-face';
import {speak} from './radio-face';
import {resultBuffer,resultLines,type Result} from './result-voice';
import {HQ_HP} from './match';
import './debrief.css';

type Line=ReturnType<typeof resultLines>[number];
type Summary={time:string;blue:number;orange:number;posts:number[];kills:number;level:number;deaths:number};
const base=import.meta.env.BASE_URL;
const panel=`<aside class="transmission">
 <canvas width="887" height="887" aria-hidden="true"></canvas>
 <div class="radioFlag"><i></i> COMMS</div>
 <footer><div class="speaker"><strong></strong><small></small></div>
 <p aria-live="polite"></p></footer>
 <button class="voiceToggle" type="button"></button>
</aside>`;
export class Debrief{
 private view:HTMLElement;
 private button:HTMLButtonElement;
 private card:HTMLElement;
 private lines:Line[]=[];
 private art?:HTMLImageElement;
 private pilot?:HTMLImageElement;
 private mood:'win'|'danger'|'focus'='focus';
 private cues:{line:Line;node:AudioBufferSourceNode;at:number;end:number}[]=[];
 private bus?:GainNode;
 private epoch=0;
 private last='';
 private playing=false;
 private current?:Line;
 constructor(private root:HTMLElement,private volume:()=>number,preview?:(r:Result)=>void,private bastion=false){
  root.dataset.debrief='1';
  this.card=root.querySelector('.resultCard')!;
  this.card.insertAdjacentHTML('afterbegin',panel);
  this.view=this.card.querySelector('.transmission')!;
  this.button=this.view.querySelector('button')!;
  this.button.onclick=()=>{if(this.playing)this.stop();else{activateAudio();void this.play();}};
  const copy=this.card.querySelector<HTMLButtonElement>('#copyBattleReport')!;
  copy.title='Copy battle report';copy.setAttribute('aria-label',copy.title);
  const details=this.card.querySelector('details')!;
  details.ontoggle=()=>{
   this.card.querySelector('.resultBody')!.scrollTop=0;
   details.querySelector('summary')!.textContent=details.open?'Back to overview':'Detailed tactical report';
  };
  if(preview){
   const nav=document.createElement('nav');
   nav.className='resultPreview';nav.innerHTML='<b>SAMPLE REPORT</b>';
   for(const result of ['victory','defeat','draw'] as const){
    const button=document.createElement('button');
    button.textContent=result.toUpperCase();button.dataset.result=result;
    button.onclick=()=>{activateAudio();preview(result);};
    nav.append(button);
   }
   root.prepend(nav);
  }
 }
 show(result:Result,timed:boolean,data:Summary,sample:boolean,autoplay:boolean){
  this.reset();
  this.root.toggleAttribute('data-sample',sample);
  this.root.querySelectorAll<HTMLElement>('[data-result]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.result===result)));
  const stat=(title:string,value:string|number)=>'<div><small>'+title+'</small><b>'+value+'</b></div>';
  this.card.querySelector('.resultHeader small')!.textContent='AFTER ACTION REPORT';
  this.card.querySelector('#matchSummary')!.textContent=data.time;
  this.card.querySelector('#matchOverview')!.innerHTML=stat('OUTPOSTS',data.posts.join(' / '))+stat('KILLS',data.kills)+stat('DEATHS',data.deaths)+stat('LEVEL',data.level);
  this.card.querySelectorAll<HTMLElement>('#matchDecks>div').forEach((row,i)=>{
   const hp=Math.ceil(i?data.orange:data.blue);
   row.querySelector('small')!.textContent=i?'RIVAL HQ':'YOUR HQ';
   row.insertAdjacentHTML('beforeend','<strong>'+hp+'</strong><span class="integrity"><i style="width:'+hp/HQ_HP*100+'%"></i></span>');
  });
  this.lines=resultLines(result,timed,this.bastion);
  this.mood=result==='victory'?'win':result==='defeat'?'danger':'focus';
  const art=this.art=new Image();
  art.src=base+'comms/'+(this.mood==='focus'?'front-c01':this.mood+'-c02')+'.webp';
  void decodeAssetImage(art).then(()=>{
   if(this.art===art){this.last='';this.tick();}
  }).catch(()=>{if(this.art===art)this.view.dataset.ready='0';});
  if(this.bastion&&result!=='draw')void bastionPortrait().then(img=>{
   if(this.art===art){this.pilot=img;this.last='';this.tick();}
  }).catch(()=>{});
  this.button.hidden=!this.lines.length||!this.volume();
  this.button.textContent='▶ PLAY';
  this.button.setAttribute('aria-label','Play result voices');
  this.paint(this.lines[0],0);
  if(autoplay&&!this.button.hidden)void this.play();
 }
 private paint(line:Line|undefined,cel:number){
  const role=line?.role??'operator',key=role+cel;
  if(this.last===key)return;
  this.last=key;this.current=line;
  this.view.dataset.cel=String(cel);
  if(this.view.dataset.role!==role){
   this.view.dataset.role=role;
   this.view.querySelector('strong')!.textContent=role==='pilot'?(this.bastion?'BASTION':'ASH'):'ROSE';
   this.view.querySelector('small')!.textContent=role==='pilot'?'PILOT':'OPERATOR';
   this.view.querySelector('p')!.textContent=line?.text??'Both headquarters destroyed.';
  }
  this.view.dataset.take=line?.take??'';
  const c=this.view.querySelector('canvas')!.getContext('2d')!;
  const pilot=this.bastion&&role==='pilot';
  const art=pilot?this.pilot:this.art;
  this.view.dataset.ready=art?.naturalWidth?'1':'0';
  if(!art?.naturalWidth)return;
  if(pilot){drawBastionFace(c,art,cel,this.mood,true);return;}
  c.setTransform(1,0,0,1,role==='pilot'?-887:0,0);
  c.drawImage(art,0,0);
  if(cel)speak(c,art,role,cel,this.mood);
 }
 private async play(){
  if(!this.lines.length||!this.volume()||document.hidden)return;
  const epoch=++this.epoch;
  this.playing=true;
  this.button.textContent='■ STOP';this.button.setAttribute('aria-label','Stop result voices');
  this.paint(this.lines[0],0);
  try{
   const ctx=audioContext();
   const buffers=await Promise.all(this.lines.map(resultBuffer));
   if(epoch!==this.epoch)return;
   if(ctx.state!=='running'||document.hidden){this.stop();return;}
   const bus=this.bus=ctx.createGain();
   bus.gain.value=this.volume();bus.connect(ctx.destination);
   let at=ctx.currentTime+.12;
   buffers.forEach((buffer,i)=>{
    const node=ctx.createBufferSource();node.buffer=buffer;node.connect(bus);
    const end=at+buffer.duration;
    this.cues.push({line:this.lines[i],node,at,end});
    node.start(at);at=end+.18;
   });
   this.view.dataset.onair='1';
  }catch{
   if(epoch===this.epoch){this.stop();this.button.textContent='▶ RETRY';}
  }
 }
 tick(){
  if(!this.cues.length){this.paint(this.current,0);return;}
  const now=audioContext().currentTime;
  const cue=this.cues.find(c=>now<c.end);
  if(!cue){this.stop();return;}
  if(now<cue.at){this.paint(this.current,0);return;}
  this.paint(cue.line,radioCel(cue.line,now-cue.at));
 }
 stop(){
  if(!this.playing)return;
  this.epoch++;this.playing=false;
  for(const {node} of this.cues){node.stop();node.disconnect();}
  this.cues=[];this.bus?.disconnect();this.bus=undefined;
  delete this.view.dataset.onair;
  this.button.textContent='↻ REPLAY';this.button.setAttribute('aria-label','Replay result voices');
  this.paint(this.current,0);
 }
 reset(){
  this.stop();
  if(this.art)releaseAssetImage(this.art);
  this.art=this.pilot=undefined;this.current=undefined;this.last='';
  delete this.view.dataset.ready;delete this.view.dataset.role;
 }
}
