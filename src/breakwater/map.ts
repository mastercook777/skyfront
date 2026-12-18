import { heightOverRoof } from '../map'
import { defaults } from '../sim'
export type P = { x: number; z: number }
export const pt = (x: number, z: number) => ({ x, z }),
  dist = (a: P, b: P) => Math.hypot(a.x - b.x, a.z - b.z)
export const clamp = (a: number, l = 0, h = 1) => Math.max(l, Math.min(h, a))
export const origin = pt(0, 0),
  sides = [1, -1] as const,
  lanes = [-36, 36]
export const id = (x: number, z: number) => (z < 0 ? 'N' : 'S') + (x < 0 ? 'W' : 'E')
export const name = (s: number) => (s === 1 ? 'blue' : 'orange')
export const laneName = (z: number) => (z < 0 ? 'NORTH' : 'SOUTH')
export const places = sides.flatMap((s) => lanes.map((z) => pt(s * 36, z)))
export const towerSite = (p: P) => ({ x: Math.sign(p.x) * 42.35, z: Math.sign(p.z) * 43.55, w: 5.1, d: 3.86 })
const towers = places.map(towerSite)
export const docks = sides.flatMap((s) => lanes.map((z) => pt(s * 18, Math.sign(z) * 23)))
export const cover = sides.flatMap((s) =>
  [3, 9, 15, 21]
    .map((x) => ({ x: s * x, z: -43, w: 5, d: 2.6 }))
    .concat([3, 9].map((x) => ({ x: s * x, z: -29, w: 5, d: 2.6 }))),
)
const obstacles = [...cover, ...towers]
export const octagon = [
  [-7, -11],
  [7, -11],
  [12, -6],
  [12, 6],
  [7, 11],
  [-7, 11],
  [-12, 6],
  [-12, -6],
]
export const shore = [
  [46, 0],
  [90, 0],
  [90, 23],
  [71, 23],
  [60, 47],
  [46, 47],
]
export const decks = [
  [
    [-56, -48],
    [56, -48],
    [56, -24],
    [-56, -24],
  ],
  [
    [-56, 28],
    [56, 28],
    [56, 44],
    [-56, 44],
  ],
  ...places.map(({ x, z }) => [
    [x - 9.5, z - 16],
    [x + 9.5, z - 16],
    [x + 9.5, z + 16],
    [x - 9.5, z + 16],
  ]),
  ...docks.map(({ x, z }) => [
    [x - 6, z - 5],
    [x + 6, z - 5],
    [x + 6, z + 5],
    [x - 6, z + 5],
  ]),
  ...sides.flatMap((a) => sides.map((b) => shore.map(([x, z]) => [x * a, z * b]))),
]
// Smooth clearance over the actual skyline. Distances, lock range and camera
// remain in deck coordinates even when flying over elevated structures.
export function cruiseAt(p: P, base = defaults.altitude) {
  const x = Math.abs(p.x),
    z = Math.abs(p.z)
  let h = base
  const avoid = (dx: number, dz: number, roof: number) => {
    if (dx < 6.8 && dz < 6.8) h = Math.max(h, heightOverRoof(dx, dz, roof, base))
  }
  if (x > 65) {
    avoid(Math.abs(x - 82.35) - 3.96, z - 5.83, 6.12)
    avoid(Math.abs(x - 81) - 2, z - 2.2, 8.65)
    avoid(Math.abs(x - 81) - 6.5, Math.abs(z - 20) - 2.45, 4.3)
  }
  if (z > 31) {
    // Highest points are the retractable cabin's two rear antenna lights.
    avoid(Math.abs(x - 42.35) - 1.69, Math.abs(z - 43.55) - 1.2, 8.41)
    avoid(Math.abs(x - 42.35) - 2.05, Math.abs(z - 43.55) - 1.26, 6.91)
    avoid(Math.abs(x - 36) - 8.3, Math.abs(z - 49.48) - 1.74, 4.95)
  }
  if (p.z < -32) {
    // The boom projects nine metres beyond the crane's base.
    avoid(Math.abs(x - 27) - 2, Math.abs(z - 50) - 1.7, 12.11)
    avoid(Math.abs(x - 27) - 1.2, Math.abs(z - 48.5) - 7.5, 8.55)
  }
  if (p.z > 16 && x < 34) {
    const d = Math.abs(Math.abs(z - 36) - 9.25)
    avoid(Math.abs(x - 12) - 1.53, d - 0.84, 12.01)
    avoid(Math.abs(x - 12) - 4.8, d - 0.2, 8.25)
    avoid(Math.abs(x - 12) - 7.5, d - 0.2, 5.65)
  }
  return h
}
export function onPlatform(p: P, center: P = origin, r = 0.42) {
  const x = Math.abs(p.x - center.x),
    z = Math.abs(p.z - center.z)
  return x <= 12 - r && z <= 11 - r && x + z <= 18 - r * 1.42
}
export function land(p: P, mech = false, r = 0.42, center: P = origin) {
  const x = Math.abs(p.x),
    z = Math.abs(p.z)
  if (mech && onPlatform(p, center, r)) return true
  if (x > 90 - r || z > 56 - r) return false
  const base = x >= 46 + r && z <= 47 - r && (z <= 23 - r || x < 71 - ((z - 23) * 11) / 24 - r * 1.2)
  const station = Math.abs(x - 36) <= 9.5 - r && Math.abs(z - 36) <= 16 - r
  const road = x <= 56 - r && Math.abs(z - 36) <= (p.z < 0 ? 12 : 8) - r
  const dock = Math.abs(x - 18) <= 6 - r && z >= 18 + r && z <= 36
  return (base || station || road || dock) && !blocked(p, r) && !facility(p, r)
}
export function facility(p: P, r = 0.42) {
  const x = Math.abs(p.x),
    z = Math.abs(p.z)
  return (
    towers.some((t) => Math.abs(p.x - t.x) < t.w / 2 + r && Math.abs(p.z - t.z) < t.d / 2 + r) ||
    (Math.abs(x - 81) < 5 + r && z < 7.5 + r) ||
    (Math.abs(x - 81) < 6.5 + r && Math.abs(z - 20) < 2.45 + r) ||
    (Math.abs(Math.abs(x - 36) - 7) < 1.3 + r && Math.abs(z - 49.48) < 1.74 + r)
  )
}
export function blocked(p: P, r: number) {
  return (
    p.z < -26 && cover.some((c) => Math.abs(c.x - p.x) < c.w / 2 + r && Math.abs(c.z - p.z) < c.d / 2 + r)
  )
}
export function clear(a: P, b: P, r = 0) {
  if (Math.min(a.z, b.z) > -27 - r && Math.max(a.z, b.z) < 41 - r) return true
  for (const c of obstacles) {
    let lo = 0,
      hi = 1
    for (const k of ['x', 'z'] as const) {
      const h = (k === 'x' ? c.w : c.d) * 0.5 + r,
        d = b[k] - a[k] || 1e-9
      const m = (c[k] - h - a[k]) / d,
        n = (c[k] + h - a[k]) / d
      lo = Math.max(lo, Math.min(m, n))
      hi = Math.min(hi, Math.max(m, n))
    }
    if (lo <= hi) return false
  }
  return true
}
// Only off-route deliveries and obstructed shoulders need a grid search.
export function detour(p: P, goal: P) {
  const key = (q: P) => Math.round(q.x) * 128 + Math.round(q.z)
  const todo = [pt(Math.round(p.x), Math.round(p.z))],
    came = new Map<number, P>()
  came.set(key(todo[0]), p)
  for (let i = 0; i < todo.length; i++) {
    const q = todo[i]
    if (dist(q, goal) < 1.6) {
      const path: P[] = []
      for (let v = q; v !== p; v = came.get(key(v))!) path.unshift(v)
      return path
    }
    for (const [x, z] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const v = pt(q.x + x, q.z + z)
      if (came.has(key(v)) || !land(v, false, 0.65)) continue
      came.set(key(v), q)
      todo.push(v)
    }
  }
  return []
}
export function advance(p: P, to: P, length: number) {
  const d = dist(p, to),
    k = d ? Math.min(length / d, 1) : 0
  return pt(p.x + (to.x - p.x) * k, p.z + (to.z - p.z) * k)
}
// The sea boundary is the rendered deck, including obstacles and the island.
// Movement clearance excludes those surfaces and cannot be used for dust or wrecks.
export function deckAt(x: number, z: number, center: P = origin) {
  return (
    onPlatform({ x, z }, center, 0) ||
    decks.some((poly) => {
      let inside = false
      for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const [a, b] = poly[i],
          [c, d] = poly[j]
        if (b > z !== d > z && x < a + ((c - a) * (z - b)) / (d - b)) inside = !inside
      }
      return inside
    })
  )
}
export const harborTerrain = (platform: () => P) => ({
  isWater: (x: number, z: number) => !deckAt(x, z, platform()),
  groundSurface: (x: number, z: number) => (deckAt(x, z, platform()) ? 'road' : 'water'),
  surfaceY: (x: number, z: number) => (deckAt(x, z, platform()) ? 0 : -1.55),
})
