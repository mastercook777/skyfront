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
    // The wedge shoulders shelter an exposed recoil cradle and vent bank.
    t.box(j * 1.29, 0.63, 1.26, 1.03, 0.87, 0.98, ink, -j * 0.49, 0, 0.21)
    t.box(j * 1.36, 0.8, 1.25, 0.91, 0.7, 0.94, ivory, -j * 0.49, 0, 0.34)
    t.box(j * 1.32, 1.12, 1.19, 0.77, 0.095, 0.7, color, -j * 0.49, 0, 0.34)
    t.box(j * 1.08, 0.92, 1.81, 0.47, 0.13, 0.13, 0xfff4aa, -j * 0.49)
    t.box(j * 0.91, 1.24, -0.46, 0.34, 0.23, 2.4, ink, 0, j * 0.28)
    t.box(j * 0.97, 1.39, -0.51, 0.17, 0.08, 2, silver)
    t.cyl(j * 1.32, 1.27, -1.56, 0.33, 0.19, ink, true)
    t.cyl(j * 1.32, 1.38, -1.56, 0.24, 0.06, silver)
    for (let i = 0; i < 4; i++) t.box(j * 1.32, 1.43, -1.56, 0.09, 0.045, 0.51, ink, (i * Math.PI) / 4)
    for (const e of sides) {
      const x = j * 1.93,
        z = 2 * e
      k.box(x, 1.55, z + e * 1.66, 1.14, 0.22, 0.68, steel, 0, 0, e * 0.41)
      for (let p = 0; p < 3; p++) {
        const u = z + (p - 1) * 1.08
        k.box(x, 1.635, u, 0.94, 0.08, 0.81, p === 1 ? color : 0x667c85)
        k.box(x + 0.35 * j, 1.695, u, 0.087, 0.06, 0.76, ivory)
        k.box(x - 0.13 * j, 1.69, u, 0.4, 0.061, 0.086, ink)
      }
      k.cyl(x, 1.29, z + 1.94 * e, 0.24, 0.16, ink, false, Math.PI / 2)
      k.cyl(x, 1.29, z + 2.05 * e, 0.15, 0.1, e === 1 ? 0xfff4aa : 0xff3910, false, Math.PI / 2)
    }
    const x = j * 0.52
    g.box(x, 0, 1.05, 0.76, 0.86, 2.18, steel)
    g.box(x, 0, 3.4, 0.51, 0.48, 3.89, ink)
    for (const edge of sides) {
      g.box(x + edge * 0.26, 0, 3.63, 0.115, 0.51, 3.84, silver)
      g.box(x + edge * 0.186, 0.26, 3.65, 0.065, 0.047, 3.75, 0x64eaff)
    }
    for (let i = 0; i < 3; i++) g.box(x, 0, 2.19 + i * 0.3, 0.72, 0.65, 0.17, amber)
    g.cyl(x, 0, 1.39, 0.535, 0.87, ink, true, Math.PI / 2)
    g.box(x, 0.46, 1.32, 0.64, 0.13, 1.1, silver)
    g.box(x, 0.535, 1.32, 0.22, 0.04, 0.92, color)
    for (const e of sides) g.box(x + e * 0.33, 0, 5.21, 0.14, 0.61, 0.91, silver, e * 0.12)
    g.box(x, 0, 5.44, 0.7, 0.6, 0.68, steel)
    g.box(x, 0, 5.8, 0.51, 0.36, 0.06, ink)
    a.cyl(j * 0.16, 0.47, 0.61, 0.087, 1.32, ink, false, Math.PI / 2)
  }
  t.box(0, 0.73, -0.56, 2.18, 1.18, 2.64, steel)
  t.cyl(0, 1.42, -1, 0.72, 0.23, ink, true)
  t.cyl(0, 1.56, -1, 0.61, 0.23, ivory, true)
  t.cyl(0, 1.71, -1, 0.39, 0.12, steel, true)
  t.box(0, 1.79, -1, 0.41, 0.09, 0.095, ivory)
  t.box(0, 1.58, -0.45, 0.81, 0.41, 0.29, ink)
  t.box(0, 1.77, -0.39, 0.86, 0.08, 0.31, ivory)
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
  const heat = group(turret)
  const radiator = new Kit(heat)
  for (const j of sides)
    for (let i = 0; i < 4; i++) radiator.box(j * 0.34, 1.39, 0.14 + i * 0.22, 0.46, 0.04, 0.062, 0xff3910)
  radiator.finish()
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
      heat.visible = !!v && (v.recoil > 0 || v.cd > 1.5 || (v.charge > 0 && v.charge < 0.6))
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
    k.box(i * 4.28, 5.33, -5, 1.63, 0.15, 0.22, ink)
    k.cyl(i * 4.28, 5.8, -5, 0.13, 0.18, 0xff3910)
    k.cyl(i * 4.28, 4.2, -4, 0.44, 0.18, ink, true)
    k.box(i * 4.28, 4.4, -4, 1.25, 0.3, 0.19, ivory, 0.45)
    k.box(i * 5.24, 2.66, -4.55, 0.24, 0.9, 1.57, c)
    for (let m = 0; m < 3; m++) k.box(i * 4.28, 1.84 + m * 0.29, -2.9, 1.46, 0.14, 0.16, ink)
    for (let m = 0; m < 5; m++) k.box(i * 4.98, 0.16, -2.25 + 1.64 * m, 0.32, 1.75, 0.58, ink)
    for (let m = 0; m < 7; m++) k.box(i * 2.85, 0.011, -4.2 + m * 1.45, 0.29, 0.028, 1.32, steel)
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
        (g, i) =>
          (g.rotation.y = (i ? -1 : 1) * 1.56 * ease((t - 4.7) / 1.6) * (1 - ease((t - 11.25) / 1.25))),
      )
      ramp.rotation.x = -1.42 * (1 - ease((t - 5.6) / 1.25) * (1 - ease((t - 10.3) / 1.35)))
      wake.forEach((m, i) => {
        const f = (t * 0.7 + i / 36) % 1
        m.position.z = -5 - f * 6
        m.position.x = (i % 2 ? 1 : -1) * (4 + f * 2 + 0.33 * Math.sin(i * 73))
        m.scale.setScalar((0.65 + f) * (1 - f * f) * clamp(Math.abs(t - 8.7) / 3, 0.08, 1))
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
      const wreckAge = r.killed ? now - r.killed : Infinity
      const wreck = !v && wreckAge < 1.85
      tank.root.visible = r.winner === s && (!!v || t < 10 || wreck)
      tank.root.scale.setScalar(wreck ? 1 - ease((wreckAge - 0.43) / 1.42) : 1)
      tank.root.rotation.z = wreck ? 0.14 * ease(wreckAge / 0.65) : 0
      if (ship.root.visible) {
        // Enter from the friendly seawall. Straighten before gate actuation.
        const turn = (1 - ease(t / 5) + ease((t - 12) / 5)) * Math.PI * 0.5
        const z = 8.5 - 13 * Math.sin(turn)
        const x = -s * (18 + 21 * (1 - Math.cos(turn)))
        const heading = yaw + s * dir * Math.atan2(21 * Math.sin(turn), 13 * Math.cos(turn))
        ship.root.position.set(x, -5.8 * (1 - ease(t / 0.85) + ease((t - 16.15) / 0.85)), z * dir)
        ship.root.rotation.y = heading
        ship.update(t)
        if (!v && !wreck) {
          tank.root.position.set(x, ship.root.position.y, (z + 14.5 * ease((t - 6.7) / 3.3)) * dir)
          lastAngle = heading
        }
      }
      if (tank.root.visible) {
        if (v) {
          lastAngle = v.angle
          tank.root.position.set(v.x, 0, v.z)
        }
        tank.root.rotation.y = lastAngle
        if (!wreck) tank.update(v, v?.distance ?? 14.5 * ease((t - 6.7) / 3.3), lastAngle)
      }
    })
  }
}
