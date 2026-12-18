import type { Cue } from './battle'
export class Radio {
  ctx = new AudioContext()
  mix = this.ctx.createGain()
  music = new Audio('./op/audio/break-through-r2-take1.mp3')
  level = 0.46
  mute = false
  count = 0
  last = new Map<string, number>()
  noise = this.ctx.createBuffer(1, this.ctx.sampleRate * 2, this.ctx.sampleRate)
  constructor() {
    const c = this.ctx,
      limit = c.createDynamicsCompressor()
    limit.threshold.value = -18
    limit.ratio.value = 7
    this.mix.connect(limit)
    limit.connect(c.destination)
    this.music.loop = true
    c.createMediaElementSource(this.music).connect(this.mix)
    const samples = this.noise.getChannelData(0)
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
    const bed = c.createBufferSource(),
      lp = c.createBiquadFilter(),
      gain = c.createGain()
    bed.buffer = this.noise
    bed.loop = true
    lp.frequency.value = 520
    gain.gain.value = 0.075
    bed.connect(lp).connect(gain).connect(this.mix)
    bed.start()
    try {
      this.level = Number(localStorage.getItem('bw.level') ?? 0.46)
      this.mute = localStorage.getItem('bw.mute') === '1'
    } catch {}
    this.volume()
  }
  volume() {
    this.mix.gain.setTargetAtTime(this.mute ? 0 : this.level, this.ctx.currentTime, 0.025)
    try {
      localStorage.setItem('bw.level', String(this.level))
      localStorage.setItem('bw.mute', this.mute ? '1' : '0')
    } catch {}
  }
  // A rapid pause → resume → leave can close Chrome's context while
  // suspend/resume is still pending. Drain those operations in order.
  private pending = Promise.resolve()
  private closed = false
  private transition(paused: boolean) {
    this.pending = this.pending
      .then(async () => {
        if (this.closed || this.ctx.state === 'closed') return
        if (paused) await this.ctx.suspend()
        else await this.ctx.resume()
      })
      .catch((error) => {
        if (!this.closed) console.warn('Breakwater audio unavailable', error)
      })
  }
  start() {
    this.music.currentTime = 0
    this.music.volume = 0.36
    this.transition(false)
    void this.music.play().catch(() => {})
  }
  pause(on: boolean) {
    if (on) {
      this.music.pause()
      this.transition(true)
    } else {
      this.transition(false)
      void this.music.play().catch(() => {})
    }
  }
  play(id: Cue, level = 1) {
    const c = this.ctx,
      t = c.currentTime
    if (this.mute || level < 0.01 || t - (this.last.get(id) ?? -10) < (id === 'gun' ? 0.075 : 0.14)) return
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
      case 'gun':
      case 'shell':
        voice(2850, 170, 0.16, 0.42, 0, 'noise')
        voice(145, 32, id === 'gun' ? 0.1 : 0.31, 0.33)
        break
      case 'rocket':
      case 'shift':
      case 'ramp':
        voice(420, 3600, id === 'ramp' ? 1.4 : 0.48, 0.32, 0, 'noise')
        voice(630, 64, 0.25, 0.12, id === 'ramp' ? 1.07 : 0.18, 'triangle')
        break
      case 'slash':
        voice(1600, 61, 0.38, 0.19, 0, 'triangle')
        voice(920, 4200, 0.22, 0.3, 0, 'noise')
        break
      case 'wreck':
      case 'blast':
      case 'rail':
        for (let i = 0; i < (id === 'wreck' ? 4 : 1); i++) {
          voice(2700, 89, id === 'blast' ? 0.38 : 1.48, 0.84, i * 0.19, 'noise')
          voice(162, 28, 0.91, 0.76, i * 0.19)
        }
        if (id === 'rail') voice(2100, 82, 0.55, 0.21, 0, 'sawtooth')
        break
      case 'horn':
        for (const f of [72, 108, 144]) voice(f, f * 0.96, 1.9, 0.26, 0, 'triangle')
        break
      case 'alarm':
      case 'signal':
        voice(660, 660, 0.24, 0.21)
        voice(id === 'alarm' ? 532 : 990, id === 'alarm' ? 532 : 990, 0.32, 0.21, 0.11)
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
    this.music.removeAttribute('src')
    this.closed = true
    void this.pending.then(() => {
      if (this.ctx.state !== 'closed') return this.ctx.close()
    })
  }
}
