import {attackOffset} from '../departure-sound'
import {audioContext} from '../runtime-audio'
import {fetchDepartureAsset} from '../asset-network'
import {BATTLE_MUSIC_TRACKS,prepareBattleLoop} from '../battle-music-loop'

export type HarborTrack = {buffer:AudioBuffer;loopStart:number;loopEnd:number}
const track=BATTLE_MUSIC_TRACKS.find(t=>t.id==='breakwater')!
// Warm only compressed bytes in Operation. Decode once when the sortie is committed.
export async function fetchHarborMaster(){
  try{
    const url=new URL(import.meta.env.BASE_URL+track.path,location.href)
    const blob=await fetchDepartureAsset(url.href)
    return blob.size===4409583?blob:null
  }catch{return null}
}
export async function prepareHarborTrack(warm?:Promise<Blob|null>):Promise<HarborTrack|null>{
  try{
    const blob=await warm??await fetchHarborMaster()
    if(!blob)return null
    const buffer=await audioContext().decodeAudioData(await blob.arrayBuffer())
    return {buffer,...prepareBattleLoop(buffer,track.choices[1])}
  }catch{return null}
}

export function harborMix(){
  try{
    const level=Number(localStorage.getItem('bw.level')??.85)
    return {level:Number.isFinite(level)?Math.min(1,Math.max(0,level)):.85,mute:localStorage.getItem('bw.mute')==='1'}
  }catch{return {level:.85,mute:false}}
}

export const HARBOR_MUSIC_LEVEL=.48

// A scene owns one prepared buffer. Pause retains its position on the audio clock.
export class HarborMusic{
  private source?:AudioBufferSourceNode
  private track?:HarborTrack
  private started=0
  private offset=0
  private release?:number
  private playing=false
  private closed=false
  private level=1
  private songLevel=HARBOR_MUSIC_LEVEL
  constructor(private ctx:AudioContext,private gain:GainNode,pending:Promise<HarborTrack|null>,private hubMuted=false){
    // Keep the same path through the cut. Only effects go through Radio's compressor.
    const {level,mute}=harborMix()
    this.level=mute?0:level
    gain.gain.value=this.output
    gain.connect(ctx.destination)
    void pending.then(track=>{
      if(this.closed||!track)return
      this.track=track
      this.sync()
    })
  }
  // Align the first audible attack with the catapult, including a late decode.
  launch(at:number){
    this.release=at
    this.play()
  }
  skip(){
    if(this.release===undefined||this.ctx.currentTime>=this.release)return
    if(this.source){
      if(this.started<=this.ctx.currentTime)return
      this.source.stop()
      this.source.disconnect()
      this.source=undefined
    }
    this.release=this.ctx.currentTime
    this.sync()
  }
  private get output(){return this.hubMuted?0:this.level*this.songLevel}
  setMix(level:number){
    if(level===this.level)return
    this.level=level
    this.gain.gain.setTargetAtTime(this.output,this.ctx.currentTime,.025)
  }
  set volume(value:number){
    if(value===this.songLevel)return
    this.songLevel=value
    this.gain.gain.setTargetAtTime(this.output,this.ctx.currentTime,.025)
  }
  private sync(){
    if(!this.playing||this.closed||!this.track||this.source)return
    const {buffer,loopStart,loopEnd}=this.track
    const source=this.ctx.createBufferSource()
    Object.assign(source,{buffer,loop:true,loopStart,loopEnd})
    source.connect(this.gain)
    const now=this.ctx.currentTime
    this.started=now
    if(this.release!==undefined){
      const at=this.release-attackOffset(buffer.getChannelData(0),buffer.sampleRate)
      this.started=Math.max(now,at)
      this.offset=Math.max(0,now-at)
    }
    source.start(this.started>now?this.started:0,this.offset)
    this.source=source
  }
  play(){this.playing=true;this.sync()}
  pause(){
    this.playing=false
    this.release=undefined
    if(!this.source||!this.track)return
    this.offset+=Math.max(0,this.ctx.currentTime-this.started)
    const {loopStart,loopEnd}=this.track
    if(this.offset>=loopEnd)this.offset=loopStart+(this.offset-loopStart)%(loopEnd-loopStart)
    this.source.stop()
    this.source.disconnect()
    this.source=undefined
  }
  reset(){this.pause();this.offset=0}
  close(){this.reset();this.closed=true;this.track=undefined;this.gain.disconnect()}
}
