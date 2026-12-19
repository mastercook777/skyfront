import {harborPresets as presets} from '../operation'
declare const __SKYFRONT_VERSION__: string
import {
  approach,
  contest,
  defense,
  convoyOrder,
  closingStrike,
  pushLane,
  laneFor,
  liftGroup,
  liftPool,
  squadFor,
  supplyLane,
} from './tactics'
import { BattleReport } from '../battle-report'
import { Hero, heroDeckForFrame, baseHeroHP, type HeroFrame } from '../hero'
import { Match, respawnSeconds, HQ_HP } from '../match'
import { HQ_X } from '../map'
import { unitCatalog, type Card } from '../army'
import { warPhase } from '../war'
import { LastStand } from '../last-stand'
import { launchZone, platformAt, landingTime, ease } from './shuttle'
import { contact, displace, hullGap } from './hull'
import { hqRepairZone, tickProduction, balancedChoice } from '../operations'
import { SquadBay, planSquad, squadCapture, type SquadPlan } from '../squad'
import { canCapture, capturePower, OUTPOST_CAPTURE_RADIUS } from '../capture'
import { HELICOPTER_ALTITUDE, canTarget, isAir, isArmor, unitDamage, airGunTarget, AIR_GUN } from '../air'
import { defaults, PILOT_TICK as dt, step } from '../sim'
import { RetreatController } from '../astra/backstep'
import { FIELD_PICKUP_RADIUS } from '../tactical-airlift'
import {
  type P,
  pt,
  dist,
  advance,
  cruiseAt,
  onPlatform,
  detour,
  clamp,
  land,
  clear,
  id,
  origin,
  places,
  sides,
  name,
  lanes,
} from './map'

export const CRUISE = defaults.altitude
export const altitude = (form: number, cruise = CRUISE) => cruise * (1 - form * form * (3 - 2 * form))
export const rules = {
  income: [22, 25, 27, 28, 29],
  funds: 420,
  link: 12,
  pad: 4.2,
  repair: 12,
  vehicle: 0.03,
  gunHP: 55,
  gunRange: 9,
  rebuild: 30,
  leviathan: { hp: 690, speed: 3, range: 21, charge: 2.6, cycle: 5.8, damage: 154, defense: 6 },
  first: 55,
  period: 75,
  window: 25,
}
const L = rules.leviathan
export type Job = 'commander' | 'pilot'
type Kind = 'hero' | 'unit' | 'gun' | 'hq' | 'leviathan'
export const controls = () => ({
  x: 0,
  z: 0,
  transform: false,
  load: false,
  drop: false,
  fire: false,
  release: false,
  active: false,
  aim: NaN,
})
export type Input = ReturnType<typeof controls>
export {presets}
const noLanding = 'No landing • move over clear deck'
const salvoLock = 'Takeoff locked during salvo'
const toward = (a: P, b: P) => Math.atan2(b.x - a.x, b.z - a.z)
const near = (a: P, b: P, r: number) =>
  Math.abs(a.x - b.x) <= r && Math.abs(a.z - b.z) <= r && dist(a, b) <= r
const dec = (n: number) => (Math.max(0, n - dt) < 1e-7 ? 0 : n - dt)
export class Body {
  hp: number
  x: number
  z: number
  angle: number
  cd = 0
  aim?: Body
  hit = 0
  distance = 0
  repair = 0
  cool = 0
  shield = 0
  immune = 0
  fall = 0
  carried = false
  constructor(
    public kind: Kind,
    public s: number,
    p: P,
    public max: number,
  ) {
    this.x = p.x
    this.z = p.z
    this.hp = max
    this.angle = (s * Math.PI) / 2
  }
  get air() {
    return false
  }
  get alive() {
    return this.hp > 0 && !this.carried && !this.fall
  }
  get y(): number {
    return this.air
      ? 5
      : this.kind === 'hero'
        ? 2.6
        : this.kind === 'hq'
          ? 3
          : this.kind === 'leviathan'
            ? 2.1
            : 1
  }
  move(q: P, d: number) {
    const p = advance(this, q, d)
    this.angle = toward(this, q)
    this.distance += dist(p, this)
    Object.assign(this, p)
  }
}
export class Troop extends Body {
  squad?: SquadPlan
  squadUsed = false
  lastLift = -99
  offset = 0
  stage = 0
  fresh = true
  path: P[] = []
  routeWait = 0
  constructor(
    s: number,
    p: P,
    public card: Card,
    public lane: number,
  ) {
    super('unit', s, p, card.hp)
  }
  get root() {
    return { position: this }
  }
  get air() {
    return isAir(this.card.id)
  }
  get y() {
    return this.air ? cruiseAt(this, HELICOPTER_ALTITUDE) : super.y
  }
}
export class Ace extends Body {
  blade: Melee
  hero: Hero
  form = 0
  down = false
  vx = 0
  vz = 0
  deaths = 0
  kills = 0
  frags = 0
  damage = 0
  drops = 0
  sorties: { at: number; x: number; z: number; cargo: string[]; plan: string | null; status: string }[] = []
  timer = 0
  bay: Troop[] = []
  pickup = 0
  intent = 'DEPLOY'
  goal: P = origin
  think = 0
  retreat = false
  focus = 0
  salvo = 0
  equipment = new Equipment()
  readonly backstep = new RetreatController()
  get heading() {
    return this.angle
  }
  set heading(value: number) {
    this.angle = value
  }
  gatling = new GatlingCycle()
  allocation = new SalvoAllocation<Body>()
  eligible: Body[] = []
  cues: Cue[] = []
  scan = new LockOnWeapon<Body>({
    ready: () => this.alive && !this.hero.missileCooldown,
    candidates: () => this.eligible,
    capacity: () => this.hero.missileProfile.targets,
    fire: (targets) => {
      this.locks = targets
    },
    cue: (kind) =>
      this.cues.push(kind === 'scan' ? 'missileScan' : kind === 'full' ? 'missileFull' : 'missileLock'),
    empty: () => {},
  })
  barrage = new FullSalvoWeapon(
    () => this.salvoReady,
    (kind) => this.cues.push(kind === 'prepare' ? 'missileScan' : 'missileFull'),
    () => this.hero.bastionAimScale,
  )
  slash = -1
  casting = false
  locks: Body[] = []
  guard?: Body
  cargoGoal?: P
  collect: Troop[] = []
  collectUntil = 0
  liftAt = 12
  supportUntil = 0
  lastShift = -10
  life = 0
  constructor(
    s: number,
    public job: Job,
    public frame: HeroFrame,
    rng: () => number,
  ) {
    super('hero', s, pt(-71 * s, job === 'pilot' ? 4 : -4), baseHeroHP(frame))
    this.blade = new Melee(frame === 'bastion' ? bastionMelee : vanguardMelee)
    this.hero = new Hero(
      rng,
      heroDeckForFrame(frame).filter((c) => c.id !== 'reinforce'),
    )
  }
  get air() {
    return this.form !== 1
  }
  get floorY() {
    return this.form === 1 ? 0 : altitude(this.form, cruiseAt(this))
  }
  get y() {
    return this.floorY + 2.5 * this.form
  }
  get salvoReady() {
    return this.alive && this.down && !this.air && !this.salvo && !this.hero.missileCooldown
  }
  get heavy() {
    return this.frame === 'bastion'
  }
  get capacity() {
    return 3 + Number(this.hero.has('cargo'))
  }
  choose(i: number) {
    const c = this.hero.offers[i]
    if (c && this.hero.choose(c.id)?.id === 'armor') {
      this.max += 25
      if (this.hp) this.hp += 25
    }
  }
}
export class Station {
  key: string
  owner = 0
  meter = 0
  safe = 0
  link = false
  under = false
  jam = false
  live = false
  armed = false
  rebuild = 0
  gun: Body
  pad: P
  stats = { first: 0, linked: 0, cuts: 0, offline: 0, spawns: 0, repaired: 0, captures: [0, 0] }
  constructor(
    public x: number,
    public z: number,
  ) {
    this.key = id(x, z)
    this.pad = pt(x, (z * 46) / 36)
    this.gun = new Body('gun', 0, pt(x + Math.sign(x) * 4, z - Math.sign(z) * 3), rules.gunHP)
    this.gun.hp = 0
  }
}
export class Fleet {
  cash = rules.funds
  income = 22
  earned = 0
  spent = 0
  hq: Body
  cards: Card[]
  auto: boolean[]
  ready: Card[] = []
  jobs: { card: Card; remaining: number }[] = []
  stand = new LastStand()
  squad = new SquadBay()
  squadLead?: Ace
  pendingDrop?: Ace['sorties'][number]
  built = 0
  deployed = 0
  transfers = 0
  seq = 0
  pressure = 0
  lastHit = -10
  lean: number
  pushUntil = 0
  pushLane = 0
  constructor(
    public s: number,
    preset: number | readonly Card[],
    seed: number,
  ) {
    this.cards = typeof preset !== 'number' ? [...preset] : presets[preset].map((k) => unitCatalog.find((c) => c.id === k)!)
    this.auto = this.cards.map(() => true)
    this.hq = new Body('hq', s, pt(-81 * s, 0), HQ_HP)
    this.lean = lanes[(seed >>> (s === 1 ? 0 : 2)) & 1]
  }
}
export class Siege extends Body {
  stage = 0
  charge = 0
  brace = 0
  recoil = 0
  turret: number
  secondary?: Body
  constructor(
    s: number,
    public lane: number,
  ) {
    super('leviathan', s, pt(-18 * s, Math.sign(lane) * 23), L.hp)
    this.turret = this.angle = lane < 0 ? Math.PI : 0
  }
}
export class Round {
  progress = [0, 0]
  participants: string[] = []
  winner = 0
  lane = 0
  routedBy: 'commander' | 'ai' | '' = ''
  landed = 0
  firstShot = 0
  atHQ = 0
  damage = 0
  hqDamage = 0
  killed = 0
  end = 0
  constructor(public open: number) {}
}
type Phase = 'idle' | 'warning' | 'open' | 'route' | 'landing' | 'escort'
export type Cue =
  | 'gun'
  | 'shell'
  | 'rocket'
  | 'slash'
  | 'heal'
  | 'blast'
  | 'wreck'
  | 'charge'
  | 'rail'
  | 'horn'
  | 'ramp'
  | 'swing'
  | 'aa'
  | 'sweep'
  | 'deploy'
  | 'touchdown'
  | 'capture'
  | 'missileScan'
  | 'missileFull'
  | 'missileLock'
  | 'brace'
  | 'respawn'
  | 'step'
export type Effect = {
  source?: Body
  target?: Body
  heading: number
  lane: number
  kind: Cue
  a: P
  b: P
  y: number
  h: number
  side: number
  duration: number
}
const copy = (p: P) => pt(p.x, p.z)
export class Battle {
  ledger = new BattleReport()
  secured = 0
  lost = 0
  postSeconds = [0, 0]
  match = new Match()
  ticks = 0
  aces: Ace[] = []
  troops: Troop[] = []
  posts = places.map((p) => new Station(p.x, p.z))
  fleets: Fleet[]
  player: Ace
  ally: Ace
  rounds: Round[] = []
  round = new Round(55)
  phase: Phase = 'idle'
  next = 45
  until = 45
  lev?: Siege
  objects: Body[] = []
  effects: Effect[] = []
  bullets: {
    a: Body
    b: Body
    at: number
    dmg: number
    life: number
    launch: number
    lane: number
    sent: boolean
  }[] = []
  hits: { a: Body; b: Body; dmg: number }[] = []
  message = ''
  priority = 0
  expires = 0
  firstContact = 0
  missions: Record<string, number> = {}
  gunEnabled = true
  rng: () => number
  constructor(
    public role: Job = 'commander',
    public frame: HeroFrame = 'vanguard',
    public seed = 7351,
    public deck = 0,
    public mode: 'normal' | 'script' | 'fixture' = 'normal',
    lineup?: readonly Card[],
  ) {
    let state = seed >>> 0
    this.rng = () => (state = (Math.imul(1664525, state) + 1013904223) >>> 0) / 4294967296
    this.fleets = sides.map((s) => new Fleet(s, s === 1 ? (lineup ?? deck) : seed % 3, seed))
    for (const s of sides)
      for (const job of ['commander', 'pilot'] as const) {
        const chassis =
          s === 1
            ? job === role
              ? frame
              : frame === 'bastion'
                ? 'vanguard'
                : 'bastion'
            : (job === 'pilot') === !!(seed & 8)
              ? 'bastion'
              : 'vanguard'
        this.aces.push(new Ace(s, job, chassis, this.rng))
      }
    this.player = this.aces[role === 'commander' ? 0 : 1]
    this.ally = this.aces[role === 'commander' ? 1 : 0]
  }
  get time() {
    return this.ticks / 60
  }
  team(s: number) {
    return this.fleets[s === 1 ? 0 : 1]
  }
  count(s: number) {
    return this.posts.filter((p) => p.owner === s).length
  }
  post(x: number, z: number) {
    return this.posts.find((p) => p.x === x && p.z === z)!
  }
  say(text: string, priority = 1) {
    if (this.time < this.expires && (priority < this.priority || text === this.message)) return
    this.message = text
    this.priority = priority
    this.expires = this.time + 3
  }
  fx(kind: Cue, a: P, b: P = a, duration = 0.15, lane = 0) {
    if (this.mode === 'script') return
    this.effects.push({
      kind,
      lane,
      source: a instanceof Body ? a : undefined,
      target: b instanceof Body ? b : undefined,
      heading: a instanceof Body ? a.angle : 0,
      a: copy(a),
      b: copy(b),
      side: a instanceof Body ? a.s : 0,
      y: a instanceof Body ? a.y : 1,
      h: b instanceof Body ? b.y : 1,
      duration,
    })
  }
  stations() {
    for (const p of this.posts) {
      const units = this.troops.filter((u) => u.alive && !u.air && near(u, p, OUTPOST_CAPTURE_RADIUS))
      const a = units.filter((u) => u.s === 1),
        b = units.filter((u) => u.s === -1)
      if (!a.length || !b.length) {
        const n = squadCapture(a, capturePower(a)) - squadCapture(b, capturePower(b))
        p.meter = n
          ? clamp(p.meter + (n * dt) / 5, -1, 1)
          : p.meter + (p.owner - p.meter) * dt * (p.owner ? 0.6 : 0.2)
        const owner =
          Math.abs(p.meter) >= 1 - 1e-7 ? Math.sign(p.meter) : p.owner * p.meter <= 1e-7 ? 0 : p.owner
        if (owner !== p.owner) {
          if (p.link) p.stats.cuts++
          if (p.owner === 1) this.lost++
          if (owner === 1) this.secured++
          p.owner = owner
          if (owner) this.fx('capture', p)
          p.safe = p.rebuild = 0
          p.link = p.armed = false
          p.gun.hp = 0
          p.gun.s = owner
          p.gun.aim = undefined
          p.gun.cd = 0
          if (owner) {
            const unit = units.find((u) => u.s === owner && canCapture(u.card.id))
            if (unit) this.ledger.add(name(owner), unit.card.id, 'captures')
            p.stats.first ||= this.time
            p.stats.captures[owner === 1 ? 0 : 1]++
          }
        }
      }
      p.under = !!p.owner && units.some((u) => u.s !== p.owner)
      p.safe = !p.owner || p.under ? 0 : Math.min(12, p.safe + dt)
      p.jam = [...this.troops, ...this.aces].some(
        (o) => o.s !== p.owner && o.alive && !o.air && near(o, p.pad, rules.pad),
      )
    }
    // Both near stations commit before the far stations read their supply.
    for (const far of [false, true])
      for (const p of this.posts) {
        if (!p.owner) {
          p.live = false
          continue
        }
        if (p.x * p.owner > 0 !== far) continue
        const upstream =
          !far || this.posts.some((q) => q.z === p.z && q.x === -p.x && q.owner === p.owner && q.link)
        const old = p.link
        p.link = upstream && p.safe >= rules.link - 1e-7
        if (p.link && !old) {
          p.stats.linked ||= this.time
        }
        if (!p.link && old) {
          p.stats.cuts++
        }
        if (!p.link && p.armed) p.stats.offline += dt
        if (p.link && !p.gun.hp) {
          p.rebuild += dt
          if (!p.armed || p.rebuild >= rules.rebuild - 1e-7) {
            p.armed = true
            p.gun.hp = rules.gunHP
            p.rebuild = 0
          }
        } else p.rebuild = 0
        p.live = this.gunEnabled && p.armed && upstream && !!p.gun.hp
      }
    for (const t of this.fleets) t.income = rules.income[this.count(t.s)]
  }
  repair() {
    for (const o of [...this.aces, ...this.troops]) {
      o.repair = 0
      if (!o.alive || o.hp >= o.max || (o instanceof Troop && !isArmor(o.card.id))) continue
      const pad =
        !o.air && this.posts.find((p) => p.link && !p.jam && p.owner === o.s && near(p.pad, o, rules.pad))
      const hq = o instanceof Ace && hqRepairZone(o.x + o.s * (81 - HQ_X), o.z, o.s === 1 ? 1 : -1)
      const rate = hq ? 18 : pad ? (o instanceof Ace ? rules.repair : o.max * rules.vehicle) : 0
      o.repair = Math.min(o.max - o.hp, rate * dt)
      o.hp += o.repair
      if (pad) pad.stats.repaired += o.repair
    }
    for (const truck of this.troops) {
      if (!truck.alive || truck.card.id !== 'repair') continue
      const ally = this.troops
        .filter(
          (u) =>
            u !== truck &&
            u.alive &&
            u.s === truck.s &&
            !u.air &&
            u.hp < u.max &&
            dist(u, truck) < truck.card.range,
        )
        .sort((a, b) => a.hp / a.max - b.hp / b.max)[0]
      truck.aim = ally
      if (!ally || truck.cd) continue
      const gain = Math.min(8, ally.max - ally.hp)
      ally.hp += gain
      truck.cd = truck.card.interval / (truck.squad?.repairRate ?? 1)
      this.ledger.add(name(truck.s), 'repair', 'healing', gain)
      this.fx('heal', truck, ally)
    }
  }
  pressure(s: number, z: number) {
    let n = 0
    for (const u of this.troops)
      if (u.alive && u.lane === z) n += (u.s === s ? 1 : -1) * (u.hp / u.max) * (isArmor(u.card.id) ? 2 : 1)
    return n
  }
  dispatch(t: Fleet, card: Card, z: number, home = false) {
    const s = t.s
    const options =
      home || isAir(card.id)
        ? []
        : [this.post(36 * s, z), this.post(-36 * s, z)].filter(
            (p) =>
              p.link &&
              p.owner === s &&
              !p.under &&
              !this.troops.some((u) => u.s !== s && u.alive && !u.air && near(u, p, 5.7)),
          )
    for (const p of [...options, null]) {
      const start = p ? pt(p.x - 7 * s, z) : pt(-71 * s, Math.sign(z) * 10)
      if (p && this.troops.some((u) => u.s !== s && u.alive && !u.air && near(u, start, 3))) continue
      for (const offset of [0, 2, -2, 3.8, -3.8]) {
        const a = pt(start.x, start.z + offset)
        if (
          !isAir(card.id) &&
          (!land(a) ||
            this.troops.some((u) => u.alive && !u.air && near(a, u, u.s === s ? 1.4 : 3)) ||
            this.aces.some((h) => h.alive && !h.air && near(a, h, 2)) ||
            (this.lev && hullGap(this.lev, a) < 1.1))
        )
          continue
        const u = new Troop(s, a, card, z)
        u.offset = ((t.deployed % 5) - 2) * 1.38
        u.stage = p ? 1 : 0
        this.troops.push(u)
        this.ledger.add(name(s), card.id, 'dispatch')
        if (p) p.stats.spawns++
        t.deployed++
        return true
      }
    }
    return false
  }
  production(t: Fleet) {
    const s = t.s,
      own = this.troops.filter((u) => u.s === s),
      phase = warPhase(this.time)
    t.cash += t.income * dt
    t.earned += t.income * dt
    t.squad.tick(dt)
    if (t.pendingDrop && (t.squad.seconds > 0 || !t.squad.active)) {
      t.pendingDrop.status = t.squad.active ? 'active' : 'interrupted'
      t.pendingDrop = undefined
    }
    while (t.jobs.length < phase.bays && own.length + t.ready.length + t.jobs.length < phase.cap) {
      const list = t.cards.filter((c, i) => t.auto[i])
      const card =
        t.built + t.jobs.length < 2
          ? (list.find((c) => c.id === 'infantry') ?? list[0])
          : balancedChoice(
              list,
              ({ id: k }) =>
                own.filter((u) => u.card.id === k).length +
                t.jobs.filter((j) => j.card.id === k).length +
                t.ready.filter((c) => c.id === k).length,
            )
      if (!card || card.cost > t.cash) break
      t.jobs.push({ card, remaining: card.time })
      t.cash -= card.cost
      t.spent += card.cost
    }
    const done = tickProduction(t.jobs, dt, phase.bays)
    for (const c of done) this.ledger.add(name(s), c.id, 'built')
    t.ready.push(...done)
    t.built += done.length
    const shift = (o: P) => pt(o.x + s * (81 - HQ_X), o.z)
    const forces = (sign: number) =>
      this.troops
        .filter((u) => u.s === sign)
        .map((u) => ({
          card: u.card,
          fall: u.fall,
          hp: u.hp,
          carried: u.carried,
          root: { position: shift(u) },
        }))
    const foe = this.aces.find((h) => h.s !== s && h.alive && near(h, t.hq, 18))
    const release = t.stand.update(
      dt,
      t.hq.hp,
      s === 1 ? -1 : 1,
      forces(s),
      forces(-s),
      t.ready.length,
      foe ? shift(foe) : null,
    )
    if (t.stand.holding) return
    let count = 0
    while (t.ready.length) {
      const card = t.ready[0],
        z = t.lean * (t.seq % 2 ? -1 : 1)
      let lane = z
      const focus =
        !release &&
        (this.mode === 'script' || s !== this.player.s || this.role === 'pilot') &&
        pushLane(this, s)
      if (focus) lane = t.seq % 4 === 3 ? -focus : focus
      else if (t.seq > 2 && t.seq % 3 === 0) {
        if (this.lev) lane = this.lev.lane
        else if (Math.abs(this.pressure(s, 36) - this.pressure(s, -36)) > 2)
          lane = this.pressure(s, 36) < this.pressure(s, -36) ? 36 : -36
      }
      if (!this.dispatch(t, card, lane, release)) break
      t.ready.shift()
      t.seq++
      count++
    }
    if (release) t.stand.released(count)
  }
  load(h: Ace, wanted?: Troop) {
    if (h.form || h.down || h.pickup || !h.alive || h.bay.length >= h.capacity) return false
    const u = this.troops
      .filter(
        (u) =>
          u.alive && u.s === h.s && !u.air && (!wanted || wanted === u) && near(u, h, FIELD_PICKUP_RADIUS),
      )
      .sort((a, b) => dist(h, a) - dist(h, b))[0]
    if (!u) return false
    this.team(h.s).squad.recover(u)
    u.carried = true
    if (h === this.player) this.expires = this.time
    u.lastLift = this.time
    h.bay.push(u)
    this.ledger.add(name(h.s), u.card.id, 'loaded')
    this.fx('deploy', h)
    h.pickup = h.bay.length === 1 ? 0.24 : 0.12
    return true
  }
  drop(h: Ace) {
    if (!h.alive || h.down || h.form || !h.bay.length || !this.canDrop(h)) return false
    const t = this.team(h.s),
      cargo = h.bay,
      slots = new Map(cargo.map((u, i) => [i, u])),
      plan = planSquad(
        cargo.map((u) => u.card),
        slots,
      )
    for (const [i, u] of slots) {
      const p = pt(h.x + (i % 2 ? 1 : -1) * 1.2, h.z + (i < 2 ? -1 : 1) * 1.2)
      u.path = []
      u.routeWait = 0
      Object.assign(u, this.canDrop(p) ? p : copy(h))
      u.carried = false
      u.fall = Math.max(0.5, CRUISE - 1) / 12
      u.lastLift = this.time
      u.lane = h.z >= 0 ? 36 : -36
      u.stage = u.x * h.s < -46 ? 0 : u.x * h.s > 55 ? 2 : 1
      if (h.hero.has('shield')) {
        u.shield = 25
        u.cool = 5
      }
      this.ledger.add(name(h.s), u.card.id, u.fresh ? 'freshDrop' : 'transfer')
      if (u.fresh) {
        h.drops++
        u.fresh = false
      } else t.transfers++
    }
    this.fx('deploy', h)
    const available = !t.squad.active
    t.squad.unload(plan, slots)
    const forming = available && plan && t.squad.active === plan
    if (forming) t.squadLead = h
    h.sorties.push({
      at: Math.round(this.time * 10) / 10,
      x: Math.round(h.x),
      z: Math.round(h.z),
      cargo: cargo.map((u) => u.card.id),
      plan: plan?.name ?? null,
      status: forming
        ? 'forming'
        : !available
          ? 'busy'
          : cargo.length < 3
            ? 'partial'
            : cargo.some((u) => u.squadUsed)
              ? 'spent'
              : 'no-recipe',
    })
    if (forming) t.pendingDrop = h.sorties[h.sorties.length - 1]
    h.bay = []
    h.cargoGoal = undefined
    h.collect = []
    h.liftAt = this.time + 19
    if (h === this.player && !forming) this.say('Drop confirmed')
    return true
  }
  select(z: number, auto = false) {
    if (this.phase !== 'route' || !lanes.includes(z)) return
    if (!auto && (this.role !== 'commander' || this.round.winner !== 1)) return
    this.round.routedBy = auto ? 'ai' : 'commander'
    this.phase = 'landing'
    this.round.lane = z
    this.until = this.time + 10
    this.fx('horn', origin)
  }
  best(s: number) {
    return supplyLane(this, s)
  }
  event() {
    const t = this.time
    if (t >= this.next && this.next + 10 <= 420) {
      this.next += rules.period
      if (this.phase === 'idle') {
        this.phase = 'warning'
        this.until = t + 10
        this.round = new Round(this.until)
        this.rounds.push(this.round)
      }
    }
    const r = this.round
    if (this.phase === 'warning' && t >= this.until) {
      this.phase = 'open'
      this.until = t + 25
      return
    }
    if (this.phase === 'open') {
      const present = this.aces.filter((h) => h.alive && !h.air && h.down && near(h, origin, 8))
      for (const h of present) {
        const key = name(h.s) + '-' + h.job
        if (!r.participants.includes(key)) r.participants.push(key)
      }
      if (present.length && present.every((h) => h.s === present[0].s)) {
        const s = present[0].s,
          i = s === 1 ? 0 : 1
        r.progress[i] += dt
        if (r.progress[i] >= 8 - 1e-7) {
          r.progress[i] = 8
          r.winner = s
          this.phase = 'route'
          this.until = t + 5
        }
      }
      if (!r.winner && t >= this.until) {
        r.end = t
        this.phase = 'idle'
      }
    } else if (
      this.phase === 'route' &&
      (t >= this.until || this.role === 'pilot' || r.winner === -1 || this.mode === 'script')
    )
      this.select(this.best(r.winner), true)
    else if (this.phase === 'landing') {
      if (Math.round((this.until - t) * 60) === 277) this.fx('ramp', this.platform)
      if (t >= this.until) {
        this.phase = 'escort'
        r.landed = t
        this.lev = new Siege(r.winner, r.lane)
        this.fx('horn', this.lev)
      }
    }
  }
  enemies(o: Body, r: number) {
    return this.objects.filter(
      (b) => b.s !== o.s && b.alive && (b instanceof Siege ? hullGap(b, o) <= r : near(o, b, r)),
    )
  }
  hit(a: Body, b: Body, dmg: number, kind: Cue = 'gun') {
    if (!b.alive) return
    // Protection blocks damage but not a real muzzle discharge.
    if (b.immune && !(kind === 'gun' && a instanceof Ace)) return
    if (!b.immune) this.hits.push({ a, b, dmg })
    this.fx(kind, a, b, kind === 'rail' ? 0.38 : kind === 'gun' ? 0.085 : 0.17)
  }
  volley(a: Ace, b: Body, dmg: number, delay: number, lane = 0) {
    const launch = this.ticks + Math.round(delay * 60)
    this.bullets.push({
      a,
      b,
      dmg,
      at:
        launch +
        Math.round(
          60 *
            (a.heavy
              ? 0.66 + (lane % 3) * 0.035
              : 0.6 + (4.8 + Math.floor(lane / Math.max(1, a.locks.length)) * 1.6) * 0.045),
        ),
      launch,
      lane,
      sent: false,
      life: b instanceof Ace ? b.life : 0,
    })
  }
  resolve() {
    for (const q of this.bullets) {
      if (!q.sent && this.ticks >= q.launch) {
        q.sent = true
        this.fx('rocket', q.a, q.b, (q.at - q.launch) / 60, q.lane)
      }
      if (this.ticks === q.at && q.b.alive && (!(q.b instanceof Ace) || q.b.life === q.life) && !q.b.immune) {
        this.hits.push(q)
      }
    }
    this.bullets = this.bullets.filter((q) => q.at > this.ticks && (q.sent || q.a.alive))
    for (const { a, b, dmg } of this.hits) {
      if (!b.hp) continue
      let n = dmg * (b instanceof Troop ? (b.squad?.damageTaken ?? 1) : 1)
      const blocked = Math.min(n, b.shield)
      b.shield -= blocked
      n = Math.min(n - blocked, b.hp)
      if (a instanceof Troop) {
        if (b.kind === 'hq') this.ledger.add(name(a.s), a.card.id, 'hq', n)
        else this.ledger.hit(name(a.s), a.card.id, b.hp, b.hp - n, blocked, 0, b.air, b instanceof Troop)
      }
      b.hp -= n
      b.hit = 0.12
      if (!this.firstContact) this.firstContact = this.time
      if (a instanceof Ace) a.damage += n
      if (a instanceof Siege) {
        this.round.damage += n
        if (b.kind === 'hq') this.round.hqDamage += n
      }
      if (b.kind === 'hq') {
        this.match.damage(
          name(b.s),
          n,
          a.kind === 'hero' ? 'hero' : a instanceof Troop ? (a.air ? 'helicopter' : 'ground') : 'other',
        )
        const team = this.team(b.s)
        team.lastHit = this.time
      }
      if (b.hp > 0) continue
      if (b instanceof Troop) this.ledger.add(name(b.s), b.card.id, 'lost')
      if (a instanceof Ace) {
        a.kills++
        if (b instanceof Ace) a.frags++
      }
      this.fx(b instanceof Siege || b instanceof Ace ? 'wreck' : 'blast', b)
      if (b instanceof Ace) {
        b.timer = respawnSeconds(b.hero.level)
        b.deaths++
        b.life++
        b.salvo = b.focus = 0
        b.slash = -1
        b.scan.cancel()
        b.barrage.reset()
        b.gatling.reset()
        b.backstep.reset()
        b.blade.reset()
        b.equipment.reset()
        b.aim = undefined
        b.guard = undefined
        b.locks = []
        b.eligible = []
        b.supportUntil = 0
        b.collect = []
        b.cargoGoal = undefined
        for (const u of b.bay) {
          this.ledger.add(name(u.s), u.card.id, 'cargoLost')
          u.hp = 0
        }
        b.bay = []
      } else if (b instanceof Siege) {
        this.phase = 'idle'
        this.round.killed = this.round.end = this.time
        this.lev = undefined
      }
    }
    this.bullets = this.bullets.filter((q) => q.sent || q.a.hp > 0)
    this.hits.length = 0
    this.troops = this.troops.filter((u) => u.hp > 0)
  }
  siege(v: Siege) {
    const hq = this.team(-v.s).hq,
      nearby = this.enemies(v, L.range).filter((q) => !q.air)
    const threat =
      nearby.find((q) => q.kind === 'hq') ?? nearby.find((q) => q.kind === 'gun' && q.x * v.s > 0)
    if (nearby.includes(hq)) this.round.atHQ ||= this.time
    v.secondary = nearby.filter((q) => near(v, q, 10)).sort((a, b) => dist(v, a) - dist(v, b))[0]
    if (v.secondary && !v.cool) {
      v.cool = 0.65
      this.hit(v, v.secondary, L.defense)
    }
    v.recoil = dec(v.recoil)
    if (v.charge && (!v.aim?.alive || !near(v, v.aim, L.range + 2))) v.charge = 0
    if (!v.charge && threat && !v.cd) {
      v.aim = threat
      v.charge = L.charge
      this.fx('charge', v)
    }
    v.brace = clamp(v.brace + dt * (v.charge || v.recoil ? 1.8 : -1.9))
    if (v.charge && v.aim) {
      const delta = toward(v, v.aim) - v.turret
      v.turret += clamp(Math.atan2(Math.sin(delta), Math.cos(delta)), -dt * 2.15, dt * 2.15)
      v.charge = dec(v.charge)
      if (!v.charge) {
        this.round.firstShot ||= this.time
        v.cd = L.cycle - L.charge
        v.recoil = 0.65
        this.hit(v, v.aim, L.damage, 'rail')
        for (const q of nearby) if (q !== v.aim && near(v.aim, q, 5)) this.hit(v, q, 42, 'blast')
      }
    } else if (!v.brace && !near(hq, v, L.range)) {
      const path = [
        pt(v.x < 0 && v.stage === 0 ? -18 : 18, v.lane),
        pt(55 * v.s, v.lane),
        pt(71 * v.s, Math.sign(v.lane) * 10),
        hq,
      ]
      const dest = path[v.stage]
      const target = toward(v, dest)
      const delta = Math.atan2(Math.sin(target - v.angle), Math.cos(target - v.angle))
      if (Math.abs(delta) > 0.045) v.angle += clamp(delta, -dt * 2.6, dt * 2.6)
      else v.move(dest, L.speed * dt)
      const slew = v.angle - v.turret
      v.turret += clamp(Math.atan2(Math.sin(slew), Math.cos(slew)), -dt * 2.15, dt * 2.15)
      if (dist(dest, v) < 0.01) v.stage++
    }
  }
  ground(u: Troop) {
    const { s, lane: z, card: c } = u,
      hq = this.team(-s).hq
    const target = this.enemies(u, c.range)
      .filter((b) => (u.air || c.id === 'artillery' || b.air || clear(u, b)) && canTarget(c.id, b.air))
      .sort((a, b) => this.rank(u, a) - this.rank(u, b))[0]
    if (c.id === 'repair' && u.aim) return
    u.aim = target
    if (c.id === 'heavyTank' && !u.cool) {
      const air = this.enemies(u, 10).find((b) => b.air)
      if (air) {
        this.hit(u, air, 10, 'aa')
        u.cool = 2.2
      }
    }
    if (target && c.damage && !u.cd) {
      const aura = this.aces.some((h) => h.alive && h.s === s && h.hero.has('aura') && near(h, u, 12))
      u.cd = c.interval / (aura ? 1.15 : 1) / (u.squad?.rate ?? 1)
      this.hit(
        u,
        target,
        unitDamage(c.damage, c.id, target.air, target instanceof Troop ? target.card.id : target.kind),
        // The helicopter uses the guided launcher, not its legacy cannon card.
        c.id === 'helicopter' ? 'rocket' : c.damage >= 9 ? 'shell' : 'gun',
      )
    }
    const mark = this.posts
      .filter((p) => p.z === z && p.owner !== s && p.x * s >= u.x * s - 6)
      .sort((a, b) => (a.x - b.x) * s)[0]
    const take = mark && canCapture(c.id) && near(mark, u, 13)
    if (target && c.damage && !take) return
    const route = [pt(-55 * s, z), pt(55 * s, z + u.offset), pt(71 * s, Math.sign(z) * 10), hq]
    let goal: P = route[u.stage] ?? hq
    if (take) goal = pt(mark.x + u.offset * 0.65, z + u.offset * 0.65)
    else if (u.stage === 1) {
      if (Math.abs(u.z - z) > 6) goal = pt(u.x, z)
      else goal = pt(Math.min(u.x * s + 5, 55) * s, z + u.offset)
    }
    if (c.id === 'repair') {
      const buddy = this.troops
        .filter((v) => v !== u && v.alive && v.s === s && v.lane === z && v.card.damage && near(v, u, 12))
        .sort((a, b) => a.hp / a.max - b.hp / b.max)[0]
      if (buddy && dist(buddy, u) < 6) return
    }
    if (this.lev && near(this.lev, u, 9) && Math.abs(u.z - z) < 6)
      goal = pt(goal.x, z + (u.offset < 0 ? -5 : 5))
    if (dist(u, route[u.stage] ?? hq) < (u.stage === 1 ? 4 : 1) && u.stage < 3) u.stage++
    if (u.path.length) {
      while (u.path.length && dist(u, u.path[0]) < 0.17) u.path.shift()
      goal = u.path[0] ?? goal
    }
    if (dist(goal, u) < 0.12) return
    const length = c.speed * dt * (u.squad?.speed ?? 1)
    if (u.air || land(advance(u, goal, length))) u.move(goal, length)
    else {
      if (this.time >= u.routeWait) {
        u.routeWait = this.time + 1
        const waypoint = take ? mark : pt(clamp(u.x, -55, 55), z)
        u.path = detour(u, waypoint)
      }
    }
  }
  rank(a: Body, b: Body) {
    if (
      a instanceof Ace &&
      b.kind === 'hq' &&
      a.intent === 'STRIKE HQ' &&
      (a !== this.player || this.mode === 'script') &&
      (this.count(a.s) >= 3 || b.hp < 120)
    )
      return dist(a, b) - 12
    if (a instanceof Ace && a.guard === b && !b.air && this.lev && dist(b, this.lev) <= 19)
      return dist(a, b) - 20
    return dist(a, b) - (b instanceof Siege ? 15 : b instanceof Ace ? 4 : b.kind === 'hq' ? 2 : 0)
  }
  decide(h: Ace) {
    const s = h.s,
      t = this.team(s),
      foe = this.team(-s).hq,
      pilot = h.job === 'pilot',
      mate = this.aces.find((o) => o.s === s && o !== h)!
    const assign = (intent: string, goal: P) => {
      if (intent !== 'ESCORT') h.guard = undefined
      h.intent = intent
      h.goal = goal
      this.missions[intent] = (this.missions[intent] ?? 0) + 1
    }
    h.retreat = h.hp / h.max < (h.retreat ? 0.85 : 0.26)
    const defend = defense(this, h, mate)
    if (defend) {
      h.collect = []
      return assign('DEFEND HQ', defend)
    }
    if (h.retreat) {
      const pads = this.posts.filter((p) => p.owner === s && p.link && !p.jam).map((p) => p.pad)
      return assign(
        'REPAIR',
        [...pads, pt(-73 * s, pilot ? 4 : -4)].sort((a, b) => dist(a, h) - dist(b, h))[0],
      )
    }
    const humanMate = mate === this.player && this.mode !== 'script'
    const finish = closingStrike(this, h, mate)
    if (finish) {
      h.collect = []
      if (h.bay.length) {
        h.cargoGoal = pt(74.8 * s, Math.sign(finish.z) * 1.5)
        return assign('DROP', h.cargoGoal)
      }
      return assign('STRIKE HQ', finish)
    }
    const convoy = this.lev
    if (convoy?.s === s) {
      const order = convoyOrder(this, h, mate, convoy)
      if (order) {
        h.guard = order.threat
        h.collect = []
        return assign('ESCORT', order.goal)
      }
    }
    // Yield untouched pickups to the human while they assemble a squad.
    if (mate === this.player && this.mode !== 'script' && mate.bay.length && !h.bay.length) h.collect = []
    if (h.collect.length || h.bay.length) {
      h.collect = h.collect.filter((u) => u.alive && !u.squadUsed && this.time < h.collectUntil)
      // Repair a broken pickup plan locally. Never turn back once the
      // transport has departed or extend the original loading deadline.
      if (
        h.intent === 'LOAD' &&
        h.bay.length &&
        h.bay.length < 3 &&
        this.time < h.collectUntil &&
        !t.squad.active &&
        !(humanMate && mate.bay.length) &&
        !squadFor([...h.bay, ...h.collect])
      ) {
        const nearby = liftPool(this, h, mate).filter(
          (u) => dist(h, u) <= Math.min(26, (h.collectUntil - this.time) * 12),
        )
        const replacement = liftGroup(h, nearby, !!h.cargoGoal && near(h.cargoGoal, foe, 16))
        if (replacement.length) h.collect = replacement
      }
      if (h.collect.length) return assign('LOAD', h.collect[0])
      if (h.bay.length) {
        const goal = h.cargoGoal ?? pt(-36 * s, t.lean)
        // Never wait over the moving ramp for a deck that cannot accept cargo.
        return assign('DROP', this.canDrop(goal) ? goal : pt(-36 * s, goal.z < 0 ? -36 : 36))
      }
    }
    // Land alongside a just-dropped squad. Do not immediately fly off to
    // the other lane or abandon a breach when the first infantry unit dies.
    if (h.supportUntil > this.time && h.cargoGoal) {
      const goal = h.cargoGoal
      if (near(goal, foe, 16)) return assign('STRIKE HQ', goal)
      if (this.troops.some((u) => u.s === s && u.hp > 0 && !u.carried && near(u, goal, 13)))
        return assign('COVER ' + id(goal.x, goal.z), goal)
    }
    const breach =
      mate.alive &&
      mate.bay.length >= 2 &&
      (mate === this.player && this.mode !== 'script'
        ? near(mate, foe, 35)
        : mate.intent === 'DROP' && mate.cargoGoal && near(mate.cargoGoal, foe, 16) && near(mate, foe, 70))
    if (
      breach &&
      h.hp > h.max * 0.5 &&
      (!this.lev || this.lev.s === s) &&
      !(this.phase === 'open' && near(h, origin, 10))
    ) {
      return assign('STRIKE HQ', pt(72 * s, mate.z > 0 ? -6 : 6))
    }
    if (contest(this, h, mate)) return assign('SECURE B', pt(s * (pilot ? -2 : 2), pilot ? -1 : 2))
    if (
      this.lev &&
      this.lev.s !== s &&
      (pilot ||
        !mate.alive ||
        this.lev.x * s < -24 ||
        mate.retreat ||
        mate.intent === 'DEFEND HQ' ||
        (humanMate && !near(mate, this.lev, 24)))
    ) {
      const v = this.lev
      return assign(
        'INTERCEPT',
        approach(this, h, pt(v.x - s * (h.heavy ? 9 : 6), v.z + Math.sign(v.lane) * (pilot ? 2 : -2)), v),
      )
    }
    if (this.phase === 'landing' && pilot)
      return assign(
        this.round.winner === s ? 'ESCORT' : 'INTERCEPT',
        pt(-18 * this.round.winner - 5 * s, this.round.lane),
      )
    const pushRoute = pushLane(this, s)
    const lane = pushRoute ?? laneFor(this, h, mate)
    const reserve = pilot && humanMate && this.time > h.liftAt + 12 && !mate.bay.length
    if (
      (!pilot || reserve) &&
      (!humanMate || !mate.bay.length) &&
      this.time > h.liftAt &&
      !h.bay.length &&
      this.phase !== 'warning' &&
      !near(h, foe, 16) &&
      !(pushRoute && h.x * s > 46 && !h.air) &&
      !t.squad.active
    ) {
      const pool = liftPool(this, h, mate)
      const z = pushRoute ?? this.best(s),
        far = this.post(36 * s, z)
      const opening = this.count(s) >= 1 && !this.aces.some((a) => a.s !== s && a.alive && near(a, foe, 28))
      const group = liftGroup(h, pool, opening || far.owner === s || foe.hp < 300)
      // Allow another production cycle before settling for a plain lift.
      if (
        (group.length === 3 && (squadFor(group) || this.time > h.liftAt + 13)) ||
        (!pilot &&
          group.length === 2 &&
          this.time > h.liftAt + 14 &&
          group.some((u) => canCapture(u.card.id)))
      ) {
        h.collect = group
        h.collectUntil = this.time + Math.min(12, 5 + dist(h, group[0]) / defaults.speed)
        const raid =
          group.length === 3 &&
          (far.owner === s ||
            opening ||
            foe.hp < 300 ||
            (!group.some((u) => canCapture(u.card.id)) && this.count(s) >= 2))
        h.cargoGoal = raid ? pt(74.8 * s, Math.sign(z) * 1.5) : pt(34 * s, z)
        return assign('LOAD', group[0])
      }
    }
    const transport = this.aces.find((q) => q.s !== s && q.alive && q.bay.length && near(q, h, 24))
    if (pilot && transport) return assign('INTERDICT', transport)
    const weak = this.posts.find(
      (p) =>
        p.owner === -s &&
        this.aces.some((q) => q.s === -s && q.repair && near(q, p.pad, 5)) &&
        near(p, h, 28),
    )
    if (weak && pilot) return assign('DENY REPAIR', weak.pad)
    const front = this.post(-36 * s, lane),
      far = this.post(36 * s, lane)
    const push =
      (front.owner === s && !front.under && far.owner === s) ||
      (mate.alive && near(mate, foe, 22) && mate.down && !front.under) ||
      (this.time > 300 && foe.hp > t.hq.hp && h.hp > h.max * 0.55) ||
      foe.hp < 270 ||
      (this.time > 110 && this.pressure(s, lane) > 3)
    const spearhead = this.troops.some(
      (u) => u.alive && !u.air && u.s === s && u.lane === lane && u.x * s > 51 && u.card.damage > 0,
    )
    if ((push || spearhead) && !(front.under && foe.hp > 200 && !near(h, foe, 18)))
      return assign('STRIKE HQ', pt(72 * s, Math.sign(lane) * 6))
    const post = front.owner === s ? far : front
    const threat = this.objects
      .filter((b) => b.s !== s && b.alive && near(post, b, 15))
      .find((o) => !o.air && o.kind !== 'gun')
    if (threat)
      return assign(
        'COVER ' + post.key,
        approach(this, h, advance(threat, pt(-81 * s, lane), h.heavy ? 8 : 2), threat),
      )
    assign(front.owner === -s ? 'CUT ' + post.key : 'COVER ' + post.key, pt(post.x + s * 3, lane))
  }
  ai(h: Ace) {
    const i = controls()
    if (h.hero.offers.length) {
      const order = [
        ...(h.hp < h.max * 0.55 ? ['armor', 'repair'] : []),
        ...(h.job === 'commander' ? ['shield'] : []),
        'twin',
        'gatlingBoost',
        'armor',
        'missiles',
        'salvoReload',
        'shock',
        'repair',
        'aura',
        'engine',
      ]
      const pick = order.map((id) => h.hero.offers.findIndex((c) => c.id === id)).find((index) => index >= 0)
      h.choose(pick ?? 0)
    }
    h.think = dec(h.think)
    if (!h.think) {
      h.think = 0.35
      this.decide(h)
    }
    const d = dist(h.goal, h),
      lift = h.intent === 'LOAD' || h.intent === 'DROP' || h.intent === 'INTERDICT'
    // Do not fly past a clear shot just to reach a waypoint on the other
    // side of HQ. The same landing, drop and weapon checks still apply.
    const defending = h.intent === 'DEFEND HQ'
    const escorting = h.intent === 'ESCORT' && this.lev?.s === h.s
    const canFightHere =
      d < 16 &&
      ((defending && this.canLand(h) && this.enemies(h, defaults.range).some((o) => !o.air && clear(h, o))) ||
        (escorting &&
          h.guard?.alive &&
          !h.guard.air &&
          near(h, h.guard, defaults.range) &&
          this.canLand(h) &&
          clear(h, h.guard)))
    const fly =
      !canFightHere &&
      (lift ||
        d > 16 ||
        !this.surface(h.goal) ||
        (d > 6 && (!this.surface(advance(h, h.goal, 5)) || !clear(h, h.goal, 0.6))))
    if (
      (!h.form || h.form === 1) &&
      !h.salvo &&
      (this.time - h.lastShift >= 1.65 || h.intent === 'SECURE B' || defending || (escorting && !h.down))
    ) {
      if (
        (h.down && fly) ||
        (!h.down && (canFightHere || (!fly && d < 6 && this.canLand(h) && clear(h, h.goal, 0.5))))
      )
        i.transform = true
      if (i.transform) {
        if ((defending || escorting) && !h.down && h.bay.length) this.drop(h)
        h.lastShift = this.time
      }
    }
    if (d > 1) {
      const amount = Math.min(1, d / 3) / d
      i.x = (h.goal.x - h.x) * amount
      i.z = (h.goal.z - h.z) * amount
    }
    if (h.intent === 'LOAD' && h.collect.length && this.load(h, h.collect[0])) {
      h.collect.shift()
      h.think = 0
    }
    if (h.intent === 'DROP' && d < 1.25 && this.drop(h)) {
      h.supportUntil = this.time + (near(h, this.team(-h.s).hq, 16) ? 9 : 5)
      h.cargoGoal = copy(h)
      h.think = 0
    }
    i.active = h.hp < h.max * 0.65
    const targets = this.enemies(h, h.heavy ? 24 : 18).filter((o) => o.kind !== 'hq' && (!h.air || o.air))
    if (targets.length && !h.hero.missileCooldown && (!h.heavy || !h.air)) {
      i.fire = h.focus < (h.heavy ? 0.32 : 0.2 * Math.min(3, targets.length))
      i.release = !i.fire
      i.aim = toward(h, targets.sort((a, b) => this.rank(h, a) - this.rank(h, b))[0])
    } else h.focus = 0
    return i
  }
  get platform() {
    return platformAt(this)
  }
  surface(p: P) {
    return land(p, true, 0.42, this.platform)
  }
  // Keep feet on the translating deck. A launched pilot is independent immediately.
  private moveDeck(before: P) {
    const deck = this.platform,
      t = landingTime(this)
    if (t >= 17) return
    for (const a of this.aces) {
      if (!a.alive || !a.form || !onPlatform(a, before, 0)) continue
      a.x += deck.x - before.x
      a.z += deck.z - before.z
    }
  }
  private clearHatch(a: Ace) {
    const t = landingTime(this)
    if (t >= 8.3 || !a.alive || !a.form) return
    const p = this.platform,
      dx = a.x - p.x,
      dz = a.z - p.z,
      d = Math.hypot(dx, dz)
    const radius = 7.35 * ease(t / 0.92) * (1 - ease((t - 6.65) / 1.4))
    if (d < radius) {
      a.x = p.x + radius * (d ? dx / d : a.s)
      a.z = p.z + radius * (d ? dz / d : 0)
    }
    // Free the forward launch corridor before the tracks start to roll.
    if (dz * Math.sign(this.round.lane) > 0) {
      const gap = 4.52 * ease((t - 5) / 1.55) * (1 - ease((t - 7.8) / 0.5))
      if (Math.abs(a.x - p.x) < gap) a.x = p.x + gap * (Math.sign(dx) || a.s)
    }
  }
  canDrop(h: P) {
    const hull = this.lev ?? launchZone(this)
    return land(h) && (!hull || hullGap(hull, h) >= 1.05)
  }
  canLand(h: P) {
    const hull = this.lev ?? launchZone(this)
    return (
      this.surface(h) &&
      (landingTime(this) >= 6.65 || dist(h, this.platform) > 7.35) &&
      (!hull || hullGap(hull, h) >= 1.18)
    )
  }
  drive(h: Ace, i: Input) {
    const hero = h.hero,
      s = h.s
    h.pickup = dec(h.pickup)
    if (i.transform && h.salvo && h === this.player) this.say(salvoLock, 3)
    if (i.transform && !h.salvo) {
      if (!h.down && !this.canLand(h)) {
        if (h === this.player) this.say(noLanding, 3)
      } else {
        h.down = !h.down
      }
    }
    if (i.load && !this.load(h) && !h.pickup && h === this.player)
      this.say(
        h.form
          ? 'Take off to load'
          : h.bay.length >= h.capacity
            ? 'Bay full • drop first'
            : 'Fly within 3 m of allied troops',
      )
    if (i.drop && !this.drop(h) && h === this.player)
      this.say(!h.bay.length ? 'Bay empty' : h.form ? 'Take off to drop' : 'No drop • land route required', 3)
    const old = h.form
    h.form = clamp(h.form + (h.down ? dt / 0.65 : -dt / (hero.has('takeoff') ? 0.4 : 0.65)))
    const heavy = h.heavy
    // Use the weapon's accepted state for motion, including cooldown, takeoff
    // and cancelled aim. Never infer a speed penalty from raw button state.
    if (heavy && !h.salvo) {
      if (h.salvoReady && (i.fire || i.release)) {
        if (!h.barrage.preparing) {
          h.barrage.press()
          h.barrage.aim(h.angle)
        }
        h.barrage.aim(i.aim)
        h.barrage.hold(i.fire ? dt : 0)
      } else h.barrage.cancel()
    }
    // Use the 1v1 player's speed curve. AI follows the rival controller.
    const flightSpeed = defaults.speed * (hero.has('engine') ? 1.2 : 1)
    const aiming = heavy && h.barrage.preparing
    const retreatEligible =
      h.down && !h.air && !h.salvo && !aiming && !h.blade.active && h.equipment.ready('rifle')
    const mark =
      retreatEligible && h.aim?.alive && !h.aim.air && near(h, h.aim, defaults.range) ? h.aim : null
    const face = h.backstep.select(h, i, mark, !!mark && !near(h, mark, h.blade.profile.range))
    const mechSpeed =
      face !== undefined && h === this.player ? h.backstep.speed : heavy ? 8 : defaults.mechSpeed
    const blend = h === this.player ? ease(h.form) : Number(h.down)
    const speed = (flightSpeed + (mechSpeed - flightSpeed) * blend) * (heavy ? h.barrage.speedScale() : 1)
    if (heavy && h.barrage.preparing) {
      const v = Math.hypot(h.vx, h.vz)
      if (v > speed) {
        h.vx *= speed / v
        h.vz *= speed / v
      }
    }
    const ox = h.x,
      oz = h.z
    const fixedAim = aiming ? h.barrage.heading : face
    step(h, i, { ...defaults, speed }, dt, fixedAim, 90, 56)
    if ((h.down || h.form > 0.35) && !this.surface(h)) {
      if (!this.surface(pt(h.x, oz))) h.x = ox
      if (!this.surface(h)) h.z = oz
    }
    // Discard blocked velocity so a wall cannot animate motion or bias the camera.
    if (h.x === ox) h.vx = 0
    if (h.z === oz) h.vz = 0
    h.distance += Math.hypot(h.x - ox, h.z - oz)
    h.backstep.update(h, dt)
    // Cancel only the obsolete instruction, never a newer tactical call.
    if (
      h === this.player &&
      this.expires > this.time &&
      ((this.message === noLanding && (h.down || this.canLand(h))) ||
        (this.message === salvoLock && !h.salvo))
    ) {
      this.expires = this.time
    }
    if (old < 1 && !h.air && hero.has('shock'))
      for (const b of this.enemies(h, 7)) if (!b.air) this.hit(h, b, 18, 'blast')
    if (i.active && hero.active?.id === 'repair' && !hero.cooldown) {
      const allies = this.troops.filter((u) => u.alive && u.s === s && dist(u, h) < 12 && u.hp < u.max)
      if (h.hp < h.max || allies.length) {
        hero.cooldown = 20
        h.hp = Math.min(h.max, h.hp + 30)
        for (const u of allies) u.hp = Math.min(u.max, u.hp + 25)
      }
    }
    const foes = this.enemies(h, 26).sort((a, b) => this.rank(h, a) - this.rank(h, b))
    const ready = heavy ? h.barrage.preparing : !hero.missileCooldown
    if (i.fire && ready) h.focus += dt
    h.eligible = foes.filter((q) => q.kind !== 'hq' && near(h, q, LOCK_RANGE))
    if (!heavy) {
      if (ready && (i.fire || i.release)) {
        if (!h.scan.state.active) h.scan.press()
        h.scan.hold(i.fire ? dt : 0)
      } else h.scan.cancel()
    }
    h.locks = [...h.scan.state.locked]
    // Travel controls the chassis. The upper body tracks the target independently.
    if (!h.salvo && Math.hypot(h.vx, h.vz) <= 0.12 && !h.air) {
      const target = foes.find((q) => !q.air && near(h, q, defaults.range) && clear(h, q))
      const aim = aiming ? h.barrage.heading : target ? toward(h, target) : h.angle
      h.angle += Math.atan2(Math.sin(aim - h.angle), Math.cos(aim - h.angle)) * (1 - Math.exp(-12 * dt))
    }
    if (i.release && ready) {
      if (heavy) {
        h.angle = h.barrage.heading
        h.barrage.release()
        h.gatling.reset()
        h.allocation.reset()
        h.blade.reset()
        h.slash = -1
        h.vx = h.vz = 0
        h.salvo = FULL_SALVO_SECONDS
        hero.missileCooldown = hero.bastionSalvoInterval
      } else {
        h.scan.release()
        if (h.locks.length) {
          let lane = 0
          for (let j = 0; j < hero.missileProfile.perTarget; j++)
            for (const b of h.locks) {
              this.volley(h, b, 9, 0.16 + lane * 0.075, lane++)
            }
          hero.missileCooldown = hero.missileInterval
        } else if (h === this.player) this.say('Hold until lock • range 18 m')
        h.locks = []
      }
    }
    if (h === this.player) for (const cue of h.cues) this.fx(cue, h)
    h.cues.length = 0
    if (!i.fire || !ready) h.focus = 0
    if (h.salvo) {
      const targets = foes.filter((b) => b.kind !== 'hq' && inSalvoSector(h, h.angle, b))
      const { pairs, waves, damageTicks } = h.barrage.advance(dt)
      for (const offset of pairs) this.fx('sweep', h, salvoPoint(h, h.angle, offset))
      for (let j = 0; j < damageTicks; j++)
        for (const b of targets)
          if (!b.air && !b.immune)
            this.hits.push({ a: h, b, dmg: fullSalvoGroundDamage(10, b instanceof Ace) })
      for (const wave of waves) {
        if (wave === 0) this.fx('brace', h)
        for (let k = 0; k < 2; k++) {
          const b = h.allocation.take(targets),
            lane = wave * 2 + k
          if (b) this.volley(h, b, fullSalvoMissileDamage(b instanceof Ace), 0, lane)
          else
            this.fx(
              'rocket',
              h,
              salvoPoint(h, h.angle, (k ? 1 : -1) * (0.12 + 0.063 * wave), 13 + wave),
              0.68,
              lane,
            )
        }
      }
      h.salvo = h.barrage.active ? FULL_SALVO_SECONDS - h.barrage.elapsed : 0
      return
    }
    if (h.barrage.preparing) {
      // Full Salvo owns the barrels while preparing, just as in the main match.
      h.gatling.update(dt, false)
      h.aim = undefined
      h.blade.reset()
      h.slash = -1
      return
    }
    const target = h.air
      ? !h.down && h.form < 0.05
        ? airGunTarget(
            h,
            h.angle,
            foes.filter((q) => (q instanceof Ace ? !q.down && q.form < 0.05 : q.air)),
            (q) => q,
            h.aim,
          )
        : undefined
      : foes.find((q) => near(q, h, 14) && !q.air && clear(h, q))
    h.aim = target
    const melee = (b: Body) => ({
      key: b,
      alive: () => b.alive && !b.air,
      position: () => (b instanceof Siege ? contact(b, h) : b),
      hit: (n: number) => this.hit(h, b, n, 'slash'),
    })
    const close =
      target &&
      target.kind !== 'hq' &&
      (target instanceof Siege
        ? hullGap(target, h) <= h.blade.profile.range
        : near(h, target, h.blade.profile.range))
    h.equipment.update(
      dt,
      !h.air,
      heavy ? 'rifle' : close ? 'saber' : target ? 'rifle' : null,
      h.blade.active,
    )
    const busy = h.blade.update(
      dt,
      !h.air,
      h.x,
      h.z,
      target && target.kind !== 'hq' ? melee(target) : null,
      heavy || (!h.cd && h.equipment.ready('saber')),
      () => {
        if (!heavy) this.fx('swing', h)
      },
      () => foes.filter((b) => !b.air && b.kind !== 'hq').map(melee),
    )
    h.slash = h.blade.progress
    const pairs = h.gatling.update(dt, heavy && !!target && !busy && !h.air, hero.bastionSpinup)
    if (!target || busy || (!heavy || h.air ? !!h.cd : !pairs)) return
    if (h.air) {
      h.cd = AIR_GUN.interval
      this.hit(h, target, AIR_GUN.damage)
      return
    }
    if (!heavy && (!h.equipment.ready('rifle') || close)) return
    h.cd = heavy ? 0.08 : 0.24
    const dmg = heavy
      ? gatlingPairDamage(10, target instanceof Ace, hero.bastionGatlingScale)
      : 10 *
        (hero.has('twin') ? 1.6 : 1) *
        (hero.has('pierce') && target instanceof Troop && isArmor(target.card.id) ? 1.3 : 1)
    this.hit(h, target, target.kind === 'hq' ? dmg * 0.23 : dmg)
  }
  tick(input = controls()) {
    if (this.match.outcome !== 'playing') return
    const before = this.platform
    this.ticks++
    this.moveDeck(before)
    this.effects.length = 0
    for (const u of this.troops) {
      if (u.fall && u.fall <= dt + 1e-8) this.fx('touchdown', u)
      u.fall = dec(u.fall)
      if (!u.cool) u.shield = 0
    }
    this.stations()
    for (const t of this.fleets) this.production(t)
    this.objects = [
      ...this.aces,
      ...this.troops,
      ...this.fleets.map((t) => t.hq),
      ...this.posts.filter((p) => p.gun.hp).map((p) => p.gun),
      ...(this.lev ? [this.lev] : []),
    ]
    for (const b of this.objects) {
      b.cd = dec(b.cd)
      b.hit = dec(b.hit)
      b.cool = dec(b.cool)
      b.immune = dec(b.immune)
    }
    for (const h of this.aces) {
      h.hero.update(
        dt,
        h.kills,
        h.drops,
        this.posts.filter((p) => p.owner === h.s).map((p) => p.key),
        h.alive,
      )
      if (!h.alive) {
        h.timer = dec(h.timer)
        if (!h.timer) {
          h.hp = h.max
          h.x = -74 * h.s
          h.z = h.job === 'pilot' ? 4 : -4
          h.vx = h.vz = h.form = h.focus = h.think = 0
          h.down = h.retreat = false
          h.immune = 2
          h.blade.reset()
          this.fx('respawn', h)
        }
        continue
      }
      this.drive(h, h === this.player && this.mode !== 'script' ? input : this.ai(h))
    }
    this.repair()
    for (const u of this.troops) if (u.alive) this.ground(u)
    for (const p of this.posts)
      if (p.live && !p.gun.cd) {
        const b = this.enemies(p.gun, rules.gunRange)
          .filter((q) => !q.air && clear(p.gun, q))
          .sort(
            (a, b) =>
              Number(b instanceof Troop && canCapture(b.card.id) && near(p, b, 5.7)) -
              Number(a instanceof Troop && canCapture(a.card.id) && near(p, a, 5.7)),
          )[0]
        p.gun.aim = b
        if (b) {
          this.hit(p.gun, b, 4)
          p.gun.cd = 1
        }
      }
    for (const { hq } of this.fleets)
      if (!hq.cd) {
        const b = this.enemies(hq, 15).sort((a, b) => this.rank(hq, a) - this.rank(hq, b))[0]
        if (b) {
          this.hit(hq, b, 9, 'shell')
          hq.cd = 0.68
        }
      }
    if (this.lev) this.siege(this.lev)
    if (this.phase === 'landing') for (const a of this.aces) this.clearHatch(a)
    const v = this.lev ?? launchZone(this)
    if (v) {
      for (const o of this.objects) {
        if (!o.alive) continue
        if (o instanceof Ace && o.form > 0) displace(v, o, 1.18, true, this.platform)
        if (o instanceof Troop && !o.air) displace(v, o, isArmor(o.card.id) ? 1.05 : 0.47, false)
      }
    }
    this.resolve()
    this.match.update(dt, this.count(1), this.count(-1))
    this.postSeconds[0] += this.count(1) * dt
    this.postSeconds[1] += this.count(-1) * dt
    this.ledger.sample(
      this.time,
      this.match.blue,
      this.match.orange,
      this.posts.map((p) => (p.owner ? name(p.owner) : 'neutral')),
      this.match.outcome !== 'playing',
    )
    if (this.match.outcome === 'playing') this.event()
  }
  report() {
    const [blue, orange] = [this.player, this.aces[2]],
      build = (a: Ace) => a.hero.chosen.map((c) => c.id)
    return {
      ...this.ledger.snapshot(),
      rivalFrame: orange.frame,
      blueDeck: this.team(1).cards.map((c) => c.id),
      orangeDeck: this.team(-1).cards.map((c) => c.id),
      lastStand: { blue: this.team(1).stand.report(), orange: this.team(-1).stand.report() },
      squads: { blue: this.team(1).squad.report(), orange: this.team(-1).squad.report() },
      summary: {
        blueHQ: this.match.blue,
        orangeHQ: this.match.orange,
        bluePosts: this.count(1),
        orangePosts: this.count(-1),
        bluePostSeconds: this.postSeconds[0],
        orangePostSeconds: this.postSeconds[1],
        blueLevel: blue.hero.level,
        orangeLevel: orange.hero.level,
        blueBuild: build(blue),
        orangeBuild: build(orange),
        blueDeaths: blue.deaths,
        orangeDeaths: orange.deaths,
        blueKills: blue.kills,
        orangeKills: orange.kills,
      },
      version: __SKYFRONT_VERSION__,
      build: 'BW-' + __SKYFRONT_VERSION__,
      mode: 'breakwater-2v2',
      sample: this.mode !== 'normal' || !!globalThis.navigator?.webdriver,
      source: this.mode === 'normal' && globalThis.navigator?.webdriver ? 'browser-script' : this.mode,
      seed: this.seed,
      role: this.role,
      frame: this.frame,
      outcome: this.match.outcome,
      elapsed: this.time,
      hq: { blue: this.match.blue, orange: this.match.orange },
      hqDamage: this.match.hqDamage,
      firstContact: this.firstContact,
      teams: this.fleets.map((t) => ({
        team: name(t.s),
        deck: t.cards.map((c) => c.id),
        earned: t.earned,
        spent: t.spent,
        built: t.built,
        deployed: t.deployed,
        transfers: t.transfers,
        squads: t.squad.report(),
        lastStand: t.stand.report(),
      })),
      pilots: this.aces.map((h) => ({
        team: name(h.s),
        role: h.job,
        frame: h.frame,
        kills: h.kills,
        heroes: h.frags,
        deaths: h.deaths,
        damage: h.damage,
        xp: h.hero.xp,
        level: h.hero.level,
        build: h.hero.chosen.map((c) => c.id),
        freshDrop: h.drops,
        airlifts: h.sorties,
      })),
      stations: this.posts.map((p) => ({ id: p.key, owner: p.owner, ...p.stats })),
      rounds: this.rounds,
      missions: this.missions,
    }
  }
}
import { Melee, vanguardMelee, bastionMelee } from '../melee'
import { Equipment } from '../equipment'
import { LockOnWeapon, LOCK_RANGE } from '../special-weapon'
import { GatlingCycle, gatlingPairDamage } from '../bastion/gatling'
import {
  FullSalvoWeapon,
  SalvoAllocation,
  salvoPoint,
  FULL_SALVO_SECONDS,
  fullSalvoGroundDamage,
  fullSalvoMissileDamage,
  inSalvoSector,
} from '../bastion/full-salvo'
