import { clamp, origin, pt } from './map'
import type { Battle } from './battle'
export const ease = (v: number) => clamp(v) ** 2 * (3 - 2 * clamp(v))
export const landingTime = (b: Battle) =>
  b.round.landed ? b.time - b.round.landed + 10 : b.phase === 'landing' ? 10 - b.until + b.time : 99
export const berth = (side: number, lane: number) => pt(-18 * side, Math.sign(lane) * 23)
// B stays level. Its forward lip stops 2.5 m short of the quay. Only the elevator
// and retractable ramp move vertically. All consumers run on the match clock.
export function shuttle(side: number, lane: number, t: number) {
  const dock = berth(side, lane),
    sign = Math.sign(lane)
  const travel = ease((t - 3.12) / 3.35) * (1 - ease((t - 11.76) / 4.55))
  const x = dock.x * travel,
    z = sign * 4.5 * travel
  const sink = ease(t / 0.97) * (1 - ease((t - 11.98) / 1.28))
  const lift = ease((t - 1.37) / 1.73) * (1 - ease((t - 10.09) / 1.12))
  const y = -8.2 * (1 - lift)
  const gate = ease((t - 5.35) / 0.79) * (1 - ease((t - 11.21) / 0.52))
  const span = ease((t - 6.05) / 1.12) * (1 - ease((t - 10.18) / 1.03))
  const out = ease((t - 6.85) / 3.15)
  const cargo = pt(x, z + sign * 18.5 * out)
  return { x, z, y, out, cargo, angle: lane < 0 ? Math.PI : 0, gate, span, sink }
}
export function platformAt(b: Battle) {
  const t = landingTime(b)
  return t <= 3.12 || t >= 16.31 ? origin : shuttle(b.round.winner, b.round.lane, t)
}
export function launchZone(b: Battle) {
  const t = landingTime(b)
  if (!b.round.winner || t < 0 || t >= 10) return
  const q = shuttle(b.round.winner, b.round.lane, t)
  return { ...q.cargo, angle: q.angle, halfX: 3.22 * ease(t / 0.9), halfZ: 4.34 * ease(t / 0.9) }
}
