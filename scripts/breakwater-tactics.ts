// See docs/modules/breakwater.md for reproduction. Intent samples every 0.5 s
// are expressed in pilot-seconds (invalid/lost) or team-seconds (duplicate/empty).
// hqRaid counts eligible trios at release. activatedHQ counts confirmed landings.
import { Battle } from '../src/breakwater/battle'
import { dist } from '../src/breakwater/map'
import { planSquad } from '../src/squad'
const start = Number(process.argv[2] ?? 7351),
  count = Number(process.argv[3] ?? 16)
const total: Record<string, number> = {}
// Step by three to hold the orange deck constant across a Pilot sample.
const pilotSample = process.argv[4] === 'pilot'
for (let index = 0; index < count; index++) {
  const seed = start + index * (pilotSample ? 3 : 1)
  const b = pilotSample
    ? new Battle('pilot', 'vanguard', seed, 0, 'script')
    : new Battle(seed % 2 ? 'commander' : 'pilot', seed & 2 ? 'vanguard' : 'bastion', seed, 0, 'script')
  const metrics: Record<string, number> = {
    games: 1,
    fourSeconds: 0,
    fourDamage: 0,
    fourGround: 0,
    escorted: 0,
    threatened: 0,
    shotsHQ: 0,
    inRange: 0,
    armor: 0,
    fire: 0,
    assault: 0,
    combined: 0,
    orangeShort: 0,
    orangeNoRecipe: 0,
    orangeRaid: 0,
    orangeRaidGuarded: 0,
    orangeRaidStacked: 0,
    escortNear: 0,
    escortFlight: 0,
    blue: 0,
    draws: 0,
    timeout: 0,
    activatedHQ: 0,
    seconds: 0,
    drop: 0,
    trio: 0,
    squads: 0,
    hqRaid: 0,
    hqDrop: 0,
    windows: 0,
    wins: 0,
    solo: 0,
    duplicate: 0,
    empty: 0,
    lost: 0,
    invalid: 0,
    toggles: 0,
    quick: 0,
    flips: 0,
    deaths: 0,
    levHQ: 0,
  }
  const raids = new Set<NonNullable<(typeof b.fleets)[number]['squad']['active']>>()
  const drop = b.drop.bind(b)
  b.drop = (h) => {
    const cargo = h.bay.slice(),
      plan = planSquad(
        cargo.map((u) => u.card),
        new Map(cargo.map((u, i) => [i, u])),
      )
    const bay = b.team(h.s).squad
    const available = !bay.active
    if (!drop(h)) return false
    metrics.drop++
    if (h.s === -1) {
      if (cargo.length < 3) metrics.orangeShort++
      else if (!plan) metrics.orangeNoRecipe++
      else if (dist(h, b.team(1).hq) < 16) {
        metrics.orangeRaid++
        const guards = b.aces.filter((a) => a.alive && a.s === 1 && !a.air && dist(a, h) < 16).length
        if (guards) metrics.orangeRaidGuarded++
        if (guards >= 2) metrics.orangeRaidStacked++
      }
    }
    if (cargo.length >= 3) metrics.trio++
    if (plan) metrics.squads++
    if (dist(h, b.team(-h.s).hq) < 16) {
      metrics.hqDrop++
      if (plan) metrics.hqRaid++
      if (available && bay.active) raids.add(bay.active)
    }
    return true
  }
  const last = b.aces.map((a) => ({ swap: -10, change: -10, intent: a.intent, down: false }))
  const lastDamage = b.fleets.map(() => ({ hp: 800, ground: 0 }))
  while (b.match.outcome === 'playing') {
    b.tick()
    for (const [i, f] of b.fleets.entries()) {
      const foe = b.team(-f.s).hq
      const ground = b.match.hqDamage[f.s === 1 ? 'orange' : 'blue'].ground
      if (b.count(f.s) === 4) {
        metrics.fourSeconds += 1 / 60
        metrics.fourDamage += lastDamage[i].hp - foe.hp
        metrics.fourGround += ground - lastDamage[i].ground
      }
      lastDamage[i].hp = foe.hp
      lastDamage[i].ground = ground
    }
    if (b.lev && b.ticks % 6 === 0) {
      const v = b.lev
      const h = b.aces.find((a) => a.s === v.s && a.job === 'pilot')!
      const cmd = b.aces.find((a) => a.s === v.s && a.job === 'commander')!
      if (h.alive && dist(h, v) < 20 && b.enemies(v, 16).some((a) => a.kind === 'hero' && !a.air)) {
        metrics.threatened++
        if (cmd.alive && !cmd.air && dist(cmd, v) < 20) metrics.escorted++
      }
      if (h.alive && dist(v, h) < 18) {
        metrics.escortNear++
        if (!h.down) metrics.escortFlight++
      }
    }
    for (const { squad } of b.fleets) {
      if (squad.seconds > 0 && squad.active && raids.delete(squad.active)) metrics.activatedHQ++
    }
    for (const [i, h] of b.aces.entries()) {
      if (!h.alive) {
        last[i].swap = -10
        continue
      }
      const l = last[i]
      if (h.down !== l.down) {
        if (b.time - l.swap < 1.5) metrics.quick++
        l.down = h.down
        l.swap = b.time
        metrics.toggles++
      }
      if (h.intent !== l.intent) {
        if (b.time - l.change < 0.75) metrics.flips++
        l.intent = h.intent
        l.change = b.time
      }
    }
    if (b.ticks % 30) continue
    for (const team of b.fleets) {
      const pair = b.aces.filter((h) => h.s === team.s && h.alive)
      if (
        pair.length === 2 &&
        pair.every((h) => h.intent === 'DEFEND HQ') &&
        b.enemies(team.hq, 21).filter((o) => !o.air).length < 3
      )
        metrics.duplicate += 0.5
      if (
        pair.length &&
        b.time - team.lastHit < 1 &&
        pair.every((h) => dist(h, team.hq) > 25 && h.intent !== 'DEFEND HQ')
      )
        metrics.empty += 0.5
      for (const h of pair) {
        if (!b.surface(h.goal) && !['INTERDICT', 'LOAD', 'DROP'].includes(h.intent)) metrics.invalid += 0.5
        if (
          h.air &&
          dist(h, h.goal) < 3 &&
          !h.down &&
          !['INTERDICT', 'LOAD', 'DROP'].includes(h.intent) &&
          !h.aim
        )
          metrics.lost += 0.5
      }
    }
  }
  for (const f of b.fleets) for (const q of f.squad.report()) metrics[q.core]++
  const active = b.team(-1).squad.report()
  metrics.orangeNoActivation = Number(active.length === 0)
  metrics.orangeActive = active.length
  metrics.orangeMixed = active.filter((q) => new Set(q.roles).size > 1).length
  metrics.orangeCombined = active.filter((q) => q.core === 'combined').length
  metrics.deaths = b.aces.reduce((n, h) => n + h.deaths, 0)
  metrics.blue = Number(b.match.outcome === 'victory')
  metrics.draws = Number(b.match.outcome === 'draw')
  metrics.timeout = Number(b.time >= 420)
  metrics.seconds = Math.round(b.time)
  for (const r of b.rounds) {
    metrics.windows++
    if (r.winner) metrics.wins++
    if (new Set(r.participants.map((s) => s.split('-')[0])).size === 1) metrics.solo++
    if (r.atHQ) metrics.inRange++
    if (r.hqDamage > 0) metrics.shotsHQ++
    metrics.levHQ += r.hqDamage
  }
  console.log(
    seed,
    metrics.blue,
    metrics.seconds,
    metrics.squads,
    metrics.hqRaid,
    metrics.duplicate,
    metrics.invalid,
    metrics.lost,
    metrics.flips,
    b.rounds.map((q) => q.winner).join('/'),
  )
  for (const k in metrics) total[k] = (total[k] ?? 0) + metrics[k]
}
console.log(JSON.stringify(total))
