// Take 1: 104.68s / 141.5 BPM. All internal edits on measured downbeats.
export const OP_START=26.56, OP_END=46.61879, OP_DURATION=OP_END-OP_START;
export const SHOTS=[
 {at:26.56,id:'hangar',name:'HANGAR'},
 {at:27.95679,id:'operator',name:'OPERATOR'},
 {at:29.65252,id:'pilot',name:'PILOT'},
 {at:31.34821,id:'formation',name:'FORMATION'},
 {at:33.04402,id:'wing',name:'WING PASS'},
 {at:34.74075,id:'shift',name:'SHIFT'},
 {at:36.43721,id:'mech',name:'VANGUARD'},
 {at:38.13392,id:'armor',name:'GROUND ADVANCE'},
 {at:39.83031,id:'strike',name:'AIR SUPPORT'},
 {at:41.52698,id:'frontline',name:'FRONTLINE'},
 {at:43.22379,id:'title',name:'SKYFRONT'}
] as const;
export type ShotId=(typeof SHOTS)[number]['id'];
export function shotAt(time:number){const t=Math.max(OP_START,Math.min(OP_END,Number.isFinite(time)?time:OP_START));let index=0;for(let i=1;i<SHOTS.length;i++)if(t>=SHOTS[i].at)index=i;const shot=SHOTS[index];const end=SHOTS[index+1]?.at??OP_END;return {index,shot,elapsed:t-shot.at,progress:(t-shot.at)/(end-shot.at)};}
export function shiftForm(elapsed:number){const x=Math.max(0,Math.min(1,(elapsed-.14)/1.12));return x*x*(3-2*x);}
export function matchesTake1(duration:number){return Number.isFinite(duration)&&Math.abs(duration-104.68)<3&&duration>OP_END;}
export function audioOffsetForDuration(duration:number):number|null{if(matchesTake1(duration))return OP_START;if(Number.isFinite(duration)&&Math.abs(duration-OP_DURATION)<.35&&duration>=OP_DURATION-.12)return 0;return null;}
export function wipePhase(time:number):number|null{for(const cut of [31.34821,34.74075]){const p=(time-cut+.15)/.30;if(p>=0&&p<=1)return p;}return null;}

