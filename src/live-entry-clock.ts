import {LIVE_REVEAL,LIVE_END} from './live-entry-pose';
// Audio owns the approved opening. Once the cloud fills the screen, guarantee
// one submitted covered-sky frame and one covered-world frame, even after a
// long main-thread stall. Continue the visual descent on RAF time; never seek
// across the landing because the music clock has advanced.
export class EntryFrameClock{
 private t=0;private phase:0|1|2|3=0;
 reset(){this.t=0;this.phase=0;}
 advance(raw:number,elapsed:number,launchAnchor?:number){
  // One actual green-lamp/catapult frame survives a skipped RAF interval.
  // Audio remains authoritative; the next frame catches up to raw time.
  if(this.phase===0&&launchAnchor!==undefined&&this.t<launchAnchor&&raw>=launchAnchor)return this.t=launchAnchor;
  if(this.phase===0){if(raw<LIVE_REVEAL){this.t=Math.max(this.t,raw);return this.t;}this.phase=1;return this.t=LIVE_REVEAL-.00001;}
  if(this.phase===1){this.phase=2;return this.t=LIVE_REVEAL;}
  if(this.phase===2)this.phase=3;
  return this.t=Math.min(LIVE_END,this.t+Math.max(0,Math.min(.25,elapsed)));
 }
}
export function battleRenderRatio(deviceRatio:number,mobile:boolean){return Math.max(1,Math.min(deviceRatio,mobile?1.25:1.5));}
