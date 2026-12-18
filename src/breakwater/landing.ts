import * as T from 'three'
import { Battle, Siege, rules } from './battle'
import { Kit, group, ring, steel, silver, ink, ivory, amber, paint, sea } from './port'
import { sides, clamp } from './map'
const ease = (x: number) => clamp(x) ** 2 * (3 - 2 * clamp(x))
function armored(parent: T.Object3D, s: number) {
  const root = group(parent),
    k = new Kit(root),
    color = paint(s),
    tracks: T.Group[][] = [],
    legs: T.Group[] = []
  const turret = group(root, 0, 1.64, 0),
    t = new Kit(turret),
    cannons = group(turret, 0, 0.67, 0),
    g = new Kit(cannons),
    aa = group(root, 0, 1.72, -2.95),
    a = new Kit(aa)
  k.box(0, 0.96, 0, 3.8, 0.86, 7.35, ink)
  k.box(0, 1.43, 0, 3.6, 0.26, 7.65, steel)
  k.box(0, 1.32, 3.58, 3.75, 0.6, 1, ivory, 0, 0, -0.38)
  k.box(0, 1.5, 3.62, 1.04, 0.38, 0.94, color, 0, 0, -0.38)
  k.cyl(0, 1.66, 0, 1.86, 0.4, ink, true)
  for (const j of sides) {
    const tread: T.Group[] = []
    for (const end of sides) {
      const x = j * 1.93,
        z = end * 2
      k.box(x, 0.64, z, 1.16, 1.17, 3.73, ink)
      k.box(x, 1.32, z, 1.29, 0.42, 3.87, ivory)
      k.box(x + j * 0.55, 1.13, z, 0.29, 0.93, 3.6, steel, 0, -j * 0.22)
      for (let m = -1; m <= 1; m++) {
        k.box(x + j * 0.66, 1.08, z + m * 1.1, 0.17, 0.71, 0.96, m ? silver : color, 0, -j * 0.22)
        k.box(x, 1.54, z + m * 1.1, 1.02, 0.12, 0.94, m ? steel : color)
        k.cyl(j * 2.45, 0.47, z + m * 1.1, 0.44, 0.22, ink, false, 0, Math.PI / 2)
        k.cyl(j * 2.57, 0.47, z + m * 1.1, 0.25, 0.1, silver, false, 0, Math.PI / 2)
      }
      k.box(x, 1.34, z + end * 1.98, 0.7, 0.18, 0.09, end > 0 ? 0xfff4aa : 0xff3910)
      const leg = group(root, x, 1.1, z),
        o = new Kit(leg)
      o.cyl(0.39 * j, -0.56, 0, 0.18, 1.29, silver, false, 0, 0.54 * j)
      o.box(0.76 * j, -1, 0, 0.68, 0.19, 1.16, amber)
      o.finish()
      legs.push(leg)
    }
    for (let m = 0; m < 2; m++) {
      const band = group(root, j * 1.93, 0, 0),
        r = new Kit(band)
      for (const end of sides)
        for (let i = 0; i < 10; i++)
          r.box(0, 0.09, 2 * end - 1.68 + i * 0.35, 0.99, 0.16, 0.25, m ? steel : ink)
      r.finish()
      tread.push(band)
    }
    tracks.push(tread)
    for (let m = 0; m < 4; m++) {
      t.box(j * 0.34, 1.346, 0.14 + m * 0.22, 0.55, 0.045, 0.105, ink)
      t.box(j * 1.31, 1.164, 0.69 - m * 0.74, 0.64, 0.044, 0.12, ivory)
    }
    for (let m = 0; m < 3; m++) k.box(j * 1.37, 1.71, 2.65 + m * 0.33, 0.52, 0.09, 0.18, steel)
    for (let i = 0; i < 6; i++) k.box(0.97 * j, 1.61, -3.5 + i * 0.21, 0.76, 0.14, 0.12, ink)
    t.box(j * 1.31, 0.57, -0.48, 0.96, 0.99, 3.44, ivory, 0, j * 0.18)
    t.box(j * 1.29, 1.05, -0.51, 0.79, 0.19, 3.07, color)
    for (let m = 0; m < 6; m++) t.box(j * 1.73, 0.62, -1.97 + 0.29 * m, 0.27, 0.65, 0.14, ink, 0.2 * j)
    t.box(j * 1.51, 1.63, -1.94, 0.062, 1.76, 0.065, steel)
    t.box(j * 1.51, 2.52, -1.94, 0.088, 0.12, 0.09, 0xff3910)
    const x = j * 0.52
    g.box(x, 0, 1.05, 0.76, 0.86, 2.18, steel)
    g.box(x, 0, 3.4, 0.51, 0.48, 3.89, ink)
    for (const edge of sides) {
      g.box(x + edge * 0.26, 0, 3.63, 0.115, 0.51, 3.84, silver)
      g.box(x + edge * 0.186, 0.26, 3.65, 0.065, 0.047, 3.75, 0x64eaff)
    }
    for (let i = 0; i < 3; i++) g.box(x, 0, 2.19 + i * 0.3, 0.72, 0.65, 0.17, amber)
    g.box(x, 0, 5.44, 0.7, 0.6, 0.68, steel)
    g.box(x, 0, 5.8, 0.51, 0.36, 0.06, ink)
    a.cyl(j * 0.16, 0.47, 0.61, 0.087, 1.32, ink, false, Math.PI / 2)
  }
  t.box(0, 0.73, -0.56, 2.18, 1.18, 2.64, steel)
  t.cyl(0, 1.44, -1, 0.61, 0.32, ivory, true)
  t.box(0, 1.5, -0.49, 0.7, 0.22, 0.24, sea)
  a.cyl(0, 0.32, 0, 0.59, 0.62, silver, true)
  a.box(0, 0.7, 0, 0.57, 0.34, 0.65, color)
  k.finish()
  t.finish()
  g.finish()
  a.finish()
  const plasma = ring(cannons, 0, 5.86, 0.65, 0.24, 0x8dffff)
  plasma.rotation.x = 0
  const halo = ring(root, 0, 0, 3.25, 0.085, color)
  let last = 0
  return {
    root,
    update(v: Siege | undefined, d: number, yaw: number) {
      turret.rotation.y = (v?.turret ?? yaw) - yaw
      aa.rotation.y = v?.secondary ? Math.atan2(v.secondary.x - v.x, v.secondary.z - v.z) - yaw : Math.PI
      const f = v?.brace ?? 0
      legs.forEach((l) => {
        l.scale.set(0.12 + f, 0.3 + 0.7 * f, 1)
      })
      cannons.position.z = -(v?.recoil ?? 0) * 1.2
      plasma.visible = !!v?.charge
      plasma.scale.setScalar(v?.charge ? 0.3 + 1.25 * (1 - v.charge / rules.leviathan.charge) : 0.1)
      halo.visible = f > 0
      halo.scale.setScalar(0.9 + 0.12 * f)
      tracks.forEach((bands, i) =>
        bands.forEach(
          (band, j) => (band.position.z = -((d + (i ? 1 : -1) * yaw * 2 + 0.175 * j + 100) % 0.35)),
        ),
      )
      last = d
    },
  }
}
function vessel(parent: T.Object3D, s: number) {
  const root = group(parent),
    k = new Kit(root),
    c = paint(s),
    gates: T.Group[] = []
  k.box(0, -1, 0, 9.4, 1.98, 12, steel)
  k.box(0, -1.32, 0, 9.57, 0.37, 12.14, 0x923b30)
  k.box(0, -0.14, 0, 8.5, 0.24, 12.2, ink)
  for (const i of sides) {
    k.box(i * 4.28, 0.41, -0.2, 1.32, 1.2, 12, ivory)
    k.box(i * 4.28, 1.09, -0.2, 1.41, 0.21, 12, c)
    k.box(i * 4.49, -0.15, 5.78, 1.04, 1.65, 1.61, steel, 0, 0, -0.42)
    k.box(i * 4.28, 2.01, -4.36, 1.99, 1.98, 2.8, steel)
    k.box(i * 4.28, 3.07, -4.36, 2.06, 0.36, 2.91, ink)
    k.box(i * 4.28, 3.12, -2.88, 1.66, 0.17, 0.1, 0x64eaff)
    k.box(i * 4.28, 3.38, -4.36, 2.25, 0.29, 3.1, ivory)
    k.box(i * 4.28, 3.6, -4.36, 1.8, 0.22, 2.5, steel)
    k.cyl(i * 4.28, 3.87, -4, 0.65, 0.43, silver, true)
    for (let j = 0; j < 6; j++) {
      k.box(i * 4.28, 1.22, j * 1.3 - 1.9, 1, 0.08, 0.96, steel)
      k.box(i * 4.28, 1.3, j * 1.3 - 1.9, 0.76, 0.12, 0.24, ivory)
    }
    k.cyl(i * 4.28, 4.55, -5, 0.092, 2.28, steel)
    for (let j = -5; j <= 5; j++) {
      k.box(i * 3.35, 0.02, j, 0.25, 0.08, 0.68, amber)
      k.box(i * 4.82, 1.28, j, 0.12, 0.48, 0.12, steel)
      if (j % 2 === 0) k.box(i * 4.52, 1.23, j, 0.16, 0.12, 0.3, 0xfff4aa)
    }
    k.box(i * 4.81, 1.53, 0, 0.09, 0.1, 10.1, silver)
    const gate = group(root, i * 3.58, 0, 5.73),
      a = new Kit(gate)
    a.box(-i * 1.78, 1.23, 0, 3.56, 2.46, 0.3, steel)
    for (let j = 0; j < 4; j++) a.box(-i * (0.5 + j * 0.8), 1.2, 0.2, 0.12, 2.31, 0.12, silver)
    a.box(-i * 1.78, 2.44, 0, 3.55, 0.2, 0.47, amber)
    a.finish()
    gates.push(gate)
  }
  const ramp = group(root, 0, 0, 6),
    r = new Kit(ramp)
  r.box(0, -0.14, 1.86, 6.93, 0.26, 3.72, silver)
  for (let j = 0; j < 9; j++) r.box(0, 0.02, 0.2 + j * 0.4, 6.5, 0.072, 0.15, steel)
  r.finish()
  k.finish()
  const wake = Array.from({ length: 36 }, (_, i) =>
    ring(root, (i % 2 ? 1 : -1) * 4, -5, 0.8, 0.18, 0x92dada, -1.48),
  )
  return {
    root,
    update(t: number) {
      gates.forEach(
        (g, i) => (g.rotation.y = (i ? -1 : 1) * 1.56 * ease((t - 4.7) / 1.6) * (1 - ease((t - 11.25) / 1.25))),
      )
      ramp.rotation.x = -1.42 * (1 - ease((t - 5.6) / 1.25) * (1 - ease((t - 10.3) / 1.35)))
      wake.forEach((m, i) => {
        const f = (t * 0.7 + i / 36) % 1
        m.position.z = -5 - f * 6
        m.position.x = (i % 2 ? 1 : -1) * (4 + f * 2)
        m.scale.setScalar((0.3 + f) * clamp(Math.abs(t - 8.7) / 3, 0.15, 1))
      })
    },
  }
}
export function landing(scene: T.Scene, b: Battle) {
  const rigs = sides.map((s) => ({ ship: vessel(scene, s), tank: armored(scene, s) }))
  let lastAngle = 0
  return () => {
    const r = b.round,
      v = b.lev,
      now = b.time
    const t = r.landed ? now - r.landed + 10 : b.phase === 'landing' ? 10 - b.until + now : 99
    rigs.forEach(({ ship, tank }, i) => {
      const s = sides[i],
        dir = Math.sign(r.lane),
        yaw = dir === 1 ? 0 : Math.PI
      ship.root.visible = r.winner === s && t < 17
      tank.root.visible = r.winner === s && (!!v || t < 10)
      if (ship.root.visible) {
        const z = 8.5 - 19 * (1 - ease(t / 5)) - 20 * ease((t - 12) / 5)
        ship.root.position.set(-s * 18, -3.5 * (1 - ease(t / 1.4) + ease((t - 15.6) / 1.4)), z * dir)
        ship.root.rotation.y = yaw
        ship.update(t)
        if (!v) {
          tank.root.position.set(-18 * s, ship.root.position.y, (z + 14.5 * ease((t - 6.7) / 3.3)) * dir)
          lastAngle = yaw
        }
      }
      if (tank.root.visible) {
        if (v) {
          lastAngle = v.angle
          tank.root.position.set(v.x, 0, v.z)
        }
        tank.root.rotation.y = lastAngle
        tank.update(v, v?.distance ?? t * 3, lastAngle)
      }
    })
  }
}
