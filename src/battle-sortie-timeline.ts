// Independent battle preview timeline. The 147 BPM grid is provisional, not measured onset alignment.
export const BATTLE_BPM=147;
export const BATTLE_BEAT=60/BATTLE_BPM;
export const BATTLE_GO=1.2;
export const BATTLE_SHOTS=[
 {at:0,id:'standby',name:'STANDBY'},
 {at:BATTLE_GO,id:'clearance',name:'LAUNCH AUTHORIZED'},
 {at:BATTLE_GO+BATTLE_BEAT,id:'throttle',name:'FULL THROTTLE'},
 {at:BATTLE_GO+2*BATTLE_BEAT,id:'launch',name:'CATAPULT'},
 {at:BATTLE_GO+6*BATTLE_BEAT,id:'flight',name:'SKYBOUND'},
 {at:BATTLE_GO+10*BATTLE_BEAT,id:'dive',name:'COMBAT DIVE'},
 {at:BATTLE_GO+14*BATTLE_BEAT,id:'entry',name:'COMBAT ENTRY'}
] as const;
export const BATTLE_END=BATTLE_GO+18*BATTLE_BEAT;
export function battleShot(time:number){
 const t=Math.min(BATTLE_END,Math.max(0,Number.isFinite(time)?time:0));
 let i=0;for(let j=1;j<BATTLE_SHOTS.length;j++)if(t>=BATTLE_SHOTS[j].at)i=j;
 const shot=BATTLE_SHOTS[i],end=BATTLE_SHOTS[i+1]?.at??BATTLE_END;
 return {shot,index:i,progress:(t-shot.at)/(end-shot.at)};
}
export const battleMusicTime=(t:number)=>Math.max(0,t-BATTLE_GO);
