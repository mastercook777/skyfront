import {styleSkip} from './sortie-skip';
import type {SceneScope} from './scene-scope';
import {transitionTo,prefetchScene} from './scene-transit';
import {valleyChinese as zh,pvReview,current,persist,TITLE,HUB,FIELD,type Save} from './lifeline-save';
import {menuPad} from './lifeline-pad';
import {audioContext} from './runtime-audio';
import {flightReport} from './campaign-report';
import './lifeline.css';

// Speaker, timed subtitle, seconds. No provisional dialogue recording is mixed here.
export const beats=[
 ['THE INLAND SEA','Before the war, the same freighters called at all three ports.',5],
 ['MERIDIAN COMPACT','Ore from the interior crossed the sea to Aurora’s mills.',5],
 ['AURORA COMMONWEALTH','Their engines flew east again, carrying the next season’s supplies.',5],
 ['FREE PORTS LEAGUE','In the Free Ports, crews kept the cargo moving between them.',5],
 ['ESCORT ORDERS','Aurora wanted one escort command to keep every flight safe.',5],
 ['CLOSED AIRSPACE','Meridian refused to yield control of its skies. The ports demanded free passage.',6],
 ['TWO YEARS AT WAR','Escorts became patrols. Now every crossing needs clearance.',5],
 ['WESTERN APPROACH','A Compact counterattack has cut the Commonwealth supply line at Red Span.',5],
 ['ROSE   /   072','Ash, the convoy is stranded west of the bridge. Get our people across.',5],
 ['BASTION   /   072','I’ve got the other pass, Ash. Take the river.',3.7],
 ['ASH   /   AF-01','Copy. Tell those drivers to keep their engines running.',4]
] as const;

// Use the same shot durations, map and skip controls for the valley briefing.
const briefing=[
 ['内海','战前，三国港口的码头上，经常停着同一批货轮。'],
 ['子午线协约','内陆的矿石走海路，运往奥罗拉的工厂。'],
 ['奥罗拉共同体','再从那里把新引擎和下一季的补给送回东方。'],
 ['自由港联盟','自由港的装卸班日夜轮换，从没让船等过。'],
 ['护航令','奥罗拉要求统一指挥护航航班。'],
 ['空域封锁','子午线拒绝交出领空的控制权。自由港要求航道保持开放。'],
 ['战争第二年','护航变成了巡逻。今天，每一次通行都要靠人打通。'],
 ['红桥西岸','山路塌方，高架桥被炸断。东岸只剩红桥这一条补给线。'],
 ['罗丝  /  072','阿什，头车呼救。前面的护卫车挨了一炮，后面整列补给车全堵在桥头。'],
 ['堡垒  /  072','山口交给我。阿什，你去河边。'],
 ['阿什  /  AF-01','收到。告诉司机，发动机别熄火。']
];

const flightDeck='./hangar.html?departure=1&pvLaunch=deck';
function resumeRoute(save:Save){
 if(save.step==='home')return HUB;
 if(save.step==='field')return FIELD;
 if(save.step==='launch')return pvReview?flightDeck:FIELD;
}
// Only read the journal on selection. Overlap the film code with the title
// fade, without starting a player, a sound or a checkpoint in the background.
export function prepareCampaign(){
 const save=current();
 if(!save)return;
 if(pvReview&&save.step==='intro')void import('./pv/story').catch(()=>{});
 return resumeRoute(save);
}
export function mountStory(scope:SceneScope,route:URL,film?:string){
 const save=current(),root=document.createElement('main');root.id='life-story';document.body.append(root);
 const go=(url:string)=>scope.later(()=>transitionTo(url),0);
 if(!save){
  root.innerHTML='<article>'+(zh?'战役存档无法读取或版本不兼容。原记录已保留。':'Campaign save unavailable or incompatible. Your data is unchanged.')+'<br><a href="'+TITLE+'">'+(zh?'返回标题':'TITLE')+'</a></article>';
  menuPad(scope,root);return;
 }
 const resume=resumeRoute(save);
 if(resume){go(resume);return;}
 if(save.step==='report'){report(root,save,false);menuPad(scope,root);return;}
 prefetchScene(FIELD);
 if(pvReview&&!film){
  // A Pages deploy may retire hashed chunks during the 175-second film.
  // Keep the matching module in this document. Do not construct a field
  // or a second renderer until the normal launch checkpoint.
  void import('./lifeline-field').catch(()=>{});
  prefetchScene(flightDeck);
  void import('./hangar-departure').catch(()=>{});
  const fallback=()=>{if(scope.active)chartIntro(scope,root,save,go)};
  // Keep the existing skippable chart local if the edit chunk cannot load.
  root.innerHTML='<canvas class="life-film"></canvas><button data-back></button>';
  const skip=root.querySelector('button')!,canvas=root.querySelector('canvas')!;
  styleSkip(skip,zh,'Skip prologue');
  skip.focus({preventScroll:true});
  // One uninterrupted wait for both the player and the first decoded shot.
  scope.later(()=>{
   if(!canvas.isConnected||canvas.dataset.shot||skip.disabled)return;
   const status=document.createElement('div');
   status.className='life-cue';status.setAttribute('role','status');
   status.textContent=zh?'正在载入序章':'LOADING PROLOGUE';
   root.append(status);
  },700);
  let claimed=false;
  const launch=(cut:'deck'|'skip'='skip')=>{
   if(!scope.active)return;
   persist({...save,step:'launch'});
   go(cut==='deck'?flightDeck:FIELD+'&pvLaunch=skip');
  };
  skip.onclick=()=>{if(!claimed){claimed=true;skip.disabled=true;launch()}};
  scope.later(()=>{if(!claimed){claimed=true;fallback()}},13000);
  void import('./pv/story').then(m=>{
   if(claimed||!scope.active)return;
   claimed=true;m.intro(scope,root,save,launch,fallback);
  },()=>{if(!claimed){claimed=true;fallback()}});
  return;
 }
 chartIntro(scope,root,save,go,film);
}
function chartIntro(scope:SceneScope,root:HTMLElement,save:Save,go:(url:string)=>void,film?:string){
 root.innerHTML=`<div class="life-sea"></div><canvas width="1600" height="900"></canvas>
 <header>SKYFRONT &nbsp; / &nbsp; PART I <b>01 &nbsp; LIFELINE</b></header>
 <aside><b></b><p></p><progress max="1"></progress></aside><button data-back>SKIP ›</button>`;
 const canvas=root.querySelector('canvas')!,c=canvas.getContext('2d'),caption=root.querySelector('aside')!,skip=root.querySelector('button')!;
 styleSkip(skip,!!zh,'Skip briefing');if(zh){root.querySelector('header b')!.textContent='01 · 生命线';}
 let i=Math.min(save.beat,beats.length-1),t=0,last=performance.now(),done=false,paused=false;
 let muted=false;try{muted=localStorage.getItem('skyfront.opening.muted')==='1';}catch{}
 function finish(){
  if(done||!scope.active)return;done=true;skip.disabled=true;
  persist({...save!,step:'launch'});go(FIELD);
 }
 skip.onclick=finish;skip.focus();menuPad(scope,root);
 scope.events(window).addEventListener('keydown',e=>{if(!e.repeat&&['Escape','Enter',' '].includes(e.key)){e.preventDefault();finish();}});
 let video:HTMLVideoElement|undefined;
 const pause=()=>{paused=true;video?.pause();};
 const resume=()=>{paused=document.hidden;last=performance.now();if(!paused&&video)void video.play().catch(fallback);};
 scope.events(window).addEventListener('blur',pause);scope.events(window).addEventListener('focus',resume);
 scope.events(document).addEventListener('visibilitychange',()=>document.hidden?pause():resume());
 function beat(){
  const [speaker,line]=zh?briefing[i]:beats[i];caption.querySelector('b')!.textContent=speaker;caption.querySelector('p')!.textContent=line;
  root.dataset.beat=String(i);persist({...save!,beat:i});
  if(!muted)try{
   const ctx=audioContext();if(!ctx)return;
   const o=ctx.createOscillator(),gain=ctx.createGain(),now=ctx.currentTime;
   o.frequency.value=i===7?118:196+i*12;gain.gain.setValueAtTime(.0001,now);gain.gain.linearRampToValueAtTime(.028,now+.08);
   gain.gain.exponentialRampToValueAtTime(.0001,now+1.65);o.connect(gain).connect(ctx.destination);o.start();o.stop(now+1.7);
   scope.own(()=>{o.disconnect();gain.disconnect();});
  }catch{/* Subtitles and navigation are independent of audio. */}
 }
 function frame(now:number){
  if(done)return;
  if(!paused&&!document.hidden)t+=Math.min(.2,(now-last)/1000);
  last=now;
  if(t>=beats[i][2]){if(++i===beats.length){finish();return;}t=0;beat();}
  const progress=t/beats[i][2];caption.querySelector('progress')!.value=(i+progress)/beats.length;
  if(c)chart(c,i,progress,now/1000);
  scope.frame(frame);
 }
 let fallbackUsed=false;
 function fallback(){
  if(fallbackUsed||done||!scope.active)return;fallbackUsed=true;video?.remove();video=undefined;
  last=performance.now();beat();scope.frame(frame);
 }
 if(film){
  video=document.createElement('video');video.muted=muted;video.playsInline=true;root.insertBefore(video,skip);
  video.onended=finish;video.onerror=fallback;video.src=film;resume();
  scope.later(()=>{if(video&&!video.currentTime)fallback();},5500);
  scope.own(()=>{video?.pause();video?.removeAttribute('src');});
 }else fallback();
}
function chart(c:CanvasRenderingContext2D,i:number,p:number,t:number){
 c.clearRect(0,0,1600,900);c.save();
 const zoom=i<7?1+.022*(i+p):1.15+Math.min(1,(i-7+p)*1.8)*2.25;
 c.translate(800,397);c.scale(zoom,zoom);c.translate(-800,-377);
 const line=(pts:number[][],color:string,w:number)=>{
  c.strokeStyle=color;c.lineWidth=w;c.beginPath();for(const [x,y] of pts)c.lineTo(x,y);c.stroke();
 };
 for(let x=0;x<=1600;x+=64)line([[x,0],[x,900]],'#b4e5ff24',1);
 for(let y=0;y<=900;y+=64)line([[0,y],[1600,y]],'#b4e5ff24',1);
 for(let n=0;n<12;n++){
  const coast=Array.from({length:141},(_,a)=>[a*12,376+Math.sin(a*.11)*58+(n%2?1:-1)*(114+Math.sin(a*.23)*47+Math.sin(a*.76)*9+n*14)]);
  line(coast,'#91d6cc48',1.3);
 }
 const nodes=[[355,295],[1250,232],[965,540]];
 for(const [j,[x,y]] of nodes.entries()){
  const color=['#9be3ff','#ffad78','#86ecd2'][j];
  c.fillStyle=color;c.font='bold 23px Arial';c.textAlign='center';
  c.fillText(['AURORA','MERIDIAN','FREE PORTS'][j],x,y-42);
  c.beginPath();c.arc(x,y,10,0,7);c.fill();
  c.beginPath();c.arc(x,y,23+Math.sin(t*3+j)*4,0,7);c.strokeStyle=color;c.stroke();
  const [a,b]=nodes[(j+1)%3];c.setLineDash([6,7]);c.lineDashOffset=-t*15;line([[x,y],[a,b]],color,2);c.setLineDash([]);
  for(let k=0;k<4;k++){
   const f=(k*.25+t*.055)%1;c.save();c.translate(x+(a-x)*f,y+(b-y)*f);c.rotate(Math.atan2(b-y,a-x));
   c.fillStyle=i>=5?'#ffbc74':'#effffe';c.beginPath();c.moveTo(13,0);c.lineTo(-7,-6);c.lineTo(-3,0);c.lineTo(-7,6);c.fill();c.restore();
  }
 }
 if(i>=6){
  c.globalAlpha=i===6?p:1;
  line([[795,212],[810,290],[800,377],[820,470],[806,590]],'#4ab6d68c',21);
  line([[519,377],[1035,377]],'#d5eaeb',2);
  for(const x of [786,814])line([[x,367],[x,387]],'#ff7855',6);
  c.fillStyle='#ffbd8e';c.font='bold 11px Arial';c.fillText('RED SPAN',800,352);
  if(i>=7){
   for(let k=0;k<5;k++)c.fillRect(766-k*13,373,9,6);
   c.beginPath();c.arc(800,377,24+(t*23)%25,0,7);c.strokeStyle='#ff684f';c.stroke();
   c.fillText('CONVOY HALTED',742,395);c.fillText('TRANSIT HUB',873,365);
  }
 }
 c.restore();
}
export function report(root:HTMLElement,s:Save,replay:boolean,stats=s.report!){
 root.innerHTML=flightReport(stats,replay,zh);
 root.querySelector('button')!.onclick=()=>{if(!replay)persist({...s,step:'home'});transitionTo(HUB);};
 root.querySelector('button')!.focus();
}
