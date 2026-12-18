import * as T from 'three'
import type { Kit } from './port'

// Heights and widths are normalized, with a clipped corner at each end.
// The bevels catch the key light even at battle distance.
function casting() {
  const geo = new T.BufferGeometry(),
    points: number[] = []
  function ring(y: number, w: number, d: number) {
    return [
      [-0.36, -0.5],
      [0.36, -0.5],
      [0.5, -0.32],
      [0.5, 0.32],
      [0.36, 0.5],
      [-0.36, 0.5],
      [-0.5, 0.32],
      [-0.5, -0.32],
    ].map(([x, z]) => [x * w, y, z * d])
  }
  const a = ring(-0.5, 1, 1),
    b = ring(0.12, 1, 1),
    c = ring(0.5, 0.84, 0.82)
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8
    points.push(0, -0.5, 0, ...a[i], ...a[j], 0, 0.5, 0, ...c[j], ...c[i])
    for (const [lo, hi] of [
      [a, b],
      [b, c],
    ])
      points.push(...lo[i], ...hi[i], ...lo[j], ...lo[j], ...hi[i], ...hi[j])
  }
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geo.computeVertexNormals()
  return geo
}
const die = casting()
export function plate(
  k: Kit,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  c: number,
  pitch = 0,
) {
  k.box(x, y, z, w, h, d, c, 0, 0, pitch, die)
}
