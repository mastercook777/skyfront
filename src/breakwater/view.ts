import * as T from 'three'
import { squadRings } from '../squad-rings'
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
import { poseAircraft, aircraftMissileOffset } from '../vehicle'
import { BattleFX } from '../fx'
import { battleAudio } from '../audio'
import { HeroCrash } from '../hero-crash'
import { airGunMuzzles, isArmor } from '../air'
import { footContacts } from '../gait'
import { BastionMotion } from '../bastion/motion'
import { salvoRecoil, sweepAngle, salvoPoint } from '../bastion/full-salvo'
import { mountFireControl, renderFireControl } from '../bastion/fire-control'
import '../bastion/salvo-hud.css'
import { LockDisplay } from '../lock-display'
import { LOCK_RANGE } from '../special-weapon'
import { weapons, selectWeapon, type WeaponId } from '../weapons'
import { createUnitHealth, updateUnitHealth } from '../unit-health'
import { harborTerrain } from './map'
import { aimRifle, rifleMuzzle } from '../mech'
import { model } from '../army'
import { updateUnitVisual, aimUnit, unitMuzzle, heavyAAMuzzle } from '../unit-art'
import { trainingCameraHalf } from '../simulator-arena'
import { CRUISE, altitude, Ace, Body, Battle, Troop, Siege, type Effect } from './battle'
import { harbor, paint, Kit, group, steel, ink, ivory } from './port'
import { suspension } from './span'
import { contact } from './hull'
import { landing } from './landing'
import { dist, clamp, pt, deckAt, type P } from './map'

const TAU = Math.PI * 2
export const tint = (s: number) => (s === 1 ? '#52cdff' : s === -1 ? '#ff8750' : '#dbdfd6')
const height = (b: Body) => b.y
const at = (b: Body) => new T.Vector3(b.x, height(b), b.z)
function fighter(scene: T.Scene, h: Ace, fx: BattleFX, b: Battle) {
  const crash = new HeroCrash(
    scene,
    fx,
    harborTerrain(() => b.platform),
  )
  const motion = new BastionMotion()
  let previous = h.form,
    wasAlive = h.alive,
    groundSpeed = 0,
    rotor = 0,
    previousCD = 0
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
  const update = (t: number, dt: number, fly: number, show: boolean) => {
    if (wasAlive && !h.alive && root.visible)
      crash.start(
        [root],
        root.position,
        angle,
        previous,
        h.heavy,
        Math.hypot(h.vx, h.vz),
        heavy ?? mech ?? undefined,
      )
    if (!wasAlive && h.alive) {
      crash.clear()
      motion.reset()
      spin = rotor = walk = groundSpeed = 0
      angle = h.angle
      last = h.distance
    }
    crash.update(dt)
    const old = previous
    if (h.alive && wasAlive && show && old !== h.form) {
      battleAudio.playTransformation(
        old,
        h.form,
        h,
        0.9,
        !h.down && h.hero.has('takeoff') ? 0.65 / 0.4 : 1,
        1,
      )
      if (old < 1 && h.form === 1) {
        fx.landingDust(h.x, h.z)
        battleAudio.play('land', h, 0.7)
      }
    }
    previous = h.form
    wasAlive = h.alive
    root.visible = h.alive && show
    shadow.visible = root.visible && h.form < 0.92
    if (shadow.visible) {
      const f = 1 - h.form
      const x = h.x - h.s * fly * 17,
        z = h.z + fly * (h.job === 'commander' ? -2 : 2)
      shadow.position.set(x, deckAt(x, z, b.platform) ? 0.047 : -1.48, z)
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
      speed = fly ? 18 : Math.hypot(h.vx, h.vz)
    const d = f > 0.98 && old > 0.98 ? Math.max(0, h.distance - last) : 0,
      prevWalk = walk
    groundSpeed += ((dt ? Math.min(d / dt, 16) : 0) - groundSpeed) * (1 - Math.exp(-14 * dt))
    const stride = clamp(groundSpeed / (heavy ? 8 : 12))
    last = h.distance
    const y = h.floorY * (1 - fly) + (22.5 * fly + Math.sin(t * 4) * 0.12) * (1 - e)
    root.position.set(h.x - h.s * fly * 17, y, h.z + fly * (h.job === 'commander' ? -2 : 2))
    const da = Math.atan2(Math.sin(h.angle - angle), Math.cos(h.angle - angle))
    angle = h.angle
    bank += (clamp((-da / Math.max(0.01, dt)) * 0.05, -0.34, 0.34) - bank) * clamp(dt * 9)
    root.rotation.set(0, angle, (bank + fly * 0.26) * (1 - f), 'YXZ')
    const aimPoint = h.salvo ? salvoPoint(h, angle, sweepAngle(h.barrage.elapsed)) : h.aim
    const target =
      aimPoint && (h.salvo || h.aim?.alive)
        ? new T.Vector3(aimPoint.x, h.salvo ? 0.32 : height(h.aim!), aimPoint.z)
        : null
    const aim = h.blade.active
      ? h.blade.angle - angle
      : target
        ? Math.atan2(target.x - h.x, target.z - h.z) - angle
        : null
    if (heavy) {
      walk = heavy.advance(walk, d, stride)
      const charge = h.barrage.charge
      rotor +=
        ((h.salvo ? 1 : charge || h.gatling.spin || (h.air && h.cd ? 1 : 0)) - rotor) *
        (1 - Math.exp(-18 * dt))
      spin = (spin + dt * (h.salvo ? 68 : 42) * rotor) % TAU
      const pose = motion.advance(
        dt,
        h.gatling.raise,
        h.cd > previousCD && !h.air ? 1 : 0,
        charge,
        h.salvo ? h.barrage.elapsed : null,
      )
      previousCD = h.cd
      heavy.root.position.y = -3.32 * (1 - e)
      heavy.update(
        f,
        walk,
        stride,
        aim === null ? 0 : clamp(Math.atan2(Math.sin(aim), Math.cos(aim)), -1.15, 1.15),
        {
          ...pose,
          speed,
          spin,
          recoil: h.salvo ? salvoRecoil(h.barrage.elapsed) : h.gatling.recoil,
          target: h.blade.active ? null : target,
          engine: h.hero.has('engine'),
          bash: h.slash,
          aimMove:
            charge && speed > 0.08
              ? {
                  x: (h.vx * Math.cos(angle) - h.vz * Math.sin(angle)) / speed,
                  z: (h.vx * Math.sin(angle) + h.vz * Math.cos(angle)) / speed,
                }
              : undefined,
        },
      )
    } else if (plane && mech && bridge && gait) {
      poseAircraft(plane, f, speed, t * 1000, h.hero.has('engine'))
      walk = gait.advance(walk, d, stride)
      gait.pose(
        mech,
        walk,
        groundSpeed,
        e,
        aim,
        h.slash,
        12,
        h.cd,
        h.hero.has('twin'),
        dt,
        h.equipment,
        h.cd > previousCD ? h.equipment.rangedWeapon : null,
      )
      previousCD = h.cd
      gait.plant(mech, walk, dt)
      if (target && mech.gun.visible) aimRifle(mech, target)
      bridge.update(f, true)
    }
    const feet = heavy?.feet ?? mech!.feet
    for (const i of footContacts(prevWalk, walk, d, stride))
      fx.footfall(feet[i].getWorldPosition(new T.Vector3()), angle, stride, !!heavy)
    // heroSmoke expects normalized breakup progress. Keep low-HP smoke
    // bounded in both size and emission rate, even in minute seven.
    if (h.hp < h.max * 0.32 && Math.floor(t * 6) !== Math.floor((t - dt) * 6))
      fx.heroSmoke(at(h), 1 - h.hp / h.max)
  }
  return Object.assign(update, { crash, root, heavy, mech })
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
  fx = new BattleFX(
    this.scene,
    harborTerrain(() => this.b.platform),
  )
  bars = new WeakMap<T.Group, T.Mesh>()
  marker = new WeakMap<Body, { root: T.Object3D }>()
  rings = [squadRings(this.scene, false), squadRings(this.scene, true)]
  lockHost = document.getElementById('lockOverlay') ?? document.createElement('div')
  locks = new LockDisplay<{ root: T.Object3D }>(this.lockHost, this.scene, LOCK_RANGE)
  sector = new T.Group()
  control?: ReturnType<typeof mountFireControl>
  cam = new T.PerspectiveCamera(22, 1, 0.2, 520)
  units = new Map<Troop, T.Group>()
  pool = new Map<string, T.Group[]>()
  drawPort
  drawShip
  drawSpan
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
    140,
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
    this.drawSpan = suspension(s, b)
    this.drawShip = landing(s, b, this.fx)
    const game = document.getElementById('game') ?? ctx.canvas.parentElement ?? document.body
    this.lockHost.id = 'lockOverlay'
    if (!this.lockHost.parentElement) game.append(this.lockHost)
    if (b.player.heavy) this.control = mountFireControl(s, this.sector, game)
    this.rigs = b.aces.map((h) => fighter(s, h, this.fx, b))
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
    const follow = target instanceof Ace ? target : h
    const framing =
      trainingCameraHalf(follow.form, false) * (follow.salvo || follow.barrage.preparing ? 1.16 : 1)
    const half = override ?? (map ? Math.max(59, 96 / cam.aspect) : Math.min(framing, 88 / cam.aspect))
    const snap = map || override || !b.ticks
    const a = snap ? 1 : 1 - Math.exp(-dt * 4)
    this.zoom += (half - this.zoom) * (snap ? 1 : 1 - Math.exp(-dt * 5))
    this.cx += (target.x + (target === follow ? follow.vx * 0.2 : 0) - this.cx) * a
    this.cz += (target.z + (target === follow ? follow.vz * 0.2 : 0) - this.cz) * a
    const air = altitude(follow.form) / CRUISE
    const bx = Math.max(0, 90 - this.zoom * cam.aspect * 0.78)
    const bz = Math.max(0, 56 - this.zoom * (1.12 - 0.27 * air))
    const x = (map ? 0 : focus ? this.cx : clamp(this.cx, -bx, bx)) * (1 - s) + (h.x - 16) * s,
      z = (map ? 0 : focus ? this.cz : clamp(this.cz, -bz, bz)) * (1 - s),
      y = s * 22.5
    const pitch = map ? 1.567 : (Math.PI * 50) / 180 - 0.57 * s,
      d = (this.zoom * (1 - s) + s * 8) / Math.tan((11 * Math.PI) / 180)
    cam.position.set(
      x - d * Math.cos(pitch) * Math.sin(s * 1.07),
      y + d * Math.sin(pitch),
      z + d * Math.cos(pitch) * Math.cos(s * 1.07),
    )
    cam.lookAt(x, y, z)
    cam.updateMatrixWorld()
    battleAudio.listener(h.x, h.z)
    battleAudio.flight(Math.hypot(h.vx, h.vz), h.alive && h.form < 0.95, 1 - h.form)
    this.fx.update(dt)
    this.drawPort(t)
    this.drawSpan(cam, dt)
    this.drawShip(t)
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
      // Cargo has no world representation. Keep the original health mesh intact for release.
      if (u.carried) {
        if (r) {
          r.visible = false
          this.bars.get(r)!.parent!.visible = false
        }
        continue
      }
      if (!r) {
        r = this.pool.get(u.s + u.card.id)?.pop() ?? model(u.card, u.s === -1)
        scene.add(r)
        this.units.set(u, r)
        if (!this.bars.has(r)) this.bars.set(r, createUnitHealth(r, u.card.id, u.s < 0))
      }
      r.visible = Math.abs(u.x - x) < this.zoom * cam.aspect * 1.35 + 5 && Math.abs(u.z - z) < this.zoom * 1.9
      if (!r.visible) continue
      if (!u.fall && !u.air && Math.hypot(r.position.x - u.x, r.position.z - u.z) > 0.001)
        this.fx.march(r, dt, isArmor(u.card.id))
      r.scale.setScalar(1)
      r.position.set(u.x, u.air ? u.y : u.fall * 12, u.z)
      r.rotation.y = u.angle
      updateUnitVisual(r, dt, !u.fall)
      if (u.aim) aimUnit(r, at(u.aim))
      updateUnitHealth(
        this.bars.get(r)!,
        r,
        cam,
        (2 * this.zoom) / this.h,
        u.hp,
        u.max,
        u.shield,
        map,
        u.fall,
        !!u.squad,
      )
    }
    b.fleets.forEach((fleet, i) => {
      const units =
        fleet.squad.seconds > 0
          ? b.troops
              .filter((u) => u.s === fleet.s && u.squad && this.units.has(u))
              .map((u) => ({
                root: this.units.get(u)!,
                card: u.card,
                hp: u.hp,
                fall: u.fall,
                carried: u.carried,
                squad: u.squad,
              }))
          : []
      this.rings[i].update(units, fleet.squad.seconds)
    })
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
          .setPosition(o.x + 0.36, deckAt(o.x, o.z, b.platform) ? 0.042 : -1.46, o.z - 0.36),
      )
    }
    if (b.lev) {
      const v = b.lev
      for (const j of [-1, 1]) {
        const x = 2.5 * j
        this.shadows.setMatrixAt(
          n++,
          new T.Matrix4()
            .makeRotationY(v.angle)
            .multiply(new T.Matrix4().makeRotationX(-Math.PI / 2))
            .scale(new T.Vector3(1.63, 5.03, 1))
            .setPosition(v.x + x * Math.cos(v.angle), 0.05, v.z - x * Math.sin(v.angle)),
        )
      }
    }
    this.shadows.count = n
    this.shadows.instanceMatrix.needsUpdate = true
    this.combat(dt)
    gl.render(scene, cam)
    this.ctx.clearRect(0, 0, this.w, this.h)
    if (!intro) this.overlay()
  }
  private combat(dt: number) {
    const { b, fx } = this,
      h = b.player
    const lock = h.scan.state
    const marker = (body: Body) => {
      const m = this.marker.get(body) ?? { root: new T.Object3D() }
      this.marker.set(body, m)
      m.root.position.set(body.x, height(body) - 1, body.z)
      return m
    }
    this.locks.range(lock.active, h.x, h.z, dt, lock.locked.length >= lock.capacity)
    this.locks.update(
      {
        ...lock,
        locked: lock.locked.filter((u) => u.alive).map(marker),
        acquiring: lock.acquiring?.alive ? marker(lock.acquiring) : null,
      },
      this.cam,
      this.w,
      this.h,
    )
    if (this.control) {
      const salvo = h.barrage,
        busy = salvo.active || salvo.preparing
      this.sector.visible = busy
      this.sector.position.set(h.x, 0.16, h.z)
      this.sector.rotation.y = h.angle
      this.sector.children[0].visible = !salvo.active
      this.control.updateSectorAnimation(this.clock * 1000, salvo.active, salvo.charge)
      renderFireControl(
        this.control.salvoHud,
        salvo,
        busy,
        salvo.active ? h.salvo / 2.4 : salvo.charge,
        null,
        matchMedia('(pointer: coarse)').matches,
      )
    }
    if (
      b.lev &&
      b.lev.hp < b.lev.max * 0.6 &&
      Math.floor(this.clock * 8) !== Math.floor((this.clock - dt) * 8)
    )
      fx.heroSmoke(at(b.lev), 1 - b.lev.hp / b.lev.max)
    for (const e of this.effects) {
      const { source: a, target: q, kind, lane, heading } = e,
        enemy = e.side < 0
      const rig = a instanceof Ace ? this.rigs[b.aces.indexOf(a)] : undefined
      const root = a instanceof Troop ? this.units.get(a) : undefined
      const from = new T.Vector3(e.a.x, e.y, e.a.z)
      const to = new T.Vector3(e.b.x, q?.alive ? height(q) : e.h, e.b.z)
      if (q instanceof Siege && a && kind !== 'rocket') {
        const edge = contact(q, a)
        to.set(edge.x, 1.74, edge.z)
      }
      const shot = (id: WeaponId, p = from, end = to, loud = true) => {
        const profile = weapons[id]
        fx.shot(p, end, enemy, profile.visual, profile.sound, id, true, loud)
      }
      switch (kind) {
        case 'missileScan':
        case 'missileLock':
        case 'missileFull':
        case 'deploy':
        case 'capture':
          battleAudio.play(kind, from)
          if (kind === 'capture') fx.pulse(from, 0xffd86b, 6)
          break
        case 'respawn':
        case 'touchdown':
          fx.pulse(from, enemy ? 0xff7b48 : 0x60cbff, kind === 'respawn' ? 5 : 1.6)
          break
        case 'heal':
          shot('repairEmitter', root ? unitMuzzle(root, to, 'repairEmitter') : from)
          break
        case 'brace':
          for (const foot of rig?.heavy?.feet ?? [])
            fx.bastionBrace(foot.getWorldPosition(new T.Vector3()), heading)
          break
        case 'swing':
          fx.slash(from.x, from.z, heading, enemy)
          break
        case 'slash':
          if (rig?.heavy) fx.bastionMeleeHit(to.x, to.z)
          else fx.saberHit(to.x, to.z, enemy)
          break
        case 'blast':
          if (a === q && a instanceof Troop) fx.wreck(from.clone().setY(a.air ? 5 : 0), heading, a.card.id)
          fx.burst(to, a === q && a instanceof Troop && isArmor(a.card.id))
          break
        case 'wreck':
          if (!rig) fx.burst(from, true)
          break
        case 'rail':
          this.drawShip.rig(e.side).fire.trigger(this.clock, to)
          break
        case 'rocket':
        case 'aa': {
          const target = {
            position: () => (q?.alive ? at(q) : to.clone()),
            alive: () => !!q?.alive,
            hit: () => {},
          }
          if (rig?.heavy) {
            const ports = rig.heavy.salvoPorts[lane % 2]
            fx.microSalvo(
              ports[Math.floor(lane / 2) % ports.length].getWorldPosition(new T.Vector3()),
              heading,
              lane % 2 ? 1 : -1,
              lane,
              target,
              0,
              false,
              e.duration,
            )
          } else {
            const aa = kind === 'aa'
            const origin =
              aa && root
                ? heavyAAMuzzle(root)
                : rig
                  ? rig.root.position.clone().setY(Math.max(2, rig.root.position.y))
                  : from
            fx.salvo(
              origin,
              aa ? Math.atan2(to.x - origin.x, to.z - origin.z) : heading,
              [target],
              enemy,
              () => origin.clone(),
              true,
              { targets: 1, perTarget: 1, damage: 0 },
              aa
                ? () => new T.Vector3()
                : a instanceof Ace && a.form < 0.025
                  ? aircraftMissileOffset
                  : undefined,
              aa,
              { duration: aa ? 0.55 : e.duration, index: lane },
            )
          }
          break
        }
        case 'gun':
        case 'shell':
        case 'sweep':
          if (rig && a instanceof Ace) {
            if (rig.heavy) {
              rig.heavy.muzzles.forEach((socket, i) => {
                const end = to.clone()
                if (kind === 'sweep') {
                  end.y = 0.32
                  end.x += (i ? 1 : -1) * Math.cos(heading) * 0.62
                  end.z -= (i ? 1 : -1) * Math.sin(heading) * 0.62
                }
                shot(
                  kind === 'sweep' ? 'bastionSalvo' : a.air ? 'aircraftCannon' : 'bastionGatling',
                  socket.getWorldPosition(new T.Vector3()),
                  end,
                  !i,
                )
              })
            } else if (a.air) {
              airGunMuzzles(a, rig.root.position.y, heading).forEach((m, i) =>
                shot('aircraftCannon', new T.Vector3(m.x, m.y, m.z), to, !i),
              )
            } else if (rig.mech) {
              const id = selectWeapon(
                a.equipment.rangedWeapon,
                a.hero.has('pierce') && q instanceof Troop && isArmor(q.card.id),
              )
              shot(id, rifleMuzzle(rig.mech))
              if (a.hero.has('twin')) shot(id, rifleMuzzle(rig.mech, true))
            }
          } else if (root && a instanceof Troop) {
            const id = a.card.weapon
            shot(id, unitMuzzle(root, to, id))
            if (a.card.id === 'heavyTank') shot(id, unitMuzzle(root, to, id), to, false)
          } else if (a instanceof Siege)
            shot('rapidAACannon', this.drawShip.rig(a.s).secondary.getWorldPosition(new T.Vector3()))
          else shot(kind === 'shell' ? 'battleCannon' : 'rapidAACannon')
      }
    }
    this.effects.length = 0
  }
  masks: DOMRect[] = []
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
    const { b, ctx: c, w, h } = this
    const font = clamp(h * 0.017, 10, 15)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = '900 ' + font + 'px Arial'
    const pilot = b.player
    if (
      pilot.alive &&
      pilot.form === 0 &&
      (pilot.bay.length || pilot.scan.state.active || pilot.floorY > CRUISE + 0.4)
    ) {
      const ground = this.project(pilot, 0.18),
        air = this.project(pilot, pilot.floorY)
      const valid = pilot.bay.length ? b.canDrop(pilot) : b.canLand(pilot)
      const radius = clamp(h * 0.014, 6, 11)
      c.save()
      c.translate(ground.x, ground.z)
      c.strokeStyle = valid ? '#88fff4' : '#ffc16c'
      c.shadowBlur = 3
      c.shadowColor = '#051729'
      c.lineWidth = 1.6
      if (ground.z - air.z > radius * 4) {
        c.setLineDash([2, 4])
        c.beginPath()
        c.moveTo(0, -radius - 3)
        c.lineTo(0, air.z - ground.z + radius * 2)
        c.stroke()
        c.setLineDash([])
      }
      for (let i = 0; i < 4; i++) {
        c.rotate(Math.PI / 2)
        c.beginPath()
        c.arc(0, 0, radius, 0.24, 1.33)
        c.stroke()
      }
      c.beginPath()
      if (!valid) c.rotate(Math.PI / 4)
      c.moveTo(-3, 0)
      c.lineTo(3, 0)
      c.moveTo(0, -3)
      c.lineTo(0, 3)
      c.stroke()
      c.restore()
    }
    const positions: P[] = []
    // Keep terrain labels clear of production meters and the live HUD.
    if (document.getElementById('worldLabels'))
      for (const ace of b.aces) {
        if (!ace.alive) continue
        const p = heroHealthPosition(this.cam, { x: ace.x, z: ace.z, y: ace.floorY }, ace.form, w, h)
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
    if (!['route', 'landing'].includes(b.phase))
      badge(
        pt(b.platform.x, b.platform.z - 8.5),
        0.7,
        'B   ' + (b.phase === 'escort' ? 'LOCKED' : b.phase.toUpperCase()),
        '#ffcc59',
      )
    for (const o of b.aces)
      if (o.alive) {
        const mark =
          o === b.player ? '▼ YOU' : o === b.ally ? '◆ WING' : o.job === 'pilot' ? 'P • 04' : 'C • 03'
        if (!document.getElementById('worldLabels'))
          badge(
            o,
            o.floorY + 7.55,
            (o.repair ? '+ ' : o.immune ? '◇ ' : '') + mark + '  ' + Math.ceil(o.hp),
            o === b.player ? '#fff8da' : tint(o.s),
            o.hp / o.max,
          )
      }
    if (b.lev) {
      const v = b.lev
      badge(v, 6.85, v.charge ? '⚠  FIRE  ' + v.charge.toFixed(1) : 'LEVIATHAN', tint(v.s), v.hp / v.max)
    }
  }
  dispose() {
    this.rings.forEach((r) => r.dispose())
    this.locks.dispose()
    this.lockHost.dataset.searching = 'false'
    this.control?.dispose()
    this.rigs.forEach((r) => r.crash.dispose())
    this.fx.clear()
    this.scene.traverse((o) => {
      if (o instanceof T.Sprite) {
        o.material.map?.dispose()
        o.material.dispose()
      }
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
