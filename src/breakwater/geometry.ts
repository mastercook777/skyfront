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
export const towers = places.map(towerSite)
export const docks = sides.flatMap((s) => lanes.map((z) => pt(s * 18, Math.sign(z) * 23)))
export const cover = sides.flatMap((s) =>
  [3, 9, 15, 21]
    .map((x) => ({ x: s * x, z: -43, w: 5, d: 2.6 }))
    .concat([3, 9].map((x) => ({ x: s * x, z: -29, w: 5, d: 2.6 }))),
)
export const obstacles = [...cover, ...towers]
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
