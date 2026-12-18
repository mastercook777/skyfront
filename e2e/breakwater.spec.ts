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
    await expect(page.locator('#cards .unitCard')).toHaveCount(pilot ? 0 : 5)
    await expect(page.locator('#load')).toBeVisible()
    await expect(page.locator('#drop')).toBeVisible()
    await expect(page.locator('#cargoValue')).toHaveText('0 / 3')
    if (!pilot) {
      await page.keyboard.press('1')
      await expect(page.locator('#cards button').first()).toHaveAttribute('aria-pressed', 'false')
    }
    if (info.project.name === 'mobile') await page.locator('#transform').tap()
    else await page.keyboard.press('Space')
    await expect(page.locator('#transform small')).toHaveText('FLY')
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
