type Mode='sortie'|'battle'|'result';
type Size='phone'|'desktop';
type Tone='normal'|'urgent';
type Cue={id:string;role:'operator'|'pilot';text:string;phase:Mode;priority:number;window:{start:number;end:number}|null;encoded_seconds:{clean:number;radio:number};files:{clean:string;radio:string}};
type CommsEvent={cue:Cue;start:number;end:number;tone:Tone};
const $=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const base=import.meta.env.BASE_URL,stage=$('stage'),seek=$<HTMLInputElement>('seek'),play=$<HTMLButtonElement>('play'),replay=$<HTMLButtonElement>('replay'),sound=$<HTMLInputElement>('sound'),backdrop=$<HTMLImageElement>('backdrop'),portrait=$<HTMLImageElement>('portrait');
const paths={operator:'op/title/operator-p3.10-open.webp',pilot:'op/sortie/pilot-helmet.webp'};
const labels:Record<string,string>={'op.launch':'CLEARANCE','pilot.launch':'ACKNOWLEDGEMENT','op.arrival':'MISSION BRIEF','op.capture':'OUTPOST SECURED','op.post.lost':'OUTPOST LOST','op.hq.attack':'HQ UNDER ATTACK','op.hq.critical':'HQ CRITICAL','op.hero.critical':'ARMOR CRITICAL','op.victory':'VICTORY / OPERATOR','pilot.victory':'VICTORY / PILOT','op.defeat':'DEFEAT / OPERATOR','pilot.defeat':'DEFEAT / PILOT','op.draw':'DRAW'};
let mode:Mode='sortie',size:Size='phone',outcome='victory',battleCue='op.capture',catalog:Cue[]=[],events:CommsEvent[]=[],duration=12.6,time=0,origin=0,raf=0,playing=false,active='',frame='',audioToken=0;
const audio=new Audio();audio.preload='auto';
const scale=$<HTMLInputElement>('scale'),offset=$<HTMLInputElement>('offset');
function stopAudio(){audioToken++;audio.pause();audio.removeAttribute('src');audio.load();}
function pause(){playing=false;cancelAnimationFrame(raf);raf=0;play.textContent='▶ PLAY';stopAudio();active='';}
function applyLayout(){stage.style.setProperty('--scale',String(Number(scale.value)/100));stage.style.setProperty('--offset',offset.value+'%');$('scale-value').textContent=scale.value+'%';$('offset-value').textContent=offset.value+'%';}
function event(cue:Cue,start:number):CommsEvent{return {cue,start,end:start+cue.encoded_seconds.radio,tone:cue.phase==='battle'&&cue.priority>=3?'urgent':'normal'};}
function configure(){
 pause();time=0;
 const list=catalog.filter(c=>c.phase===mode);
 if(mode==='sortie'){duration=12.6;events=list.filter(c=>c.window).map(c=>event(c,c.window!.start));}
 else if(mode==='battle'){duration=4.5;events=list.filter(c=>c.id===battleCue).map(c=>event(c,.6));}
 else{duration=7.5;events=list.filter(c=>c.id.endsWith('.'+outcome)&&c.window).map(c=>event(c,c.window!.start));}
 events.sort((a,b)=>a.start-b.start);
 stage.dataset.mode=mode;stage.dataset.size=size;seek.max=String(duration);
 $('result-layout').hidden=mode!=='result';$('outcome').textContent=outcome.toUpperCase();$('outcome').dataset.outcome=outcome;
 $('scene-note').textContent=mode==='sortie'?'Original Battle Sortie frames; real timeline, static scene samples.':mode==='battle'?'Actual battle HUD capture. This is a layout preview, not live gameplay.':'Captured battlefield with a proposed debrief layout and illustrative report data.';
 $('frame-note').textContent='C01 / STATIC PORTRAITS';
 document.querySelectorAll<HTMLButtonElement>('button[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
 document.querySelectorAll<HTMLButtonElement>('button[data-size]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.size===size)));
 const bands=$('bands');bands.replaceChildren();
 for(const e of events){const el=document.createElement('div');el.className='band';el.dataset.role=e.cue.role;el.dataset.tone=e.tone;el.style.left=(e.start/duration*100)+'%';el.style.width=((e.end-e.start)/duration*100)+'%';el.textContent=labels[e.cue.id]||e.cue.id;bands.append(el);}
 const cues=$('cues');cues.replaceChildren();
 const choices=mode==='sortie'?list:mode==='battle'?list:list.filter(c=>c.role==='operator');
 for(const c of choices){const b=document.createElement('button');const l=mode==='result'?c.id.split('.')[1].toUpperCase():labels[c.id]||c.id;b.textContent=l;const sm=document.createElement('small');sm.textContent=mode==='sortie'?(c.window?.start.toFixed(2)+'s'):c.encoded_seconds.radio.toFixed(2)+'s';b.append(sm);b.setAttribute('aria-pressed',String(mode==='battle'?c.id===battleCue:mode==='result'?c.id.endsWith('.'+outcome):false));b.onclick=()=>{if(mode==='battle'){battleCue=c.id;configure();jump(.6);}else if(mode==='result'){outcome=c.id.split('.')[1];configure();jump(.5);}else jump(c.window?.start||0);};cues.append(b);}
 frame='';render();play.disabled=!events.length;replay.disabled=!events.length;
}
function sceneFrame(t:number){if(mode!=='sortie')return 'battle-'+size;
 if(t<3.7)return 'sortie-standby';if(t<4.5164)return 'sortie-clearance';if(t<6.149)return 'sortie-launch';if(t<7.782)return 'sortie-flight';if(t<8.7)return 'sortie-dive';return 'battle-'+size;
}
function setFrame(f:string){if(frame===f)return;frame=f;const requested=f;$('bgstate').hidden=false;$('bgstate').textContent='LOADING CAPTURE';
 backdrop.onload=()=>{if(frame===requested)$('bgstate').hidden=true;};backdrop.onerror=()=>{if(frame===requested){$('bgstate').hidden=false;$('bgstate').textContent='REFERENCE FRAME UNAVAILABLE';}};
 backdrop.src=base+'comms/frames/'+f+'.webp';if(backdrop.complete&&backdrop.naturalWidth)$('bgstate').hidden=true;
}
function setAudio(e:CommsEvent|null){stopAudio();if(!e||!playing||!sound.checked)return;const token=audioToken;audio.src=base+'voice-lab/'+e.cue.files.radio;const start=Math.max(0,time-e.start);
 const begin=()=>{if(token!==audioToken||!playing)return;if(start>0)audio.currentTime=start;void audio.play().catch(()=>{$('status').textContent='Audio playback blocked; enable voice and replay. Visual timing continues.';});};
 if(audio.readyState>=1)begin();else audio.addEventListener('loadedmetadata',begin,{once:true});
}
function render(){
 seek.value=String(time);$('clock').textContent=time.toFixed(2)+' / '+duration.toFixed(2);
 const e=events.find(e=>time>=e.start&&time<e.end)||null;
 const f=sceneFrame(time);setFrame(f);
 stage.dataset.scene=mode==='sortie'?(time>=8.7?'briefing':f.replace('sortie-','')):mode;
 $('scene-label').textContent=mode==='sortie'?(time>=8.7?'SORTIE / COMBAT ENTRY':'SORTIE / '+f.replace('sortie-','').toUpperCase()):mode==='battle'?'BATTLE / COMMS REVIEW':'RESULT / '+outcome.toUpperCase();
 stage.dataset.active=String(!!e);stage.dataset.tone=e?.tone||'normal';stage.dataset.role=e?.cue.role||'operator';
 if(e){const role=e.cue.role,name=role==='pilot'?'VANGUARD':'OPERATOR';$('speaker').textContent=name;$('channel').textContent=role==='pilot'?'COMMS / 02':'COMMS / 01';$('priority').textContent=e.tone==='urgent'?'! PRIORITY TRANSMISSION':mode==='sortie'?'FLIGHT CONTROL':'TACTICAL UPDATE';$('subtitle').textContent=e.cue.text;
 if(portrait.getAttribute('data-role')!==role){portrait.src=base+paths[role];portrait.dataset.role=role;}
 $('result-speaker').textContent=name;$('result-line').textContent=e.cue.text;}
 $('result-subtitle').hidden=!(mode==='result'&&e);
 const id=e?.cue.id||'';if(active!==id){active=id;setAudio(e);}
}
function jump(t:number){pause();time=Math.min(duration,Math.max(0,t));render();}
function tick(now:number){if(!playing)return;time=Math.min(duration,(now-origin)/1000);render();if(time>=duration){pause();return;}raf=requestAnimationFrame(tick);}
function start(){if(playing){pause();return;}if(time>=duration-.01)time=0;playing=true;active='';origin=performance.now()-time*1000;play.textContent='Ⅱ PAUSE';render();raf=requestAnimationFrame(tick);}
play.onclick=start;replay.onclick=()=>{jump(0);start();};seek.oninput=()=>jump(Number(seek.value));sound.onchange=()=>{active='';render();};$('guides').onchange=()=>{stage.querySelector<HTMLElement>('.safe-guide')!.hidden=!$<HTMLInputElement>('guides').checked;};
document.querySelectorAll<HTMLButtonElement>('[data-mode]').forEach(b=>b.onclick=()=>{mode=b.dataset.mode as Mode;configure();});document.querySelectorAll<HTMLButtonElement>('[data-size]').forEach(b=>b.onclick=()=>{size=b.dataset.size as Size;stage.dataset.size=size;frame='';render();});
scale.oninput=offset.oninput=applyLayout;$('reset').onclick=()=>{scale.value='100';offset.value='0';applyLayout();};
$('full').onclick=()=>{if(document.fullscreenElement)void document.exitFullscreen();else if(stage.requestFullscreen)void stage.requestFullscreen().catch(()=>{$('status').textContent='Rotate device for a larger preview.';});};
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});window.addEventListener('pagehide',pause);
applyLayout();
void fetch(base+'voice-lab/p01-r3/report.json').then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.json();}).then((rows:Cue[])=>{if(rows.length!==13)throw Error('Unexpected cue count');catalog=rows;configure();$('status').textContent='READY · 13 approved P01-R3 cues · radio audition only · no live bindings';}).catch(()=>{$('status').textContent='P01-R3 catalog unavailable. Reload to retry.';});
