import { expect, it, describe } from 'vitest'
import { deck, rocketInfantry, helicopter } from '../army'
import { Battle, Troop, Siege, controls, rules, Station, Round } from './battle'
import { land, clear, sides, lanes, places, pt, origin, dist, cover } from './map'
const fixture = () => new Battle('commander', 'vanguard', 7351, 0, 'fixture')
const loop = (n: number, f: () => void) => {
  for (let i = 0; i < n; i++) f()
}
const link = (p: Station, s = 1) => Object.assign(p, { owner: s, meter: s, safe: 12 })
describe('Breakwater', () => {
  it('mirrors both coasts and keeps both lanes and the north bypass open', () => {
    for (let x = 0; x <= 90; x++)
      for (let z = -56; z <= 56; z++) if (land(pt(x, z)) !== land(pt(-x, z))) throw Error('asymmetry')
    for (const z of lanes)
      for (let x = -55; x <= 55; x++) for (const d of [-4.99, 0, 4.99]) expect(land(pt(x, z + d))).toBe(true)
    for (let x = -55; x < 55; x++) expect(land(pt(x, -46))).toBe(true)
    for (const p of places) expect(land(p)).toBe(true)
    for (const c of cover) {
      expect(land(c)).toBe(false)
      expect(clear(pt(c.x, c.z - 4), pt(c.x, c.z + 4))).toBe(false)
    }
    expect(clear(pt(-43, -36), pt(45, -36))).toBe(true)
  })
  it('moves from both exits to both allied stations and beyond', () => {
    for (const s of sides)
      for (const z of lanes) {
        const b = fixture(),
          t = b.team(s)
        b.dispatch(t, deck[0], z)
        const u = b.troops[0]
        loop(600, () => {
          b.ground(u)
          if (!land(u)) throw Error('wet')
        })
        expect(dist(u, b.post(-36 * s, z))).toBeLessThan(5.7)
        link(b.post(-36 * s, z), s)
        loop(960, () => b.ground(u))
        expect(dist(u, b.post(36 * s, z))).toBeLessThan(5.7)
      }
  })
  it('all 81 stable states use only the same-lane upstream and count each station once', () => {
    for (let n = 0; n < 81; n++) {
      const b = fixture()
      b.posts.forEach((p, i) => link(p, (Math.floor(n / 3 ** i) % 3) - 1))
      b.stations()
      for (const s of sides) {
        expect(b.team(s).income).toBe([22, 25, 27, 28, 29][b.count(s)])
        for (const z of lanes) {
          const near = b.post(-36 * s, z),
            far = b.post(36 * s, z)
          expect(near.owner === s && near.link).toBe(near.owner === s)
          expect(far.owner === s && far.link).toBe(far.owner === s && near.owner === s)
        }
      }
    }
  })
  it('links at 12, holds local CIWS under attack, cuts the far gun and resets reconstruction', () => {
    const b = fixture(),
      p = link(b.post(-36, -36)),
      far = link(b.post(36, -36))
    p.safe = far.safe = 0
    loop(719, () => b.stations())
    expect(p.link).toBe(false)
    b.stations()
    expect(far.live).toBe(true)
    b.troops.push(new Troop(-1, p, deck[1], -36))
    b.stations()
    expect([p.link, p.live, far.link, far.live]).toEqual([false, true, false, false])
    b.troops = []
    loop(720, () => b.stations())
    expect(far.live).toBe(true)
    p.gun.hp = 0
    loop(1799, () => b.stations())
    expect(p.live).toBe(false)
    b.troops.push(new Troop(-1, p, deck[1], -36))
    b.stations()
    expect(p.rebuild).toBe(0)
    b.troops = []
    loop(2520, () => b.stations())
    expect(p.gun.hp).toBe(55)
    b.troops.push(new Troop(-1, p, deck[0], -36))
    loop(300, () => b.stations())
    expect([p.owner, p.live, p.gun.hp, b.team(1).income]).toEqual([0, false, 0, 25])
  })
  it('blocks stale exits and pays only once while blocked', () => {
    const b = fixture(),
      p = link(b.post(-36, 36)),
      t = b.team(1)
    b.stations()
    const block = new Troop(-1, pt(-43, 36), deck[1], 36)
    b.troops.push(block)
    b.dispatch(t, deck[0], 36)
    expect(b.troops.at(-1)!.x).toBe(-71)
    p.owner = -1
    b.troops = []
    b.dispatch(t, deck[0], 36)
    expect(b.troops[0].x).toBe(-71)
    const f = fixture(),
      blue = f.team(1)
    for (const z of [-10, 10])
      for (const i of [-3, 0, 3]) f.troops.push(new Troop(-1, pt(-71, z + i), deck[1], z * 3.6))
    loop(125, () => f.production(blue))
    expect(blue.ready.length).toBe(2)
    expect(blue.deployed).toBe(0)
    const cost = blue.spent
    f.troops = []
    f.production(blue)
    expect(blue.spent).toBe(cost)
    expect(blue.deployed).toBe(2)
  })
  it('rallies paid units under siege and releases early on critical HP', () => {
    const b = fixture(),
      t = b.team(1)
    t.auto.fill(false)
    t.ready.push(deck[1])
    b.troops = [new Troop(-1, pt(-72, 0), deck[1], 36)]
    t.stand.update(1 / 60, 790, -1, [], [], 0)
    t.hq.hp = 780
    b.production(t)
    expect(t.stand.holding).toBe(true)
    t.hq.hp = 80
    b.production(t)
    expect(t.deployed).toBe(1)
    expect(t.ready.length).toBe(0)
  })
  it('heals to actual max, suppresses and resumes immediately, excludes infantry and air', () => {
    const b = fixture(),
      p = link(b.post(-36, 36))
    for (const a of [b.player, b.ally]) Object.assign(a, p.pad, { hp: 30, form: 1, down: true })
    b.ally.max = 200
    const [tank, inf, rocket, heli] = (b.troops = [deck[1], deck[0], rocketInfantry, helicopter].map(
      (c) => new Troop(1, p.pad, c, 36),
    ))
    tank.hp = 70
    inf.hp = rocket.hp = heli.hp = 10
    b.stations()
    loop(300, () => b.repair())
    expect(b.player.hp).toBeCloseTo(90)
    expect(b.ally.hp).toBeCloseTo(90)
    loop(300, () => b.repair())
    expect(tank.hp).toBeCloseTo(100)
    expect(b.player.hp).toBeCloseTo(150)
    expect([inf.hp, rocket.hp, heli.hp]).toEqual([10, 10, 10])
    const enemy = b.aces[3]
    Object.assign(enemy, p.pad, { form: 1 })
    b.stations()
    b.repair()
    expect(b.ally.hp).toBeCloseTo(150)
    enemy.form = 0
    b.stations()
    b.troops.push(new Troop(1, p.pad, deck[4], 36))
    b.repair()
    expect(b.ally.hp).toBeCloseTo(150.2)
    b.ally.form = 0.99
    b.repair()
    expect(b.ally.hp).toBeCloseTo(150.2)
    b.ally.form = 1
    b.troops = []
    p.link = false
    b.repair()
    expect(b.ally.hp).toBeCloseTo(150.2)
    b.stations()
    loop(300, () => b.repair())
    expect(b.ally.hp).toBe(200)
  })
  it('expires a sea warning at the island without losing a newer HQ warning', () => {
    const b = fixture()
    const h = b.player
    const shift = { ...controls(), transform: true }
    Object.assign(h, pt(28, 0))
    b.drive(h, shift)
    expect(b.message).toContain('No landing')
    expect(b.expires).toBeGreaterThan(b.time)
    Object.assign(h, origin)
    b.drive(h, controls())
    expect(b.expires).toBe(b.time)
    b.drive(h, shift)
    expect(h.down).toBe(true)
    b.drive(h, shift)
    Object.assign(h, pt(28, 0))
    b.drive(h, shift)
    b.say('HQ under fire', 5)
    Object.assign(h, origin)
    b.drive(h, shift)
    expect(b.message).toBe('HQ under fire')
    expect(b.expires).toBeGreaterThan(b.time)
  })
  it('uses the actual troop and refuses open sea and B drops', () => {
    const b = fixture(),
      h = b.player,
      u = new Troop(1, h, deck[0], 36)
    b.troops = [u]
    expect(b.load(b.ally)).toBe(false)
    expect(b.load(h)).toBe(true)
    Object.assign(h, pt(28, 0))
    b.drive(h, { ...controls(), transform: true })
    expect(h.down).toBe(false)
    expect(b.drop(h)).toBe(false)
    Object.assign(h, origin)
    expect(land(h, true)).toBe(true)
    expect(b.drop(h)).toBe(false)
    expect(h.bay[0]).toBe(u)
    Object.assign(h, places[0])
    expect(b.drop(h)).toBe(true)
    expect(b.troops).toEqual([u])
    expect(u.carried).toBe(false)
  })
  it('runs an exclusive window, single rate, pause, retention, fallback, landing and skipped cycle', () => {
    const b = fixture()
    b.ticks = 2700
    b.event()
    expect(b.phase).toBe('warning')
    b.ticks = 3300
    b.event()
    expect(b.phase).toBe('open')
    const run = (n: number) =>
      loop(n, () => {
        b.ticks++
        b.event()
      })
    const [a, c, e] = b.aces
    for (const h of [a, c, e]) Object.assign(h, origin, { form: 1, down: true })
    run(60)
    expect(b.round.progress).toEqual([0, 0])
    e.form = 0.5
    run(240)
    expect(b.round.progress[0]).toBeCloseTo(4)
    a.down = c.down = false
    run(60)
    a.down = true
    run(240)
    expect(b.phase).toBe('route')
    run(300)
    expect(b.phase).toBe('landing')
    run(599)
    expect(b.lev).toBeUndefined()
    run(1)
    expect(b.lev!.hp).toBe(rules.leviathan.hp)
    run(60 * 75)
    expect(b.rounds.length).toBe(1)
  })
  it('times out at 25 s and freezes the clock and landing on a same-tick draw', () => {
    const b = fixture()
    b.ticks = 2700
    b.event()
    b.ticks = 3300
    b.event()
    b.ticks = 4800
    b.event()
    expect(b.phase).toBe('idle')
    b.phase = 'landing'
    b.until = b.time + 1 / 60
    for (const h of b.fleets) b.hit(b.aces[h.s === 1 ? 2 : 0], h.hq, 999)
    b.tick()
    const snapshot = JSON.stringify(b.report())
    b.tick()
    expect(b.match.outcome).toBe('draw')
    expect(b.lev).toBeUndefined()
    expect(JSON.stringify(b.report())).toBe(snapshot)
  })
  it('moves through all four turns with escorts, takes the HQ if unopposed and dies to focused fire', () => {
    for (const s of sides)
      for (const z of lanes)
        for (const defend of [false, true]) {
          const b = fixture(),
            v = (b.lev = new Siege(s, z)),
            hq = b.team(-s).hq
          b.phase = 'escort'
          b.round = new Round(0)
          b.round.winner = s
          b.round.lane = z
          b.objects = [v, hq, new Troop(s, pt(v.x, z), deck[1], z)]
          const interceptors = b.aces.filter((h) => h.s !== s)
          if (defend)
            for (const h of interceptors) {
              Object.assign(h, { x: 0, z, form: 1, down: true })
              b.objects.push(h)
            }
          while (v.hp && hq.hp && b.time < 90) {
            b.ticks++
            v.cd = Math.max(0, v.cd - 1 / 60)
            v.cool = Math.max(0, v.cool - 1 / 60)
            if (defend)
              for (const h of interceptors) {
                h.cd = Math.max(0, h.cd - 1 / 60)
                b.drive(h, controls())
              }
            b.siege(v)
            b.resolve()
            if (!land(v, false, 2.45)) throw Error('Leviathan outside the lane')
          }
          expect(defend ? v.hp : hq.hp).toBe(0)
          if (defend) expect(hq.hp).toBe(800)
        }
  })
  it('four distinct entities, teammate immunity, independent respawn and growth', () => {
    const b = fixture(),
      h = b.player
    expect(new Set(b.aces).size).toBe(4)
    Object.assign(b.aces[2], h.x === 0 ? origin : pt(h.x, h.z + 1))
    b.hit(b.aces[2], h, 400)
    b.tick()
    expect(h.timer).toBe(7)
    expect(b.ally.alive).toBe(true)
    loop(421, () => b.tick())
    expect(h.immune).toBeGreaterThan(0)
    expect(b.fleets[0].built).toBeGreaterThan(0)
    expect(b.enemies(h, 200).every((o) => o.s === -1)).toBe(true)
  })
})
describe('Breakwater shared weapon sequencing', () => {
  it('keeps lock identity, invalidates a departed target and cancels a released empty lock', () => {
    const b = fixture(),
      p = b.player,
      q = b.aces[2]
    Object.assign(q, { x: p.x + 12, z: p.z })
    b.objects = [p, q]
    loop(12, () => b.drive(p, { ...controls(), fire: true }))
    expect(p.locks).toEqual([q])
    expect(b.effects.map((e) => e.kind)).toEqual(expect.arrayContaining(['missileScan', 'missileLock']))
    q.x += 40
    b.drive(p, { ...controls(), release: true })
    expect(p.scan.state.active).toBe(false)
    expect(b.bullets).toHaveLength(0)
    expect(p.hero.missileCooldown).toBe(0)
  })
  it('schedules a staggered pair and resolves each missile once', () => {
    const b = fixture(),
      p = b.player,
      q = b.aces[2]
    Object.assign(q, { x: p.x + 16, z: p.z })
    b.objects = [p, q]
    loop(12, () => b.drive(p, { ...controls(), fire: true }))
    b.drive(p, { ...controls(), release: true })
    const hp = q.hp
    expect(b.bullets).toHaveLength(2)
    loop(105, () => {
      b.ticks++
      b.resolve()
    })
    expect(b.effects.filter((e) => e.kind === 'rocket').map((e) => e.lane)).toEqual([0, 1])
    expect(b.bullets).toHaveLength(0)
    expect(hp - q.hp).toBeCloseTo(18)
  })
  it('separates 48 visual pairs from area damage and alternates all 24 launch ports', () => {
    const b = new Battle('pilot', 'bastion', 7351, 0, 'fixture'),
      p = b.player
    Object.assign(p, { x: 0, z: 36, down: true, form: 1 })
    b.drive(p, { ...controls(), fire: true })
    b.drive(p, { ...controls(), release: true })
    expect(p.barrage.active).toBe(true)
    loop(144, () => b.drive(p, controls()))
    expect(b.effects.filter((e) => e.kind === 'sweep')).toHaveLength(48)
    expect(b.effects.filter((e) => e.kind === 'rocket').map((e) => e.lane)).toEqual(
      Array.from({ length: 24 }, (_, i) => i),
    )
    expect(b.bullets).toHaveLength(0)
    expect(p.salvo).toBe(0)
  })
  it('waits for the physical weapon swap before a Vanguard strike', () => {
    const b = fixture(),
      p = b.player,
      q = b.aces[2]
    Object.assign(p, { x: 0, z: 36, down: true, form: 1 })
    Object.assign(q, { x: 2, z: 36, down: true, form: 1 })
    b.objects = [p, q]
    b.drive(p, controls())
    expect(p.equipment.next).toBe('saber')
    expect(p.blade.active).toBe(false)
    loop(52, () => b.drive(p, controls()))
    expect(b.effects.map((e) => e.kind)).toEqual(expect.arrayContaining(['swing', 'slash']))
  })
})
