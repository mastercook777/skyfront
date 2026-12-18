import type { Ace, Battle, Body, Siege, Troop } from './battle'
import { clamp, clear, dist, lanes, origin, pt, type P } from './map'
import { canCapture } from '../capture'
import { planSquad } from '../squad'
import { MATCH_SECONDS } from '../match'
import { defaults } from '../sim'

// All orders use the same deck, line of sight and physical cargo as the player.
// A tactical offset can fall in water or inside a building. Look for nearby
// firing positions before committing to a trip across the harbor.
export function approach(b: Battle, h: Ace, preferred: P, target: P) {
  if (b.canLand(preferred) && clear(preferred, target)) return preferred
  let best: P | undefined,
    cost = Infinity
  for (const radius of [4, 8, 12]) {
    for (let i = 0; i < 8; i++) {
      const angle = (i * Math.PI) / 4
      const p = pt(target.x + h.s * radius * Math.cos(angle), target.z + radius * Math.sin(angle))
      if (!b.canLand(p) || !clear(p, target)) continue
      const score = dist(preferred, p) + 0.22 * dist(h, p)
      if (score < cost) {
        best = p
        cost = score
      }
    }
  }
  return best ?? b.post(-36 * h.s, target.z < 0 ? -36 : 36)
}

const human = (b: Battle, h: Ace) => b.mode !== 'script' && b.player === h
const ready = (a: Ace) => a.alive && !a.retreat && a.hp > a.max * 0.26
const eta = (a: Ace, goal: P) => dist(a, goal) / defaults.speed + (a.down && dist(a, goal) < 12 ? 0 : 0.65)

export function defense(b: Battle, h: Ace, mate: Ace) {
  const base = b.team(h.s).hq
  const attackers = b
    .enemies(base, 21)
    .filter((o) => !o.air && o.kind !== 'gun' && (!('card' in o) || (o as Troop).card.damage > 0))
  if (!attackers.length) return
  // Respond to a raid at the gate, not to a lone distant support truck.
  const severity = (o: Body) => dist(o, base) - (o.kind === 'leviathan' ? 24 : o.aim === base ? 7 : 0)
  const first = attackers.sort((a, c) => severity(a) - severity(c))[0]
  const here = dist(h, base)
  const crisis =
    (base.hp < 230 && attackers.length > 1) || first.kind === 'leviathan' || attackers.length >= 5
  if (!crisis && here > 30) {
    if (attackers.length === 1 && first.kind === 'unit' && first.max <= 50 && base.hp > 280) return
    if (
      h.supportUntil > b.time ||
      (h.intent === 'STRIKE HQ' && dist(h, b.team(-h.s).hq) < 26 && base.hp > 240)
    )
      return
  }
  // Keep the closest healthy defender committed. Never assume the human will
  // return on command, or double up just because the AI is carrying a squad.
  const cost = (a: Ace) =>
    dist(a, base) +
    (ready(a) ? 0 : 34) +
    (a.bay.length ? 26 : 0) +
    (a.intent === 'DEFEND HQ' ? -14 : 0) +
    (a.intent === 'SECURE B' ? 18 : 0) +
    (a.job === 'pilot' ? 0 : 1)
  const covered =
    mate.alive &&
    (human(b, mate)
      ? mate.down && dist(mate, first) < 13 && mate.hp > mate.max * 0.25
      : cost(mate) < cost(h) || (cost(mate) === cost(h) && h.job === 'commander'))
  // A pilot already over the base can join a push immediately without
  // recalling a second responder from across the map. Finish close fights.
  const hold =
    here <= 22 &&
    (attackers.length >= 3 ||
      (attackers.length >= 2 &&
        (attackers.filter((o) => o.aim === base).length >= 2 ||
          (h.intent === 'DEFEND HQ' && h.down && dist(h, first) <= defaults.range))))
  if (!crisis && !hold && covered) return
  if (here > 30 && h.bay.length && h.cargoGoal && dist(h, h.cargoGoal) < 18 && base.hp > 200) return
  // A seven-metre radial offset is still inside the rectangular HQ on
  // diagonals. Land on the apron and cover different sides under siege.
  const flank = h.job === 'pilot' ? 1 : -1
  const target =
    (hold && mate.intent === 'DEFEND HQ' && first.kind !== 'leviathan'
      ? attackers.find((o) => o.z * flank > 4 && first.z * flank < -4)
      : undefined) ?? first
  const z = clamp(target.z * 0.6 + flank * 2, -10, 10)
  const apron = pt(-72 * h.s, z)
  // Close to gun range even against artillery on the outer approach.
  return approach(b, h, dist(apron, target) > 12 ? pt(-68 * h.s, clamp(target.z, -15, 15)) : apron, target)
}

// Decide by remaining contest time and actual participation. Two friendly
// pilots never capture faster. Reinforce only when the holder is challenged.
export function contest(b: Battle, h: Ace, mate: Ace) {
  if (b.phase !== 'warning' && b.phase !== 'open') return false
  const time = b.until - b.time
  const arrival = eta(h, origin)
  if (b.phase === 'warning' && time > arrival + (h.intent === 'SECURE B' ? 3 : 1.4)) return false
  const progress = b.round.progress
  const mine = progress[h.s === 1 ? 0 : 1],
    enemy = progress[h.s === 1 ? 1 : 0]
  const inside = dist(h, origin) <= 8 && h.down
  if (b.phase === 'open' && !inside && (arrival > time || time < 8 - Math.max(mine, enemy))) return false
  const occupied = mate.alive && mate.down && dist(mate, origin) <= 8
  const incoming = b.aces.filter((o) => o.s !== h.s && o.alive && dist(o, origin) < 13)
  if (inside && !occupied) return true
  if (occupied && human(b, mate) && !incoming.length) return false
  if (occupied && !inside)
    return incoming.length > 1 || (incoming.length > 0 && (mate.hp < mate.max * 0.55 || enemy >= 4))
  if (human(b, mate)) return true
  if (!ready(mate) || mate.bay.length || mate.collect.length || mate.intent === 'DEFEND HQ') return true
  if (incoming.length > 1 || (incoming.length && enemy >= 4)) return true
  const priority = (a: Ace) =>
    eta(a, origin) + (a.job === 'pilot' ? 0 : 2) + (a.intent === 'SECURE B' ? -1.5 : 0)
  return priority(h) < priority(mate) || (priority(h) === priority(mate) && h.job === 'pilot')
}

// Land beside the hull, outside its swept path. A six-metre waypoint ahead
// of a moving vehicle can be inside its clearance by the next decision tick.
// A pilot nearby may be airborne, low on health or pinned on the other flank.
// The commander screens the next bend before the hull enters HQ gun range.
export function convoyOrder(b: Battle, h: Ace, mate: Ace, v: Siege) {
  const pilot = h.job === 'pilot'
  const ahead = v.x * v.s
  const final = ahead >= 42
  const threats = b
    .enemies(v, 19)
    .filter(
      (o) =>
        !o.air &&
        o.kind !== 'hq' &&
        (o.kind === 'hero' || o.kind === 'gun' || ('card' in o && (o as Troop).card.damage > 0)) &&
        (o.aim === v || dist(o, v) < (o.kind === 'hero' || o.kind === 'gun' ? 19 : 12)),
    )
  const exposed = !ready(mate) || !mate.down || dist(mate, v) > 20
  const pressured =
    threats.length >= 2 ||
    threats.some((o) => o.aim === v || (o.kind === 'hero' && (dist(o, v) < 11 || mate.hp < mate.max * 0.55)))
  const finishing = h.supportUntil > b.time && dist(h, b.team(-h.s).hq) < 16
  if (!pilot && !final && !pressured && !(exposed && threats.length) && mate.alive) return
  if (!pilot && finishing && !final && ready(mate)) return
  if (h.bay.length && !((threats.length || final) && dist(h, v) < 16)) return
  // Split targets only if the other pilot is actually engaging one.
  const other = mate.alive && !mate.air && dist(v, mate) < 18 ? mate.aim : undefined
  const score = (o: Body) =>
    dist(o, v) -
    Number(o.aim === v) * 8 -
    Number(o.kind === 'hero') * 12 -
    Number(o === h.guard) * 2 +
    (!pilot && o === other && threats.some((q) => q !== o && q.aim === v) ? 15 : 0)
  const threat = threats.sort((a, c) => score(a) - score(c))[0]
  const side = Math.sign(v.lane)
  const stern = pt(v.x - v.s * 7.8, v.z + side * 2)
  const flank = pilot ? stern : pt(v.x + v.s * 8, v.z - side * (final ? 6 : 3))
  const focus = threat ?? v
  let best: P | undefined
  let cost = Infinity
  for (const radius of [7.8, 10.5])
    for (let k = 0; k < 12; k++) {
      const a = (k * Math.PI) / 6
      const p = pt(v.x + radius * v.s * Math.cos(a), v.z + radius * side * Math.sin(a))
      if (!b.canLand(p) || !clear(p, focus) || dist(p, focus) > 13) continue
      const forward = (p.x - v.x) * Math.sin(v.angle) + (p.z - v.z) * Math.cos(v.angle)
      const travel = dist(h, p)
      const value = threat
        ? Math.abs(dist(p, threat) - (h.heavy ? 8 : 4)) +
          travel * 0.6 +
          (pilot ? Math.max(0, forward) * 0.32 : dist(p, flank) * 0.4)
        : dist(p, flank) + travel * 0.22
      if (value < cost) {
        best = p
        cost = value
      }
    }
  return { threat, goal: best ?? approach(b, h, flank, focus) }
}

// Keep one route supplied across several dispatches. The other route
// retains a smaller screen, and a contested link immediately releases the plan.
export function pushLane(b: Battle, s: number) {
  const t = b.team(s)
  if (b.count(s) !== 4 || b.posts.some((p) => p.under || !p.link) || (b.lev && b.lev.s !== s)) {
    t.pushUntil = 0
    return
  }
  if (t.pushUntil <= b.time) {
    t.pushLane = b.lev?.lane ?? supplyLane(b, s)
    t.pushUntil = b.time + 12
  }
  return t.pushLane
}

// If the margin is against us, send the closer available frame for
// the HQ instead of starting another pickup in the final seconds.
export function closingStrike(b: Battle, h: Ace, mate: Ace) {
  const left = MATCH_SECONDS - b.match.elapsed
  if (
    left > 18 ||
    left <= 0 ||
    h.hp < h.max * 0.26 ||
    (h.intent === 'DEFEND HQ' && dist(h, b.team(h.s).hq) < 18 && b.team(h.s).hq.hit)
  )
    return
  const base = b.team(h.s).hq,
    goal = b.team(-h.s).hq
  if (base.hp > goal.hp || (base.hp === goal.hp && b.count(h.s) >= b.count(-h.s))) return
  if (b.lev && b.lev.s !== h.s && dist(b.lev, base) < 30 && dist(h, base) < 26) return
  const z = h.z < 0 ? -1 : 1
  const run = pt(72 * h.s, z * 5)
  if (h.intent !== 'STRIKE HQ' && dist(h, goal) > 14 && eta(h, run) > left) return
  if (ready(mate)) {
    if (human(b, mate)) {
      if (!mate.air && dist(mate, goal) < 14 && dist(h, goal) > 26) return
    } else if (
      mate.intent !== 'DEFEND HQ' &&
      (mate.intent === 'STRIKE HQ' || (h.intent !== 'STRIKE HQ' && dist(mate, goal) + 2 < dist(h, goal)))
    )
      return
  }
  return run
}

export function laneFor(b: Battle, h: Ace, mate: Ace) {
  const lean = b.team(h.s).lean
  const own = h.job === 'pilot' ? -lean : lean
  if (!human(b, mate) || !mate.alive || Math.abs(mate.z) < 19) return own
  const partner = mate.z < 0 ? -36 : 36
  const other = b.post(-36 * h.s, -partner)
  const same = b.post(-36 * h.s, partner)
  // Reinforce a losing two-on-one, otherwise cover the
  // unoccupied approach, especially the upstream supply station.
  if (same.under && !other.under && b.pressure(h.s, partner) < -2) return partner
  return -partner
}

export function supplyLane(b: Battle, s: number) {
  const score = (z: number) => {
    const front = b.post(-36 * s, z),
      far = b.post(36 * s, z)
    const support = b.aces.reduce(
      (n, a) =>
        n +
        (a.alive && Math.abs(a.z - z) < 16 && Math.abs(a.x) < 58 ? ((a.s === s ? 1 : -1) * a.hp) / a.max : 0),
      0,
    )
    return (
      clamp(b.pressure(s, z), -5, 5) +
      Number(front.link && front.owner === s) * 2 +
      Number(far.owner === s) * 3 -
      Number(far.live && far.owner !== s) * 2 +
      support * 2 +
      Number(z === b.team(s).lean) * 0.5
    )
  }
  return score(lanes[0]) > score(lanes[1]) ? lanes[0] : lanes[1]
}

function safeSupply(b: Battle, s: number, u: Troop) {
  if (u.x * s >= 48 || b.count(s) < 3) return false
  const station = b.post(36 * s, u.lane)
  return station.link && station.owner === s && !station.under
}

// Respect the player's nearby pickups, active captures and the shared bay rules.
export function liftPool(b: Battle, h: Ace, mate: Ace) {
  return b.troops.filter(
    (u) =>
      u.s === h.s &&
      u.alive &&
      !u.air &&
      !u.squadUsed &&
      !(human(b, mate) && mate.alive && dist(mate, u) <= 10) &&
      !b.posts.some((p) => p.owner !== h.s && dist(p, u) <= 6 && canCapture(u.card.id)) &&
      b.time - u.lastLift > 20 &&
      u.hp >= u.max * 0.8 &&
      (u.x * h.s < 20 || safeSupply(b, h.s, u)) &&
      !b.enemies(u, 9).length,
  )
}

export function squadFor(units: Troop[]) {
  return planSquad(
    units.map((u) => u.card),
    new Map(units.map((u, i) => [i, u])),
  )
}

// Keep the closest representatives of each card so a column of infantry
// cannot crowd a support vehicle out of the search. Include cargo already
// on board when replacing a casualty or finishing an incomplete pickup.
export function liftGroup(h: Ace, pool: Troop[], assaultHQ = false) {
  let best: Troop[] = [],
    score = -Infinity
  const consider = (load: Troop[]) => {
    const trio = [...h.bay, ...load]
    const plan = squadFor(trio)
    if (!plan && h.bay.length) return
    const travel = load.slice(1).reduce((sum, u, i) => sum + dist(load[i], u), 0)
    const value =
      (plan ? 160 : 0) +
      (plan?.core === 'combined' ? 32 : plan?.aux ? 10 : 0) +
      (assaultHQ
        ? (plan?.core === 'armor' ? 28 : plan?.core === 'fire' ? 26 : plan?.core === 'combined' ? 12 : 0) +
          Number(trio.some((u) => u.card.id === 'tank' || u.card.id === 'heavyTank')) * 9
        : Number(trio.some((u) => canCapture(u.card.id))) * 8) -
      dist(h, load[0]) * 0.4 -
      travel
    if (value > score) {
      score = value
      best = load
    }
  }
  for (const u of pool) {
    if (h.bay.length === 2) {
      consider([u])
      continue
    }
    const counts = new Map<string, number>()
    const group = pool
      .filter((v) => v !== u && dist(u, v) <= 24)
      .sort((a, c) => dist(a, u) - dist(c, u))
      .filter((v) => {
        const n = counts.get(v.card.id) ?? 0
        counts.set(v.card.id, n + 1)
        return n < 2
      })
    if (h.bay.length === 1) {
      for (const v of group) consider([u, v])
      continue
    }
    if (group.length === 1 && !best.length && canCapture(u.card.id)) best = [u, group[0]]
    for (let i = 0; i < group.length; i++)
      for (let j = i + 1; j < group.length; j++) consider([u, group[i], group[j]])
  }
  return best
}
