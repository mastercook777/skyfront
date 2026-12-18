import * as T from 'three'
import { Kit, group, paint, ink, steel, silver, ivory, amber } from './port'
import { plate } from './casting'
import type { Battle, Station } from './battle'
import { towerSite, sides, clamp } from './map'

export function commandTower(scene: T.Scene, b: Battle, p: Station) {
  const { x, z } = towerSite(p)
  const root = group(scene, x, 0, z),
    foot = new Kit(root)
  const lift = group(root),
    cabin = new Kit(lift),
    livery = new Kit(lift)
  const rotor = group(lift, 0, 5.15, -0.18),
    radar = new Kit(rotor)
  const glass = 0x123047,
    trim = 0x233f52,
    blue = 0x4485a0
  // Recessed foundation with loading doors, paired outriggers and hazard bollards.
  plate(foot, 0, 0.22, 0, 5.1, 0.44, 3.86, ink)
  plate(foot, 0, 1.07, 0, 4.64, 1.68, 3.45, steel)
  for (const j of sides) {
    for (const a of sides) {
      foot.box(j * 1.65, 1.21, a * 1.36, 0.54, 2.36, 0.54, ivory, Math.PI / 4)
      foot.box(j * 1.65, 0.64, a * 1.36, 0.62, 0.89, 0.61, amber, Math.PI / 4)
      foot.box(j * 1.65, 1.99, a * 1.36, 0.6, 0.24, 0.58, ink, Math.PI / 4)
    }
    foot.box(0, 0.94, j * 1.74, 2.1, 1.42, 0.08, ink)
    for (let i = 0; i < 6; i++) foot.box(0, 0.42 + i * 0.19, j * 1.8, 1.81, 0.137, 0.08, silver)
    foot.box(0, 1.56, j * 1.8, 1.35, 0.08, 0.12, 0xfff4aa)
    for (let i = -2; i <= 2; i++) foot.box(j * 2.31, 0.92, i * 0.31, 0.09, 0.92, 0.19, ink)
  }
  foot.finish()
  // Telescopic trunk stays inside the plinth at standby.
  const shaft = group(root, 0, 1.76),
    core = new Kit(shaft)
  plate(core, 0, 0.5, 0, 3.65, 1, 2.78, trim)
  for (const j of sides) {
    core.box(0, 0.5, 1.38 * j, 2.5, 0.84, 0.12, glass)
    for (const a of sides) {
      core.box(j * 1.32, 0.5, a * 1.21, 0.36, 1, 0.36, silver)
      core.box(j * 1.32, 0.5, a * 1.4, 0.17, 1, 0.14, amber)
    }
    for (let i = 1; i < 4; i++) core.box(0, i * 0.25, j * 1.46, 2.52, 0.045, 0.14, steel)
  }
  core.finish()
  plate(cabin, 0, 2.32, 0, 4.94, 0.72, 3.62, ink)
  plate(livery, 0, 2.58, 0, 5.18, 0.44, 3.94, 0xffffff)
  plate(cabin, 0, 3.22, 0, 4.83, 1.04, 3.64, glass, Math.PI)
  for (const a of sides) {
    for (let i = -3; i <= 3; i++) {
      cabin.box(i * 0.48, 3.23, a * 1.75, 0.42, 0.7, 0.11, i % 3 ? blue : trim, 0, 0, a * 0.22)
      cabin.box(i * 0.48, 3.44, a * 1.85, 0.39, 0.08, 0.058, 0x92dbe4)
    }
    for (let i = -1; i <= 1; i++) cabin.box(a * 2.33, 3.19, i * 0.67, 0.16, 0.74, 0.56, blue, 0, -a * 0.2)
  }
  plate(cabin, 0, 3.77, 0, 5.48, 0.29, 4.02, ivory)
  plate(livery, 0, 4, 0, 5.25, 0.34, 3.87, 0xffffff)
  plate(cabin, 0, 4.23, 0, 3.55, 0.23, 2.74, steel)
  for (const a of sides) {
    cabin.box(a * 1.78, 4.26, 0.17, 0.56, 0.26, 1.82, ink)
    for (let i = 0; i < 6; i++) cabin.box(a * 1.79, 4.44, -0.46 + i * 0.24, 0.52, 0.08, 0.1, silver)
    cabin.cyl(a * 1.56, 4.94, -1.1, 0.078, 1.84, ivory)
    cabin.cyl(a * 1.56, 5.93, -1.1, 0.119, 0.19, 0xff3910)
    cabin.box(a * 1.27, 4.16, 1.42, 0.34, 0.06, 0.54, ivory)
  }
  cabin.cyl(0, 4.54, -0.18, 0.92, 0.46, ink, true)
  cabin.cyl(0, 4.83, -0.18, 0.54, 0.56, ivory)
  radar.box(0, 0.11, 0, 2.66, 0.67, 0.24, ink)
  radar.box(0, 0.14, 0.14, 2.56, 0.49, 0.07, ivory)
  for (let i = -4; i <= 4; i++) radar.box(i * 0.276, 0.17, -0.14, 0.12, 0.49, 0.1, silver)
  radar.box(1.25, 0.15, 0, 0.16, 0.74, 0.31, 0x64eaff)
  radar.finish()
  cabin.finish()
  livery.finish()
  const panels = lift.children.slice(-livery.rows.size) as T.InstancedMesh[]
  const materials: T.Material[] = []
  root.traverse((m) => {
    if (m instanceof T.InstancedMesh) {
      m.material = m.material.clone()
      materials.push(m.material)
      m.receiveShadow = true
    }
  })
  let owner = NaN,
    prev = -1,
    extension = 0,
    opacity = 1
  return (time: number) => {
    const dt = prev < 0 ? 1 : clamp(time - prev, 0, 0.1)
    prev = time
    if (p.owner !== owner) {
      owner = p.owner
      const c = new T.Color(paint(owner))
      for (const m of panels) {
        for (let i = 0; i < m.count; i++) m.setColorAt(i, c)
        m.instanceColor!.needsUpdate = true
      }
    }
    extension = clamp(extension + (owner ? dt * 0.96 : -dt * 1.27))
    lift.position.y = 2.38 * extension ** 2 * (3 - 2 * extension)
    shaft.scale.y = 0.38 + lift.position.y
    rotor.rotation.y += dt * (p.link ? 1.82 : 0.19)
    // Only fade the local foreground building. Keep the road and capture lights visible.
    const obstructs = b.aces.some(
      (h) => h.alive && h.form > 0.7 && Math.abs(h.x - x) < 4.1 && h.z < z && h.z > z - 5.5 - lift.position.y,
    )
    const next = clamp(opacity + (obstructs ? -1 : 1) * dt * 6, 0.22, 1)
    if (next !== opacity) {
      opacity = next
      for (const m of materials) {
        m.transparent = opacity < 1
        m.depthWrite = opacity === 1
        m.opacity = opacity
      }
    }
  }
}
