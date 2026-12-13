// Independent battle preview timeline. The 147 BPM grid is provisional, not measured onset alignment.
export const BATTLE_BPM=147;
export const BATTLE_BEAT=60/BATTLE_BPM;
import warningTiming from './battle-warning-timing.json';
export const BATTLE_GO=warningTiming.green;
export const WARNING_BEATS=warningTiming.beats;
export const BATTLE_SHOTS=[
 {at:0,id:'menu',name:'COMMAND HUB'},
 {at:.72,id:'standby',name:'BATTLE ALERT'},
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

const clamp=(v:number)=>Math.max(0,Math.min(1,v));
const smooth=(v:number)=>{const x=clamp(v);return x*x*(3-2*x);};
// Pure envelopes, independent of RAF and safe for arbitrary seek order.
export function battleOptics(t:number){
 const {shot,progress:p}=battleShot(t);
 const pre=t<BATTLE_GO;
 // Lighting follows its own continuous power-up, independent of warning calls.
 const red=pre?clamp((t-.76)/2.25):1;
 // Camera travels continuously through clearance; no plateaus at lamp or audio cues.
 const guideCamera=clamp((t-.20)/(BATTLE_GO+BATTLE_BEAT-.20));
 const menu=1-smooth((t-.08)/.70);
 // Finish the painted launch under the incoming real-time sky, not a frozen last frame.
 const blend=shot.id==='flight'?smooth(p/.36):shot.id==='launch'?0:shot.id==='dive'||shot.id==='entry'?1:0;
 const launch=shot.id==='launch'?.90*p:shot.id==='flight'?.90+.10*smooth(p/.36):0;
 const cloud=shot.id==='flight'?.72*Math.sin(Math.PI*smooth(p/.46)):0;
 return {red,guideCamera,menu,blend,launch,cloud,alarm:pre&&t>=WARNING_BEATS[0]-.06};
}
