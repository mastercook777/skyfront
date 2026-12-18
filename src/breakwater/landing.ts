import * as T from 'three'
import { landingTime, shuttle } from './shuttle'
import { armored } from './leviathan'
import type { BattleFX } from '../fx'
import { Battle } from './battle'
import { Kit, group, steel, silver, ink, ivory, amber, paint, ring } from './port'
import { sides, clamp, octagon } from './map'
import { deflectors } from './dockyard'
const ease = (x: number) => clamp(x) ** 2 * (3 - 2 * clamp(x))

// A dry well through the hull. The split seal dives below the lip before
// sliding into the caissons. A second, load-bearing platen rises underneath.
function platform(scene: T.Scene, b: Battle) {
  const root = group(scene),
    k = new Kit(root)
  const shape = new T.Shape(octagon.map(([x, z]) => new T.Vector2(x, -z)))
  const well = new T.Path()
  well.absarc(0, 0, 7.32, 0, 2 * Math.PI, false)
  shape.holes.push(well)
  const top = new T.Mesh(
    new T.ExtrudeGeometry(shape, { depth: 2.15, curveSegments: 48, bevelEnabled: false }),
    new T.MeshStandardMaterial({ color: 0x4b5c68, side: T.DoubleSide }),
  )
  top.rotation.x = -Math.PI / 2
  top.position.y = -2.16
  root.add(top)
  const liner = new T.Mesh(
    new T.CylinderGeometry(7.33, 7.33, 8.9, 96, 1, true),
    new T.MeshStandardMaterial({ color: 0x102030, side: T.BackSide }),
  )
  liner.position.y = -4.49
  root.add(liner)
  deflectors(k, 0)
  const gates = sides.map((a) => {
    const gate = group(root),
      kit = new Kit(gate)
    deflectors(kit, a)
    kit.finish()
    const bridge = group(root),
      deck = new Kit(bridge)
    // The bridge slides out of the hull below the locking jaw.
    deck.box(0, -0.32, a * 12.65, 9.26, 0.54, 4.45, ink)
    for (let i = 0; i < 11; i++) {
      const z = a * (10.7 + i * 0.395)
      deck.box(0, -0.032, z, 8.94, 0.16, 0.365, i % 3 === 0 ? steel : silver)
      for (const j of sides) deck.box(j * 4.1, 0.055, z, 0.64, 0.07, 0.36, i % 2 === 0 ? amber : ink)
    }
    for (const j of sides) {
      deck.box(j * 4.66, 0.02, a * 12.65, 0.39, 0.57, 4.43, steel)
      deck.box(j * 4.66, 0.32, a * 12.65, 0.16, 0.055, 4.26, 0x64eaff)
    }
    deck.finish()
    return { gate, bridge, a }
  })
  const rim = ring(root, 0, 0, 8.08, 0.23, amber)
  ring(root, 0, 0, 7.74, 0.31, ink, 0.029)
  ring(root, 0, 0, 7.51, 0.075, silver, 0.037)
  for (let i = 0; i < 72; i++) {
    const a = (i * Math.PI) / 36
    const box = (r: number, h: number, w: number, t: number, d: number, c: number, yaw = 0) =>
      k.box(r * Math.sin(a), h, r * Math.cos(a), w, t, d, c, a + yaw)
    box(7.59, 0.073, 0.32, 0.045, 0.23, i % 3 === 0 ? ivory : amber, 0.34)
    box(8.65, 0.022, 0.14, 0.034, i % 3 ? 0.34 : 0.78, i % 3 ? silver : ivory)
    if (i % 3 === 0) {
      box(7.21, -4.3, 0.34, 8.5, 0.16, steel)
      for (let j = 0; j < 4; j++) box(7.12, -0.48 - j * 1.92, 0.19, 0.84, 0.09, j % 2 ? amber : 0x64eaff)
      box(9.54, 0.03, 0.83, 0.065, 1.48, ink)
      for (let j = 0; j < 5; j++) box(9 + j * 0.254, 0.084, 0.74, 0.09, 0.118, steel)
    }
  }
  for (let i = 0; i < 8; i++) {
    const [x, z] = octagon[i],
      [u, v] = octagon[(i + 1) % 8]
    k.beam([x, -0.25, z], [u, -0.25, v], 0.45, ink)
    k.beam([x, -0.53, z], [u, -0.53, v], 0.14, amber)
  }
  k.finish()
  const halves = sides.map((a) => {
    const g = group(root)
    const disc = new T.Mesh(
      new T.CylinderGeometry(7.04, 7.04, 0.41, 48, 1, false, a > 0 ? 0 : Math.PI, Math.PI),
      new T.MeshStandardMaterial({ color: 0x293d50 }),
    )
    disc.position.y = -0.22
    g.add(disc)
    const kit = new Kit(g)
    for (let i = 0; i < 24; i++) {
      const angle = (((i + 0.5) * Math.PI) / 24) * a
      for (const r of [6.73, 5.87, 3.93])
        kit.box(
          Math.sin(angle) * r,
          0.012,
          Math.cos(angle) * r,
          r * 0.125,
          0.04,
          r === 5.87 ? 0.27 : 0.08,
          r === 5.87 ? silver : ink,
          angle,
        )
    }
    kit.box(a * 0.12, 0.032, 0, 0.16, 0.05, 13.76, ink)
    kit.finish()
    return g
  })
  const badge = document.createElement('canvas')
  badge.width = badge.height = 512
  const c = badge.getContext('2d')!
  c.textAlign = 'center'
  c.fillStyle = '#ffe3a1'
  c.font = '900 360px Arial'
  c.fillText('B', 256, 362)
  c.font = 'bold 33px Arial'
  c.fillText('B R E A K W A T E R', 256, 418)
  const decal = new T.Mesh(
    new T.PlaneGeometry(9.5, 9.5),
    new T.MeshBasicMaterial({ map: new T.CanvasTexture(badge), transparent: true, depthWrite: false }),
  )
  decal.rotation.x = -Math.PI / 2
  root.add(decal)
  const lift = group(root),
    pistons = new Kit(lift)
  const base = new T.Mesh(
    new T.CylinderGeometry(7.08, 7.02, 0.52, 80),
    new T.MeshStandardMaterial({ color: 0x344051 }),
  )
  lift.add(base)
  base.position.y = -0.27
  ring(lift, 0, 0, 6.77, 0.12, amber)
  ring(lift, 0, 0, 6.28, 0.39, ink)
  for (const a of sides) {
    pistons.box(2.62 * a, 0.013, 0, 1.8, 0.056, 10.12, ink)
    for (let j = -9; j <= 9; j++) pistons.box(2.62 * a, 0.067, j * 0.51, 1.46, 0.06, 0.21, steel)
    for (let j = -6; j <= 6; j++) pistons.box(4.16 * a, 0.03, j * 0.66, 0.26, 0.054, 0.39, ivory)
    for (const j of sides) pistons.cyl(a * 4, -3, j * 3, 0.82, 5.54, silver)
  }
  pistons.finish()
  const dark = new T.Mesh(
    new T.CircleGeometry(7.3, 80),
    new T.MeshBasicMaterial({ color: 0x001226, transparent: true, opacity: 0.6, depthWrite: false }),
  )
  dark.position.y = -0.08
  dark.rotation.x = -Math.PI / 2
  root.add(dark)
  const shade = new T.Mesh(
    new T.CircleGeometry(1, 40),
    new T.MeshBasicMaterial({ color: 0x07111b, transparent: true, opacity: 0.57, depthWrite: false }),
  )
  shade.rotation.x = -Math.PI / 2
  shade.scale.set(3.8, 4.9, 1)
  root.add(shade)
  return (t: number, time: number) => {
    const r = b.round,
      q = shuttle(r.winner, r.lane, t)
    root.position.set(q.x, 0, q.z)
    const split = ease((t - 0.77) / 0.72) * (1 - ease((t - 11.23) / 0.75))
    // Flush top before and after deployment. Retract each leaf under the deck.
    halves.forEach((g, i) => {
      g.position.set(sides[i] * split * 7.28, -1.46 * q.sink, 0)
      g.visible = split < 1
    })
    decal.position.y = 0.078 - 1.46 * q.sink
    decal.visible = split < 0.01
    // The lower platen stays in place under the returning seal, including
    // when an ace walks back over the hatch after the tank has cleared it.
    lift.position.y = t < 10 ? q.y : t < 13.26 ? -0.3 * ease((t - 10) / 1.13) : -8.2
    dark.visible = t < 3.1
    dark.material.opacity = 0.72 * (1 - ease((t - 1.43) / 1.5))
    shade.visible = t > 1.4 && t < 9.96
    shade.position.set(0, q.y + 0.136, q.cargo.z - q.z)
    shade.material.opacity = 0.57 * (1 - ease((t - 9.5) / 0.45))
    rim.material.color.setHex(
      b.phase === 'warning' ? 0xff8a20 : b.phase === 'open' ? 0xffdc55 : r.winner ? paint(r.winner) : amber,
    )
    rim.scale.setScalar(['warning', 'open'].includes(b.phase) ? 1 + 0.023 * Math.sin(time * 5) : 1)
    for (const { gate, bridge, a } of gates) {
      const dir = Math.sign(r.lane) === a
      gate.position.y = dir ? -2.52 * q.gate : 0
      bridge.visible = dir && q.span > 0
      bridge.position.set(0, -0.48 * (1 - q.span), -a * 4.63 * (1 - q.span))
    }
  }
}
export function landing(scene: T.Scene, b: Battle, fx: BattleFX) {
  const hatch = platform(scene, b)
  const rigs = sides.map((s) => ({ tank: armored(scene, s, fx) }))
  let lastAngle = 0
  const draw = (clock: number) => {
    const r = b.round,
      v = b.lev,
      now = b.time
    const t = landingTime(b)
    hatch(t, clock)
    rigs.forEach(({ tank }, i) => {
      const s = sides[i],
        yaw = r.lane > 0 ? 0 : Math.PI

      const wreckAge = r.killed ? now - r.killed : Infinity
      const wreck = !v && wreckAge < 1.85
      tank.root.visible = r.winner === s && (!!v || t < 10 || wreck)
      if (wreck && tank.root.visible) tank.root.position.y = -6 * ease((wreckAge - 0.91) / 0.94)
      tank.root.rotation.z = wreck ? 0.14 * ease(wreckAge / 0.65) : 0
      if (!tank.root.visible) {
        tank.fire.update(clock)
        return
      }
      const q = shuttle(s, r.lane, t)
      if (t < 10) {
        tank.root.position.set(q.cargo.x, q.y + 0.09 * (1 - q.out), q.cargo.z)
        lastAngle = yaw
      }
      if (tank.root.visible) {
        if (v) {
          lastAngle = v.angle
          tank.root.position.set(v.x, 0, v.z)
        }
        tank.root.rotation.y = lastAngle
        tank.update(v, v ? 18.5 + v.distance : 18.5 * q.out, lastAngle, now, wreck ? wreckAge : -1)
      }
      tank.fire.update(clock, v?.s === s ? v : undefined)
    })
  }
  return Object.assign(draw, { rig: (side: number) => rigs[side === 1 ? 0 : 1].tank })
}
