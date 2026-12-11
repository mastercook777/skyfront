// Measured Take 1 (104.68s, 141.5 BPM), downbeats from Suno analysis.
// Shot 1 begins exactly at the detected section boundary, later cuts on bar starts.
export const OP_START=26.56;
export const OP_END=46.61879;
export const OP_DURATION=OP_END-OP_START;
export const SHOTS=[
 {at:26.56,chapter:'01 / SIGNAL',title:'AWAKEN',subtitle:'VANGUARD / PILOT LINK'},
 {at:29.65252,chapter:'02 / SORTIE',title:'TAKE FLIGHT',subtitle:'FORMATION / SKY SECTOR'},
 {at:33.04402,chapter:'03 / SHIFT',title:'TRANSFORM',subtitle:'VANGUARD / VARIABLE FRAME'},
 {at:38.13392,chapter:'04 / FRONTLINE',title:'BREAK THROUGH',subtitle:'COMBINED ARMS / ADVANCE'},
 {at:43.22379,chapter:'05 / BEYOND',title:'',subtitle:''}
] as const;
export function shotAt(time:number){const t=Math.max(OP_START,Math.min(OP_END,Number.isFinite(time)?time:OP_START));let index=0;for(let i=1;i<SHOTS.length;i++)if(t>=SHOTS[i].at)index=i;const shot=SHOTS[index];const end=SHOTS[index+1]?.at??OP_END;return {index,shot,elapsed:t-shot.at,progress:(t-shot.at)/(end-shot.at)};}
