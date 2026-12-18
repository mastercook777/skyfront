import { PilotPresentation, PILOT_TICK } from '../sim'
import type { Ace } from './battle'
import { clamp } from './map'

// Draw one fixed step behind the simulation. Sample travel with position so
// high refresh screens never advance the body while leaving the feet behind.
export class AcePresentation {
  private previous = { x: 0, z: 0, vx: 0, vz: 0, heading: 0 }
  private motion = new PilotPresentation(this.previous)
  private distance = 0
  private alive = false
  private life = -1
  readonly pose = { x: 0, z: 0, heading: 0, distance: 0 }

  beforeStep(h: Ace) {
    const p = this.previous
    p.x = h.x
    p.z = h.z
    p.heading = h.angle
    p.vx = h.vx
    p.vz = h.vz
    this.motion.beforeStep(p)
    this.alive = h.alive
    this.life = h.life
    this.distance = h.distance
  }

  sample(h: Ace, remainder: number) {
    if (
      h.alive !== this.alive ||
      h.life !== this.life ||
      Math.hypot(h.x - this.previous.x, h.z - this.previous.z) > 2
    )
      this.beforeStep(h)
    const dt = clamp(remainder, 0, PILOT_TICK)
    const v = this.motion.sample(h, dt)
    const p = this.pose
    p.x = v.x
    p.z = v.z
    p.heading = v.heading
    p.distance = this.distance + (h.distance - this.distance) * (dt / PILOT_TICK)
    return p
  }
}
