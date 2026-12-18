import { Battle, Siege, controls, Round } from '../src/breakwater/battle'

import { mkdirSync, writeFileSync } from 'node:fs'
import { dist } from '../src/breakwater/map'
mkdirSync('output/breakwater', { recursive: true })
for (const enabled of [true, false])
  for (const seed of [7351, 7352, 7353, 7354, 7355, 7356, 7357, 7358]) {
    const b = new Battle(
      seed % 2 ? 'commander' : 'pilot',
      seed & 2 ? 'vanguard' : 'bastion',
      seed,
      0,
      'script',
    )
    b.gunEnabled = enabled
    const episodes: any[] = []

    while (b.match.outcome === 'playing') {
      b.tick()
      if (b.ticks % 300 === 0 && b.time < 165)
        episodes.push([
          b.time,
          b.aces.map((o) => o.intent),
          b.posts.map((p) => p.owner),
          b.match.blue | 0,
          b.match.orange | 0,
        ])
    }
    const r = b.report()
    writeFileSync(
      'output/breakwater/' + seed + (enabled ? '' : 'off') + '.json',
      JSON.stringify({ r, episodes }),
    )
    console.log(
      seed,
      enabled,
      r.elapsed.toFixed(1),
      r.outcome,
      r.hq.blue | 0,
      r.hq.orange | 0,
      r.firstContact.toFixed(1),
      r.teams.map((t) => t.squads.length).join('/'),
      r.rounds.map((q) => q.winner + ':' + (q.hqDamage | 0)).join(','),
    )
  }
for (const s of [-1, 1])
  for (const lane of [-36, 36])
    for (const defend of [true, false]) {
      const b = new Battle('pilot', 'vanguard', 7351, 0, 'fixture'),
        v = (b.lev = new Siege(s, lane)),
        hq = b.team(-s).hq
      b.round = new Round(0)
      b.round.winner = s
      b.round.lane = lane
      b.phase = 'escort'
      b.objects = [v, hq]
      const pair = b.aces.filter((h) => h.s === -s)
      if (defend)
        for (const h of pair) {
          Object.assign(h, { x: 0, z: lane, form: 1, down: true })
          b.objects.push(h)
        }
      while (b.time < 85 && v.hp && hq.hp) {
        b.ticks++
        v.cd = Math.max(0, v.cd - 1 / 60)
        v.cool = Math.max(0, v.cool - 1 / 60)
        if (defend)
          for (const h of pair) {
            h.cd = Math.max(0, h.cd - 1 / 60)
            b.drive(h, controls())
          }
        b.siege(v)
        if (!hq.cd && dist(hq, v) <= 17) {
          b.hit(hq, v, 9)
          hq.cd = 0.68
        }
        hq.cd = Math.max(0, hq.cd - 1 / 60)
        b.resolve()
      }
      console.log(
        'assault',
        s,
        lane,
        defend,
        b.time.toFixed(1),
        b.round.atHQ.toFixed(1),
        b.round.firstShot.toFixed(1),
        v.hp | 0,
        hq.hp | 0,
      )
    }
