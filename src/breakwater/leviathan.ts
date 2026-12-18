import * as T from 'three'
import { Kit, group, paint, ink, silver, ivory, steel, amber } from './port'
import { plate } from './casting'
import { sides, clamp, dist } from './map'
import { rules, type Siege } from './battle'
import type { BattleFX } from '../fx'

const pi = Math.PI,
  dark = 0x111c29,
  navy = 0x253a52,
  brass = 0xba6938,
  lamp = 0xfff4aa,
  ice = 0x64eaff
const ease = (v: number) => clamp(v) ** 2 * (3 - 2 * clamp(v))
const world = (o: T.Object3D) => o.getWorldPosition(new T.Vector3())

// Four bogies share one dynamic buffer. March the shoes around two
// straight runs and two semicircles, including differential steering.
function undercarriage(root: T.Group) {
  const k = new Kit(root),
    r = 0.58,
    run = 2.65,
    length = 2 * run + 2 * pi * r,
    n = 32
  const belts = new T.InstancedMesh(
    new T.BoxGeometry(1.16, 0.115, (length / n) * 0.91),
    new T.MeshStandardMaterial({ roughness: 0.85 }),
    n * 4,
  )
  belts.frustumCulled = false
  root.add(belts)
  const axles = sides.flatMap((a) => sides.map((j) => ({ x: 2.59 * a, z: 2.24 * j, a })))
  for (const { x, z, a } of axles) {
    k.box(x, 0.67, z, 0.98, 1.06, 2.9, dark)
    for (let i = -2; i <= 2; i++) {
      const u = z + (i * run) / 4
      k.cyl(x, 0.66, u, Math.abs(i) === 2 ? 0.55 : 0.37, 1.08, ink, false, 0, pi / 2)
      for (let j = 0; j < 6; j++)
        k.cyl(
          x + 0.59 * a,
          0.66 + 0.212 * Math.sin((j * pi) / 3),
          u + 0.212 * Math.cos((j * pi) / 3),
          0.039,
          0.058,
          ink,
          false,
          0,
          pi / 2,
        )
      k.cyl(x + 0.54 * a, 0.66, u, 0.278, 0.074, silver, false, 0, pi / 2)
      k.cyl(x + 0.58 * a, 0.66, u, 0.145, 0.07, i === 2 ? amber : steel, false, 0, pi / 2)
    }
  }
  k.finish()
  const mat = new T.Matrix4()
  for (let i = 0; i < n * 4; i++) belts.setColorAt(i, new T.Color(i % 4 === 0 ? 0x53616a : 0x213041))
  let last = NaN,
    heading = NaN
  return (distance: number, yaw: number) => {
    if (last === distance && heading === yaw) return
    last = distance
    heading = yaw
    let index = 0
    for (const { x, z } of axles)
      for (let i = 0; i < n; i++) {
        const p = T.MathUtils.euclideanModulo((i * length) / n + distance - yaw * x, length)
        const sign = p < length / 2 ? 1 : -1,
          t = p % (length / 2)
        const angle = Math.max(0, t - run) / r
        const y = 0.66 + sign * r * Math.cos(angle),
          u = z + sign * (Math.min(t, run) - run / 2 + r * Math.sin(angle))
        belts.setMatrixAt(index++, mat.makeRotationX(angle).setPosition(x, y, u))
      }
    belts.instanceMatrix.needsUpdate = true
  }
}

// Cross sections are [z, inner edge, outer edge, crown, outer chine].
// Each rigid assembly submits one flat-shaded skin, including the dark
// exposed thickness of the armor along the seams.
function skin(root: T.Group) {
  const xyz: number[] = [],
    rgb: number[] = []
  function face(color: number, ...corners: number[][]) {
    const c = new T.Color(color)
    for (const i of [0, 1, 2, 2, 3, 0]) {
      xyz.push(...corners[i])
      rgb.push(c.r, c.g, c.b)
    }
  }
  function panel(side: number, color: number, sections: number[][], depth = 0.115) {
    const rows = sections.map(([z, u, v, h, y]) => [
      [side * u, h, z],
      [side * v, y, z],
      [side * v, y - depth, z],
      [side * u, h - depth, z],
    ])
    face(navy, ...rows[0])
    face(navy, ...rows[rows.length - 1])
    for (let j = 1; j < rows.length; j++) {
      const a = rows[j - 1],
        b = rows[j]
      for (let i = 0; i < 4; i++) {
        const k = (i + 1) % 4
        face(i === 0 ? color : i === 1 ? steel : dark, a[i], a[k], b[k], b[i])
      }
    }
  }
  function finish() {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
    geo.computeVertexNormals()
    root.add(
      new T.Mesh(
        geo,
        new T.MeshStandardMaterial({
          vertexColors: true,
          side: T.DoubleSide,
          roughness: 0.53,
          metalness: 0.23,
        }),
      ),
    )
  }
  return { panel, finish }
}
function stencil(parent: T.Group) {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 256
  const c = canvas.getContext('2d')!
  c.fillStyle = '#fff9de'
  c.font = '1000 238px Arial'
  c.textAlign = 'center'
  c.scale(1.38, 1)
  c.fillText('03', 185, 209)
  c.clearRect(0, 115, 371, 9)
  const m = new T.Mesh(
    new T.PlaneGeometry(1.49, 0.75),
    new T.MeshBasicMaterial({ map: new T.CanvasTexture(canvas), transparent: true, depthWrite: false }),
  )
  m.rotation.x = -Math.PI / 2
  m.position.set(0, 1.46, 0.28)
  parent.add(m)
}
function jack(parent: T.Group, x: number, z: number) {
  const a = Math.sign(x),
    arm = group(parent, x, 1.45, z),
    link = new Kit(arm)
  link.box(0.81 * a, 0, 0, 1.74, 0.32, 0.38, ink)
  link.box(0.79 * a, 0.16, 0, 1.28, 0.08, 0.32, amber)
  for (const i of [0, 1.63]) link.cyl(a * i, 0, 0, 0.24, 0.47, steel, false, Math.PI / 2)
  link.finish()
  const shoe = group(parent),
    k = new Kit(shoe)
  plate(k, 0, 0.15, 0, 0.86, 0.29, 0.72, dark)
  k.cyl(0, 0.32, 0, 0.255, 0.23, brass)
  k.cyl(0, 0.54, 0, 0.145, 0.39, silver)
  k.finish()
  return (f: number) => {
    // Fold into the waist between the front and aft bogies.
    const angle = 0.26 - f * 0.72
    arm.rotation.z = a * angle
    shoe.position.set(x + a * 1.63 * Math.cos(angle), 1.45 + 1.63 * Math.sin(angle) - 0.725, z)
  }
}

export function armored(parent: T.Scene, s: number, fx: BattleFX) {
  const root = group(parent),
    march = undercarriage(root),
    chassis = group(root)
  const k = new Kit(chassis),
    color = paint(s),
    jacks = [] as ((f: number) => void)[]
  const armor = skin(chassis)
  const cobalt = s > 0 ? 0x25489d : 0xbb3f22,
    pearl = 0xfff2d8
  // Four independent track hoods leave the rollers and waist linkages exposed.
  plate(k, 0, 0.9, 0, 4.31, 1.26, 8.33, dark)
  plate(k, 0, 1.35, -0.34, 4.04, 0.78, 7.81, navy)
  plate(k, 0, 1.8, -0.65, 3.79, 0.41, 6.55, steel)
  for (const a of sides) {
    jacks.push(jack(root, 2.18 * a, 0))
    for (const j of sides) {
      const z = j * 2.23
      plate(k, a * 2.58, 1.43, z, 1.3, 0.36, 3.34, navy)
      const hood = (col: number, sections: number[][]) =>
        armor.panel(
          a,
          col,
          sections.map(([t, ...r]) => [z + j * t, ...r]),
        )
      hood(cobalt, [
        [-1.78, 2.04, 3.09, 1.49, 1.38],
        [-1.08, 1.87, 3.25, 1.91, 1.72],
        [0.36, 1.89, 3.25, 2.02, 1.77],
        [1.6, 2.02, 3.14, 1.59, 1.42],
      ])
      hood(pearl, [
        [-0.68, 2.32, 2.84, 2.04, 1.99],
        [-0.22, 2.1, 3.02, 2.1, 1.97],
        [0.45, 2.09, 3.04, 2.07, 1.91],
        [1.51, 2.2, 2.94, 1.74, 1.65],
      ])
      hood(steel, [
        [-1.81, 2.14, 3, 1.57, 1.5],
        [-1.08, 2.06, 3.09, 1.96, 1.8],
        [-0.71, 2.16, 2.94, 2, 1.9],
      ])
      hood(navy, [
        [-1.5, 3.17, 3.26, 1.54, 1.02],
        [-1.05, 3.22, 3.29, 1.74, 1.09],
        [0.37, 3.23, 3.3, 1.76, 1.02],
        [1.49, 3.13, 3.25, 1.45, 1.1],
      ])
      for (let i = 0; i < 4; i++)
        k.box(2.54 * a, 1.94 - 0.076 * i, z - j * (0.84 + i * 0.18), 0.6, 0.07, 0.098, dark, 0, 0, 0.1 * a)
      for (const t of [-0.04, 0.49])
        for (const u of sides) {
          k.beam(
            [2.56 * a, 2.07 - 0.22 * t, z + j * (t + 0.22)],
            [(2.56 + 0.28 * u) * a, 2.1 - 0.2 * t - u * 0.043, z + j * (t - 0.03)],
            0.094,
            cobalt,
          )
        }
      k.box(2.57 * a, 1.595, z + j * 1.52, 0.69, 0.16, 0.14, dark)
      k.box(2.57 * a, 1.606, z + j * 1.606, 0.51, 0.072, 0.05, j > 0 ? lamp : 0xff3910)
      k.box(3.263 * a, 1.42, z, 0.044, 0.12, 0.8, color)
      for (let i = 0; i < 6; i++)
        k.cyl(
          3.285 * a,
          1.26,
          z + j * (i * 0.38 - 0.93),
          0.042,
          0.053,
          i % 3 ? steel : amber,
          false,
          0,
          pi / 2,
        )
      for (let i = 0; i < 2; i++) {
        const x = a * (1.73 + 0.121 * i)
        k.beam([x, 1.99, j * 0.64], [x, 2.04, j * 2.82], 0.084, i ? brass : silver)
        k.beam([x, 2.04, j * 2.82], [x, 1.75, j * 3.33], 0.08, brass)
      }
    }
    armor.panel(
      a,
      pearl,
      [
        [2.17, 0.06, 1.24, 2.06, 1.96],
        [3, 0.08, 1.84, 2.19, 1.88],
        [3.94, 0.1, 1.76, 1.81, 1.44],
        [4.28, 0.27, 1.47, 1.35, 1.17],
      ],
      0.27,
    )
    armor.panel(a, steel, [
      [3.81, 0.66, 1.35, 1.15, 1.27],
      [4.26, 0.39, 1.52, 0.92, 0.84],
      [4.3, 0.58, 1.43, 0.49, 0.55],
    ])
    k.beam([a * 0.82, 2.177, 2.49], [a * 0.83, 2.056, 3.04], 0.031, steel)
    for (let i = 0; i < 4; i++) k.box(a * 1.32, 1.935 - i * 0.037, 3.05 + i * 0.094, 0.385, 0.056, 0.041, ink)
    k.box(a * 1.17, 1.39, 4.126, 0.72, 0.22, 0.14, dark, 0.18 * a)
    k.box(a * 1.17, 1.413, 4.205, 0.54, 0.094, 0.073, lamp, 0.18 * a)
    for (let i = 0; i < 5; i++) k.box(a * 0.23, 0.65 + 0.104 * i, 4.206, 0.39, 0.067, 0.14, steel)
    k.box(a * 0.59, 0.81, 4.265, 0.13, 0.23, 0.14, amber)
    plate(k, a * 1.29, 2.12, -3.31, 1.38, 0.29, 1.48, ink)
    k.cyl(a * 1.29, 2.25, -3.31, 0.57, 0.16, brass)
    k.cyl(a * 1.29, 2.35, -3.31, 0.48, 0.09, dark)
    for (let i = 0; i < 5; i++) k.box(a * 1.29, 2.41, -3.31, 0.11, 0.05, 0.94, steel, (i * pi) / 5)
    k.cyl(a * 1.29, 2.47, -3.31, 0.17, 0.12, silver)
    for (let i = 0; i < 3; i++) {
      k.cyl(a * (0.96 + 0.37 * i), 1.62, -4.15, 0.17, 0.48, brass, false, pi / 2)
      k.cyl(a * (0.96 + 0.37 * i), 1.62, -4.41, 0.12, 0.08, dark, false, pi / 2)
    }
  }
  k.cyl(0, 2.14, 0, 2.11, 0.28, dark)
  k.cyl(0, 2.27, 0, 1.9, 0.21, silver)
  armor.finish()
  k.finish()

  // Recessed turret ring, fire director, split counterweight and rotating roof scanner.
  const turret = group(chassis, 0, 2.19, 0),
    t = new Kit(turret)
  const shell = skin(turret)
  // A swept, twin-cheek mantlet around the recessed director. Broken
  // highlights separate the side plates when viewed along the lane.
  plate(t, 0, 0.37, -0.46, 4.34, 0.85, 3.84, dark)
  plate(t, 0, 0.88, -0.43, 4.18, 0.88, 3.81, navy)
  for (const a of sides) {
    shell.panel(
      a,
      cobalt,
      [
        [-1.36, 0, 0.86, 1.35, 1.25],
        [-0.23, 0, 1.15, 1.45, 1.45],
        [0.99, 0, 1.24, 1.45, 1.45],
        [1.78, 0, 0.98, 1.19, 1.17],
        [1.98, 0.3, 0.96, 1.12, 1.05],
      ],
      0.19,
    )
    shell.panel(
      a,
      pearl,
      [
        [-2.05, 0.52, 1.43, 1.21, 1.15],
        [-1.29, 0.59, 1.95, 1.49, 1.39],
        [-0.37, 1.08, 2.52, 1.49, 1.16],
        [0.11, 1.18, 2.46, 1.48, 1.11],
        [1.04, 1.25, 2.02, 1.45, 1.09],
        [1.83, 1, 1.51, 1.23, 1.01],
      ],
      0.18,
    )
    shell.panel(
      a,
      pearl,
      [
        [-1.49, 1.76, 2.22, 1.44, 1.18],
        [-0.59, 1.89, 2.73, 1.36, 1.06],
        [0.3, 1.81, 2.9, 1.35, 0.97],
        [0.74, 1.98, 2.47, 1.25, 0.94],
      ],
      0.155,
    )
    shell.panel(a, cobalt, [
      [-2.43, 1.11, 1.68, 1.04, 0.98],
      [-1.72, 1.14, 2.23, 1.44, 1.21],
      [-0.7, 1.54, 2.76, 1.53, 1.13],
      [-0.46, 1.91, 2.76, 1.39, 1.08],
    ])
    shell.panel(a, ink, [
      [-1.75, 2.18, 2.24, 1.19, 0.36],
      [-0.61, 2.69, 2.78, 1.08, 0.27],
      [0.26, 2.86, 2.9, 0.92, 0.46],
      [1.16, 1.96, 2.1, 0.95, 0.32],
    ])
    // Raked stabilizer fins with a dark cutout under the leading edge.
    shell.panel(
      a,
      cobalt,
      [
        [-2.83, 2, 2.19, 2.35, 2.31],
        [-2.02, 1.65, 2.12, 2.06, 1.69],
        [-1.05, 1.45, 1.98, 1.55, 1.44],
      ],
      0.15,
    )
    shell.panel(a, navy, [
      [-2.69, 2, 2.07, 2.25, 1.02],
      [-1.69, 1.61, 1.83, 1.85, 1.26],
      [-1.18, 1.59, 1.69, 1.49, 1.4],
    ])
    for (let i = 0; i < 4; i++) {
      t.box(a * (2.74 + 0.042 * i), 0.68, -0.54 + i * 0.194, 0.09, 0.55, 0.093, steel, 0, 0.04 * a, -0.34)
      t.box(a * (1.97 + 0.214 * i), 0.67, 1.09 - 0.15 * i, 0.12, 0.52, 0.18, navy, -0.59 * a, 0, -0.21)
    }
    for (let i = 0; i < 3; i++) t.box(a * 1.39, 1.484, -1.03 + i * 0.14, 0.31, 0.061, 0.075, ink, 0.14 * a)
    t.box(a * 2.77, 1.046, 0.3, 0.19, 0.146, 0.212, amber, -0.6 * a)
    t.box(a * 1.34, 0.81, 1.68, 0.56, 0.37, 0.33, ink)
    for (const j of sides)
      t.cyl(a * 1.34 + j * 0.12, 0.834, 1.86, 0.069, 0.099, j > 0 ? 0xff3910 : lamp, false, pi / 2)
    t.box(a * 0.88, 1.12, -2.23, 1.21, 0.54, 0.48, ink)
    for (let j = 0; j < 5; j++) t.box(a * (0.45 + j * 0.21), 1.12, -2.5, 0.1, 0.39, 0.11, brass)
    t.cyl(a * 0.46, 2.37, -1.77, 0.028, a > 0 ? 1.56 : 1.16, ink)
    t.cyl(a * 0.46, a > 0 ? 3 : 2.8, -1.77, 0.044, 0.175, amber)
    t.cyl(a * 1.89, 0.39, 0.87, 0.32, 0.196, steel, false, 0, pi / 2)
  }
  shell.finish()
  stencil(turret)
  for (const a of sides) {
    for (let j = 0; j < 2; j++) {
      t.cyl(a * (1.29 + j * 0.36), 1.477, 0.32, 0.041, 0.041, steel)
      t.box(a * 1.37, 1.482, -0.31, 0.27, 0.037, 0.074, navy)
      t.box(a * 1.37, 1.404, 0.99, 0.251, 0.061, 0.052, steel, 0.3 * a)
    }
    t.beam([a * 1.32, 1.46, 0.68], [a * 1.87, 1.286, 0.72], 0.034, steel)
    t.beam([a * 0.88, 1.48, -0.21], [a * 1.13, 1.47, 0.92], 0.038, navy)
    t.box(a * 1.66, 1.617, -1.294, 0.18, 0.09, 0.386, silver)
    t.box(a * 0.927, 1.338, 1.45, 0.082, 0.083, 0.36, amber, 0, 0, 0.245)

    t.box(a * 1.29, 1.31, 1.38, 0.224, 0.063, 0.127, pearl)
    t.box(a * 0.65, 0.84, -2.535, 0.58, 0.114, 0.049, 0xff3910)
  }
  t.cyl(0, 1.39, -1.16, 0.99, 0.26, dark, true)
  t.finish()
  const radar = group(turret, 0, 1.58, -1.16),
    rd = new Kit(radar)
  rd.cyl(0, 0.09, 0, 0.82, 0.32, ink, true)
  rd.cyl(0, 0.345, 0, 0.92, 0.31, pearl, true)
  rd.cyl(0, 0.522, 0, 0.56, 0.08, silver, true)
  rd.cyl(0, 0.57, 0, 0.41, 0.043, pearl, true)
  for (const a of sides) {
    rd.box(a * 0.455, 0.528, -0.15, 0.17, 0.091, 0.298, steel)
    rd.box(a * 0.455, 0.587, -0.15, 0.066, 0.044, 0.196, ink)
  }
  for (let i = -2; i <= 2; i++) {
    const a = i * 0.405
    rd.box(0.809 * Math.sin(a), 0.092, 0.809 * Math.cos(a), 0.301, 0.071, 0.043, ice, a)
  }
  rd.finish()
  const aa = group(chassis, 0, 2.03, -3.48),
    ci = new Kit(aa)
  ci.cyl(0, 0.13, 0, 0.61, 0.3, ink, true)
  plate(ci, 0, 0.52, 0, 0.89, 0.73, 1.05, ivory)
  ci.box(0, 0.87, 0, 0.52, 0.12, 0.52, color)
  for (const a of sides) ci.cyl(a * 0.2, 0.55, 0.81, 0.101, 1.22, navy, false, pi / 2)
  ci.finish()
  const secondary = group(aa, 0, 0.55, 1.4)
  const cradle = group(turret, 0, 1, 0.31),
    slide = group(cradle),
    g = new Kit(slide)
  const muzzles: T.Group[] = []
  for (const a of sides) {
    const x = 0.63 * a
    plate(g, x, -0.137, 1.42, 1.07, 0.831, 1.98, ink)
    for (const j of sides) plate(g, x + j * 0.28, 0.118, 1.51, 0.41, 0.47, 0.91, silver)
    for (let i = 0; i < 3; i++) g.box(x, 0.323, 1.22 + i * 0.123, 0.39, 0.058, 0.054, navy)
    g.box(x, 0, 3.84, 0.72, 0.58, 4.8, dark)
    for (const j of sides) {
      for (let i = 0; i < 3; i++) {
        const z = 2.42 + i * 1.15
        plate(g, x + j * 0.265, 0.08, z, 0.31, 0.59, 1.08, pearl)
        g.box(x + j * 0.38, -0.09, z, 0.074, 0.25, 0.74, steel)
      }
      g.box(x + j * 0.397, 0, 5.85, 0.115, 0.9, 1.23, navy)
      g.box(x, j * 0.404, 5.85, 0.72, 0.115, 1.23, navy)
      g.box(x + j * 0.406, 0, 6.47, 0.099, 0.92, 0.08, silver)
      g.box(x, j * 0.411, 6.47, 0.73, 0.099, 0.08, silver)
    }
    g.box(x, 0, 5.46, 0.76, 0.76, 0.12, 0x040910)
    g.box(x, 0.016, 5.571, 0.28, 0.128, 0.083, ice)
    for (let i = 0; i < 4; i++) {
      const z = 1.81 + i * 1.15
      for (const j of sides) g.box(x + j * 0.33, 0, z, 0.29, 0.81, 0.161, navy)
      g.box(x, -0.34, z, 0.78, 0.141, 0.16, steel)
    }
    g.box(x, 0.47, 5.93, 0.91, 0.049, 0.33, amber)
    for (let i = -1; i <= 1; i++) g.box(x + i * 0.265, 0.502, 5.93, 0.088, 0.038, 0.346, dark, 0.48)
    for (let i = 0; i < 3; i++)
      g.box(x + 0.461 * a, 0, 5.52 + 0.251 * i, 0.069, 0.37, 0.091, steel, 0, 0, -0.35)
    muzzles.push(group(slide, x, 0, 6.53))
  }
  g.finish()
  const coils = new T.InstancedMesh(new T.BoxGeometry(0.171, 0.08, 0.48), new T.MeshBasicMaterial(), 12)
  slide.add(coils)
  for (let i = 0; i < 12; i++) {
    coils.setMatrixAt(
      i,
      new T.Matrix4().makeTranslation(i % 2 ? 0.63 : -0.63, 0.34, 2.29 + Math.floor(i / 2) * 0.54),
    )
    coils.setColorAt(i, new T.Color(ice))
  }
  const fire = discharge(parent, muzzles, fx)
  const exhaust = sides.map((a) => group(chassis, a * 1.28, 2.46, -3.31))
  let last = 0,
    locked = false,
    destroyed = false
  return {
    root,
    secondary,
    fire,
    update(v: Siege | undefined, d: number, yaw: number, time: number, wreckAge: number) {
      const dt = clamp(time - last, 0, 0.1)
      last = time
      if (wreckAge >= 0) {
        if (!destroyed) {
          fx.lossPulse(world(turret), true, new T.Vector3(0.58, 0.52, -0.31))
          destroyed = true
        }
        const f = ease(wreckAge / 0.72)
        turret.rotation.z = f * 0.78
        turret.position.set(1.18 * f, 2.19 + Math.sin(f * pi) * 2.1 - f, -1.04 * f)
        cradle.rotation.x = 0.31 * f
        if (Math.floor(wreckAge * 9) !== Math.floor((wreckAge - dt) * 9)) {
          const p = world(exhaust[Math.floor(wreckAge * 9) % 2])
          fx.heroSmoke(p, 0.86)
          if (wreckAge < 0.63) fx.jointSparks(p)
        }
        return
      }
      destroyed = false
      march(d, yaw)
      const brace = ease(v?.brace ?? 0),
        kick = (v?.recoil ?? 0) / 0.65
      const charge = v?.charge ? 1 - v.charge / rules.leviathan.charge : 0
      const aim = v?.aim
      const pitch = aim && v && (v.charge || v.recoil) ? Math.atan2(3.13 - aim.y, dist(v, aim)) : -0.07
      turret.rotation.set(0, (v?.turret ?? yaw) - yaw, 0)
      turret.position.set(0, 2.19, 0)
      radar.rotation.y = 0.57 * Math.sin(time * 1.49)
      chassis.position.y = -0.2 * brace - 0.09 * kick + 0.034 * Math.sin(d * 4) * (1 - brace)
      chassis.rotation.x = 0.009 * Math.sin(d * 3.7) * (1 - brace)
      cradle.rotation.x += (pitch - cradle.rotation.x) * (1 - Math.exp(-dt * 6))
      slide.position.z = -0.89 * kick ** 2
      jacks.forEach((fn) => fn(brace))
      if (brace > 0.98 && !locked && v) fx.landingDust(v.x, v.z)
      locked = brace > 0.98
      if (v?.secondary) {
        const p = world(aa)
        aa.rotation.y = Math.atan2(v.secondary.x - p.x, v.secondary.z - p.z) - yaw
      }
      const hot = new T.Color(0xcaffff),
        cold = new T.Color(0x32b0b8)
      for (let i = 0; i < 12; i++) {
        const f = clamp(charge * 7 - Math.floor(i / 2))
        coils.setColorAt(
          i,
          kick ? new T.Color(0xff7234) : f > 0.95 ? hot : cold.clone().lerp(new T.Color(ice), f),
        )
      }
      coils.instanceColor!.needsUpdate = true
      if (kick > 0.43 && Math.floor(time * 9) !== Math.floor((time - dt) * 9))
        for (const socket of exhaust) fx.heroSmoke(world(socket), 0.13)
    },
  }
}

// Independent from tank lifetime. A shot can still dissipate after a mutual kill.
function discharge(scene: T.Scene, muzzles: T.Group[], fx: BattleFX) {
  const up = new T.Vector3(0, 1, 0),
    forward = new T.Vector3(0, 0, 1)
  const shaft = new T.CylinderGeometry(1, 1, 1, 10)
  const glow = (color: number) =>
    new T.MeshBasicMaterial({ color, transparent: true, blending: T.AdditiveBlending, depthWrite: false })
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 64
  const ctx = canvas.getContext('2d')!
  const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
  gradient.addColorStop(0, '#fff')
  gradient.addColorStop(0.21, '#ffffff98')
  gradient.addColorStop(1, '#ffffff00')
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 64, 64)
  const flare = new T.CanvasTexture(canvas)
  const jets = muzzles.map((m) => {
    const core = new T.Mesh(shaft, glow(0xe7ffff)),
      bloom = new T.Mesh(shaft, glow(0x22baff))
    const halo = new T.Mesh(new T.TorusGeometry(1, 0.047, 6, 32), glow(0x99ecff))
    const arc = new T.Sprite(
      new T.SpriteMaterial({
        map: flare,
        color: 0x66eaff,
        blending: T.AdditiveBlending,
        transparent: true,
        depthWrite: false,
      }),
    )
    scene.add(core, bloom, halo, arc)
    return { m, core, bloom, halo, arc }
  })
  let fired = -10
  const target = new T.Vector3(),
    origins = muzzles.map(() => new T.Vector3())
  const line = (
    o: T.Mesh<T.CylinderGeometry, T.MeshBasicMaterial>,
    a: T.Vector3,
    d: T.Vector3,
    l: number,
    r: number,
    alpha: number,
  ) => {
    o.position.copy(a).addScaledVector(d, l / 2)
    o.quaternion.setFromUnitVectors(up, d)
    o.scale.set(r, l, r)
    o.material.opacity = alpha
  }
  function update(t: number, v?: Siege) {
    const f = clamp((t - fired) / 0.4),
      tracing = !!v?.charge && !!v.aim
    const power = tracing ? 1 - v!.charge / rules.leviathan.charge : 0
    for (const [i, { m, core, bloom, halo, arc }] of jets.entries()) {
      halo.visible = bloom.visible = f < 1
      core.visible = arc.visible = f < 1 || tracing
      if (!core.visible) continue
      const a = f < 1 ? origins[i] : world(m)
      const end = f < 1 ? target : new T.Vector3(v!.aim!.x, v!.aim!.y, v!.aim!.z)
      const d = end.clone().sub(a),
        l = d.length()
      d.normalize()
      const strength = 1 - f
      arc.position.copy(a)
      arc.scale.setScalar(f < 1 ? 3.37 * strength : 0.24 + 1.94 * power ** 2 + 0.045 * Math.sin(t * 59))
      arc.material.opacity = f < 1 ? strength : 0.53 + 0.46 * power
      core.material.color.setHex(f < 1 ? 0xe7ffff : 0xff4316)
      line(
        core,
        a,
        d,
        l,
        f < 1 ? 0.118 * strength : 0.035 + 0.028 * power,
        f < 1 ? strength : 0.34 + 0.58 * power,
      )
      if (f < 1) {
        line(bloom, a, d, l, 0.33 + 0.29 * f, 0.38 * strength ** 2)
        halo.position.copy(a).addScaledVector(d, 1 + f * 4)
        halo.quaternion.setFromUnitVectors(forward, d)
        halo.scale.setScalar(0.39 + f * 1.43)
        halo.material.opacity = strength
      }
    }
  }
  update(0)
  return {
    update,
    trigger(t: number, to: T.Vector3) {
      fired = t
      target.copy(to)
      muzzles.forEach((m, i) => {
        m.getWorldPosition(origins[i])
        fx.jointSparks(origins[i])
      })
      fx.burst(to, true)
      update(t)
    },
  }
}
