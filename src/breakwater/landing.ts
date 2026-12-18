import * as T from 'three'
import { landingTime, shuttle } from './shuttle'
import { armored } from './leviathan'
import type { BattleFX } from '../fx'
import { Battle } from './battle'
import { Kit, group, steel, silver, ink, ivory, amber, paint } from './port'
import { sides, clamp } from './map'
const ease = (x: number) => clamp(x) ** 2 * (3 - 2 * clamp(x))
function liftDoors(scene: T.Scene) {
  const pit = group(scene),
    steelwork = new Kit(pit)
  steelwork.box(0, 0.045, 0, 11.08, 0.068, 13.52, 0x0b1821)
  for (const j of sides) {
    steelwork.box(j * 5.46, 0.104, 0, 0.23, 0.11, 13.3, silver)
    steelwork.box(0, 0.102, j * 6.72, 10.87, 0.12, 0.22, amber)
    for (let i = -6; i <= 6; i++) steelwork.box(j * 5.43, 0.176, i, 0.195, 0.045, 0.55, 0xfff4aa)
  }
  steelwork.finish()
  const doors = sides.map((j) => {
    const panel = group(scene)
    const k = new Kit(panel)
    k.box(j * 2.66, 0.112, 0, 5.31, 0.046, 13.14, steel)
    for (let i = -4; i <= 4; i++) {
      k.box(j * 2.66, 0.153, i * 1.46, 5.02, 0.035, 1.41, 0x354a5d)
      k.box(j * 4.87, 0.18, i * 1.46, 0.29, 0.02, 0.98, amber)
      k.box(j * 0.24, 0.18, i * 1.46, 0.17, 0.02, 0.45, silver)
    }
    k.finish()
    return panel
  })
  return (t: number) => {
    const open =
      ease(t / 1.25) * (1 - ease((t - 3.41) / 1.25)) +
      ease((t - 14.68) / 1.06) * (1 - ease((t - 16.27) / 0.73))
    pit.visible = t < 4.7 || (t > 14.6 && t < 17)
    for (const p of doors) {
      p.visible = pit.visible
    }
    doors.forEach((panel, i) => (panel.position.x = sides[i] * open * 5.33))
  }
}
function platform(parent: T.Object3D, s: number) {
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
    // Four latching corners and recessed side thrusters on the B shuttle.
    for (const sign of sides) {
      k.box(i * 4.3, 1.41, sign * 4.75, 1.45, 0.53, 2.14, ink)
      k.box(i * 4.3, 1.74, sign * 4.75, 1.36, 0.18, 1.97, silver)
      k.cyl(i * 4.3, 1.88, sign * 4.75, 0.58, 0.22, steel, true)
      k.cyl(i * 4.3, 2, sign * 4.75, 0.36, 0.065, 0x64eaff)
      k.box(i * 5.08, 0.39, sign * 4.73, 0.18, 0.75, 1.74, c)
      k.box(i * 5.2, 0.5, sign * 4.73, 0.11, 0.19, 1.37, 0x64eaff)
    }
    for (let j = 0; j < 9; j++) {
      k.box(i * 4.31, 1.28, j * 0.72 - 3, 0.87, 0.12, 0.31, ink)
      k.box(i * 4.31, 1.39, j * 0.72 - 3, 0.61, 0.11, 0.095, amber)
    }
    for (let m = 0; m < 5; m++) k.box(i * 4.98, 0.16, -2.25 + 1.64 * m, 0.32, 1.75, 0.58, ink)
    for (let m = 0; m < 7; m++) k.box(i * 2.85, 0.011, -4.2 + m * 1.45, 0.29, 0.028, 1.32, steel)
    for (let j = -5; j <= 5; j++) {
      k.box(i * 3.35, 0.02, j, 0.25, 0.08, 0.68, amber)
      k.box(i * 4.82, 1.28, j, 0.12, 0.48, 0.12, steel)
      if (j % 2 === 0) k.box(i * 4.52, 1.23, j, 0.16, 0.12, 0.3, 0xfff4aa)
    }
    k.box(i * 4.81, 1.53, 0, 0.09, 0.1, 10.1, silver)
    // Luminous lift vanes along both sides remain visible in the battle view.
    for (const a of sides) {
      k.box(i * 4.72, -0.42, a * 3.54, 0.81, 0.82, 2.69, ink)
      k.box(i * 5.16, -0.54, a * 3.54, 0.14, 0.23, 2.28, 0x64eaff)
      k.box(i * 4.79, -0.86, a * 3.54, 0.91, 0.17, 2.51, silver)
    }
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
  // A single draw for both streams of aerated water. The prop wash spreads
  // out as the ship comes to rest, then switches to bow wash in reverse.
  const wake = new T.InstancedMesh(
    new T.CircleGeometry(1, 7),
    new T.MeshBasicMaterial({ transparent: true, opacity: 0.38, depthWrite: false }),
    168,
  )
  const matrix = new T.Matrix4(),
    scale = new T.Vector3()
  wake.frustumCulled = false
  for (let i = 0; i < wake.count; i++) wake.setColorAt(i, new T.Color(i % 3 ? 0xcafff5 : 0x66cac3))
  root.add(wake)
  return {
    root,
    update(t: number) {
      gates.forEach(
        (g, i) =>
          (g.rotation.y = (i ? -1 : 1) * 1.56 * ease((t - 5.23) / 1.34) * (1 - ease((t - 11.25) / 1.25))),
      )
      ramp.rotation.x = -1.42 * (1 - ease((t - 5.85) / 1.09) * (1 - ease((t - 10.3) / 1.35)))
      const speed =
        ease((t - 5.2) / 0.64) * (1 - ease((t - 5.75) / 0.83)) +
        ease((t - 11.59) / 0.56) * (1 - ease((t - 12.68) / 1.2))
      for (let i = 0; i < wake.count; i++) {
        const f = (i * 0.618 + t * 0.64) % 1,
          side = i % 2 ? 1 : -1
        const radius = (0.04 + 0.39 * (1 - f) * (0.68 + 0.32 * Math.sin(i * 8))) * Math.sqrt(speed)
        const x = side * (3.84 + f * 1.62 + Math.sin(i * 27) * (0.28 + f * 0.62))
        const z = (t < 9 ? -1 : 1) * (5.53 + f * 6.7)
        matrix
          .makeRotationX(-Math.PI / 2)
          .scale(scale.set(radius, radius * 1.9, 1))
          .setPosition(x, -1.46, z)
        wake.setMatrixAt(i, matrix)
      }
      wake.instanceMatrix.needsUpdate = true
    },
  }
}
export function landing(scene: T.Scene, b: Battle, fx: BattleFX) {
  const hatch = liftDoors(scene)
  const rigs = sides.map((s) => ({ ship: platform(scene, s), tank: armored(scene, s, fx) }))
  let lastAngle = 0
  const draw = (clock: number) => {
    const r = b.round,
      v = b.lev,
      now = b.time
    const t = landingTime(b)
    hatch(t)
    rigs.forEach(({ ship, tank }, i) => {
      const s = sides[i],
        yaw = r.lane > 0 ? 0 : Math.PI
      ship.root.visible = r.winner === s && t < 17
      const wreckAge = r.killed ? now - r.killed : Infinity
      const wreck = !v && wreckAge < 1.85
      tank.root.visible = r.winner === s && (!!v || t < 10 || wreck)
      if (wreck && tank.root.visible) tank.root.position.y = -6 * ease((wreckAge - 0.91) / 0.94)
      tank.root.rotation.z = wreck ? 0.14 * ease(wreckAge / 0.65) : 0
      if (!ship.root.visible && !tank.root.visible) {
        tank.fire.update(clock)
        return
      }
      const q = shuttle(s, r.lane, t)
      if (ship.root.visible) {
        ship.root.position.set(q.x, q.y, q.z)
        ship.root.rotation.y = yaw
        ship.update(t)
        if (t < 10) {
          tank.root.position.set(q.cargo.x, q.y, q.cargo.z)
          lastAngle = yaw
        }
      }
      if (tank.root.visible) {
        if (v) {
          lastAngle = v.angle
          tank.root.position.set(v.x, 0, v.z)
        }
        tank.root.rotation.y = lastAngle
        tank.update(v, v?.distance ?? 14.5 * q.out, lastAngle, now, wreck ? wreckAge : -1)
      }
      tank.fire.update(clock, v?.s === s ? v : undefined)
    })
  }
  return Object.assign(draw, { rig: (side: number) => rigs[side === 1 ? 0 : 1].tank })
}
