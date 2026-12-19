import { audioContext } from '../runtime-audio'
import { battleAudio } from '../audio'
import {HarborMusic,type HarborTrack} from './music'
import type { Cue } from './battle'
export class Radio {
  ctx = audioContext()
  private bed = this.ctx.createBufferSource()
  private limit = this.ctx.createDynamicsCompressor()
  private musicGate = this.ctx.createGain()
  private paused = false
  mix = this.ctx.createGain()
  private readonly prior=battleAudio.settings
  readonly music:HTMLAudioElement | HarborMusic
  private live=false
  level = 0.85
  mute = false
  count = 0
  last = new Map<string, number>()
  noise = this.ctx.createBuffer(1, this.ctx.sampleRate * 2, this.ctx.sampleRate)
  constructor(track?:Promise<HarborTrack|null>) {
    const c = this.ctx,
      limit = this.limit
    limit.threshold.value = -18
    limit.ratio.value = 7
    this.mix.connect(limit)
    limit.connect(c.destination)
    if(track){
      this.music=new HarborMusic(c,this.musicGate,track)
      this.musicGate.connect(this.mix)
    }else{
      this.music=new Audio('./audio/breakwater/operation-breakwater-a1.mp3')
      this.music.loop = true
      this.musicGate.gain.value = 0
      c.createMediaElementSource(this.music).connect(this.musicGate).connect(this.mix)
    }
    const samples = this.noise.getChannelData(0)
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
    const bed = this.bed,
      lp = c.createBiquadFilter(),
      gain = c.createGain()
    bed.buffer = this.noise
    bed.loop = true
    lp.frequency.value = 520
    gain.gain.value = 0.075
    bed.connect(lp).connect(gain).connect(this.mix)
    bed.start()
    try {
      this.level = Number(localStorage.getItem('bw.level') ?? 0.85)
      this.mute = localStorage.getItem('bw.mute') === '1'
    } catch {}
    this.volume()
  }
  volume() {
    battleAudio.setVolume(this.level)
    battleAudio.setEnabled(!this.mute && !this.paused)
    this.mix.gain.setTargetAtTime(this.mute || this.paused ? 0 : this.level, this.ctx.currentTime, 0.025)
    try {
      localStorage.setItem('bw.level', String(this.level))
      localStorage.setItem('bw.mute', this.mute ? '1' : '0')
    } catch {}
  }
  start() {
    battleAudio.enterScene()
    void battleAudio.unlock()
    // Arm media playback during the deploy gesture, including on mobile.
    // Keep the soundtrack inaudible until live combat, then restart at zero.
    this.live=false
    if(this.music instanceof HarborMusic)this.music.reset()
    else{
      this.musicGate.gain.setValueAtTime(0, this.ctx.currentTime)
      this.music.currentTime = 0
    }
    this.music.volume = 0.48
    this.pause(false)
  }
  beginBattle() {
    this.live=true
    if(this.music instanceof HarborMusic){this.music.play();return}
    this.music.currentTime = 0
    this.musicGate.gain.setValueAtTime(1, this.ctx.currentTime)
    if (this.music.paused) void this.music.play().catch(() => {})
  }
  pause(on: boolean) {
    this.paused = on
    this.volume()
    if (on) {
      battleAudio.flight(0, false, 0)
      this.music.pause()
    } else {
      void battleAudio.unlock()
      if(this.music instanceof HarborMusic){if(this.live)this.music.play()}
      else void this.music.play().catch(() => {})
    }
  }
  play(id: Cue, level = 1) {
    if (!['horn', 'ramp', 'rail', 'charge', 'step'].includes(id)) return
    const c = this.ctx,
      t = c.currentTime
    if (this.mute || level < 0.01 || t - (this.last.get(id) ?? -10) < 0.14) return
    this.last.set(id, t)
    const voice = (
      a: number,
      b: number,
      len: number,
      v: number,
      delay = 0,
      type: OscillatorType | 'noise' = 'sine',
    ) => {
      if (this.count > 22) return
      const g = c.createGain(),
        start = t + delay
      let src: AudioScheduledSourceNode
      if (type === 'noise') {
        const n = c.createBufferSource(),
          f = c.createBiquadFilter()
        n.buffer = this.noise
        f.frequency.setValueAtTime(a, start)
        f.frequency.exponentialRampToValueAtTime(b, start + len)
        n.connect(f).connect(g)
        src = n
      } else {
        const n = c.createOscillator()
        n.type = type
        n.frequency.setValueAtTime(a, start)
        n.frequency.exponentialRampToValueAtTime(b, start + len)
        n.connect(g)
        src = n
      }
      g.gain.setValueAtTime(0.0001, start)
      g.gain.linearRampToValueAtTime(v * level, start + Math.min(0.034, len * 0.14))
      g.gain.exponentialRampToValueAtTime(0.0001, start + len)
      g.connect(this.mix)
      src.start(start)
      src.stop(start + len + 0.02)
      this.count++
      src.onended = () => {
        this.count--
        g.disconnect()
      }
    }
    switch (id) {
      case 'ramp':
        voice(420, 3600, 1.4, 0.32, 0, 'noise')
        voice(630, 64, 0.25, 0.12, 1.07, 'triangle')
        break
      case 'rail':
        voice(2100, 82, 0.55, 0.21, 0, 'sawtooth')
        break
      case 'horn':
        for (const f of [72, 108, 144]) voice(f, f * 0.96, 1.9, 0.26, 0, 'triangle')
        break
      case 'charge':
        voice(69, 480, 2.7, 0.4, 0, 'triangle')
        voice(120, 1450, 1.3, 0.25, 1.24)
        break
      case 'step':
        voice(80, 47, 0.18, 0.37)
        voice(400, 190, 0.25, 0.34, 0, 'noise')
    }
  }
  close() {
    this.music.pause()
    if(this.music instanceof HarborMusic)this.music.close()
    else this.music.removeAttribute('src')
    if(this.prior){
      battleAudio.setVolume(this.prior.volume)
      battleAudio.setEnabled(this.prior.enabled)
    }
    this.bed.stop()
    this.musicGate.disconnect()
    this.mix.disconnect()
    this.limit.disconnect()
    battleAudio.flight(0, false, 0)
    battleAudio.leaveScene()
  }
}
