import { AcePresentation } from './presentation'
import { shuttle } from './shuttle'
import { step, defaults, PILOT_TICK } from '../sim'
import { expect, it, describe } from 'vitest'
import { deck, rocketInfantry, helicopter, unitCatalog, heavyTank } from '../army'
import { Battle, Troop, Siege, controls, rules, Station, Round } from './battle'
import { contact, hullGap } from './hull'
import { towerSite, land, clear, sides, lanes, places, pt, origin, dist, cover } from './map'
const fixture = () => new Battle('commander', 'vanguard', 7351, 0, 'fixture')
const loop = (n: number, f: () => void) => {
  for (let i = 0; i < n; i++) f()
}
const link = (p: Station, s = 1) => Object.assign(p, { owner: s, meter: s, safe: 12 })
describe('Breakwater', () => {
  it('keeps the eight unit presentations distinct and resolves helicopter damage exactly once', () => {
    const profiles: Record<string,string> = {}
    for (const card of unitCatalog) {
      const b = fixture(), u = new Troop(1, pt(-6, 36), card, 36)
      const ally = card.id === 'repair'
      const target = new Troop(ally ? 1 : -1, pt(-3, 36), card.id === 'aa' ? helicopter : deck[1], 36)
      target.hp -= 10
      b.objects = b.troops = [u, target]
      if (ally) b.repair()
      else b.ground(u)
      const shots = b.effects.filter(e => e.source === u)
      expect(shots, card.id).toHaveLength(1)
      const e = shots[0]
      profiles[card.id] = e.kind === 'rocket' ? 'guided' : e.kind === 'heal' ? 'repairEmitter' : card.weapon
      if (card.id === 'helicopter') {
        expect(b.hits).toHaveLength(1)
        const hp = target.hp, damage = b.hits[0].dmg
        b.resolve()
        expect(target.hp).toBeCloseTo(hp - damage)
        expect(b.bullets).toHaveLength(0)
        expect(u.cd).toBeCloseTo(card.interval)
      }
    }
    expect(profiles).toEqual({infantry:'serviceRifle',tank:'battleCannon',artillery:'howitzer',
      aa:'rapidAACannon',repair:'repairEmitter',helicopter:'guided',rocket:'infantryRocket',heavyTank:'battleCannon'})
    const b = fixture(), heavy = new Troop(-1, pt(-6, 36), heavyTank, 36)
    b.objects = [heavy, new Troop(1, pt(-2, 36), helicopter, 36), new Troop(1, pt(-3, 36), deck[1], 36)]
    b.ground(heavy)
    expect(b.effects.map(e => e.kind)).toEqual(['aa','shell'])
  })
  it('clears tall structures locally and restricts automatic cannon fire to airborne targets', () => {
    const b = fixture(),
      h = b.player
    for (const p of [pt(-81, 0), pt(27, -50), pt(-12, 26.75)]) {
      Object.assign(h, p)
      expect(h.y).toBeCloseTo(p.z === 0 ? 9.8 : p.z < 0 ? 13.26 : 13.16)
    }
    for (const p of [origin, pt(12, 36), pt(0, -36), ...places, ...fixture().aces.map((a) => pt(a.x, a.z))]) {
      Object.assign(h, p)
      expect(h.y).toBe(5)
    }
    Object.assign(h, origin)
    let last = h.y
    for (let z = 36; z >= 20; z -= 0.2) {
      Object.assign(h, pt(12, z))
      expect(Math.abs(h.y - last)).toBeLessThan(0.5)
      last = h.y
    }
    Object.assign(h, origin)
    const q = new Troop(-1, pt(5, 0), deck[1], 36)
    h.angle = Math.PI / 2
    b.objects = [h, q]
    b.drive(h, controls())
    expect(h.aim).toBeUndefined()
    expect(b.hits).toHaveLength(0)
    const air = new Troop(-1, pt(9, 0), helicopter, 36)
    b.objects.push(air)
    b.drive(h, controls())
    expect(h.aim).toBe(air)
    expect(b.hits.map((o) => o.b)).toEqual([air])
  })
  it('holds the same ground lock boundary even above the suspension tower', () => {
    for (const z of [36, 26.75]) {
      const b = fixture(),
        h = b.player
      Object.assign(h, pt(12, z))
      const near = new Troop(-1, pt(29.99, z), deck[1], 36),
        far = new Troop(-1, pt(30.01, z), deck[1], 36)
      b.objects = [h, near, far]
      loop(60, () => b.drive(h, { ...controls(), fire: true }))
      expect(h.locks).toEqual([near])
      near.carried = true
      b.drive(h, { ...controls(), fire: true })
      expect(h.locks).toEqual([])
    }
  })
  it('preserves a wounded enemy through pickup, release and touchdown', () => {
    const b = fixture(),
      h = b.aces.find((a) => a.s === -1)!
    Object.assign(h, places[2])
    const u = new Troop(h.s, h, deck[0], 36)
    u.hp = u.max / 2
    b.troops = [u]
    expect(b.load(h, u)).toBe(true)
    expect(u.alive).toBe(false)
    expect(b.drop(h)).toBe(true)
    loop(19, () => b.tick())
    expect(u.alive).toBe(false)
    b.tick()
    expect(u.alive).toBe(true)
    expect(u.hp).toBe(u.max / 2)
  })
  it('repairs only one damaged ground troop per emitter cycle and never an ace', () => {
    const b = fixture()
    const truck = new Troop(
      1,
      origin,
      b.team(1).cards.find((c) => c.id === 'repair')!,
      36,
    )
    const first = new Troop(1, origin, deck[1], 36),
      second = new Troop(1, origin, deck[1], 36)
    first.hp = 12
    second.hp = 27
    b.troops = [truck, first, second]
    Object.assign(b.player, origin, { form: 1, down: true, hp: 10 })
    b.repair()
    b.repair()
    expect([first.hp, second.hp, b.player.hp]).toEqual([20, 27, 10])
    expect(truck.cd).toBe(0.7)
    expect(b.effects.map((e) => e.kind)).toEqual(['heal'])
  })
  it('services either airframe at its own HQ continuously without emitting pulses', () => {
    const b = fixture()
    for (const h of b.aces) Object.assign(h, { x: -72 * h.s, z: 4, hp: 50, form: h.job === 'pilot' ? 1 : 0 })
    loop(60, () => b.repair())
    for (const h of b.aces) expect(h.hp).toBeCloseTo(68)
    expect(b.effects).toEqual([])
  })
  it('uses the rotating tread envelope for movement, reach, landing and drops', () => {
    for (const angle of [0, Math.PI / 4, Math.PI / 2, Math.PI]) {
      const b = fixture(),
        h = b.player,
        v = (b.lev = new Siege(-1, 36))
      Object.assign(v, { x: 0, z: 36, angle })
      Object.assign(h, pt(0, 36))
      expect(b.canDrop(h)).toBe(false)
      b.drive(h, { ...controls(), transform: true })
      expect(h.down).toBe(false)
      b.tick()
      expect(h.x).toBe(0)
      Object.assign(h, { form: 1, down: true })
      const u = new Troop(1, h, deck[1], 36)
      b.troops.push(u)
      b.tick()
      expect(hullGap(v, h)).toBeGreaterThanOrEqual(1.18)
      expect(hullGap(v, u)).toBeGreaterThanOrEqual(1.05)
      expect(land(h, true)).toBe(true)
      expect(land(u)).toBe(true)
      expect(dist(contact(v, h), h)).toBeCloseTo(hullGap(v, h))
    }
  })
  it('keeps combat lanes clear and blocks the four elevated control rooms', () => {
    for (const p of places) {
      const q = towerSite(p)
      expect(land(q, true)).toBe(false)
      expect(clear(pt(q.x - 5, q.z), pt(q.x + 5, q.z))).toBe(false)
      expect(land(pt(p.x, p.z))).toBe(true)
    }
  })
  it('lets either human frame contest a pickup with the commander without copying troops', () => {
    for (const frame of ['vanguard', 'bastion'] as const) {
      const b = new Battle('pilot', frame, 7351, 0, 'fixture'),
        p = b.player,
        c = b.ally
      Object.assign(c, pt(p.x, p.z))
      const u = new Troop(1, p, deck[0], 36),
        v = new Troop(1, p, deck[1], 36)
      b.troops = [u, v]
      expect(b.load(p, u)).toBe(true)
      expect(b.load(c, u)).toBe(false)
      expect(b.load(c, v)).toBe(true)
      expect(p.bay).toEqual([u])
      expect(c.bay).toEqual([v])
      for (const q of [origin, pt(31, 0)]) {
        Object.assign(p, q)
        expect(b.drop(p)).toBe(false)
        expect(p.bay[0]).toBe(u)
      }
      Object.assign(p, places[0])
      expect(b.drop(p)).toBe(true)
      expect(u.fall).toBeCloseTo(4 / 12)
      expect(p.drops).toBe(1)
      b.hit(b.aces[2], c, 999)
      b.resolve()
      expect(c.bay.length).toBe(0)
      expect(v.hp).toBe(0)
      expect(u.hp).toBe(u.max)
      const rematch = new Battle('pilot', frame, 7352, 0, 'fixture')
      expect(rematch.aces.every((h) => !h.bay.length)).toBe(true)
    }
  })
  it('locks the landing lane once and delegates pilot selection to the AI commander', () => {
    const b = fixture()
    b.phase = 'route'
    b.round.winner = 1
    b.until = 5
    b.select(36)
    b.select(-36)
    expect([b.round.routedBy, b.round.lane, b.phase]).toEqual(['commander', 36, 'landing'])
    const ai = new Battle('pilot', 'bastion', 7351, 0, 'fixture')
    ai.phase = 'route'
    ai.round.winner = 1
    ai.until = 5
    ai.select(36)
    expect(ai.phase).toBe('route')
    ai.event()
    expect(ai.phase).toBe('landing')
    expect(ai.round.routedBy).toBe('ai')
  })
  it('lowers the hatch, moves the whole platform, carries the real hull to each ramp, and returns empty', () => {
    for (const side of sides)
      for (const lane of lanes) {
        const b = fixture()
        b.phase = 'landing'
        b.round.winner = side
        b.round.lane = lane
        b.until = 10
        Object.assign(b.player, origin, { form: 1, down: true })
        let prev = shuttle(side, lane, 0)
        expect(prev.y).toBeLessThan(-5)
        expect(dist(prev.cargo, origin)).toBe(0)
        for (let tick = 1; tick <= 600; tick++) {
          const q = shuttle(side, lane, tick / 60)
          if (q.y < 0 && tick < 130) expect(Math.abs(q.x) + Math.abs(q.z)).toBe(0)
          expect(dist(q.cargo, prev.cargo)).toBeLessThan(0.15)
          prev = q
          b.tick()
          if (tick === 132) expect(b.canLand(origin)).toBe(false)
          expect(b.surface(b.player)).toBe(true)
          expect(dist(b.platform, b.player)).toBeLessThan(9)
          if (tick === 400) {
            expect(b.surface(origin)).toBe(false)
            expect(b.canDrop(b.platform)).toBe(false)
            expect(q.span).toBeGreaterThan(0)
          }
        }
        expect(dist(b.lev!, prev.cargo)).toBeLessThan(0.01)
        for (let i = 0; i < 420; i++) b.tick()
        expect(dist(b.platform, origin)).toBe(0)
        expect(b.surface(b.player)).toBe(true)
        expect(b.canLand(origin)).toBe(true)
      }
  })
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
describe('Breakwater movement and presentation', () => {
  for (const frame of ['vanguard', 'bastion'] as const) {
    it(frame + ' retreats under fire then turns its chassis into lateral travel', () => {
      const b = new Battle('pilot', frame, 609236, 0, 'fixture')
      const h = Object.assign(b.player, { down: true, form: 1, x: -24, z: 36, angle: Math.PI / 2 })
      const target = new Troop(-1, pt(-15, 36), deck[1], 36)
      b.objects = [h, target]
      const move = (x: number, z: number) => {
        target.x = h.x + 9
        target.z = h.z
        h.cd = Math.max(0, h.cd - PILOT_TICK)
        b.drive(h, { ...controls(), x, z })
      }
      loop(32, () => move(0, 0))
      loop(60, () => move(-1, 0))
      expect(h.backstep.blend).toBe(1)
      expect(h.vx).toBeCloseTo(-8, 2)
      expect(h.angle).toBeCloseTo(Math.PI / 2)
      loop(40, () => move(0, 1))
      expect(h.backstep.blend).toBe(0)
      const speed = frame === 'bastion' ? 8 : 12
      expect(h.vz).toBeCloseTo(speed * (1 - Math.exp(-40 * PILOT_TICK * defaults.acceleration)), 6)
      expect(Math.sin(h.angle)).toBeCloseTo(0, 1)
      expect(h.aim).toBe(target)
    })
  }
  it('samples the chassis and gait distance together, wrapping yaw and resetting on respawn', () => {
    const h = fixture().player
    const pose = new AcePresentation()
    Object.assign(h, { x: 4, z: 8, distance: 1, angle: Math.PI - 0.02 })
    pose.beforeStep(h)
    Object.assign(h, { x: 4.2, distance: 1.2, angle: -Math.PI + 0.02 })
    const p = pose.sample(h, PILOT_TICK / 2)
    expect(p.x).toBeCloseTo(4.1)
    expect(p.distance).toBeCloseTo(1.1)
    expect(p.heading).toBeCloseTo(Math.PI)
    expect(h.x).toBe(4.2)
    h.life++
    h.x = -70
    expect(pose.sample(h, 0).x).toBe(-70)
  })
  it('holds the selected fire sector through a lateral step and commits it on release', () => {
    const b = new Battle('pilot', 'bastion', 609236, 0, 'fixture')
    const h = Object.assign(b.player, { down: true, form: 1, x: -24, z: 36 })
    const target = new Troop(-1, pt(-15, 36), deck[1], 36)
    b.objects = [h, target]
    loop(26, () => b.drive(h, { ...controls(), fire: true, x: 1, aim: 0 }))
    expect(h.barrage.preparing).toBe(true)
    expect(h.barrage.heading).toBe(0)
    expect(b.effects.filter((e) => e.kind === 'gun')).toHaveLength(0)
    b.drive(h, { ...controls(), release: true })
    expect(h.barrage.active).toBe(true)
    expect(h.angle).toBe(0)
    expect(h.vx).toBe(0)
  })
  it('keeps the Gatling shot visible against a protected target without dealing damage', () => {
    const b = new Battle('pilot', 'bastion', 609236, 0, 'fixture')
    const h = Object.assign(b.player, { form: 1, down: true, x: -22, z: 36 })
    const target = Object.assign(b.aces[2], { form: 1, down: true, x: -12, z: 36, immune: 2 })
    b.objects = [h, target]
    loop(30, () => b.drive(h, controls()))
    expect(b.effects.some((e) => e.source === h && e.kind === 'gun')).toBe(true)
    expect(b.hits).toHaveLength(0)
  })
})

describe('Breakwater shared weapon sequencing', () => {
  for (const frame of ['vanguard', 'bastion'] as const)
    it(frame + ' follows the 1v1 velocity curve through landing and takeoff', () => {
      const b = new Battle('pilot', frame, 609236, 0, 'fixture')
      const p = Object.assign(b.player, { x: -24, z: 36, vx: defaults.speed })
      const reference = { x: p.x, z: 0, vx: p.vx, vz: 0, heading: Math.PI / 2 }
      const ground = frame === 'bastion' ? 8 : defaults.mechSpeed
      for (let tick = 0; tick < 78; tick++) {
        const input = { ...controls(), x: 1, transform: tick === 0 || tick === 39 }
        b.drive(p, input)
        const form = tick < 39 ? (tick + 1) / 39 : (77 - tick) / 39
        const blend = form * form * (3 - 2 * form)
        const speed = defaults.speed * (1 - blend) + ground * blend
        step(reference, input, { ...defaults, speed }, PILOT_TICK)
        expect(p.x).toBeCloseTo(reference.x, 6)
        expect(p.vx).toBeCloseTo(reference.vx, 6)
      }
    })
  it('slows Bastion only while its ground salvo is actually aiming', () => {
    const b = new Battle('pilot', 'bastion', 609236, 0, 'fixture'),
      p = b.player
    const hold = { ...controls(), x: 1, fire: true }
    Object.assign(p, { x: -30, z: 36, vx: 18 })
    loop(30, () => b.drive(p, hold))
    expect(p.vx).toBeCloseTo(18)
    expect(p.barrage.preparing).toBe(false)
    expect(p.focus).toBe(0)
    Object.assign(p, { down: true, form: 1, vx: 8 })
    p.hero.missileCooldown = 1
    loop(15, () => b.drive(p, hold))
    expect(p.vx).toBeCloseTo(8)
    expect(p.barrage.preparing).toBe(false)
    p.hero.missileCooldown = 0
    loop(60, () => b.drive(p, hold))
    expect(p.barrage.preparing).toBe(true)
    expect(p.vx).toBeCloseTo(8 * p.hero.bastionAimScale, 2)
    b.drive(p, { ...hold, transform: true })
    expect(p.barrage.preparing).toBe(false)
    expect(p.barrage.speedScale()).toBe(1)
    expect(p.focus).toBe(0)
    b.drive(p, { ...controls(), release: true })
    expect(p.salvo).toBe(0)
    expect(p.hero.missileCooldown).toBe(0)
  })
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

describe('Breakwater team tactics', () => {
  it('checks the clock and HQ margin before leaving for a last attack', () => {
    const b = new Battle('pilot', 'vanguard', 148548, 0, 'fixture')
    const h = b.ally
    b.match.elapsed = 408
    b.team(1).hq.hp = 490
    b.team(-1).hq.hp = 495
    Object.assign(h, { x: 35, z: 36 })
    h.collect = [new Troop(1, pt(36, 36), deck[1], 36)]
    h.collectUntil = 20
    b.decide(h)
    expect(h.intent).toBe('STRIKE HQ')
    expect(h.collect).toHaveLength(0)
    expect(b.canLand(h.goal)).toBe(true)
    b.team(1).hq.hp = 500
    b.decide(h)
    expect(h.intent).not.toBe('STRIKE HQ')
  })
  it('brings a commander into actual combat when a nearby human pilot is outnumbered', () => {
    for (const lane of lanes)
      for (const seed of [148548, 148557])
        for (const x of [12, 40, 50, 55])
          for (const form of [0, 1])
            for (const gap of [15, 35]) {
              const b = new Battle('pilot', 'vanguard', seed, 0, 'fixture'),
                p = b.player,
                h = b.ally
              const v = (b.lev = new Siege(1, lane))
              b.ticks = 6000
              b.next = 120
              b.phase = 'escort'
              Object.assign(b.round, { winner: 1, lane, landed: 75 })
              Object.assign(v, { x, z: lane, stage: 1, angle: Math.PI / 2, turret: Math.PI / 2 })
              for (const f of b.fleets) f.auto.fill(false)
              Object.assign(p, { x: x - 6, z: lane, form, down: !!form })
              Object.assign(h, { x: x - gap, z: lane + Math.sign(lane) })
              for (const [i, a] of b.aces.slice(2).entries())
                Object.assign(a, {
                  x: x + 9 + i * 4,
                  z: lane + Math.sign(lane) * (i * 4 - 2),
                  form: 1,
                  down: true,
                })
              b.tick()
              expect(h.intent).toBe('ESCORT')
              expect(b.canLand(h.goal)).toBe(true)
              loop(299, () => {
                const c = controls(),
                  d = dist(v, p)
                if (d > 7) {
                  c.x = (v.x - p.x) / d
                  c.z = (v.z - p.z) / d
                }
                b.tick(c)
              })
              expect(h.damage).toBeGreaterThan(0)
            }
  })
  it('splits threats with the pilot, releases a safe mid-lane escort, and screens the last turn', () => {
    const b = new Battle('pilot', 'vanguard', 148548, 0, 'fixture'),
      p = b.player,
      h = b.ally
    const v = (b.lev = new Siege(1, 36))
    Object.assign(v, { x: 8, z: 36, stage: 1, angle: Math.PI / 2 })
    Object.assign(p, { x: 3, z: 36, form: 1, down: true })
    Object.assign(h, { x: 16, z: 36 })
    b.objects = [...b.aces, v]
    b.decide(h)
    expect(h.intent).not.toBe('ESCORT')
    const [front, back] = b.aces.slice(2)
    Object.assign(front, { x: 18, z: 36, form: 1, down: true, aim: v })
    Object.assign(back, { x: 2, z: 36, form: 1, down: true, aim: v })
    p.aim = back
    b.decide(h)
    expect(h.guard).toBe(front)
    front.hp = back.hp = 0
    b.decide(h)
    expect(h.guard).toBeUndefined()
    expect(h.intent).not.toBe('ESCORT')
    v.x = 48
    p.x = 42
    b.decide(h)
    expect(h.intent).toBe('ESCORT')
    expect(h.goal.x).toBeGreaterThan(v.x)
  })
  it('uses a safe forward supply point for armored or fire squads, yielding to ground pressure', () => {
    for (const card of [1, 3]) {
      const b = new Battle('pilot', 'vanguard', 148548, 0, 'fixture'),
        h = b.ally
      b.ticks = 1800
      for (const post of b.posts) link(post)
      b.stations()
      Object.assign(h, { x: 27, z: 36 })
      b.troops = [0, 0, 0, card, card, 4].map((c, i) => new Troop(1, pt(29 + i, 36), deck[c], 36))
      b.objects = [...b.aces, ...b.troops]
      b.decide(h)
      expect(h.collect.filter((u) => u.card === deck[card])).toHaveLength(2)
      expect(h.cargoGoal!.x).toBeGreaterThan(70)
      h.collect = []
      b.post(36, 36).under = true
      b.decide(h)
      expect(h.collect).toHaveLength(0)
      expect(b.team(1).pushUntil).toBe(0)
    }
  })
  it('concentrates a paid wave with all stations linked without taking over human dispatch', () => {
    for (const role of ['commander', 'pilot'] as const) {
      const b = new Battle(role, 'vanguard', 148548, 0, 'fixture'),
        team = b.team(1)
      for (const post of b.posts) link(post)
      b.stations()
      team.auto.fill(false)
      for (let i = 0; i < 4; i++) {
        team.ready.push(deck[1])
        b.production(team)
      }
      const wave = b.troops.filter((u) => u.s === 1)
      expect(wave).toHaveLength(4)
      expect(wave.filter((u) => u.lane === wave[0].lane)).toHaveLength(role === 'pilot' ? 3 : 2)
      expect(team.spent).toBe(0)
    }
  })
  it('defends a moving Leviathan from a rear melee attacker on either lane', () => {
    // Spawn the escort ahead, above the hull or trailing. No ally or
    // tower can contribute damage to the escort's personal counter.
    for (const lane of lanes)
      for (const seed of [823537, 823546])
        for (const [x, z, off] of [
          [8, 36, 6],
          [8, 36, 0],
          [8, 36, -14],
          [18, 29, 0],
          [-49, 36, 5],
          [-57, 33, 0],
        ]) {
          const b = new Battle('pilot', 'vanguard', seed, 0, 'fixture')
          const p = b.player,
            h = b.aces[3],
            v = (b.lev = new Siege(-1, lane))
          const sign = Math.sign(lane),
            ramp = x === 18
          b.ticks = 4500
          b.next = 120
          b.phase = 'escort'
          Object.assign(b.round, { winner: -1, lane, landed: 70 })
          Object.assign(v, {
            x,
            z: sign * z,
            stage: ramp ? 0 : 1,
            angle: ramp ? (sign === 1 ? 0 : Math.PI) : -Math.PI / 2,
          })
          for (const a of [b.ally, b.aces[2]]) {
            a.hp = 0
            a.timer = 20
          }
          for (const f of b.fleets) f.auto.fill(false)
          Object.assign(p, { x: x + (ramp ? 0 : 6), z: sign * (z - (ramp ? 6 : 0)), form: 1, down: true })
          Object.assign(h, { x: x - off, z: sign * (z + 2), form: 0, down: false })
          loop(120, () => {
            const d = dist(v, p)
            const c = controls()
            if (d > 5.6) {
              c.x = (v.x - p.x) / d
              c.z = (v.z - p.z) / d
            }
            b.tick(c)
          })
          expect(p.damage).toBeGreaterThan(0)
          expect(h.guard).toBe(p)
          expect(h.damage).toBeGreaterThan(0)
          expect(hullGap(v, h)).toBeGreaterThanOrEqual(1.17)
          Object.assign(p, { x: 0, z: 0 })
          b.decide(h)
          expect(h.guard).toBeUndefined()
          expect(dist(h.goal, v)).toBeLessThan(12)
        }
  })
  it('covers a missing escort, fires past a decoy and ignores enemies that fly away', () => {
    const b = new Battle('pilot', 'vanguard', 823537, 0, 'fixture')
    const h = b.aces[2],
      v = (b.lev = new Siege(-1, 36)),
      p = b.player
    Object.assign(v, { x: 8, z: 36, stage: 1, angle: -Math.PI / 2 })
    Object.assign(h, { x: 15, z: 38 })
    Object.assign(p, { x: 17, z: 36, down: true, form: 1, aim: v })
    const decoy = new Troop(1, h, deck[0], 36)
    b.aces[3].retreat = true
    b.objects = [...b.aces, v, decoy]
    b.decide(h)
    expect(h.guard).toBe(p)
    expect(b.rank(h, p)).toBeLessThan(b.rank(h, decoy))
    Object.assign(p, { down: false, form: 0 })
    b.decide(h)
    expect(h.guard).not.toBe(p)
  })
  it('completes heavy combined arms with a replacement after losing a pickup', () => {
    const b = new Battle('pilot', 'vanguard', 823537, 0, 'fixture')
    b.ticks = 1800
    const h = b.aces[2],
      cards = b.team(-1).cards
    Object.assign(h, { x: 51, z: 36 })
    const add = (card: number, x: number) => {
      const u = new Troop(-1, pt(x, 36), cards[card], 36)
      b.troops.push(u)
      return u
    }
    const tank = add(1, 51),
      gun = add(2, 52),
      truck = add(4, 53)
    b.decide(h)
    expect(h.collect).toHaveLength(3)
    for (const u of [tank, gun]) {
      h.pickup = 0
      expect(b.load(h, u)).toBe(true)
    }
    truck.hp = 0
    for (let i = 0; i < 6; i++) add(0, 51 + i * 0.25)
    const spare = add(4, 56)
    b.decide(h)
    expect(h.collect).toEqual([spare])
    h.pickup = 0
    h.x = spare.x
    expect(b.load(h, spare)).toBe(true)
    expect(b.drop(h)).toBe(true)
    expect(b.team(-1).squad.report()).toHaveLength(0)
    loop(25, () => b.tick())
    expect(b.team(-1).squad.report()[0]?.core).toBe('combined')
    expect(b.report().pilots[2].airlifts[0]).toMatchObject({
      cargo: ['heavyTank', 'artillery', 'repair'],
      status: 'active',
    })
  })
  it('lands and deals damage with both defenders when a ground column reaches HQ', () => {
    // Same east and west defenses, both flanks. Start above the HQ roof
    // where transforming is illegal. Measure actual hits including salvos.
    const attacks = [
      [74, 8, 6, 1],
      [69, 12, 4, 1],
      [72, 9, 3, 0],
      [66, 8, 4, 2],
      [71, 10, 6, 1],
      [71, 0, 5, 1],
      [74, 10, 3, 1],
    ]
    for (const s of sides)
      for (const flank of sides)
        for (const [x, z, n, card] of attacks) {
          const b = new Battle('commander', 'vanguard', 7351, 0, 'script')
          const pair = b.aces.filter((h) => h.s === s)
          for (const a of b.aces) {
            if (a.s === s) Object.assign(a, pt(-81 * s, 0))
            else Object.assign(a, { hp: 0, timer: 10 })
          }
          for (const f of b.fleets) f.auto.fill(false)
          b.troops = Array.from({ length: n }, (_, i) =>
            Object.assign(
              new Troop(
                -s,
                pt(-s * (x - (i % 2)), flank * (z + Math.floor(i / 2) * 0.5)),
                deck[card],
                flank * 36,
              ),
              { stage: 3 },
            ),
          )
          const landed = new Set()
          loop(84, () => {
            b.tick()
            for (const h of pair) if (h.form === 1) landed.add(h)
          })
          expect(landed.size).toBe(2)
          loop(48, () => b.tick())
          for (const h of pair) expect(h.damage).toBeGreaterThan(0)
        }
  })
  it('deploys real cargo to relieve HQ before changing to ground combat', () => {
    const b = fixture(),
      h = b.ally
    const passenger = new Troop(1, h, deck[1], 36)
    b.troops = [passenger, ...[-1, 0, 1].map((d) => new Troop(-1, pt(-72, 9 + d), deck[1], 36))]
    expect(b.load(h, passenger)).toBe(true)
    h.cargoGoal = pt(74, 0)
    b.tick()
    expect(h.intent).toBe('DEFEND HQ')
    expect(h.down).toBe(true)
    expect(h.bay).toHaveLength(0)
    expect(passenger.carried).toBe(false)
    expect(passenger.fall).toBeGreaterThan(0)
    expect(b.canDrop(passenger)).toBe(true)
  })
  it('assigns a single responder with a legal firing position on both HQ diagonals', () => {
    for (const s of sides)
      for (const z of [-6, 6]) {
        const b = new Battle('pilot', 'vanguard', 7351, 0, 'script')
        const threat = new Troop(-s, pt(-75 * s, z), deck[1], 36)
        b.objects = [threat]
        const pair = b.aces.filter((a) => a.s === s)
        Object.assign(pair[0], { x: 0, z: -36 })
        for (const h of pair) b.decide(h)
        expect(pair.filter((h) => h.intent === 'DEFEND HQ')).toEqual([pair[1]])
        expect(b.canLand(pair[1].goal)).toBe(true)
        expect(dist(threat, pair[1].goal)).toBeLessThan(14)
        expect(clear(threat, pair[1].goal)).toBe(true)
      }
  })
  it('does not assume an airborne human is handling a ground raid', () => {
    const b = fixture(),
      attacker = new Troop(-1, pt(-73, 6), deck[1], 36)
    b.objects = [attacker]
    b.decide(b.ally)
    expect(b.ally.intent).toBe('DEFEND HQ')
    Object.assign(b.player, { down: true, form: 1 })
    b.decide(b.ally)
    expect(b.ally.intent).not.toBe('DEFEND HQ')
  })
  it('covers the opposite lane and supports a contested B instead of doubling a safe capture', () => {
    const b = fixture()
    Object.assign(b.player, { x: -36, z: 36 })
    b.decide(b.ally)
    expect(b.ally.goal.z).toBe(-36)
    b.phase = 'open'
    b.until = 15
    Object.assign(b.player, origin, { form: 1, down: true })
    b.decide(b.ally)
    expect(b.ally.intent).not.toBe('SECURE B')
    Object.assign(b.ally, { x: -3, z: 0, form: 1, down: true })
    b.decide(b.ally)
    expect(b.ally.intent).not.toBe('SECURE B')
    Object.assign(b.ally, { x: -60, z: -36, form: 0, down: false })
    Object.assign(b.aces[2], { x: 2, z: 1, form: 1, down: true })
    b.round.progress[1] = 5
    b.decide(b.ally)
    expect(b.ally.intent).toBe('SECURE B')
    b.until = 0.5
    b.decide(b.ally)
    expect(b.ally.intent).not.toBe('SECURE B')
  })
  it('does not commit the wing to a pickup while the human is building a squad', () => {
    const b = new Battle('pilot')
    b.ticks = 1800
    b.troops = [0, 0, 1].map((card, i) => new Troop(1, pt(-51 + i, -36), deck[card], -36))
    const own = new Troop(1, b.player, deck[0], 36)
    b.troops.push(own)
    expect(b.load(b.player, own)).toBe(true)
    b.decide(b.ally)
    expect(b.ally.collect).toHaveLength(0)
  })
  it('assembles a real trio, crosses the harbor, drops at HQ and stays to fight', () => {
    const b = new Battle('pilot', 'vanguard', 7351, 0, 'fixture')
    b.ticks = 1800
    const h = b.ally
    link(b.post(-36, -36), 1)
    for (const enemy of b.aces.slice(2)) Object.assign(enemy, { x: 14, z: 36 })
    b.troops = [0, 1, 4, 0].map((card, i) => new Troop(1, pt(-58 + i, -15), deck[card], -36))
    b.decide(h)
    expect(h.collect).toHaveLength(3)
    expect(h.cargoGoal && dist(h.cargoGoal, b.team(-1).hq)).toBeLessThan(10)
    for (let j = 0; j < 780 && !h.drops; j++) {
      b.ticks++
      b.drive(h, b.ai(h))
    }
    expect(h.drops).toBe(3)
    expect(h.bay).toHaveLength(0)
    expect(b.team(1).squad.active).toBeTruthy()
    expect(b.team(1).squad.seconds).toBe(0)
    expect(b.team(1).squadLead).toBe(h)
    b.decide(h)
    expect(h.intent).toBe('STRIKE HQ')
    expect(b.canLand(h.goal)).toBe(true)
    loop(25, () => b.tick())
    expect(b.team(1).squad.seconds).toBeGreaterThan(14)
    expect(b.team(1).squad.report()).toHaveLength(1)
  })
  it('does not replace a live squad on a normal second drop', () => {
    const b = fixture(),
      t = b.team(1)
    for (const pilot of [b.player, b.ally]) {
      for (let i = 0; i < 3; i++) {
        const u = new Troop(1, pilot, deck[0], 36)
        b.troops.push(u)
        pilot.pickup = 0
        expect(b.load(pilot, u)).toBe(true)
      }
      expect(b.drop(pilot)).toBe(true)
    }
    expect(t.squadLead).toBe(b.player)
    loop(25, () => b.tick())
    expect(t.squad.report()).toHaveLength(1)
    expect(b.troops.filter((u) => u.squad)).toHaveLength(3)
    t.squad.tick(16)
    expect(t.squad.active).toBeNull()
    expect(b.troops.filter((u) => u.squadUsed)).toHaveLength(3)
  })
})
