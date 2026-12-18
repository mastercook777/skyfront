import { land, pt, type P } from './map'

// Track edges and nose/rear armor, excluding the raised gun overhang.
export const HULL_X = 3.22,
  HULL_Z = 4.34
export type Hull = P & { angle: number; halfX?: number; halfZ?: number }
function local(v: Hull, p: P) {
  const c = Math.cos(v.angle),
    s = Math.sin(v.angle),
    dx = p.x - v.x,
    dz = p.z - v.z
  return { x: dx * c - dz * s, z: dx * s + dz * c, c, s }
}
export function contact(v: Hull, p: P) {
  const { x, z, c, s } = local(v, p)
  const a = Math.max(-HULL_X, Math.min(HULL_X, x)),
    b = Math.max(-HULL_Z, Math.min(HULL_Z, z))
  return pt(v.x + c * a + s * b, v.z - s * a + c * b)
}
export function hullGap(v: Hull, p: P) {
  const { x, z } = local(v, p)
  const a = Math.abs(x) - (v.halfX ?? HULL_X),
    b = Math.abs(z) - (v.halfZ ?? HULL_Z)
  return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(0, Math.max(a, b))
}
export function displace(v: Hull, p: P, r: number, mech: boolean, center?: P) {
  if (Math.abs(p.x - v.x) > 8 || Math.abs(p.z - v.z) > 8 || hullGap(v, p) >= r) return false
  const { x, z, c, s } = local(v, p)
  const dx = (v.halfX ?? HULL_X) + r + 0.01,
    dz = (v.halfZ ?? HULL_Z) + r + 0.01
  const options = [
    [dx, z],
    [-dx, z],
    [x, dz],
    [x, -dz],
  ]
  const distance = ([a, b]: number[]) => Math.hypot(a - x, b - z)
  options.sort((a, b) => distance(a) - distance(b))
  for (const [a, b] of options) {
    const q = pt(v.x + c * a + s * b, v.z - s * a + c * b)
    if (land(q, mech, 0.42, center)) {
      Object.assign(p, q)
      return true
    }
  }
  return false
}
