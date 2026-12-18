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
    await expect(page.locator('#matchHud .cl-hq')).toHaveCount(2)
    await expect(page.locator('#postHud .postChip')).toHaveCount(4)
    await expect(page.locator('#cards .unitCard')).toHaveCount(pilot ? 0 : 5)
    await expect(page.locator('#load')).toBeVisible({ visible: !pilot })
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
