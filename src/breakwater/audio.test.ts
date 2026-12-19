import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Radio } from './audio'
import { labRadio } from './lab-radio'

const { ctx, battleAudio, gains } = vi.hoisted(() => {
  const gains: { gain: { value: number } }[] = []
  const node = () => ({ connect: vi.fn((destination) => destination), disconnect: vi.fn() })
  const parameter = () => ({
    value: 1,
    setValueAtTime(value: number) { this.value = value },
    setTargetAtTime(value: number) { this.value = value },
  })
  const ctx = {
    sampleRate: 4, currentTime: 0,
    createBufferSource: () => ({ ...node(), start: vi.fn(), stop: vi.fn() }),
    createDynamicsCompressor: () => ({ ...node(), threshold: parameter(), ratio: parameter() }),
    createGain: () => {
      const result = { ...node(), gain: parameter() }
      gains.push(result)
      return result
    },
    createBuffer: () => ({ getChannelData: () => new Float32Array(8) }),
    createBiquadFilter: () => ({ ...node(), frequency: parameter() }),
    createMediaElementSource: () => node(),
    destination: node(),
  }
  const battleAudio = {
    setVolume: vi.fn(), setEnabled: vi.fn(), enterScene: vi.fn(), leaveScene: vi.fn(),
    unlock: vi.fn(async () => {}), flight: vi.fn(),
  }
  return { ctx, battleAudio, gains }
})
vi.mock('../runtime-audio', () => ({ audioContext: () => ctx }))
vi.mock('../audio', () => ({ battleAudio }))

class Media {
  currentTime = 0
  volume = 1
  paused = true
  loop = false
  constructor(public src: string) {}
  async play() { this.paused = false }
  pause() { this.paused = true }
  removeAttribute(key: string) { if (key === 'src') this.src = '' }
}

beforeEach(() => {
  gains.length = 0
  vi.stubGlobal('Audio', Media)
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: vi.fn() })
})
afterEach(() => vi.unstubAllGlobals())

describe('Breakwater soundtrack', () => {
  it('uses the exact lab track and opens the gate from zero only at live handoff', () => {
    const radio = labRadio() as Radio & {music:HTMLAudioElement}
    expect(radio.music.src).toBe('./audio/breakwater/operation-breakwater-a1.mp3')
    expect(radio.music.loop).toBe(true)
    const gate = gains[0].gain
    radio.start()
    expect(gate.value).toBe(0)
    expect(radio.music.paused).toBe(false)
    radio.music.currentTime = 3.5
    radio.beginBattle()
    expect(radio.music.currentTime).toBe(0)
    expect(gate.value).toBe(1)
    expect(radio.music.volume).toBe(0.48)
    radio.close()
  })

  it('pauses, resumes, mutes, and resets the same player at rematch without a new media element', () => {
    const radio = labRadio(), media = radio.music as HTMLAudioElement, gate = gains[0].gain
    radio.start()
    radio.beginBattle()
    media.currentTime = 42
    radio.pause(true)
    expect(media.paused).toBe(true)
    expect(radio.mix.gain.value).toBe(0)
    radio.pause(false)
    expect(media.paused).toBe(false)
    expect(media.currentTime).toBe(42)
    radio.mute = true
    radio.volume()
    expect(radio.mix.gain.value).toBe(0)
    radio.mute = false
    radio.volume()
    expect(radio.mix.gain.value).toBe(0.85)
    radio.pause(true)
    radio.start()
    expect(radio.music).toBe(media)
    expect(gate.value).toBe(0)
    expect(media.currentTime).toBe(0)
    radio.beginBattle()
    expect(gate.value).toBe(1)
    expect(media.paused).toBe(false)
    radio.close()
    expect(media.paused).toBe(true)
    expect(media.src).toBe('')
  })
})

it('keeps the A1+ loop across pause, duck and restart without double playback',async()=>{
  const {HarborMusic}=await import('./music')
  const nodes:ReturnType<typeof ctx.createBufferSource>[]=[]
  const clock={...ctx,createBufferSource:()=>{const node=ctx.createBufferSource();nodes.push(node);return node}}
  const gain=ctx.createGain()
  const music=new HarborMusic(clock as unknown as AudioContext,gain as unknown as GainNode,Promise.resolve({
    buffer:{} as AudioBuffer,loopStart:16.6935,loopEnd:182.094
  }))
  await Promise.resolve()
  expect(nodes).toHaveLength(0)
  music.play()
  music.play()
  expect(nodes).toHaveLength(1)
  expect(nodes[0]).toMatchObject({loop:true,loopStart:16.6935,loopEnd:182.094})
  clock.currentTime=185
  music.pause()
  expect(nodes[0].stop).toHaveBeenCalledTimes(1)
  music.volume=.24
  expect(gain.gain.value).toBeCloseTo(.24*.85)
  music.play()
  expect(nodes[1].start).toHaveBeenCalledWith(0,expect.closeTo(19.5995,4))
  music.reset()
  music.play()
  expect(nodes[2].start).toHaveBeenCalledWith(0,0)
  music.close()
  expect(nodes[2].disconnect).toHaveBeenCalled()
})

it('applies stored harbor levels and silence before the first sample, through handoff and speech',async()=>{
  const {HarborMusic}=await import('./music')
  const {Radio}=await import('./audio')
  for(const [hubMute,mute] of [[false,false],[true,false],[false,true]]){
    vi.stubGlobal('localStorage',{getItem:(key:string)=>key==='bw.level'?'.35':mute?'1':'0',setItem:vi.fn()})
    const gain=ctx.createGain()
    const song=new HarborMusic(ctx as unknown as AudioContext,gain as unknown as GainNode,Promise.resolve(null),hubMute)
    const level=hubMute||mute?0:.35
    expect(gain.gain.value).toBeCloseTo(level*.48)
    const radio=new Radio(song)
    radio.start()
    radio.beginBattle()
    expect(gain.gain.value).toBeCloseTo(level*.48)
    song.volume=.24
    expect(gain.gain.value).toBeCloseTo(level*.24)
    radio.close()
  }
})

it.each([6.7,9.1])('carries the catapult attack at %s through the scene cut',async release=>{
  const {HarborMusic}=await import('./music')
  const {Radio}=await import('./audio')
  const nodes:ReturnType<typeof ctx.createBufferSource>[]=[]
  const clock={...ctx,currentTime:2,createBufferSource:()=>{
    const node=ctx.createBufferSource();nodes.push(node);return node
  }}
  const track={buffer:{sampleRate:10,getChannelData:()=>new Float32Array([0,.01,.1])} as unknown as AudioBuffer,
    loopStart:16.6935,loopEnd:182.094}
  const make=()=>new HarborMusic(clock as unknown as AudioContext,ctx.createGain() as unknown as GainNode,Promise.resolve(track))
  const music=make()
  const bus=gains[0] as ReturnType<typeof ctx.createGain>
  expect(bus.gain.value).toBeCloseTo(.48*.85)
  music.launch(2+release)
  await Promise.resolve()
  expect(nodes[0].start).toHaveBeenCalledWith(expect.closeTo(2+release-.2,5),0)
  clock.currentTime=2+release+4.17
  music.skip()
  const radio=new Radio(music)
  radio.start()
  radio.beginBattle()
  expect(nodes).toHaveLength(1)
  expect(nodes[0].stop).not.toHaveBeenCalled()
  expect(bus.connect).toHaveBeenCalledExactlyOnceWith(ctx.destination)
  expect(bus.disconnect).not.toHaveBeenCalled()
  expect(bus.gain.value).toBeCloseTo(.48*.85)
  radio.level=.6
  radio.volume()
  expect(bus.gain.value).toBeCloseTo(.48*.6)
  radio.music.volume=.24
  expect(bus.gain.value).toBeCloseTo(.24*.6)
  radio.mute=true
  radio.volume()
  expect(bus.gain.value).toBe(0)
  radio.close()
  expect(bus.disconnect).toHaveBeenCalledOnce()
  const early=make()
  early.launch(clock.currentTime+release)
  await Promise.resolve()
  early.skip()
  expect(nodes[1].stop).toHaveBeenCalledOnce()
  expect(nodes[2].start).toHaveBeenCalledWith(0,expect.closeTo(.2,5))
  early.close()
  const late=make()
  late.launch(clock.currentTime-1)
  await Promise.resolve()
  expect(nodes[3].start).toHaveBeenCalledWith(0,expect.closeTo(1.2,5))
  late.close()
})
