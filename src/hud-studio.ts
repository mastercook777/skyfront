declare const __SKYFRONT_VERSION__: string;
import './hud-clite.css';
import './hud-studio.css';
import {hq,clock,post,slashes,unitCard,skill,logisticsSkill,hero,economy,stick,mapFrame,type UnitView,type Faction} from './hud-clite';
// Review-only imports: accepted masters and reuse candidates are not live-game bindings.
import tank from '../art/2d/candidates/units/tank.webp';
import heavy from '../art/2d/candidates/units/heavy-tank.webp';
import infantry from '../art/2d/candidates/units/infantry.webp';
import rocket from '../art/2d/candidates/units/rocket.webp';
import artillery from '../art/2d/units/artillery.png';
import aa from '../art/2d/units/anti-air.png';
import repair from '../art/2d/units/repair.png';
import helicopter from '../art/2d/units/helicopter.png';
import missile from '../art/2d/candidates/skills/missile.webp';
import mech from '../art/2d/candidates/skills/mech-form.webp';
import fighter from '../art/2d/candidates/skills/fighter-form.webp';
import load from '../art/2d/candidates/skills/load.webp';
import drop from '../art/2d/candidates/skills/airdrop.webp';
const root=document.querySelector<HTMLElement>('#studio')!;
// Preview-only alpha trim: preserve master files and aspect ratio; remove surplus transparent border.
const previewArt=new Map<string,string>();
const art=(url:string)=>previewArt.get(url)??url;
async function prepareArt(url:string){try{const img=new Image();img.src=url;await img.decode();const w=img.naturalWidth,h=img.naturalHeight;if(!w||!h)return;const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d',{willReadFrequently:true});if(!ctx)return;ctx.drawImage(img,0,0);const d=ctx.getImageData(0,0,w,h).data;let x0=w,y0=h,x1=-1,y1=-1;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(d[(y*w+x)*4+3]>64){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}if(x1<x0||y1<y0)return;const pad=Math.ceil(Math.max(x1-x0,y1-y0)*.025);x0=Math.max(0,x0-pad);y0=Math.max(0,y0-pad);x1=Math.min(w-1,x1+pad);y1=Math.min(h-1,y1+pad);const bw=x1-x0+1,bh=y1-y0+1,scale=Math.min(1,512/Math.max(bw,bh));const out=document.createElement('canvas');out.width=Math.max(1,Math.round(bw*scale));out.height=Math.max(1,Math.round(bh*scale));out.getContext('2d')!.drawImage(img,x0,y0,bw,bh,0,0,out.width,out.height);previewArt.set(url,out.toDataURL('image/png'));}catch{/* original is the fallback */}}

const units:UnitView[]=[
 {id:'tank',name:'Tank',short:'TNK',cost:80,url:tank,count:3,stock:1,on:true},
 {id:'heavy',name:'Heavy Tank',short:'HTK',cost:180,url:heavy,count:2,stock:0,on:true},
 {id:'infantry',name:'Trooper',short:'INF',cost:40,url:infantry,count:4,stock:2,on:true,pending:true},
 {id:'rocket',name:'Rocket',short:'RKT',cost:65,url:rocket,count:1,stock:0,on:true},
 {id:'artillery',name:'Artillery',short:'ART',cost:120,url:artillery,count:0,stock:1,on:false},
 {id:'aa',name:'Anti-air',short:'AA',cost:100,url:aa,count:2,stock:0,on:true},
 {id:'repair',name:'Repair',short:'REP',cost:60,url:repair,count:1,stock:0,on:true},
 {id:'helicopter',name:'Helicopter',short:'HEL',cost:140,url:helicopter,count:1,stock:0,on:true}];
let form:'FLIGHT'|'MECH'='FLIGHT',cargo=1,hp=82,blue=800,orange=520,credits=245,cooldown=0,timer=272,owner:Faction='neutral',light=false,compact=false;
const title=(s:string,n='')=>`<h2 class="studio-section-title">${slashes()}<span>${s}</span><i></i><small>${n}</small></h2>`;
const labeled=(name:string,html:string)=>`<div class="studio-skill-item">${html}<span class="studio-label">${name}</span></div>`;
const missileButton=()=>skill('missile','Missile',art(missile),cooldown>0?'cooling':'ready',cooldown,6,false,'3×2');
const render=()=>{
 root.innerHTML=`<header class="studio-head"><div><div class="studio-kicker">FIELD SYSTEMS / DESIGN REVIEW</div><h1>SKYFRONT <span>C-LITE</span></h1><p>HUD STUDIO · COMPONENT BUILD · v${__SKYFRONT_VERSION__}</p></div><a href="./workspace.html">← WORKSPACE</a></header>
 <div class="studio-toolbar"><div><button id="tone" aria-pressed="${light}">${light?'DARK':'BRIGHT'} SURFACE</button><button id="scale" aria-pressed="${compact}">${compact?'LARGE':'PHONE'} SCALE</button><button id="damage">DAMAGE / CAPTURE</button><button id="resetStudio">RESET</button></div><span>Interactive visual review · not a live match</span></div>
 <div class="studio-board ${light?'bright':''} ${compact?'phone':''}"><section>${title('BATTLE STATUS','01 / ARMOR CAPS')}<div class="studio-front"><div class="cl-front">${hq('blue',blue,800)}${clock(Math.floor(timer/60)+':'+String(timer%60).padStart(2,'0'))}${hq('orange',orange,800)}</div><div class="cl-post-row">${slashes()}${post('A','blue')}${post('B',owner,owner==='neutral'?.46:1,owner==='neutral')}${post('C','orange')}${slashes()}</div></div></section>
 <section>${title('UNIT CARDS','02 / ACTUAL ARTWORK')}<div class="studio-cards">${units.map(u=>unitCard({...u,url:art(u.url)},compact)).join('')}</div><div class="studio-compact"><span>COMBAT STRIP / 5 OF 8</span><div>${[units[2],units[1],units[7],units[3],units[6]].map(u=>unitCard({...u,url:art(u.url)},true)).join('')}</div></div></section>
 <div class="studio-action-grid"><section>${title('OPERATION BUTTONS','03 / LIVE CONTROLS')}<div class="studio-actions">${labeled('MISSILE',missileButton())}${labeled(form==='FLIGHT'?'MECH FORM':'FIGHTER FORM',skill('transform','Transform to '+(form==='FLIGHT'?'mech':'fighter'),art(form==='FLIGHT'?mech:fighter)))}${labeled('LOAD',logisticsSkill('load','load',cargo>=3?'blocked':'ready'))}${labeled('AIRDROP',logisticsSkill('drop','drop',cargo===0?'blocked':'ready'))}</div></section><section>${title('MISSILE STATES','04 / STATE GRAMMAR')}<div class="studio-states">${labeled('NORMAL',skill('sample-ready','Normal',art(missile)))}${labeled('COOLDOWN',skill('sample-cooling','Cooldown',art(missile),'cooling',2.5,6))}${labeled('DISABLED',skill('sample-blocked','Disabled',art(missile),'blocked'))}</div></section></div>
 <section class="studio-logistics-review">${title('LOGISTICS / C ARROW','08 / APPROVED')}<div class="studio-logistics-grid">${(['load','drop'] as const).map(direction=>`<div class="studio-logistics-group"><span class="studio-logistics-name">${direction==='load'?'LOAD':'AIRDROP'} · 54 PX</span><div class="studio-logistics-states">${labeled('READY',logisticsSkill('arrow-'+direction+'-ready',direction))}${labeled(direction==='load'?'HELD':'READY',logisticsSkill('arrow-'+direction+'-active',direction,direction==='load'?'active':'ready'))}${labeled('DISABLED',logisticsSkill('arrow-'+direction+'-blocked',direction,'blocked'))}</div></div>`).join('')}<div class="studio-logistics-group studio-logistics-small"><span class="studio-logistics-name">44 PX / NO LABELS</span><div class="studio-logistics-pair">${logisticsSkill('arrow-small-load','load')}${logisticsSkill('arrow-small-drop','drop')}</div></div><div class="studio-logistics-group studio-logistics-original"><span class="studio-logistics-name">PREVIOUS ART / 54 PX</span><div class="studio-logistics-pair">${skill('arrow-old-load','Previous load',art(load),'ready',0,0,true)}${skill('arrow-old-drop','Previous airdrop',art(drop),'ready',0,0,true)}</div></div></div></section>
 <div class="studio-lower"><section>${title('HERO / MECH STATUS','05')}${hero(art(mech),4,hp,100,68,85,form)}</section><section>${title('RESOURCE / CARGO','06')}${economy(credits,18,cargo,3)}</section></div>
 <div class="studio-utility"><section>${title('TOUCH / MAP','07')}<div class="studio-utility-items">${stick()}${mapFrame()}</div></section><aside><b>ART DIRECTION v1.0</b><p>Original vehicle masters and reuse candidates; frame and state layers are procedural. Switch surface and scale to inspect legibility. This is not the battlefield and does not change live gameplay.</p></aside></div></div>`;
 const joystick=root.querySelector<HTMLElement>('.cl-stick')!,knob=joystick.querySelector<HTMLElement>('.cl-knob')!;
 const move=(e:PointerEvent)=>{const box=joystick.getBoundingClientRect(),dx=e.clientX-box.x-box.width/2,dy=e.clientY-box.y-box.height/2,limit=box.width*.25,s=Math.min(1,limit/(Math.hypot(dx,dy)||1));knob.style.transform=`translate(calc(-50% + ${dx*s}px),calc(-50% + ${dy*s}px))`};
 joystick.addEventListener('pointerdown',e=>{joystick.setPointerCapture(e.pointerId);move(e)});joystick.addEventListener('pointermove',e=>{if(joystick.hasPointerCapture(e.pointerId))move(e)});const release=()=>{knob.style.transform='translate(-50%,-50%)'};joystick.addEventListener('pointerup',release);joystick.addEventListener('pointercancel',release);
};
root.addEventListener('click',e=>{const b=(e.target as HTMLElement).closest<HTMLButtonElement>('button');if(!b||b.getAttribute('aria-disabled')==='true')return;
 if(b.dataset.unit){const u=units.find(x=>x.id===b.dataset.unit);if(u)u.on=!u.on;render();return;}
 switch(b.id||b.dataset.skill){case 'tone':light=!light;break;case 'scale':compact=!compact;break;case 'damage':blue=Math.max(0,blue-45);orange=Math.max(0,orange-80);hp=Math.max(0,hp-9);credits+=30;timer=Math.max(0,timer-12);owner=owner==='neutral'?'blue':owner==='blue'?'orange':'neutral';break;case 'resetStudio':form='FLIGHT';cargo=1;hp=82;blue=800;orange=520;credits=245;cooldown=0;timer=272;owner='neutral';units.forEach(u=>u.on=u.id!=='artillery');break;case 'missile':cooldown=6;break;case 'transform':form=form==='FLIGHT'?'MECH':'FLIGHT';break;case 'load':cargo=Math.min(3,cargo+1);break;case 'drop':cargo=Math.max(0,cargo-1);break;default:return;}render();});
root.textContent='Preparing original artwork…';void Promise.all([...units.map(u=>u.url),missile,mech,fighter,load,drop].map(prepareArt)).then(render);let last=performance.now();setInterval(()=>{const now=performance.now(),dt=(now-last)/1000;last=now;if(cooldown<=0)return;cooldown=Math.max(0,cooldown-dt);const b=root.querySelector('[data-skill="missile"]');if(b)b.outerHTML=missileButton();},100);
