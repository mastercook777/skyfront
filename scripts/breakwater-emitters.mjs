// Run against a local Vite dev server. Only this test page exposes the live scene.
// Exercise the real simulation, visibility pass and BattleFX pipeline together.
import { chromium } from '@playwright/test'
import assert from 'node:assert/strict'
const port = Number(process.argv[2] || 5173)
const br = await chromium.launch(process.env.CHROME_CHANNEL ? { channel: process.env.CHROME_CHANNEL } : {})
try {
  const p = await br.newPage({ viewport: { width: 1280, height: 720 } })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.route('**/src/breakwater/main.ts*', async (r) => {
    const res = await r.fetch()
    await r.fulfill({
      response: res,
      body:
        (await res.text()) +
        '\nimport {Troop as TestTroop} from "/src/breakwater/battle.ts";import {heavyTank} from "/src/army.ts";window.Troop=TestTroop;window.qa=()=>({b,view,heavyCard:heavyTank})',
    })
  })

  await p.goto('http://127.0.0.1:' + port + '/breakwater.html?role=commander')
  await p.click('#deckLaunch')
  await p.click('#skip')
  await p.waitForSelector('body[data-state=live]')
  const report = await p.evaluate(() => {
    const { b, view, heavyCard } = qa(),
      shots = []
    const fx = view.fx.shot.bind(view.fx)
    view.fx.shot = (a, d, ...rest) => {
      shots.push([rest[3], a.x, a.z, d.x, d.z])
      return fx(a, d, ...rest)
    }
    const add = (s, x, i) => {
      const u = new Troop(s, { x, z: 36 }, b.team(1).cards[i], 36)
      b.troops.push(u)
      return u
    }
    b.troops = []
    b.effects = []
    view.effects = []
    const tank = add(-1, 56, 1),
      rep = add(-1, 59, 4),
      blue = add(1, 51, 1)
    b.objects = [...b.aces, ...b.troops]
    tank.hp -= 20
    Object.assign(b.player, { x: 0, z: 0, form: 1, down: true })
    b.phase = 'open'
    b.until = b.time + 12
    const missiles = []
    const salvo = view.fx.salvo.bind(view.fx)
    view.fx.salvo = (origin, ...rest) => {
      missiles.push([origin.x, origin.z])
      return salvo(origin, ...rest)
    }
    function run(x) {
      tank.cd = rep.cd = 0
      b.effects = []
      b.ground(tank)
      b.repair()
      // Model the independent AA launch with a heavy tank.
      Object.assign(b.ally, { x: blue.x, z: 36, form: 0, down: false })
      b.fx('aa', heavy, b.ally)
      for (const e of b.effects) view.enqueue(e)
      view.render(0.016, 0, false, { x, z: x ? 36 : 0 }, 18)
      return {
        events: b.effects.map((e) => [e.kind, e.a.x, e.a.z, e.b.x, e.b.z]),
        visible: view.units.get(tank).visible,
        missile: missiles.pop(),
        shots: shots.splice(0),
      }
    }
    const heavy = new Troop(-1, { x: 54, z: 36 }, heavyCard, 36)
    b.troops.push(heavy)
    const first = run(0),
      onscreen = run(55)
    for (const o of [tank, rep, blue, heavy]) o.x = -o.x
    tank.hp -= 20
    const stale = run(0)
    return { first, onscreen, stale }
  })

  assert.deepEqual(errors, [])
  assert.deepEqual(
    Object.values(report).map((r) => r.visible),
    [false, true, false],
  )
  for (const r of Object.values(report)) {
    assert.deepEqual(
      r.events.map((e) => e[0]),
      ['shell', 'heal', 'aa'],
    )
    assert.deepEqual(
      r.shots.map((s) => s[0]),
      ['battleCannon', 'repairEmitter'],
    )
    for (const [i, [x, z]] of [...r.shots.map((s) => s.slice(1, 3)), r.missile].entries()) {
      const [kind, sx, sz] = r.events[i]
      const distance = Math.hypot(x - sx, z - sz)
      if (r.visible) assert.ok(distance > 0 && distance < 4, kind + ' should use its animated socket')
      else assert.equal(distance, 0, kind + ' should use event coordinates')
    }
  }
  console.log('Breakwater offscreen emitters passed')
} finally {
  await br.close()
}
