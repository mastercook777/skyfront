import * as T from 'three'
import { type Kit } from './port'
import { sides, places, docks } from './map'
import { dice } from './pavement'

const armor = 0x54697a,
  navy = 0x1c2b3b,
  shade = 0x304259,
  white = 0xd2d8d0,
  alloy = 0x90a4ab,
  red = 0xc54c32,
  stripe = 0xf8ab32,
  glass = 0x215871,
  light = 0xfff4aa,
  led = 0x64eaff,
  signal = 0xff3910
// Profile lofts. One instance batch per family across the harbor.
function hull(profile: number[][], cut = 0.21, bow = 0) {
  const points: number[] = []
  const section = profile.map(([y, w, d]) => {
    const x = w * 0.5,
      z = d * 0.5,
      a = x * (1 - cut),
      b = z * (1 - cut)
    return [
      [-a, y, -z],
      [a, y, -z],
      [x, y, -b],
      [x, y, bow ? z * 0.85 : b],
      [bow ? x * 0.78 : a, y, z],
      [bow ? -x * 0.78 : -a, y, z],
      [-x, y, bow ? z * 0.85 : b],
      [-x, y, -b],
    ].map(([u, v, t]) => [u, v, t < 0 ? t - bow * (1 - Math.abs(u) / x) : t])
  })
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8
    for (let a = 1; a < section.length; a++) {
      const p = section[a - 1],
        q = section[a]
      points.push(...p[i], ...q[i], ...p[j], ...p[j], ...q[i], ...q[j])
    }
    const top = section[section.length - 1]
    points.push(0, top[0][1], 0, ...top[j], ...top[i])
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geo.computeVertexNormals()
  return geo
}
const plate = hull(
  [
    [-0.5, 1, 1],
    [0.27, 1, 1],
    [0.5, 0.91, 0.9],
  ],
  0.26,
)
const slope = hull(
  [
    [-0.5, 1, 1],
    [0.5, 0.67, 0.73],
  ],
  0.41,
)
const frigate = hull(
  [
    [-0.5, 0.72, 0.9],
    [0.27, 1, 1],
    [0.5, 0.94, 0.99],
  ],
  0.87,
  0.095,
)
const boulder = new T.DodecahedronGeometry(1, 0)
const dome = new T.IcosahedronGeometry(1, 1)
export function dockyard(k: Kit) {
  const box = k.box.bind(k),
    beam = k.beam.bind(k),
    cyl = k.cyl.bind(k)
  const slab = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: number,
    a = 0,
    geo = plate,
  ) => box(x, y, z, w, h, d, c, a, 0, 0, geo)
  const stone = dice(467)
  const rubble = (x: number, z: number, r: number) => {
    box(
      x,
      -1.35 + stone() * 0.48,
      z,
      r * (1 + stone() * 0.45),
      r * 0.81,
      r,
      [0x434c52, 0x586465, 0x666960, 0x858578, 0x343f47][Math.floor(stone() * 5)],
      stone() * 6,
      stone() * 0.66,
      stone() * 0.43,
      boulder,
    )
  }
  const stack = (x: number, z: number, r: number) => {
    cyl(x, -0.62, z, r, 2.2, navy)
    cyl(x, 0.65, z, r * 0.86, 1.27, alloy, true)
    cyl(x, 1.18, z, r * 0.79, 0.28, red)
    cyl(x, 1.44, z, r * 0.75, 0.26, white)
    cyl(x, 1.63, z, r * 0.6, 0.18, armor)
    cyl(x, 1.74, z, r * 0.44, 0.1, navy)
  }
  // Offshore escort ships. Waterline, split forecastle, VLS, sensor masts,
  // inclined bridge glazing and a twin-gun mount.
  for (const s of sides) {
    const x = s * 98,
      z = -2
    slab(x, -0.82, z, 8.6, 2.44, 36, navy, 0, frigate)
    slab(x, 0.08, z, 8.83, 0.26, 36.2, red, 0, frigate)
    slab(x, 0.55, z, 9, 0.84, 36.4, armor, 0, frigate)
    slab(x, 1, z, 8.48, 0.18, 35.9, alloy, 0, frigate)
    slab(x, 1.13, z, 7.92, 0.19, 35.45, shade, 0, frigate)
    for (const a of sides) {
      slab(x + 2.88 * a, 1.38, z - 1, 1.87, 0.77, 14, alloy)
      for (let i = 0; i < 6; i++) {
        const v = z - 9 - i * 0.89
        slab(x + a * 0.94, 1.31, v, 1.73, 0.19, 0.78, navy)
        for (const n of sides) box(x + a * 0.94 + n * 0.39, 1.44, v, 0.65, 0.18, 0.62, armor)
      }
      for (let i = -4; i < 5; i++)
        box(x + a * 4.2, 1.25, z + i * 2.22, 0.15, 0.26, 0.72, i % 3 === 0 ? stripe : white)
      beam([x + a * 3.3, 1.46, z - 5], [x + a * 3.3, 1.46, z + 6], 0.1, white)
    }
    slab(x, 2.2, z, 6.68, 2.16, 13, alloy, 0, slope)
    slab(x, 3.67, z - 3.5, 5.67, 1.37, 5.1, white, 0, slope)
    slab(x, 4.6, z - 3.5, 5.21, 0.72, 4.27, glass)
    slab(x, 5.06, z - 3.5, 5.56, 0.28, 4.54, white)
    slab(x, 6.82, z - 3, 2.53, 3.44, 2.52, armor, 0, slope)
    slab(x, 8.7, z - 3, 3.6, 0.3, 1.89, alloy)
    for (const a of sides) {
      beam([x + a * 1.04, 8.76, z - 3], [x, 10.65, z - 3], 0.13, navy)
      beam([x + a * 2.29, 4.13, z - 4.8], [x + a * 2.29, 5.17, z - 4.8], 0.14, shade)
      for (let i = -2; i <= 2; i++) box(x + a * 2.55, 4.73, z - 3.5 + i * 0.57, 0.17, 0.66, 0.11, white)
      for (let i = 0; i < 6; i++) box(x + a * 3.41, 1.83, z - 5 + i * 1.35, 0.25, 0.23, 0.93, navy)
    }
    for (let j = 0; j < 3; j++) slab(x, 1.71, z + 4 + j * 0.54, 5.6, 0.5, 0.39, armor)
    box(x, 9.6, z - 3, 0.22, 2.4, 0.24, navy)
    box(x, 10.4, z - 3, 3.43, 0.42, 0.31, white)
    box(x, 10.96, z - 3, 0.23, 0.24, 0.21, signal)
    for (const a of sides) {
      box(x + a * 1.78, 5.83, z - 4, 0.64, 0.74, 0.68, 0xe2e7df, 0, 0, 0, dome)
      slab(x + 1.27 * a, 4.17, z + 2, 1.99, 2, 3.3, navy)
      for (let j = 0; j < 4; j++) box(x + 1.27 * a, 5.27, z + 1 + j * 0.66, 1.4, 0.22, 0.29, armor)
    }
    cyl(x, 1.43, z - 15, 1.55, 0.57, navy)
    slab(x, 2, z - 15, 2.97, 1.36, 2.71, alloy, 0, slope)
    for (const a of sides) box(x + 0.33 * a, 2.32, z - 17, 0.23, 0.23, 4.6, armor, 0, 0, 0.12)
    slab(x, 1.24, z + 10, 7.9, 0.14, 8.77, navy)
    for (const a of sides) {
      for (let j = 0; j < 5; j++)
        box(x + a * 3.73, 1.43, z + 7 + j * 1.53, 0.31, 0.23, 0.88, j % 2 ? white : stripe)
    }
    slab(x, 1.37, z + 10, 6.7, 0.21, 8, white)
    slab(x, 1.51, z + 10, 6.46, 0.11, 7.71, armor)
    for (const a of sides) box(x + 1.2 * a, 1.59, z + 10, 0.42, 0.06, 3.81, white)
    box(x, 1.59, z + 10, 2.35, 0.06, 0.48, white)
    for (const a of sides)
      for (const j of [-1, 1])
        beam([x - 3.3 * s, 1.5, z + 8 * a], [s * 90, 0.44, z + 8 * a + j * 3], 0.092, navy)
    for (let i = 0; i < 95; i++) {
      const a = i % 2 === 0 ? 1 : -1,
        t = stone() * 1.04
      rubble((72 - t * 11 + stone() * 4) * s, (24 + t * 24 + stone() * 1.9) * a, 0.62 + stone() * 1.16)
    }
    for (let i = 0; i < 60; i++)
      rubble((47 + stone() * 16) * s, (48 + stone() * 4) * (i % 2 ? 1 : -1), 0.62 + stone() * 1.17)
    for (let i = 0; i < 56; i++)
      rubble((91 + stone() * 1.6) * s, (24 + stone() * 2.6) * (i % 2 ? 1 : -1), 0.42 + stone() * 1.07)
    // The outer face is a planted rock berm; no trees or cover in traffic.
    for (let i = 0; i < 100; i++) {
      const a = i % 2 === 0 ? 1 : -1,
        t = stone()
      const x = (72.4 - t * 11.1 + stone() * 1.6) * s,
        v = a * (24 + t * 24 + stone() * 1.6)
      const r = 0.26 + stone() * 0.9
      box(
        x,
        0.11,
        v,
        r * 1.31,
        r * 0.93,
        r,
        stone() > 0.39 ? 0x4b6552 : 0x697749,
        stone() * 5,
        0.15,
        0.16,
        boulder,
      )
      if (i % 3 === 0) {
        box(x, 0.69, v, r, r * 0.88, r * 0.81, 0x738554, stone() * 2, 0.21, 0.19, boulder)
        box(x - 0.18, 0.99, v, 0.75 * r, r * 0.47, r * 0.63, 0x939555, stone() * 3, 0.23, 0.21, boulder)
      }
    }
    // Launch bay cheeks, cooling conduits and perimeter galleries.
    const h = 81 * s,
      team = s < 0 ? 0x147ec2 : 0xce4d29
    for (const a of sides) {
      const u = h - 3.8 * s,
        v = a * 5.71
      slab(u, 1.86, v, 3.1, 3.57, 3.58, shade, 0, slope)
      slab(u, 3.27, v, 2.42, 0.45, 2.75, team)
      slab(u, 3.69, v, 2.12, 0.51, 2.27, white)
      cyl(u, 4.07, v, 0.91, 0.38, navy, true)
      box(u, 4.32, v, 0.74, 0.82, 0.74, white, 0, 0, 0, dome)
      for (let i = 0; i < 3; i++) {
        const x = h + s * (1.7 + i * 0.71)
        box(x, 2.56, a * 6, 0.57, 0.69, 2.5, navy, 0, 0, -0.23 * a)
        box(x, 2.99, a * 6, 0.42, 0.24, 2.21, i === 1 ? team : alloy, 0, 0, -0.23 * a)
      }
      for (let i = 0; i < 2; i++) {
        const x = h + (0.52 * i + 5.35) * s
        cyl(x, 0.42, a * 4, 0.24, 9, i ? armor : stripe, false, Math.PI / 2)
        for (let j = 1; j <= 4; j++) cyl(x, 0.42, a * j * 2, 0.31, 0.32, shade, false, Math.PI / 2)
      }
      for (let j = 0; j < 3; j++) {
        const x = h + 4.5 - j * 4,
          z = a * 20
        slab(x, 2.67, z, 3.14, 0.4, 4.4, j === 1 ? team : armor)
        for (const v of sides) {
          box(x + v * 1.16, 2.95, z, 0.25, 0.28, 3.96, white)
          for (let i = -2; i <= 2; i++) box(x + v * 0.63, 2.94, z + i * 0.73, 0.69, 0.14, 0.49, navy)
        }
      }
      for (let j = 0; j < 4; j++) {
        const z = (3 + j * 5.4) * a
        if (j % 2 === 1) {
          slab(s * 45.95, -0.42, z, 2.58, 1.87, 4.82, armor)
          slab(s * 45.69, 0.53, z, 2.18, 0.42, 4.6, alloy)
          cyl(s * 45.68, 0.96, z, 0.38, 4.32, red, false, Math.PI / 2)
          for (const k of sides) cyl(s * 45.68, 0.96, z + 1.24 * k, 0.46, 0.44, shade, false, Math.PI / 2)
          continue
        }
        slab(s * 45.67, -0.63, z, 2.09, 1.85, 4.68, navy)
        slab(s * 45.67, 0.25, z, 2.05, 0.27, 4.39, alloy)
        cyl(s * 45.38, 0.45, z, 0.73, 0.39, armor)
        cyl(s * 45.38, 0.75, z, 0.51, 0.37, stripe)
        cyl(s * 45.38, 0.99, z, 0.6, 0.15, navy)
        for (const i of sides) box(s * 44.72, -0.62, z + i * 1.45, 0.56, 2.1, 0.77, shade)
      }
    }
    // Forward observation prow with a wraparound band of recessed glass.
    slab(h - 3.9 * s, 1.56, 0, 3.15, 3.1, 9.14, navy, 0, slope)
    slab(h - 3.49 * s, 2.58, 0, 2.9, 0.62, 8.84, team)
    slab(h - 3.29 * s, 3.27, 0, 3.45, 0.88, 8.24, glass)
    slab(h - 3.3 * s, 3.84, 0, 3.55, 0.36, 8.46, white)
    slab(h - 3.09 * s, 4.05, 0, 3.03, 0.19, 7.69, armor)
    for (let i = -3; i <= 3; i++) {
      box(h - 4.94 * s, 3.33, i, 0.17, 0.72, 0.14, navy)
      box(h - 4.2 * s, 4.23, i, 0.92, 0.16, 0.65, shade)
    }
    for (let a = 0; a < 2; a++) {
      const z = a ? 15 : -16
      stack(83 * s, z, 1.22)
      stack(86 * s, z, 1.15)
    }
  }
  // Cable stays anchor beyond the traffic envelope. Lower seaward spires
  // leave the playable bridge clear when viewed from the south.
  for (const s of sides) {
    for (const a of sides) {
      const x = 12 * s,
        z = 36 + 9 * a,
        h = a > 0 ? 5.45 : 10
      slab(x, -0.22, z, 3.21, 2.95, 3.61, shade)
      slab(x, 1.26, z, 3.42, 0.45, 3.81, white)
      for (const j of sides) {
        const u = x + j * 1.03,
          tip = x + j * 0.24
        beam([u, 1.3, z], [tip, h, z + a * 0.72], 0.61, white)
        beam([u, 1.3, z + 0.33], [tip, h, z + a * 0.72 + 0.33], 0.19, red)
        for (let i = 0; i < 5; i++) {
          const end = x + j * (3 + i * 1.88)
          beam([tip, h - 0.32 * i, z + a * 0.72], [end, 0.55, z - a * 0.52], 0.09, i % 2 ? alloy : white)
          slab(end, 0.38, z - a * 0.53, 0.59, 0.92, 1, shade)
        }
      }
      slab(x, h, z + a * 0.72, 1.48, 0.86, 1.32, red)
      cyl(x, h + 0.56, z + a * 0.72, 0.23, 0.32, signal)
    }
    for (let i = 0; i < 7; i++) {
      const x = (1.92 + i * 3.85) * s
      slab(x, -0.64, 44.48, 3.68, 1.5, 1.81, shade)
      for (const a of sides) beam([x + a * 1.77, 0.11, 44.84], [x, -1.25, 45.46], 0.27, red)
      box(x, 0.23, 45.15, 3.77, 0.31, 0.46, white)
    }
    // Dockside truss, hoist rails, winch house, paired sheaves and beacons.
    const x = 27 * s
    for (const a of sides) {
      const u = x + 1.88 * a
      for (const j of sides) {
        beam([u, 0.3, -50 + j * 2], [x + a * 1.43, 6.63, -50 + j * 1.31], 0.44, red)
        beam([u, 1.2, -50 + j * 1.8], [x + a * 1.43, 5.6, -50 - j * 1.38], 0.19, stripe)
      }
      box(u, 1.04, -50, 0.98, 0.57, 5.21, stripe)
      for (let i = -1; i <= 1; i++) box(u, 0.52, -50 + i * 1.7, 1.2, 1, 1.18, shade)
      beam([x + 0.77 * a, 8.17, -50], [x + 0.77 * a, 7.76, -41.15], 0.16, red)
      beam([x + 0.77 * a, 7.22, -56], [x + 0.77 * a, 7.22, -41], 0.23, red)
      beam([x + 1.16 * a, 6.81, -51], [x + 0.48 * a, 11.9, -50], 0.34, stripe)
      beam([x + 0.48 * a, 11.76, -50], [x + 0.71 * a, 7.82, -41.26], 0.095, navy)
      box(x + 0.49 * a, 11.96, -50, 0.27, 0.29, 0.29, signal)
      for (let i = 0; i < 6; i++) box(x + a * 1.18, 7.37, -55 + i, 0.17, 1.18, 0.17, white)
      beam([x + a * 1.18, 7.95, -55], [x + a * 1.18, 7.95, -50], 0.11, white)
      for (let j = 0; j < 8; j++) box(x + a * 1.48, 7.79, -54.81 + j * 0.29, 0.44, 0.19, 0.11, navy)
    }
    slab(x, 8, -53, 2.48, 0.57, 3.03, white)
    for (let i = -2; i <= 2; i++) box(x + i * 0.39, 8.34, -53, 0.24, 0.17, 2.13, armor)
    for (let j = 0; j < 4; j++) {
      const u = s * (4 + j * 5)
      if (j === 1 || j === 2) {
        slab(u, 2.89, -54, 4.8, 0.52, 6.7, armor)
        for (const a of sides) {
          const v = -54 + 1.46 * a
          cyl(u, 3.29, v, 1.45, 0.44, navy)
          cyl(u, 3.54, v, 1.28, 0.11, alloy)
          cyl(u, 3.62, v, 1.13, 0.12, shade)
          for (let l = 0; l < 4; l++) box(u, 3.72, v, 1.97, 0.14, 0.23, armor, l * 0.785)
          cyl(u, 3.83, v, 0.32, 0.21, stripe)
        }
      } else {
        slab(u, 2.93, -54, 4.88, 0.48, 6.8, j % 2 ? armor : alloy)
        for (const a of sides) {
          slab(u + a * 1.21, 3.33, -54, 1.95, 0.43, 4.88, shade)
          for (let i = -3; i <= 3; i++) box(u + a * 1.21, 3.59, -54 + i * 0.59, 1.69, 0.18, 0.24, alloy)
        }
      }
      box(u, 3.33, -50.77, 4.59, 0.38, 0.38, j % 2 ? white : red)
      for (const a of sides) box(u + a * 2.04, 1.33, -50.33, 0.31, 2.82, 0.42, red)
    }
  }
  for (const p of places) {
    const a = Math.sign(p.z)
    for (const s of sides) {
      const u = p.x + s * 7,
        v = p.z + a * 13.48
      slab(u, 1.95, v, 2.16, 0.83, 2.69, navy)
      cyl(u, 2.4, v, 0.98, 0.34, alloy)
      cyl(u, 2.75, v, 0.7, 0.3, shade)
      cyl(u, 2.94, v, 0.6, 0.23, 0x56ffe0)
      cyl(u, 3.24, v, 0.52, 0.44, armor, true)
      for (const i of sides) {
        const z = p.z + a * (10 + i * 2.16)
        slab(u, 0.19, z, 2.78, 0.4, 1.86, shade)
        for (let j = 0; j < 4; j++) box(u, 0.45, z - 0.63 + 0.41 * j, 2.02, 0.18, 0.21, alloy)
      }
      if (s === 1)
        for (let i = -2; i <= 2; i++) {
          const z = p.z + a * 15.7
          box(p.x + 2 * i, 0.23, z, 1.9, 0.59, 0.77, navy)
          box(p.x + 2 * i, 0.64, z, 1.74, 0.27, 0.66, i % 2 ? red : white)
        }
    }
  }
  // Recessed hydraulic locks frame each landing mouth.
  for (const p of docks)
    for (const s of sides) {
      const x = p.x + s * 5.57,
        a = Math.sign(p.z)
      for (const j of sides) {
        const z = p.z + 3.71 * j
        slab(x, 0.5, z, 1.68, 1.21, 2.91, armor)
        slab(x, 1.22, z, 1.58, 0.29, 2.83, stripe)
        for (let i = -1; i <= 1; i++) box(x, 1.43, z + i * 0.69, 1.32, 0.19, 0.33, navy, 0, 0.0, 0.06)
      }
      cyl(x, 1, p.z, 0.42, 4.84, alloy, false, Math.PI / 2)
      cyl(x, 1.47, p.z - 4.45 * a, 0.26, 0.28, light)
    }
  // Armored wave deflectors, locking jaws and paired heat exchangers at B.
  for (let i = 0; i < 8; i++) {
    const a = (Math.PI * i) / 4,
      t = Math.sin(a),
      u = Math.cos(a),
      r = i % 2 ? 12.32 : i % 4 ? 11.72 : 10.91
    const place = (
      d: number,
      v: number,
      y: number,
      w: number,
      h: number,
      l: number,
      color: number,
      geo = plate,
    ) => slab(t * d + u * v, y, u * d - t * v, w, h, l, color, a, geo)
    place(r, 0, -0.56, i % 2 ? 6.58 : 8.22, 2.49, 2.8, navy)
    place(r, 0, 0.46, i % 2 ? 6.23 : 7.86, 0.52, 2.55, alloy)
    place(r, 0, 0.79, 5.72, 0.31, 2.23, armor)
    place(r + 0.93, 0, 0.86, 5.77, 0.31, 0.4, stripe)
    for (const s of sides) {
      place(r, s * 2, 0.98, 1.53, 0.66, 2.22, shade)
      for (let j = 0; j < 4; j++) place(r - 0.75 + j * 0.47, s * 2, 1.38, 1.25, 0.18, 0.22, alloy)
      place(r + 0.88, s * 2, 1.53, 1.37, 0.21, 0.26, light)
    }
    place(r, 0, 1.16, 2.22, 0.66, 1.66, navy, slope)
    place(r, 0, 1.53, 1.43, 0.13, 0.84, stripe)
    for (const s of sides) place(r - 0.07, s * 0.39, 1.62, 0.18, 0.12, 0.69, navy)
  }
}
