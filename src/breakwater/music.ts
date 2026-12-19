import {audioContext} from '../runtime-audio'
import {fetchOpeningAudio} from '../asset-network'
import {BATTLE_MUSIC_TRACKS,prepareBattleLoop} from '../battle-music-loop'

export type HarborTrack = {buffer:AudioBuffer;loopStart:number;loopEnd:number}
export async function prepareHarborTrack():Promise<HarborTrack|null>{
  try{
    const track=BATTLE_MUSIC_TRACKS.find(t=>t.id==='breakwater')!
    const url=new URL(import.meta.env.BASE_URL+track.path,location.href)
    const blob=await fetchOpeningAudio(url.href)
    if(blob.size!==4409583)return null
    const buffer=await audioContext().decodeAudioData(await blob.arrayBuffer())
    return {buffer,...prepareBattleLoop(buffer,track.choices[1])}
  }catch{return null}
}

// A scene owns one prepared buffer. Pause retains its position on the audio clock.
export class HarborMusic{
  private source?:AudioBufferSourceNode
  private track?:HarborTrack
  private started=0
  private offset=0
  private playing=false
  private closed=false
  constructor(private ctx:AudioContext,private gain:GainNode,pending:Promise<HarborTrack|null>){
    void pending.then(track=>{
      if(this.closed||!track)return
      this.track=track
      this.sync()
    })
  }
  set volume(value:number){this.gain.gain.setTargetAtTime(value,this.ctx.currentTime,.025)}
  private sync(){
    if(!this.playing||this.closed||!this.track||this.source)return
    const {buffer,loopStart,loopEnd}=this.track
    const source=this.ctx.createBufferSource()
    Object.assign(source,{buffer,loop:true,loopStart,loopEnd})
    source.connect(this.gain)
    this.started=this.ctx.currentTime
    source.start(0,this.offset)
    this.source=source
  }
  play(){this.playing=true;this.sync()}
  pause(){
    this.playing=false
    if(!this.source||!this.track)return
    this.offset+=this.ctx.currentTime-this.started
    const {loopStart,loopEnd}=this.track
    if(this.offset>=loopEnd)this.offset=loopStart+(this.offset-loopStart)%(loopEnd-loopStart)
    this.source.stop()
    this.source.disconnect()
    this.source=undefined
  }
  reset(){this.pause();this.offset=0}
  close(){this.reset();this.closed=true;this.track=undefined;this.gain.disconnect()}
}
