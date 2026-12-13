import {BATTLE_GO} from './battle-sortie-timeline';
import {LIVE_REVEAL,LIVE_END} from './live-entry-pose';
// C06 rehearsal: actual dialogue clock, with the existing post-launch music/reveal relationship.
export const C06={warning:[.78,2.18,3.58],operator:1.25,operatorEnd:3.386,standby:3.92,pilot:4.8,throttle:5.45,go:6.528,flight:1.40,brief:1.70} as const;
export const C06_OFFSET=C06.go-BATTLE_GO;
export const C06_REVEAL=LIVE_REVEAL+C06_OFFSET;
export const C06_END=LIVE_END+C06_OFFSET;
export function commsCut(){const q=new URL(location.href).searchParams.get('commsCut');return q==='c03'||q==='c04'||q==='c05'?q:'c06';}
export function c06Enabled(){return new URL(location.href).searchParams.get('comms')==='1'&&commsCut()==='c06';}
export const c06SceneTime=(t:number)=>t<C06.go?t*BATTLE_GO/C06.go:t-C06_OFFSET;
export const c06ActualTime=(t:number)=>t<BATTLE_GO?t*C06.go/BATTLE_GO:t+C06_OFFSET;
// Copy the first approved warning pulse, preserving its pitch and attack. The
// source contains overlapping calls, so use the isolated first inter-onset span.
// A short fade at the cut avoids a discontinuity; silence spaces the three calls.
export function c06Alarm(source:AudioBuffer,ctx:AudioContext){
 const rate=source.sampleRate,from=Math.round(.78*rate),count=Math.round(.87*rate),fade=Math.round(.07*rate);
 const out=ctx.createBuffer(source.numberOfChannels,Math.ceil(C06.go*rate),rate);
 for(let ch=0;ch<source.numberOfChannels;ch++){const src=source.getChannelData(ch),dst=out.getChannelData(ch);for(const beat of C06.warning){const start=Math.round(beat*rate);for(let i=0;i<count&&from+i<src.length;i++)dst[start+i]=src[from+i]*Math.min(1,(count-i)/fade);}}
 return out;
}
