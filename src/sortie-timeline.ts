// Full Take 1 (141.5 BPM). Original measured Title anchor retained for comparison.
export const ORIGINAL_TITLE_ANCHOR=33.04402;
export const TITLE_ANCHOR=36.43721; // provisional two-bar extension, not a measured accent
export const CALLBACK_START=33.468;
export const OPENING_SKIP_AVAILABLE=3;
/** Preserve the accepted return-to-sky and wingman handoff; never skip backwards. */
export function openingSkipTarget(t:number):number|null{return Number.isFinite(t)&&t>=OPENING_SKIP_AVAILABLE&&t<CALLBACK_START?CALLBACK_START:null;}
// Exact Take 1 word alignment (second “through”, not chorus first word).
export const WINGMAN_ENTRY=34.745;
export function callbackWingmanMotion(t:number){
 const p=clamp((t-WINGMAN_ENTRY)/(TITLE_ANCHOR-WINGMAN_ENTRY));
 return {join:p<=0?0:p>=1?1:1-(1-p)**2.4};
}
// Relative world-space formation paths, never screen-space unprojection.
// Camera looks along +Z, so screen-left is positive world X. Asymmetric
// outer distances compensate for the approved oblique camera composition.
export function callbackWingmanPose(t:number,i:number,leadZ=0){
 const side=i===0?-1:1,span=(i===0?26:23)-6.8,dt=TITLE_ANCHOR-WINGMAN_ENTRY;
 const p=clamp((t-WINGMAN_ENTRY)/dt),join=callbackWingmanMotion(t).join;
 const remaining=1-join,pre=Math.max(0,WINGMAN_ENTRY-t),approach=2.4/dt;
 const extra=pre*approach;
 const x=side*(6.8+span*(remaining+extra)),y=4.6+i*.45+.65*Math.sin(Math.PI*p),z=leadZ-5.7-i*.8-13*(remaining+extra);
 const rate=t<WINGMAN_ENTRY?approach:approach*(1-p)**1.4;
 const yaw=Math.atan2(-side*span*rate,32+13*rate);
 return {x,y,z,yaw,bank:side*(.04+.24*Math.abs(yaw)),join};
}
export const LAUNCH_END=16.07306;
export const RAID_DROP_START=22.01625; // interpolated half-bar
export const RAID_GROUND_START=23.29016; // interpolated beat
export const RAID_ASCENT_START=24.98788; // interpolated beat after cleave
export const RAID_CLOUD_ACCENT=26.26065; // measured downbeat: climb through cloud bank
export const RAID_MISSILES_START=27.10931; // measured mid-bar: first salvo
export const ASCENT_HANDOFF=(RAID_CLOUD_ACCENT-RAID_ASCENT_START)/(RAID_MISSILES_START-RAID_ASCENT_START);
export const SORTIE_END=39.83040; // two bars of title hold for animatic review
export const SORTIE_SHOTS=[
 {at:0,id:'fortress',name:'SKY FORTRESS'},
 {at:2.50842,id:'gate',name:'BAY OPENING'},
 {at:5.89204,id:'tunnel',name:'GUIDE LIGHTS'},
 {at:9.28006,id:'pilot',name:'PILOT LINK'},
 {at:10.97617,id:'throttle',name:'LAUNCH CLEARANCE'},
 {at:12.67612,id:'launch',name:'CATAPULT'},
 {at:LAUNCH_END,id:'formation',name:'SQUADRON FLIGHT'},
 {at:18.61817,id:'descent',name:'CLOUD DESCENT'},
 {at:20.31690,id:'approach',name:'FLANKING APPROACH'},
 {at:RAID_DROP_START,id:'airlift',name:'REAR-LINE AIRDROP'},
 {at:RAID_GROUND_START,id:'ground',name:'VANGUARD CLEAVE'},
 {at:RAID_ASCENT_START,id:'ascent',name:'REVERSE TRANSFORM / CLIMB'},
 {at:RAID_MISSILES_START,id:'missiles',name:'MISSILE BARRAGE'},
 {at:CALLBACK_START,id:'callback',name:'RETURN TO SKY'},
 {at:TITLE_ANCHOR,id:'title',name:'SKYFRONT'}
] as const;
export function sortieShot(time:number){const t=Math.min(SORTIE_END,Math.max(0,Number.isFinite(time)?time:0));let i=0;for(let j=1;j<SORTIE_SHOTS.length;j++)if(t>=SORTIE_SHOTS[j].at)i=j;const shot=SORTIE_SHOTS[i],end=SORTIE_SHOTS[i+1]?.at??SORTIE_END;return {shot,index:i,elapsed:t-shot.at,progress:(t-shot.at)/(end-shot.at)};}
export const clamp=(p:number)=>Math.min(1,Math.max(0,p));
// Take 1 lyric alignment: first sung word begins at 13.838s (Suno alignment).
// Retiming only the approved launch's exposure clock; retain every shot boundary.
export const VOCAL_ENTRY=13.838;
export const LAUNCH_EXIT_PROGRESS=.81;
const LAUNCH_START=SORTIE_SHOTS[5].at;
function launchHermite(t:number,duration:number,a:number,b:number,va:number,vb:number){
 const x=clamp(t/duration),x2=x*x,x3=x2*x;
 return (2*x3-3*x2+1)*a+(x3-2*x2+x)*duration*va+(-2*x3+3*x2)*b+(x3-x2)*duration*vb;
}
export function launchProgressAt(time:number){
 const t=Math.max(LAUNCH_START,Math.min(LAUNCH_END,Number.isFinite(time)?time:LAUNCH_START));
 if(t<=VOCAL_ENTRY)return clamp(launchHermite(t-LAUNCH_START,VOCAL_ENTRY-LAUNCH_START,0,LAUNCH_EXIT_PROGRESS,.30,.18));
 return clamp(launchHermite(t-VOCAL_ENTRY,LAUNCH_END-VOCAL_ENTRY,LAUNCH_EXIT_PROGRESS,1,.18,.045));
}
export const ease=(p:number)=>{const x=clamp(p);return x*x*(3-2*x);};
export function lampLevel(index:number,progress:number){return ease((progress-index*.073)/.11);}
// Exposure sheet: deliberately uneven holds, not nine equally spaced storyboard cuts.
// 0–2 ignition, 3–6 acceleration and exit, 7–8 airborne release.
export const LAUNCH_EXPOSURES=[0,.085,.17,.29,.43,.55,.66,.79,.90] as const;
export function launchFrame(progress:number){const p=clamp(Number.isFinite(progress)?progress:0);let i=0;for(let j=1;j<LAUNCH_EXPOSURES.length;j++)if(p>=LAUNCH_EXPOSURES[j])i=j;return i;}
export function launchMotion(progress:number){const p=clamp(progress),accel=ease((p-.18)/.35)*(1-ease((p-.68)/.24));return {zoom:1.035+.025*ease(p/.66)+.025*ease((p-.79)/.21),shake:accel*.003,streak:accel*.44,flash:.46*Math.max(0,1-Math.abs(p-.79)/.045)};}
// Layered launch: a single registered aircraft sprite, separate perspective tunnel,
// sky plate, engine anchors and optical FX. No redraw/morph of the airframe.
export type LaunchPose={x:number;y:number;width:number;thrust:number;travel:number;exit:number;gear:number;shake:number;attitude:number;contactSmoke:number};
export function layeredLaunchPose(progress:number):LaunchPose{
 const p=clamp(Number.isFinite(progress)?progress:0),travel=Math.pow(clamp((p-.16)/.64),2.25),exit=ease((p-.70)/.20);
 const portalX=501-181*ease(travel);
 // Takeoff transition: brief nose-up, small corrective counter-motion, then steady climb.
 const lift=ease((p-.75)/.085),settle=ease((p-.845)/.085),trim=ease((p-.93)/.07);
 const attitude=(-6.2*lift+7.5*settle-2.8*trim)*Math.PI/180;
 const contactSmoke=ease((p-.155)/.055)*(1-ease((p-.43)/.19));
 const climb=ease((p-.83)/.17);
 return {x:218+(portalX-218)*travel+65*exit+12*climb,y:225+24*travel-124*exit-14*climb-4*(lift-settle),width:400*(1-.76*travel)-15*exit-5*climb,
 thrust:.10+.90*ease((p-.04)/.32),travel,exit,gear:1-ease((p-.61)/.15),shake:Math.sin(Math.PI*clamp((p-.21)/.58))*.8,attitude,contactSmoke};
}
export function sortieAudioOffset(duration:number){if(!Number.isFinite(duration))return null;return Math.abs(duration-104.712)<3||Math.abs(duration-SORTIE_END)<.25&&duration>=SORTIE_END-.06?0:null;}

// Authored OP-only choreography, not a change to the live airlift rules.
export function airliftPose(progress:number){
 const p=clamp(Number.isFinite(progress)?progress:0),x=-35+30*p,y=6.5+2.3*ease((p-.43)/.57),bank=.16*Math.sin(Math.PI*p);
 const units=Array.from({length:3},(_,i)=>{
  const release=.22+.085*i,land=.59+.085*i,fall=clamp((p-release)/(land-release)),advance=Math.max(0,p-land);
  const landX=-35+30*release+2.9;
  const phase=p<release?'carried':p<land?'falling':'grounded';
  return {phase,fall,x:p<release?x-.55:landX-3.45*(1-fall)+advance*8,y:p<release?y-1.05:5.45*(1-fall*fall),z:(i-1)*(-1.1-1.1*fall),landX,dust:clamp(advance/.18)};
 });
 return {progress:p,x,y,bank,units};
}

export type AnimaticShot='formation'|'descent'|'approach'|'airlift'|'ground'|'ascent'|'missiles'|'callback'|'title';
export function isAnimaticShot(id:string):id is AnimaticShot{return ['formation','descent','approach','airlift','ground','ascent','missiles','callback','title'].includes(id);}
export function animaticPose(id:AnimaticShot,progress:number){
 const p=clamp(progress);
 const veil=id==='formation'?.68*Math.sin(Math.PI*clamp(p/.34)):id==='descent'?ease(p/.5)*(1-ease((p-.5)/.5)):id==='ascent'?ease((p-.39)/(ASCENT_HANDOFF-.39))*(1-ease((p-ASCENT_HANDOFF)/.21)):id==='callback'?.85*(1-ease(p/.32)):id==='missiles'?.85*ease((p-.85)/.15):0;
 const join=id==='formation'?ease(p/.68):id==='descent'?1-ease(p/.65):id==='callback'?callbackWingmanMotion(CALLBACK_START+p*(TITLE_ANCHOR-CALLBACK_START)).join:id==='title'?1:0;
 const pull=id==='formation'?.08*ease(p):id==='descent'?.08:id==='callback'?ease(p):id==='title'?1:0;
 const dive=id==='descent'?ease(p/.56):0;
 const climb=id==='ascent'?ease(p/.94):0;
 const surge=id==='missiles'?ease((p-.78)/.22):id==='callback'?1-ease(p/.4):0;
 const painted=id==='formation'?1-ease(p/.34):0;
 const form=id==='ground'?ease(p/.42):id==='ascent'?1-ease((p-.06)/.46):0;
 return {veil,join,pull,dive,climb,surge,painted,form,title:id==='title'?1:0};
}
// Quarter-note candidates extrapolated from the measured grid. Snap only to a
// strong nearby decoded PCM transient; never alter earlier locked music anchors.
export const TITLE_MENU_CUES=[2.12090,2.54475,2.96908].map(offset=>TITLE_ANCHOR+offset);
export function titleMenuOnsets(samples:Float32Array,rate:number){
 if(!Number.isFinite(rate)||rate<1000)return [...TITLE_MENU_CUES];
 const frame=.008,window=.080;
 return TITLE_MENU_CUES.map(cue=>{
  if(samples.length<(cue+window+.024)*rate)return cue;
  const energy=(t:number)=>{let sum=0,n=0;const start=Math.max(2,Math.round(t*rate)),end=Math.min(samples.length,start+Math.round(frame*rate));for(let i=start;i<end;i+=2){const s=samples[i],d=s-samples[i-2];sum+=s*s+.65*d*d;n++;}return Math.sqrt(sum/Math.max(1,n));};
  let best=cue,peak=0,mean=0,count=0;
  for(let k=-10;k<=10;k++){const t=cue+k*frame;const before=(energy(t-frame)+energy(t-2*frame))*.5,after=energy(t);const rise=Math.max(0,after-before);mean+=rise;count++;if(rise>peak){peak=rise;best=t;}}
  return peak>Math.max(.008,mean/count*2.2)?best:cue;
 });
}
export function titleReveal(t:number,cues:readonly number[]=TITLE_MENU_CUES){
 return {logo:ease((t-TITLE_ANCHOR)/.34),pilot:ease((t-TITLE_ANCHOR-.84848)/.62),operator:ease((t-TITLE_ANCHOR-1.69673)/.5),menu:cues.map(cue=>ease((t-cue)/.20)),menuHit:cues.map(cue=>t<cue?0:Math.exp(-(t-cue)/.095))};
}

/** R12 performance rehearsal: short translational camera impulse in 640x360
 * shot coordinates. No focal-length/scale change. Fixed renderer overscan
 * already covers these bounds. Smoke is independent of reduced motion. */
export function catapultImpact(elapsed:number){
 if(!Number.isFinite(elapsed)||elapsed<0||elapsed>=.52)return {x:0,y:0,dust:0};
 const k=elapsed<.32?Math.exp(-elapsed*12)*(1-ease(elapsed/.32)):0;
 const oscillation=Math.cos(elapsed*2*Math.PI*10.5);
 return {x:k===0?0:-2.4*k*oscillation,y:k===0?0:1.5*k*oscillation,
  dust:ease(elapsed/.075)*(1-ease((elapsed-.13)/.39))};
}

// The rehearsal holds both engines visibly lit while the aircraft is restrained.
// The exact same thrust value is used at the first launch frame; no ignition dip.
export function prelitLaunchThrust(progress:number,standby:boolean){return standby?.24:.24+.76*ease((progress-.04)/.32);}
