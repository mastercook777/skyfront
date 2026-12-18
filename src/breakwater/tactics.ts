import type { Ace, Battle, Body, Troop } from './battle'
import { clamp, clear, dist, lanes, origin, pt, type P } from './map'
import { canCapture } from '../capture'
import { planSquad } from '../squad'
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

export function liftGroup(h: Ace, pool: Troop[]) {
  let best: Troop[] = [],
    score = -Infinity
  // Bound the search to a local cluster and evaluate real squad recipes.
  for (const u of pool) {
    const group = pool
      .filter((v) => v !== u && dist(u, v) <= 13)
      .sort((a, c) => dist(a, u) - dist(c, u))
      .slice(0, 5)
    if (group.length < 2) {
      if (best.length < 3 && canCapture(u.card.id) && group.length + 1 > best.length) best = [u, ...group]
      continue
    }
    for (let i = 0; i < group.length; i++)
      for (let j = i + 1; j < group.length; j++) {
        const trio = [u, group[i], group[j]]
        const plan = planSquad(
          trio.map((o) => o.card),
          new Map(trio.map((o, k) => [k, o])),
        )
        const value =
          (plan ? 100 : 0) +
          Number(trio.some((o) => canCapture(o.card.id))) * 8 -
          dist(u, h) * 0.35 -
          dist(u, group[i]) -
          dist(u, group[j])
        if (value > score) {
          best = trio
          score = value
        }
      }
  }
  return best.sort((a, c) => dist(h, a) - dist(h, c))
}
