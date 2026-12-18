import * as T from 'three'
import { footprint } from './signals'
import { screenSize, logicalRect } from './screen'
import { heroHealthPosition } from '../hero-health'
import {
  createVanguardAircraft,
  createVanguardBridge,
  createVanguardGroundMotion,
  createVanguardMech,
} from '../vanguard-production'
import { createBastion } from '../bastion/rig'
import { poseAircraft } from '../vehicle'
import { aimRifle } from '../mech'
import { model } from '../army'
import { updateUnitVisual, aimUnit, disposeUnit } from '../unit-art'
import { Ace, Body, Battle, Troop, Siege, type Effect } from './battle'
import { harbor, paint, Kit, group, steel, ink, ivory } from './port'
import { landing } from './landing'
import { dist, clamp, pt, land, type P } from './map'

const TAU = Math.PI * 2
export const tint = (s: number) => (s === 1 ? '#52cdff' : s === -1 ? '#ff8750' : '#dbdfd6')
const at = (b: Body) => new T.Vector3(b.x, b.y, b.z)
export function flightHeight(h: Ace) {
  const x = Math.abs(h.x)
  return (
    5 +
    5 *
      Math.max(
        clamp((12 - Math.hypot(x - 81, h.z)) * 0.18),
        1.78 * clamp((13 - Math.hypot(x - 27, h.z + 50)) * 0.144),
        1.28 * clamp((10 - Math.hypot(x - 12, h.z - 27)) * 0.17),
        0.48 * clamp((8 - Math.hypot(x - 12, h.z - 45)) * 0.22),
      )
  )
}
function fighter(scene: T.Scene, h: Ace) {
  const root = group(scene)
  const shadow = new T.Mesh(
    new T.PlaneGeometry(h.heavy ? 9.4 : 8.8, 9.4),
    new T.MeshBasicMaterial({
      map: footprint(h.heavy),
      transparent: true,
      depthWrite: false,
      color: 0x071627,
    }),
  )
  shadow.rotation.order = 'YXZ'
  shadow.rotation.x = -Math.PI / 2
  scene.add(shadow)
  const heavy = h.heavy ? createBastion(false) : null
  const plane = heavy ? null : createVanguardAircraft(false, false),
    mech = heavy ? null : createVanguardMech()
  const bridge = mech && plane ? createVanguardBridge(plane, mech, root) : null
  const gait = heavy ? null : createVanguardGroundMotion()
  if (mech && plane) root.add(mech.root, plane)
  if (heavy) root.add(heavy.root)
  let walk = 0,
    last = 0,
    spin = 0,
    angle = h.angle,
    bank = 0
  return (t: number, dt: number, fly: number, show: boolean) => {
    root.visible = h.alive && show
    shadow.visible = root.visible && h.form < 0.92
    if (shadow.visible) {
      const f = 1 - h.form
      const x = h.x - h.s * fly * 17 + f * 2.75,
        z = h.z + fly * (h.job === 'commander' ? -2 : 2) + f * 1.66
      shadow.position.set(x, land({ x, z }, true) ? 0.047 : -1.48, z)
      shadow.rotation.y = angle
      shadow.material.opacity = 0.47 * f
      shadow.scale.setScalar(0.57 + 0.43 * f)
    }
    if (!root.visible) {
      last = h.distance
      return
    }
    const f = h.form,
      e = f * f * (3 - 2 * f),
      speed = fly ? 18 : Math.hypot(h.vx, h.vz),
      stride = clamp(speed / (heavy ? 8 : 12))
    const d = h.distance - last
    last = h.distance
    const y = (flightHeight(h) + Math.sin(t * 4) * 0.12 + fly * 8) * (1 - e)
    root.position.set(h.x - h.s * fly * 17, y, h.z + fly * (h.job === 'commander' ? -2 : 2))
    const da = h.angle - angle
    angle = h.angle
    bank += (clamp((-da / Math.max(0.01, dt)) * 0.05, -0.34, 0.34) - bank) * clamp(dt * 9)
    root.rotation.set(0, angle, (bank + fly * 0.26) * (1 - f), 'YXZ')
    const target = h.aim?.alive ? at(h.aim) : null
    if (heavy) {
      walk = heavy.advance(walk, d, stride)
      spin += dt * (h.spin || h.salvo ? 30 : 1)
      heavy.root.position.y = -3.32 * (1 - e)
      heavy.update(f, walk, stride, target ? 0 : null, {
        speed,
        now: t * 1000,
        fire: h.spin || h.salvo ? 1 : 0,
        spin,
        recoil: h.cd * 5,
        target,
        engine: h.hero.has('engine'),
        bash: h.slash,
        brace: h.salvo ? 1 : 0,
        salvo: h.salvo ? 2.4 - h.salvo : 0,
      })
    } else if (plane && mech && bridge && gait) {
      poseAircraft(plane, f, speed, t * 1000, h.hero.has('engine'))
      walk = gait.advance(walk, d, stride)
      gait.pose(mech, walk, speed, e, target ? 0 : null, h.slash, 12, h.cd, h.hero.has('twin'), dt)
      gait.plant(mech, walk, dt)
      if (target && mech.gun.visible) aimRifle(mech, target)
      bridge.update(f, true)
    }
  }
}
function cannon(parent: T.Group) {
  const a = new Kit(parent)
  a.cyl(0, 0.24, 0, 1.19, 0.42, steel, true)
  a.cyl(0, 0.62, 0, 0.92, 0.4, ink, true)
  a.box(0, 0.92, 0, 1.32, 0.62, 1.17, ivory)
  for (const j of [-1, 1]) a.box(0.29 * j, 1, 1, 0.15, 0.19, 1.94, ink)
  a.finish()
}
export class View {
  scene = new T.Scene()
  cam = new T.PerspectiveCamera(22, 1, 0.2, 520)
  units = new Map<Troop, T.Group>()
  pool = new Map<string, T.Group[]>()
  drawPort
  drawShip
  rigs
  guns
  clock = 0
  zoom = 25
  cx = -71
  cz = 0
  w = 0
  h = 0
  effects: (Effect & { start: number })[] = []
  shadows = new T.InstancedMesh(
    new T.CircleGeometry(1, 20),
    new T.MeshBasicMaterial({
      map: footprint(),
      color: 0x091826,
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
    }),
    130,
  )
  constructor(
    public gl: T.WebGLRenderer,
    public ctx: CanvasRenderingContext2D,
    public b: Battle,
  ) {
    const s = this.scene
    s.background = new T.Color(0x7fafbf)
    s.fog = new T.Fog(0x97c1ce, 165, 330)
    const key = new T.DirectionalLight(0xffe0b0, 3.4)
    key.position.set(-122, 119, -75)
    // One static shadow atlas for piers, buildings, cranes and railings.
    key.castShadow = true
    gl.shadowMap.enabled = true
    gl.shadowMap.type = T.PCFSoftShadowMap
    key.shadow.autoUpdate = false
    key.shadow.needsUpdate = true
    key.shadow.mapSize.set(2048, 2048)
    key.shadow.normalBias = 0.065
    key.shadow.bias = -0.00016
    Object.assign(key.shadow.camera, { left: -108, right: 108, top: 88, bottom: -88, near: 60, far: 328 })
    key.shadow.camera.updateProjectionMatrix()
    const rim = new T.DirectionalLight(0xb8ddff, 1.09)
    rim.position.set(16, 14, 30)
    s.add(key, rim, new T.HemisphereLight(0xd2e7ff, 0x647891, 1.38), this.shadows)
    this.shadows.frustumCulled = false
    this.drawPort = harbor(s, b)
    this.drawShip = landing(s, b)
    this.rigs = b.aces.map((h) => fighter(s, h))
    this.guns = b.posts.map((p) => {
      const g = group(s, p.gun.x, 0, p.gun.z)
      cannon(g)
      return g
    })
  }
  resize() {
    const w = (this.w = screenSize.width),
      h = (this.h = screenSize.height),
      d = Math.min(devicePixelRatio, 1.4)
    const { gl, ctx, cam } = this
    gl.setPixelRatio(d)
    gl.setSize(w, h, false)
    ctx.canvas.width = w * d
    ctx.canvas.height = h * d
    ctx.setTransform(d, 0, 0, d, 0, 0)
    cam.aspect = w / h
    cam.updateProjectionMatrix()
  }
  project(p: P, y = 0) {
    const v = new T.Vector3(p.x, y, p.z).project(this.cam)
    return pt((1 + v.x) * this.w * 0.5, (1 - v.y) * this.h * 0.5)
  }
  render(dt: number, intro = 0, map = false, focus?: P, override?: number) {
    if (screenSize.width !== this.w || screenSize.height !== this.h) this.resize()
    const { cam, b, scene, gl } = this,
      h = b.player
    const t = (this.clock += dt)
    const s = intro * intro * (3 - 2 * intro)
    const target = focus ?? (h.alive ? h : b.ally.alive ? b.ally : b.fleets[0].hq)
    const half = override ?? (map ? Math.max(59, 96 / cam.aspect) : 22.5 - 6.7 * h.form)
    const a = map || override || !this.b.ticks ? 1 : 1 - Math.exp(-dt * 6)
    this.zoom += (half - this.zoom) * a
    this.cx += (target.x + (target === h ? h.vx * 0.36 : 0) - this.cx) * a
    this.cz += (target.z + (target === h ? h.vz * 0.36 : 0) - this.cz) * a
    const x = (map ? 0 : this.cx) - s * 15,
      z = (map ? 0 : this.cz) * (1 - s),
      y = 2 + 9 * s
    const pitch = map ? 1.567 : 0.87266 - 0.57 * s,
      d = (this.zoom * (1 - s) + s * 8) / Math.tan((11 * Math.PI) / 180)
    cam.position.set(
      x - d * Math.cos(pitch) * Math.sin(s * 1.07),
      y + d * Math.sin(pitch),
      z + d * Math.cos(pitch) * Math.cos(s * 1.07),
    )
    cam.lookAt(x, y, z)
    cam.updateMatrixWorld()
    this.drawPort(t)
    this.drawShip()
    this.rigs.forEach((update, i) =>
      update(
        t,
        dt,
        s,
        Math.abs(b.aces[i].x - x) < this.zoom * cam.aspect * 1.5 + 14 &&
          Math.abs(b.aces[i].z - z) < this.zoom * 2 + 8,
      ),
    )
    this.guns.forEach((g, i) => {
      const p = b.posts[i]
      g.visible = !!p.gun.hp
      if (p.gun.aim) g.rotation.y = Math.atan2(p.gun.aim.x - g.position.x, p.gun.aim.z - g.position.z)
    })
    for (const [u, r] of this.units)
      if (!u.hp) {
        this.units.delete(u)
        r.visible = false
        const key = u.s + u.card.id
        if (!this.pool.has(key)) this.pool.set(key, [])
        this.pool.get(key)!.push(r)
      }
    for (const u of b.troops) {
      let r = this.units.get(u)
      if (!r) {
        r = this.pool.get(u.s + u.card.id)?.pop() ?? model(u.card, u.s === -1)
        scene.add(r)
        this.units.set(u, r)
      }
      const carrier = u.carried ? b.aces.find((q) => q.bay.includes(u)) : null
      r.visible =
        !!carrier ||
        (Math.abs(u.x - x) < this.zoom * cam.aspect * 1.35 + 5 && Math.abs(u.z - z) < this.zoom * 1.9)
      if (!r.visible) continue
      if (carrier) {
        const offset = carrier.bay.indexOf(u) - (carrier.bay.length - 1) / 2
        r.position.set(
          carrier.x + Math.cos(carrier.angle) * offset,
          3.65,
          carrier.z - Math.sin(carrier.angle) * offset,
        )
        r.scale.setScalar(0.44)
        r.rotation.y = carrier.angle
      } else {
        r.scale.setScalar(1)
        r.position.set(u.x, u.air ? 4.6 : u.fall * 6, u.z)
        r.rotation.y = u.angle
        updateUnitVisual(r, dt, !u.fall)
        if (u.aim) aimUnit(r, at(u.aim))
      }
    }
    let n = 0
    for (const o of [...b.aces, ...b.troops, ...b.fleets.map((q) => q.hq), ...(b.lev ? [b.lev] : [])]) {
      if (!o.hp || o.carried) continue
      if (!o.alive || (o instanceof Ace && o.form < 0.45)) continue
      const size =
        o instanceof Ace
          ? 2.25
          : o instanceof Siege
            ? 3.8
            : o.kind === 'hq'
              ? 7
              : o instanceof Troop && o.card.hp < 50
                ? 0.6
                : 1.36
      this.shadows.setMatrixAt(
        n++,
        new T.Matrix4()
          .makeRotationX(-Math.PI / 2)
          .scale(new T.Vector3(size * 1.15, size * 0.78, 1))
          .setPosition(o.x + 0.36, land(o, true) ? 0.042 : -1.46, o.z - 0.36),
      )
    }
    this.shadows.count = n
    this.shadows.instanceMatrix.needsUpdate = true
    gl.render(scene, cam)
    this.ctx.clearRect(0, 0, this.w, this.h)
    if (!intro) this.overlay()
  }
  private masks: DOMRect[] = []
  syncMasks() {
    this.masks = [
      'matchHud',
      'bwIntel',
      'mission',
      'heroHud',
      'minimap',
      'radio',
      'armyHud',
      'battleAlert',
      'postHud',
    ]
      .map((id) => document.getElementById(id))
      .map((n) => (n ? logicalRect(n) : undefined))
      .filter((r): r is DOMRect => !!r?.width && r.width < this.w * 0.92)
  }
  overlay() {
    const { b, ctx: c, w, h } = this,
      scale = h / (this.zoom * 2)
    const font = clamp(h * 0.017, 10, 15)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = '900 ' + font + 'px Arial'
    const positions: P[] = []
    // Keep terrain labels clear of production meters and the live HUD.
    if (document.getElementById('worldLabels'))
      for (const ace of b.aces) {
        if (!ace.alive) continue
        const p = heroHealthPosition(
          this.cam,
          { x: ace.x, z: ace.z, y: flightHeight(ace) * (1 - ace.form) },
          ace.form,
          w,
          h,
        )
        if (p.visible) positions.push(pt(p.x, p.y - 9), pt(p.x, p.y - 24))
      }
    const badge = (p: P, y: number, str: string, col: string, ratio = -1) => {
      const a = this.project(p, y)
      if (a.x < 0 || a.x > w || a.z < 0 || a.z > h) return
      const m = c.measureText(str).width + 11
      while (positions.some((q) => Math.abs(q.x - a.x) < m && Math.abs(q.z - a.z) < font * 1.9))
        a.z -= font * 1.95
      if (
        a.z < font ||
        this.masks.some(
          (r) => a.x + m / 2 > r.left && a.x - m / 2 < r.right && a.z + font > r.top && a.z - font < r.bottom,
        )
      )
        return
      positions.push(a)
      c.fillStyle = '#081321de'
      c.fillRect(a.x - m / 2, a.z - font * 0.74, m, font * 1.5)
      c.fillStyle = col
      c.fillText(str, a.x, a.z + 0.4)
      if (ratio >= 0) c.fillRect(a.x - m / 2, a.z + font * 0.74, m * ratio, 3)
    }
    for (const p of b.posts) {
      badge(
        pt(p.x, p.z - 5.8),
        0.54,
        p.key +
          '  ' +
          (p.owner
            ? p.under
              ? '!'
              : p.link
                ? 'LINK'
                : p.safe < 12
                  ? Math.ceil(12 - p.safe) + 's'
                  : 'CUT'
            : '◇'),
        tint(p.owner),
        Math.abs(p.meter),
      )
      badge(
        pt(p.pad.x, p.pad.z + Math.sign(p.z) * 3.7),
        0.24,
        p.jam ? 'BLOCKED' : p.link ? '+  REPAIR' : '+  OFF',
        p.link && !p.jam ? '#71ffd0' : '#c4c5be',
      )
      if (p.gun.hp) badge(p.gun, 2, p.live ? 'CIWS' : 'OFF', tint(p.owner), p.gun.hp / 55)
    }
    badge(pt(0, -8.5), 0.7, 'B   ' + (b.phase === 'escort' ? 'LOCKED' : b.phase.toUpperCase()), '#ffcc59')
    for (const u of b.troops)
      if (u.hp < u.max && !u.carried) {
        const p = this.project(u, u.y + 1.45)
        c.fillStyle = '#081626'
        c.fillRect(p.x - 12, p.z, 24, 4)
        c.fillStyle = tint(u.s)
        c.fillRect(p.x - 12, p.z, (u.hp / u.max) * 24, 2.5)
      }
    for (const o of b.aces)
      if (o.alive) {
        const mark =
          o === b.player ? '▼ YOU' : o === b.ally ? '◆ WING' : o.job === 'pilot' ? 'P • 04' : 'C • 03'
        if (!document.getElementById('worldLabels'))
          badge(
            o,
            o.air ? 11 : 7.55,
            (o.repair ? '+ ' : o.immune ? '◇ ' : '') + mark + '  ' + Math.ceil(o.hp),
            o === b.player ? '#fff8da' : tint(o.s),
            o.hp / o.max,
          )
        if ((o.focus && o.heavy) || o.salvo) {
          c.beginPath()
          const p = this.project(o)
          c.moveTo(p.x, p.z)
          for (let i = -20; i <= 20; i++) {
            const a = o.angle + (i * Math.PI) / 72,
              q = this.project(pt(o.x + Math.sin(a) * 26, o.z + Math.cos(a) * 26))
            c.lineTo(q.x, q.z)
          }
          c.closePath()
          c.fillStyle = o.s === 1 ? '#4ecfff21' : '#ff95562e'
          c.fill()
          c.strokeStyle = tint(o.s)
          c.lineWidth = 1.3
          c.stroke()
        }
        for (const q of o.locks)
          if (o === b.player) {
            const p = this.project(q, q.y)
            c.strokeStyle = '#ffe255'
            c.lineWidth = 2
            c.strokeRect(p.x - 16, p.z - 16, 32, 32)
          }
      }
    if (b.lev) {
      const v = b.lev
      badge(v, 5, v.charge ? '⚠  FIRE  ' + v.charge.toFixed(1) : 'LEVIATHAN', tint(v.s), v.hp / v.max)
      if (v.charge && v.aim) this.beam(this.project(v, 2.3), this.project(v.aim, v.aim.y), 2, '#ff592cbc')
      if (v.hp < v.max * 0.6) this.burst(this.project(v, 3), scale * 2, this.clock % 1, true)
    }
    this.effects = this.effects.filter((e) => this.clock - e.start < (e.kind === 'wreck' ? 2 : e.duration))
    for (const e of this.effects) {
      const f = clamp((this.clock - e.start) / e.duration)
      const a = this.project(e.a, e.y),
        p = this.project(e.b, e.h)
      if (e.kind === 'wreck' || e.kind === 'blast') {
        const age = this.clock - e.start
        for (let i = 0; i < (e.kind === 'wreck' ? 4 : 1); i++)
          if (age > i * 0.19)
            this.burst(
              pt(a.x + Math.sin(i * 4) * scale, a.z + i * scale * 0.43),
              scale * (e.kind === 'wreck' ? 3.5 : 1.4),
              clamp((age - i * 0.19) / (e.kind === 'wreck' ? 1.3 : 0.32)),
            )
      } else if (e.kind === 'rocket') {
        const path = (u: number) =>
          pt(
            a.x + (p.x - a.x) * u + Math.sin(u * 3.14) * scale * 2,
            a.z + (p.z - a.z) * u - Math.sin(u * 3.14) * scale * 5,
          )
        const head = path(f)
        this.beam(path(Math.max(0, f - 0.18)), head, 3, '#f5ead7c9')
        this.beam(path(Math.max(0, f - 0.045)), head, 3.7, '#ffb732')
      } else if (e.kind === 'rail') {
        for (const side of [-1, 1]) {
          const yaw = Math.atan2(e.b.x - e.a.x, e.b.z - e.a.z)
          const reach = 5.83 - 1.2 * Math.max(0, 0.65 - f * e.duration)
          const start = this.project(
            pt(
              e.a.x + Math.sin(yaw) * reach + side * 0.52 * Math.cos(yaw),
              e.a.z + Math.cos(yaw) * reach - side * 0.52 * Math.sin(yaw),
            ),
            2.31,
          )
          this.beam(start, p, scale * 0.98 * (1 - f), '#33caff8b')
          this.beam(start, p, scale * 0.31 * (1 - f), '#efffff')
        }
        this.burst(p, scale * 4, f)
      } else if (e.kind === 'heal') {
        this.beam(a, p, 2, '#55ffbfaa')
      } else if (e.kind === 'slash') {
        this.beam(a, p, 6, '#b9ffff')
        this.burst(p, scale * 1.6, f)
      } else if (e.kind === 'shell' || e.kind === 'gun') {
        this.beam(a, p, e.kind === 'shell' ? 2.8 : 1.3, e.side === 1 ? '#fff3bd' : '#ff9555')
        this.burst(p, scale * 0.65, f)
      }
    }
  }
  beam(a: P, b: P, w: number, color: string) {
    const c = this.ctx
    c.beginPath()
    c.moveTo(a.x, a.z)
    c.lineTo(b.x, b.z)
    c.lineWidth = Math.max(0.1, w)
    c.strokeStyle = color
    c.stroke()
  }
  burst(p: P, r: number, f: number, smoke = false) {
    const c = this.ctx
    c.globalAlpha = 1 - f
    for (let i = 0; i < 7; i++) {
      const x = p.x + r * f * Math.sin(i * 9),
        z = p.z + r * f * (Math.cos(i * 9) - 0.6),
        d = r * (0.22 + i * 0.054)
      const grad = c.createRadialGradient(x, z, 0, x, z, d)
      grad.addColorStop(0, smoke || f > 0.52 ? '#34404ab0' : '#fffbbb')
      grad.addColorStop(0.52, smoke || f > 0.52 ? '#4f4e51a1' : '#ff9e28')
      grad.addColorStop(1, '#552b1f00')
      c.fillStyle = grad
      c.fillRect(x - d, z - d, d * 2, d * 2)
    }
    c.globalAlpha = 1
  }
  dispose() {
    this.scene.traverse((o) => {
      if (o instanceof T.DirectionalLight) o.shadow.dispose()
      if (o instanceof T.Mesh || o instanceof T.Line || o instanceof T.Points) {
        o.geometry.dispose()
        if (o instanceof T.InstancedMesh) o.dispose()
        for (const m of [o.material].flat()) {
          if ('map' in m) m.map?.dispose()
          m.dispose()
        }
      }
    })
    this.scene.clear()
    this.gl.renderLists.dispose()
  }
}
