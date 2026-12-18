import { clamp, pt } from './map'
import type { Battle } from './battle'
const ease = (v: number) => clamp(v) ** 2 * (3 - 2 * clamp(v))
export const landingTime = (b: Battle) =>
  b.round.landed ? b.time - b.round.landed + 10 : b.phase === 'landing' ? 10 - b.until + b.time : 99
export const berth = (side: number, lane: number) => pt(-18 * side, Math.sign(lane) * 23)
// The transport follows the same clock on the radar, in the scene and in the simulation.
// Traverse first, then close the gap to the quay. Retrace without turning after unloading.
export function shuttle(side: number, lane: number, t: number) {
  const dock = berth(side, lane)
  const depart = ease((t - 2.54) / 3.56) * (1 - ease((t - 11.95) / 3.25))
  const approach = ease((t - 3.73) / 2.6) * (1 - ease((t - 11.65) / 2))
  const lift = ease((t - 0.65) / 2.15) * (1 - ease((t - 15.1) / 1.9))
  const out = ease((t - 6.94) / 3.06)
  const x = dock.x * depart,
    z = Math.sign(lane) * 8.5 * approach
  const y =
    -6.65 * (1 - lift) +
    (2.62 + 5.38 * ease((t - 2.52) / 0.75) * (1 - ease((t - 14.68) / 0.5))) *
      lift *
      (1 - ease((depart - 0.845) / 0.155))
  const cargo = pt(x, z + Math.sign(lane) * 14.5 * out)
  return { x, z, y, out, cargo, angle: lane < 0 ? Math.PI : 0 }
}
export function launchZone(b: Battle) {
  if (b.round.winner === 0) return
  const t = landingTime(b)
  if (t < 0 || t >= 10) return
  const q = shuttle(b.round.winner, b.round.lane, t)
  // Clear the hatch before the deck rises. During horizontal transit it
  // overflies the outlying walkways, so never drag a pilot into the sea.
  if (t < 3.32) {
    const size = ease(t / 0.91) * (1 - ease((t - 2.84) / 0.48))
    return { x: 0, z: 0, angle: b.round.winner === 1 ? 0 : Math.PI, halfX: 5.48 * size, halfZ: 6.45 * size }
  }
  if (t < 6.94) return
  return { x: q.cargo.x, z: q.cargo.z, angle: q.angle }
}
