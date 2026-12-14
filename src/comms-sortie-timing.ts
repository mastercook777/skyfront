import {productionCommsProfile} from './comms-profile';
import {BATTLE_GO} from './battle-sortie-timeline';
import {LIVE_REVEAL,LIVE_END} from './live-entry-pose';
// C06 rehearsal: actual dialogue clock, with the existing post-launch music/reveal relationship.
export const C06={warning:[.78,2.18,3.58],operator:1.25,operatorEnd:3.386,standby:3.92,pilot:4.8,throttle:5.45,go:6.528,flight:1.40,brief:1.70} as const;
export const C06_OFFSET=C06.go-BATTLE_GO;
export const C06_REVEAL=LIVE_REVEAL+C06_OFFSET;
export const C06_END=LIVE_END+C06_OFFSET;
export const C07_WARNING=[...C06.warning,C06.go-1.18] as const;
export const C08_WARNING=[.78,2,3.22,4.44,5.66] as const;
export const C07_BLEND=.34;
export const C07_SETTLE=.18;
// R12 composition only: paired shot entrance at the Pilot call; shared exit on go.
export function r12CompositionEnabled(){const q=new URL(location.href).searchParams;return c08Enabled()&&productionCommsProfile().pool==='r12'&&q.get('cutin')!=='legacy';}
export function cutinExitOpacity(t:number){const u=Math.max(0,Math.min(1,(t-C06.go)/C07_SETTLE));return 1-u*u;}

export function commsCut(){const q=new URL(location.href).searchParams.get('commsCut');return q==='c03'||q==='c04'||q==='c05'||q==='c06'||q==='c07'?q:'c08';}
export function c06Enabled(){return productionCommsProfile().enabled&&(commsCut()==='c06'||commsCut()==='c07'||commsCut()==='c08');}
export function c07Enabled(){return c06Enabled()&&(commsCut()==='c07'||commsCut()==='c08');}
export function c08Enabled(){return c06Enabled()&&commsCut()==='c08';}
export const c06SceneTime=(t:number)=>t<C06.go?t*BATTLE_GO/C06.go:t-C06_OFFSET;
export const c06ActualTime=(t:number)=>t<BATTLE_GO?t*C06.go/BATTLE_GO:t+C06_OFFSET;
// Copy the first approved warning pulse, preserving its pitch and attack. The
// source contains overlapping calls, so use the isolated first inter-onset span.
// A short fade at the cut avoids a discontinuity; silence spaces the three calls.
export function c06Alarm(source:AudioBuffer,ctx:AudioContext,polish=false,unified=false){
 const rate=source.sampleRate,from=Math.round(.78*rate),count=Math.round(.87*rate),fade=Math.round(.07*rate);
 const out=ctx.createBuffer(source.numberOfChannels,Math.ceil(C06.go*rate),rate);
 for(let ch=0;ch<source.numberOfChannels;ch++){const src=source.getChannelData(ch),dst=out.getChannelData(ch);for(const beat of unified?C08_WARNING:C06.warning){const start=Math.round(beat*rate);for(let i=0;i<count&&from+i<src.length&&start+i<dst.length;i++)dst[start+i]=src[from+i]*Math.min(1,(count-i)/fade,unified?i/(.008*rate):1,(dst.length-start-i)/fade);}}
 if(polish&&!unified){const at=Math.round(C07_WARNING[3]*rate),offset=Math.round(2.52*rate),n=Math.min(source.length-offset,out.length-at);for(let ch=0;ch<source.numberOfChannels;ch++){const src=source.getChannelData(ch),dst=out.getChannelData(ch);for(let i=0;i<n;i++)dst[at+i]=src[offset+i]*Math.min(1,i/(.018*rate),(n-i)/(.065*rate));}}
 return out;
}

/** Schedule against the hardware clock, not a narrow RAF onset window.
 * Preserve all approved start times; late attachment resumes at the correct
 * offset, and expired cues are never replayed over the next shot. */
export function sortieVoiceSchedule(start:number,duration:number,position:number,clock:number){
 if(![start,duration,position,clock].every(Number.isFinite)||duration<=0||position>=start+duration)return null;
 return {at:clock+Math.max(0,start-position),offset:Math.max(0,position-start)};
}
