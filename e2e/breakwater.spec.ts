import { test, expect } from '@playwright/test'

for (const role of ['commander', 'pilot'])
  test('Breakwater standalone ' + role, async ({ page }, info) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.goto('/breakwater.html?role=' + role)
    await page.reload()
    await expect(page.locator(role === 'pilot' ? '#pilot' : '#cmd')).toHaveClass(/set/)
    const pilot = role === 'pilot'
    if (pilot) await page.locator('#bs').click()
    await expect(page.locator('#army')).toBeVisible({ visible: !pilot })
    await page.locator('#deckLaunch').click()
    await page.locator('#skip').click()
    await expect(page.locator('body')).toHaveAttribute('data-state', 'live')
    await expect(page.locator('.heroWorldHealth')).toHaveCount(4)
    await expect(page.locator('.heroWorldHealth[data-team="enemy"]')).toHaveCount(2)
    await expect(page.locator('#alt')).toHaveText('5.0')
    await expect(page.locator('#matchHud .cl-hq')).toHaveCount(2)
    await expect(page.locator('#postHud .postChip')).toHaveCount(4)
    await expect(page.locator('#postHud #event')).toBeVisible()
    await expect(page.locator('#armyHud #mission')).toBeVisible()
    await expect(page.locator('#bwIntel')).toBeHidden()
    await page.locator('#minimap').click()
    await expect(page.locator('#bwTask')).toContainText('WING')
    await page.locator('#minimap').click()
    await expect(page.locator('#bwIntel')).toBeHidden()
    await expect(page.locator('#cards .unitCard')).toHaveCount(pilot ? 0 : 5)
    await expect(page.locator('#load')).toBeVisible()
    await expect(page.locator('#drop')).toBeVisible()
    await expect(page.locator('#cargoValue')).toHaveText('0 / 3')
    if (!pilot) {
      await page.keyboard.press('1')
      await expect(page.locator('#cards button').first()).toHaveAttribute('aria-pressed', 'false')
    }
    const checkSalvo = pilot && info.project.name === 'desktop'
    if (checkSalvo) {
      await page.mouse.move(640, 360)
      await page.mouse.down({ button: 'right' })
      await page.mouse.move(730, 360)
      await expect(page.locator('.salvoAimGuide')).toBeHidden()
    }
    if (info.project.name === 'mobile') await page.locator('#transform').tap()
    else await page.keyboard.press('Space')
    await expect(page.locator('#transform small')).toHaveText('FLY')
    if (checkSalvo) {
      await expect(page.locator('#mode')).toHaveText('MECH MODE')
      await expect(page.locator('#salvoTactical')).toBeHidden()
      await page.mouse.up({ button: 'right' })
      await expect(page.locator('#missile')).toContainText('READY')
      await expect(page.locator('#salvoTactical')).toBeHidden()
    }
    await page.locator('#lab').click()
    await expect(page.locator('#resume')).toBeVisible()
    const time = await page.locator('#matchTime').textContent()
    await page.waitForTimeout(1100)
    expect(await page.locator('#matchTime').textContent()).toEqual(time)
    await page.locator('#resume').click()
    await page.locator('#lab').click()
    await page.locator('#leave').click()
    await expect(page.locator('#deckDialog')).toBeVisible()
    expect(errors).toEqual([])
  })
test('Touch HUD and drawing buffer survive visual viewport zoom, pan and recovery', async ({ page }, info) => {
  test.skip(info.project.name !== 'mobile')
  await page.setViewportSize({ width: 393, height: 696 })
  await page.goto('/breakwater.html?role=pilot')
  await page.tap('#deckLaunch')
  await page.tap('#skip')
  await expect(page.locator('body')).toHaveAttribute('data-state', 'live')
  const measure = () => page.evaluate(() => {
    const rect = (id: string) => document.getElementById(id)!.getBoundingClientRect()
    const app = rect('app'), army = rect('armyHud'), mission = rect('mission'), event = rect('event')
    const row = rect('postHud'), cargo = rect('cargoCount'), money = rect('credits')
    const player = document.querySelector<HTMLElement>('.heroWorldHealth[data-callsign="YOU"]')!
    const canvas = document.querySelector<HTMLCanvasElement>('#sea')!
    // Clockwise virtual landscape puts the bottom edge on the left.
    return {
      area: [app.left, app.top, app.width, app.height].map((v) => Math.round(v) + 0),
      pixels: [canvas.width, canvas.height],
      separated: army.left - app.left < 12 && army.left <= mission.left && mission.right <= army.right &&
        money.bottom <= mission.top && mission.bottom <= cargo.top && row.left <= event.left && event.right <= row.right,
      anchored: !player.style.marginLeft && !player.style.marginTop && !player.style.translate,
    }
  })
  const initial = await measure()
  expect(initial.separated).toBe(true)
  expect(initial.anchored).toBe(true)
  await page.evaluate(() => {
    const vp = window.visualViewport!
    for (const [key, value] of Object.entries({ width: 262, height: 464, scale: 1.5, offsetLeft: 32, offsetTop: 84 }))
      Object.defineProperty(vp, key, { configurable: true, value })
    vp.dispatchEvent(new Event('resize'))
  })
  expect(await measure()).toEqual({ ...initial, area: [32, 84, 262, 464] })
  await page.evaluate(() => {
    const vp = window.visualViewport!
    Object.defineProperty(vp, 'offsetLeft', { configurable: true, value: 67 })
    vp.dispatchEvent(new Event('scroll'))
  })
  expect(await measure()).toEqual({ ...initial, area: [67, 84, 262, 464] })
  await page.tap('#transform')
  await expect(page.locator('#mode')).toHaveText('MECH MODE')
  await page.evaluate(() => {
    const vp = window.visualViewport!
    for (const key of ['width', 'height', 'scale', 'offsetLeft', 'offsetTop']) Reflect.deleteProperty(vp, key)
    vp.dispatchEvent(new Event('resize'))
  })
  expect(await measure()).toEqual(initial)
  await page.setViewportSize({ width: 295, height: 521 })
  await expect.poll(async () => (await measure()).area).toEqual([0, 0, 295, 521])
  const compact = await measure()
  expect(compact.separated).toBe(true)
  expect(compact.pixels[0]).toBeGreaterThanOrEqual(initial.pixels[0] * 0.94)
  await page.tap('#transform')
  await expect(page.locator('#mode')).toHaveText('FLIGHT MODE')
})

for (const width of [390, 360, 844])
  test('Hold stick while landing and taking off at ' + width, async ({ page }, info) => {
    test.skip(info.project.name !== 'mobile')
    const rotated = width < 500
    const height = width === 360 ? 740 : rotated ? 844 : 390
    await page.setViewportSize({ width, height })
    await page.goto('/breakwater.html?role=' + (width === 360 ? 'pilot' : 'commander'))
    await expect(page.locator('#app')).toHaveAttribute('data-rotation', rotated ? 'clockwise' : 'native')
    if (width === 360) await page.tap('#bs')
    await page.tap('#deckLaunch')
    await page.tap('#skip')
    await expect(page.locator('body')).toHaveAttribute('data-state', 'live')
    const point = async (id: number, q: string) => {
      const r = (await page.locator(q).boundingBox())!
      return { id, x: r.x + r.width / 2, y: r.y + r.height / 2 }
    }
    const joy = await point(1, '#stick'),
      button = await point(2, '#transform')
    joy[rotated ? 'y' : 'x'] += 10
    const session = await page.context().newCDPSession(page)
    const touch = (type: 'touchStart' | 'touchEnd', ...touchPoints: (typeof joy)[]) =>
      session.send('Input.dispatchTouchEvent', { type, touchPoints })
    await touch('touchStart', joy)
    for (const target of ['MECH MODE', 'FLIGHT MODE']) {
      await touch('touchStart', joy, button)
      await touch('touchEnd', button)
      await expect(page.locator('#mode')).toHaveText(target)
      await expect(page.locator('#knob')).toHaveAttribute('style', /translate\([1-9]/)
    }
    await touch('touchEnd')
    await page.setViewportSize({ width: height, height: width })
    await expect(page.locator('#app')).toHaveAttribute('data-rotation', rotated ? 'native' : 'clockwise')
    await page.tap('#transform')
    await expect(page.locator('#mode')).toHaveText('MECH MODE')
    await page.tap('#lab')
    await page.tap('#resume')
    await expect(page.locator('body')).toHaveAttribute('data-state', 'live')
  })
for (const heavy of [false, true])
  test(
    'Production sound banks and fire control on cold launch ' + (heavy ? 'Bastion' : 'Vanguard'),
    async ({ page }) => {
      const errors: string[] = []
      page.on('pageerror', (e) => errors.push(e.message))
      const banks = new Set<string>()
      page.on('response', (r) => {
        const file = new URL(r.url()).pathname.split('/').pop()!
        if (r.ok() && ['battle-bank.json', 'weight-bank.json'].includes(file)) banks.add(file)
      })
      await page.goto('/breakwater.html?role=pilot')
      if (heavy) await page.click('#bs')
      await page.click('#deckLaunch')
      await page.click('#skip')
      await expect(page.locator('body')).toHaveAttribute('data-state', 'live')
      await expect.poll(() => banks.size).toBe(2)
      await page.keyboard.press('Space')
      await expect(page.locator('#mode')).toHaveText('MECH MODE')
      await page.keyboard.down('f')
      if (heavy) await expect(page.locator('#salvoTactical')).toHaveAttribute('data-phase', 'aim')
      else await expect(page.locator('#lockOverlay')).toHaveAttribute('data-searching', 'true')
      await page.keyboard.up('f')
      if (heavy) {
        await expect(page.locator('#salvoTactical')).toHaveAttribute('data-phase', 'fire')
        await expect(page.locator('[data-salvo-ammo]')).toHaveText('0 / 24')
      }
      await expect(page.locator('#lockOverlay')).toHaveAttribute('data-searching', 'false')
      await expect(page.locator('#game')).toHaveAttribute('data-comms-experiment', 'ready')
      await page.click('#lab')
      await page.click('#mute')
      await page.click('#leave')
      await expect(page.locator('#lockOverlay .missileLockReticle')).toHaveCount(0)
      await page.click('#deckLaunch')
      await page.click('#skip')
      await expect(page.locator('#lockOverlay')).toHaveCount(1)
      await page.click('#lab')
      await expect(page.locator('#mute')).toHaveText('UNMUTE')
      expect(errors).toEqual([])
    },
  )

// Capture the real media source and its per-track gain without product debug hooks.
test('Breakwater approved music lifecycle', async ({ page }) => {
  await page.addInitScript(() => {
    const track = '/audio/breakwater/operation-breakwater-a1.mp3'
    const sources: { media: HTMLMediaElement; gate: GainNode }[] = []
    Object.assign(window, { bwMusicSources: sources })
    const connect = AudioNode.prototype.connect
    AudioNode.prototype.connect = function (...args: unknown[]) {
      if (this instanceof MediaElementAudioSourceNode && this.mediaElement.src.includes(track) && args[0] instanceof GainNode)
        sources.push({ media: this.mediaElement, gate: args[0] })
      return Reflect.apply(connect, this, args)
    } as typeof connect
  })
  type TrackState = { src: string; paused: boolean; time: number; gate: number; loop: boolean; duration: number }
  const music = () => page.evaluate(() => {
    const sources = (window as unknown as { bwMusicSources: { media: HTMLMediaElement; gate: GainNode }[] }).bwMusicSources
    return sources.map(({ media, gate }) => ({
      src: media.getAttribute('src') ?? '', paused: media.paused, time: media.currentTime,
      gate: gate.gain.value, loop: media.loop, duration: media.duration,
    }))
  }) as Promise<TrackState[]>
  await page.goto('/breakwater.html?role=commander')
  expect(await music()).toHaveLength(0)
  await page.click('#deckLaunch')
  await expect(page.locator('body')).toHaveAttribute('data-state', 'entry')
  expect((await music())[0].gate).toBe(0)
  await page.click('#skip')
  await expect(page.locator('body')).toHaveAttribute('data-state', 'live')
  await expect.poll(async () => (await music())[0]?.time).toBeGreaterThan(0.1)
  const live = (await music())[0]
  expect(live.gate).toBe(1)
  expect(live.loop).toBe(true)
  expect(live.paused).toBe(false)
  expect(live.duration).toBeGreaterThan(189)
  expect(live.duration).toBeLessThan(191)
  await page.click('#lab')
  const paused = (await music())[0]
  expect(paused.paused).toBe(true)
  await page.waitForTimeout(500)
  expect((await music())[0].time).toBeCloseTo(paused.time, 2)
  await page.click('#resume')
  await expect.poll(async () => (await music())[0].time).toBeGreaterThan(paused.time + 0.1)
  await page.click('#lab')
  await page.click('#leave')
  expect((await music())[0].paused).toBe(true)
  expect((await music())[0].src).toBe('')
  await page.click('#pilot')
  await page.click('#deckLaunch')
  await page.click('#skip')
  await expect.poll(async () => (await music())[1]?.time).toBeGreaterThan(0.1)
  const replayed = await music()
  expect(replayed).toHaveLength(2)
  expect(replayed[0].paused).toBe(true)
  expect(replayed[1].gate).toBe(1)
  expect(replayed[1].time).toBeLessThan(3)
})
