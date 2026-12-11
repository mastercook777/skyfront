// Full Take 1 (141.5 BPM). Suno measured downbeats; 33.04402 is producer-approved title anchor.
export const TITLE_ANCHOR=33.04402;
export const SORTIE_END=16.07306;
export const SORTIE_SHOTS=[
 {at:0,id:'fortress',name:'SKY FORTRESS'},
 {at:2.50842,id:'gate',name:'BAY OPENING'},
 {at:5.89204,id:'tunnel',name:'GUIDE LIGHTS'},
 {at:9.28006,id:'pilot',name:'PILOT LINK'},
 {at:10.97617,id:'throttle',name:'LAUNCH CLEARANCE'},
 {at:12.67612,id:'launch',name:'CATAPULT'}
] as const;
export function sortieShot(time:number){const t=Math.min(SORTIE_END,Math.max(0,Number.isFinite(time)?time:0));let i=0;for(let j=1;j<SORTIE_SHOTS.length;j++)if(t>=SORTIE_SHOTS[j].at)i=j;const shot=SORTIE_SHOTS[i],end=SORTIE_SHOTS[i+1]?.at??SORTIE_END;return {shot,index:i,elapsed:t-shot.at,progress:(t-shot.at)/(end-shot.at)};}
export const clamp=(p:number)=>Math.min(1,Math.max(0,p));
export const ease=(p:number)=>{const x=clamp(p);return x*x*(3-2*x);};
export function lampLevel(index:number,progress:number){return ease((progress-index*.073)/.11);}
export function launchFrame(progress:number){const p=clamp(progress);return p<.12?1:p<.25?2:p<.43?3:p<.68?4:5;}
export function sortieAudioOffset(duration:number){if(!Number.isFinite(duration))return null;return Math.abs(duration-104.712)<3||Math.abs(duration-SORTIE_END)<.25&&duration>=SORTIE_END-.06?0:null;}
