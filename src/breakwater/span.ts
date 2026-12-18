import * as T from 'three'
import { Kit, group } from './port'
import { sides, clamp } from './map'
import type { Battle } from './battle'

// International Orange, deep web shadows and sunlit edges. Side spans end
// before the repair platforms. No cross member over the combat lane.
const oxide = 0xb63017,
  orange = 0xed491c,
  edge = 0xff8037,
  rib = 0x80261d
export function suspension(scene: T.Scene, b: Battle) {
  const parts: { x: number; z: number; materials: T.Material[] }[] = []
  const lower = new Kit(scene)
  for (const side of sides) {
    const z = 36 + side * 9.25
    for (let i = -13; i < 13; i++) {
      const x = i * 2
      // Keep L1/L2 open all the way to the landing ramp.
      if (side < 0 && Math.abs(Math.abs(x + 1) - 18) < 4) continue
      lower.box(x + 1, -0.51, z, 2.01, 1.36, 0.4, rib)
      lower.box(x + 1, 0.13, z, 2.01, 0.29, 0.63, orange)
      lower.box(x + 1, -1.18, z, 2.01, 0.24, 0.56, oxide)
      lower.beam([x, -1.12, z + 0.25], [x + 1, 0.12, z + 0.25], 0.14, edge)
      lower.beam([x + 1, 0.12, z + 0.25], [x + 2, -1.12, z + 0.25], 0.14, orange)
      lower.box(x + 0.05, 0.41, z, 0.13, 0.55, 0.16, oxide)
      lower.box(x + 1, 0.68, z, 2, 0.09, 0.11, orange)
      if (i % 2 === 0) lower.box(x, 0.74, z, 0.31, 0.11, 0.21, 0xfff4aa)
    }
    for (const s of sides) {
      const x = s * 12
      lower.box(x, -0.38, z, 4.12, 2.6, 2.4, 0x415267)
      lower.box(x, 0.93, z, 4.34, 0.34, 2.53, 0xc6c0b2)
      const root = group(scene)
      const k = new Kit(root)
      const tower = 11.2
      for (const j of sides) {
        const u = x + j * 1.12
        k.box(u, 6.12, z, 0.82, 10.26, 1.27, oxide)
        k.box(u, 5.91, z + 0.64, 0.56, 9.78, 0.08, rib)
        for (const a of sides) k.box(u + a * 0.34, 6.12, z + 0.68, 0.13, 10.33, 0.16, orange)
        for (let i = 0; i < 3; i++) {
          k.box(u, 1.36 + i * 0.43, z, 1.29 - 0.16 * i, 0.47, 1.6 - 0.12 * i, orange)
          k.box(u, 11 + i * 0.32, z, 0.98 - i * 0.16, 0.35, 1.49 - i * 0.18, orange)
        }
        k.box(u, 11.91, z, 0.43, 0.19, 0.54, 0xff3910)
      }
      for (const y of [2.9, 6.15, 8.82, 10.94]) {
        k.box(x, y, z, 1.61, 0.6, 0.94, oxide)
        for (const j of sides) {
          k.box(x, y + j * 0.3, z + 0.45, 1.57, 0.09, 0.16, edge)
          k.beam([x + j * 0.72, y - 0.76, z], [x + j * 0.16, y - 0.15, z], 0.21, orange)
        }
      }
      // Sagging main cable and shorter outboard anchor cable.
      for (const j of sides) {
        const length = j < 0 ? 12 : 14
        const point = (i: number) => {
          const t = i / length,
            y = j < 0 ? 2.05 + (tower - 2.05) * (1 - t) ** 2 : tower - 10.6 * t - 5.3 * t * (1 - t)
          return [x + s * j * i, y, z]
        }
        for (let i = 0; i < length; i++) {
          const p = point(i)
          k.beam(p, point(i + 1), 0.236, orange)
          if (i && i % 2 === 0 && !(side < 0 && Math.abs(Math.abs(p[0]) - 18) < 4)) {
            k.beam(p, [p[0], 0.6, z], 0.081, oxide)
            k.box(p[0], p[1], z, 0.29, 0.32, 0.33, edge)
          }
        }
      }
      k.finish()
      const materials: T.Material[] = []
      root.traverse((o) => {
        if (o instanceof T.InstancedMesh) {
          const mat = (o.material = o.material.clone())
          mat.transparent = true
          materials.push(mat)
          o.castShadow = o.receiveShadow = true
        }
      })
      parts.push({ x, z, materials })
    }
  }
  lower.finish()
  // Project each combatant along the camera ray to the tower plane.
  // Fade only the obstructing span, including its cables, never the road.
  return (camera: T.Camera, dt: number) => {
    const actors = [...b.aces, ...b.troops, ...(b.lev ? [b.lev] : [])]
    const fades = parts.map(({ x, z }) => {
      let visibility = 1
      const c = camera.position
      for (const unit of actors) {
        if (!unit.alive || unit.z > z + 1 || unit.z < z - 24 || c.z <= z) continue
        const t = (z - unit.z) / Math.max(0.01, c.z - unit.z)
        const y = c.y * t + unit.y * (1 - t)
        if (y > 15 || y < -2) continue
        const dx = Math.abs(unit.x + (c.x - unit.x) * t - x)
        const gap = dx - (unit === b.lev ? 6 : unit.kind === 'hero' ? 4 : 2.9)
        const nearCable = dx < 13 && y < 12 - Math.min(dx, 10) * 0.85 + 3
        visibility = Math.min(visibility, Math.max(0.17, Math.min(clamp(gap / 2), nearCable ? 0.64 : 1)))
      }
      return visibility
    })
    // The two halves share the center cable. Keep their transparency continuous.
    for (const [i, { materials }] of parts.entries()) {
      const visibility = Math.min(fades[i], fades[i ^ 1])
      for (const mat of materials) {
        mat.opacity =
          visibility < mat.opacity || !dt
            ? visibility
            : mat.opacity + (visibility - mat.opacity) * (1 - Math.exp(-7 * dt))
        mat.depthWrite = mat.opacity > 0.94
      }
    }
  }
}
