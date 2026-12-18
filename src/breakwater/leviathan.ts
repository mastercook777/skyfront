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

function jack(parent: T.Group, x: number, z: number) {
  const a = Math.sign(x),
    pivot = group(parent, x, 1.94, z),
    arm = new Kit(pivot)
  arm.box(a * 0.83, 0, 0, 1.74, 0.34, 0.43, ink)
  arm.box(a * 0.85, 0.16, 0, 1.36, 0.1, 0.49, amber)
  arm.cyl(0, 0, 0, 0.29, 0.64, steel, false, pi / 2)
  arm.cyl(a * 1.61, 0, 0, 0.24, 0.61, silver, false, pi / 2)
  arm.finish()
  const strut = group(parent, 0, 0, z),
    k = new Kit(strut)
  plate(k, 0, 0.17, 0, 0.91, 0.31, 0.88, ink)
  k.cyl(0, 0.47, 0, 0.26, 0.43, amber)
  k.cyl(0, 0.82, 0, 0.139, 0.66, silver)
  k.finish()
  return (f: number) => {
    pivot.rotation.z = a * (1.46 - 1.99 * f)
    strut.position.set(
      x + a * 1.61 * Math.cos(pivot.rotation.z),
      1.94 + 1.61 * a * Math.sin(pivot.rotation.z) - 1.11,
      z,
    )
  }
}

export function armored(parent: T.Scene, s: number, fx: BattleFX) {
  const root = group(parent),
    march = undercarriage(root),
    chassis = group(root)
  const k = new Kit(chassis),
    color = paint(s),
    jacks = [] as ((f: number) => void)[]
  // Layered glacis, armored pontoon fairings, herringbone vents and power packs.
  plate(k, 0, 0.96, 0, 4.65, 1.24, 8.38, dark)
  plate(k, 0, 1.43, 0, 4.92, 0.96, 8.71, navy)
  plate(k, 0, 1.86, 0.01, 4.48, 0.49, 8.27, steel)
  plate(k, 0, 1.57, 3.76, 3.89, 0.57, 1.04, ivory, 0.46)
  plate(k, 0, 1.83, 3.56, 1.78, 0.36, 1.36, color, 0.37)
  k.box(0, 1.97, 3.57, 0.88, 0.058, 0.68, ivory, 0, 0, 0.37)
  for (const a of sides) {
    for (const j of sides) {
      const z = j * 2.23
      plate(k, a * 2.52, 1.52, z, 1.44, 0.7, 4.04, ink)
      plate(k, a * 2.52, 1.86, z, 1.31, 0.32, 3.79, color)
      plate(k, a * 2.53, 2.01, z + j * 1.24, 1.27, 0.21, 1.03, ivory)
      k.box(a * 2.54, 2.13, z + j * 1.24, 0.24, 0.04, 0.75, color)
      for (let i = 0; i < 6; i++) k.box(a * 2.51, 2.05, z - j * (0.02 + i * 0.15), 0.73, 0.085, 0.098, navy)
      k.box(a * 3.18, 1.46, z, 0.1, 0.32, 2.83, silver)
      for (let i = -2; i < 3; i++) k.box(a * 3.21, 1.44, z + i * 0.51, 0.11, 0.36, 0.14, ink, 0, 0, 0.43)
      k.box(a * 2.57, 1.59, j * 4.23, 0.76, 0.18, 0.085, j === 1 ? lamp : 0xff3910)
      jacks.push(jack(root, a * 2.69, j * 1.05))
    }
    plate(k, a * 1.26, 2.095, 2.65, 1.25, 0.23, 1.04, ink)
    for (let i = 0; i < 5; i++) k.box(a * 1.26, 2.23, 2.33 + i * 0.16, 0.83, 0.067, 0.081, silver)
    k.box(a * 0.41, 2.133, 2.85, 0.88, 0.08, 0.27, amber, a * 0.46)
    k.box(a * 1.34, 1.58, 4.13, 0.55, 0.14, 0.14, lamp)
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
  k.finish()

  // Recessed turret ring, fire director, split counterweight and rotating roof scanner.
  const turret = group(chassis, 0, 2.33, 0),
    t = new Kit(turret)
  plate(t, 0, 0.42, -0.2, 4.16, 0.88, 4.63, dark)
  plate(t, 0, 0.89, -0.39, 4.04, 1.05, 4.15, steel)
  plate(t, 0, 1.41, -0.74, 3.83, 0.45, 3.36, ivory)
  // Roof access hatch, twin armored periscopes, trunnion race and service panels.
  t.cyl(0, 1.676, -0.16, 0.49, 0.096, ink)
  t.cyl(0, 1.732, -0.16, 0.396, 0.054, silver, true)
  t.box(0, 1.79, -0.16, 0.43, 0.075, 0.11, steel)
  for (const a of sides) {
    plate(t, a * 0.74, 1.72, -0.46, 0.38, 0.23, 1.19, navy)
    t.box(a * 0.74, 1.814, 0.01, 0.28, 0.084, 0.19, ice)
    for (let i = 0; i < 4; i++) t.box(a * 0.749, 1.845, -0.32 - i * 0.18, 0.295, 0.05, 0.079, silver)
    for (let i = 0; i < 6; i++) t.cyl(a * 1.94, 1.628, -1.53 + i * 0.48, 0.04, 0.09, ivory)
  }
  plate(t, 0, 1.65, -1.35, 1.68, 0.22, 1.23, navy)
  for (const a of sides) {
    plate(t, a * 1.58, 1.19, -0.22, 1.16, 0.99, 3.71, color)
    plate(t, a * 1.56, 1.53, 0.95, 0.95, 0.44, 1.12, ivory, 0.35)
    t.cyl(a * 2.09, 0.88, 0.66, 0.53, 0.23, ink, false, 0, pi / 2)
    t.cyl(a * 2.22, 0.88, 0.66, 0.33, 0.09, amber, false, 0, pi / 2)
    for (let j = 0; j < 4; j++) t.box(a * 1.51, 1.71, -1.28 + 0.21 * j, 0.63, 0.07, 0.1, ink, 0.18 * a)
    t.cyl(a * 1.13, 1.94, -1.73, 0.049, 1.17, silver)
    t.cyl(a * 1.13, 2.54, -1.73, 0.074, 0.17, 0xff3910)
    t.box(a * 0.88, 1.12, -2.46, 1.21, 0.64, 0.36, ink)
    for (let j = 0; j < 5; j++) t.box(a * (0.45 + j * 0.21), 1.12, -2.67, 0.1, 0.43, 0.11, brass)
    t.box(a * 1.48, 1.74, 0.1, 0.82, 0.036, 0.16, ivory, a * 0.26)
  }
  t.cyl(0, 1.8, -1.4, 0.52, 0.13, silver)
  t.cyl(0, 1.97, -1.4, 0.32, 0.3, ink)
  t.finish()
  const radar = group(turret, 0, 2.21, -1.4),
    rd = new Kit(radar)
  rd.box(0, 0, 0, 1.28, 0.32, 0.23, navy)
  rd.box(0, 0.03, 0.125, 1.07, 0.14, 0.07, ice)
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
    const x = a * 0.63
    plate(g, x, 0, 1.18, 1.17, 1.23, 2.28, ink)
    plate(g, x, 0.48, 1.27, 0.97, 0.42, 1.97, color)
    for (let i = 0; i < 3; i++) g.box(x, 0.705, 1.25 + 0.26 * i, 0.58, 0.06, 0.105, ivory)
    g.cyl(x, 0, 3.81, 0.326, 3.9, dark, false, pi / 2)
    for (const j of sides) g.box(x + j * 0.345, 0, 3.85, 0.14, 0.52, 3.19, silver)
    for (let i = 0; i < 5; i++) {
      g.cyl(x, 0, 2.46 + i * 0.59, 0.42, 0.148, i === 0 ? amber : steel, false, pi / 2)
      g.box(x, 0.27, 2.73 + i * 0.59, 0.43, 0.13, 0.38, navy)
    }
    plate(g, x, 0, 5.92, 1.02, 1.02, 1.44, navy)
    plate(g, x, 0.37, 5.85, 0.96, 0.44, 1.21, ivory)
    g.box(x, 0.6, 5.63, 0.77, 0.044, 0.21, amber)
    for (let i = 0; i < 3; i++) g.box(x + a * 0.51, 0.04, 5.56 + 0.29 * i, 0.05, 0.49, 0.128, dark)
    g.cyl(x, 0.02, 6.63, 0.448, 0.22, silver, false, pi / 2)
    g.cyl(x, 0.02, 6.77, 0.369, 0.12, dark, false, pi / 2)
    muzzles.push(group(slide, x, 0.02, 6.85))
  }
  g.finish()
  const coils = new T.InstancedMesh(new T.BoxGeometry(0.24, 0.112, 0.46), new T.MeshBasicMaterial(), 12)
  slide.add(coils)
  for (let i = 0; i < 12; i++) {
    coils.setMatrixAt(
      i,
      new T.Matrix4().makeTranslation(i % 2 ? 0.63 : -0.63, 0.39, 2.54 + Math.floor(i / 2) * 0.54),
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
        turret.position.set(1.18 * f, 2.33 + Math.sin(f * pi) * 2.1 - f, -1.04 * f)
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
      turret.position.set(0, 2.33, 0)
      radar.rotation.y = -time * 1.86
      chassis.position.y = -0.2 * brace - 0.09 * kick + 0.034 * Math.sin(d * 4) * (1 - brace)
      chassis.rotation.x = 0.009 * Math.sin(d * 3.7) * (1 - brace)
      cradle.rotation.x += (pitch - cradle.rotation.x) * (1 - Math.exp(-dt * 6))
      slide.position.z = -1.26 * kick ** 2
      jacks.forEach((fn) => fn(brace))
      if (brace > 0.98 && !locked && v) fx.landingDust(v.x, v.z)
      locked = brace > 0.98
      if (v?.secondary) {
        const p = world(aa)
        aa.rotation.y = Math.atan2(v.secondary.x - p.x, v.secondary.z - p.z) - yaw
      }
      const hot = new T.Color(0xcaffff),
        cold = new T.Color(0x294759)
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
