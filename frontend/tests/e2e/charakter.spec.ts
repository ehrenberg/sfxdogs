import AxeBuilder from '@axe-core/playwright'
import type { Locator, Page } from '@playwright/test'
import { expect, test } from './fixtures'
import { touchMin, wcagTags } from './pages'

async function expectNoViolations(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page }).withTags(wcagTags).analyze()
  expect(results.violations).toEqual([])
}

async function expectTouchTargets(scope: Locator): Promise<void> {
  const targets = scope.locator('button:visible, a:visible')
  const count = await targets.count()
  expect(count).toBeGreaterThan(0)
  for (let index = 0; index < count; index += 1) {
    const box = await targets.nth(index).boundingBox()
    const name = (await targets.nth(index).textContent()) ?? ''
    expect(Math.round(box?.height ?? 0), `Höhe von ${name}`).toBeGreaterThanOrEqual(touchMin)
    expect(Math.round(box?.width ?? 0), `Breite von ${name}`).toBeGreaterThanOrEqual(touchMin)
  }
}

async function showOnHome(page: Page): Promise<void> {
  await page.goto('/mehr/aussehen')
  await page.getByRole('switch', { name: /Auf der Startseite zeigen/ }).click()
  await expect(page.getByRole('switch', { name: /Auf der Startseite zeigen/ })).toBeChecked()
  await page.goto('/')
}

async function settledScene(
  page: Page,
  name: string,
): Promise<{ scene: Locator; moving: boolean }> {
  const scene = page.getByRole('region', { name })
  await expect(scene).toBeVisible()
  const frame = scene.locator('.dog-scene__frame')
  await expect(frame).not.toHaveAttribute('data-status', 'loading')
  return { scene, moving: (await frame.getAttribute('data-status')) === 'ready' }
}

test('die Szene ist aus, bis man sie einschaltet', async ({ page }) => {
  await expect(page.getByRole('region', { name: 'Bruno auf der Wiese' })).toHaveCount(0)
  await page.goto('/mehr')
  await page.getByRole('link', { name: /Hund Charakter/ }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'So sieht Bruno aus' })).toBeVisible()
  await page.getByRole('switch', { name: /Auf der Startseite zeigen/ }).click()
  await page.goto('/')
  await expect(page.getByRole('region', { name: 'Bruno auf der Wiese' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('region', { name: 'Bruno auf der Wiese' })).toBeVisible()
})

test('der Hund lebt auf der Startseite und reagiert', async ({ page }, testInfo) => {
  await showOnHome(page)
  const { scene, moving } = await settledScene(page, 'Bruno auf der Wiese')
  test.skip(!moving, 'Dieser Browser hat hier kein WebGL. Der Ersatztext hat einen eigenen Test.')

  const picture = await scene.locator('canvas').screenshot()
  await page.screenshot({ path: testInfo.outputPath('wiese.png') })
  expect(picture.byteLength).toBeGreaterThan(4000)

  await scene.getByRole('button', { name: 'Streicheln' }).click()
  await expect(scene.getByText('Bruno freut sich über dich.').first()).toBeVisible()
  await scene.getByRole('button', { name: 'Ball werfen' }).click()
  await expect(scene.getByText('Bruno flitzt dem Ball hinterher.').first()).toBeVisible()
  await expectTouchTargets(scene)
  await expectNoViolations(page)

  await scene.getByRole('button', { name: 'Pause' }).click()
  await expect(scene.getByRole('button', { name: 'Weiterspielen' })).toBeVisible()
  await page.reload()
  const again = await settledScene(page, 'Bruno auf der Wiese')
  await expect(again.scene.getByRole('button', { name: 'Weiterspielen' })).toBeVisible()
})

test('mit weniger Bewegung steht die Szene still und bleibt bedienbar', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await showOnHome(page)
  const { scene, moving } = await settledScene(page, 'Bruno auf der Wiese')
  test.skip(!moving, 'Dieser Browser hat hier kein WebGL. Der Ersatztext hat einen eigenen Test.')

  await expect(scene.getByRole('button', { name: 'Pause' })).toHaveCount(0)
  await scene.getByRole('button', { name: 'Leckerli' }).click()
  await expect(scene.getByText('Bruno schnappt sich das Leckerli.').first()).toBeVisible()
  await expectNoViolations(page)
})

test('ohne 3D Ansicht beschreibt die Startseite den Hund in Worten', async ({ page }) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null
  })
  await showOnHome(page)
  const { scene, moving } = await settledScene(page, 'Bruno auf der Wiese')

  expect(moving).toBe(false)
  await expect(
    scene.getByText(/Die bewegte Ansicht läuft auf diesem Gerät nicht. Bruno ist/),
  ).toBeVisible()
  await expect(scene.getByRole('button')).toHaveCount(0)
  await expect(scene.getByRole('link', { name: 'Aussehen ändern' })).toBeVisible()
  await expectNoViolations(page)
})

test('das Aussehen wird gestaltet, gespeichert und bleibt nach dem Neuladen', async ({
  page,
}, testInfo) => {
  await page.goto('/mehr/hunde')
  await page.getByRole('link', { name: 'Aussehen von Bruno gestalten' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'So sieht Bruno aus' })).toBeVisible()
  const { scene } = await settledScene(page, 'So sieht Bruno aus')

  await page
    .getByRole('group', { name: 'Fellfarbe' })
    .getByRole('button', { name: 'Fuchsrot' })
    .click()
  await page
    .getByRole('group', { name: 'Zeichnung' })
    .getByRole('button', { name: 'Socken' })
    .click()
  await page
    .getByRole('group', { name: 'Zweite Farbe' })
    .getByRole('button', { name: 'Weiß' })
    .click()
  await page
    .getByRole('group', { name: 'Ohren' })
    .getByRole('button', { name: 'Stehohren' })
    .click()
  await page.getByRole('group', { name: 'Dazu' }).getByRole('button', { name: 'Halstuch' }).click()
  await expect(scene.getByText(/Fell in Fuchsrot und Weiß, Socken, Stehohren/)).toBeVisible()
  await page.screenshot({ path: testInfo.outputPath('gestalter.png') })
  await expectNoViolations(page)
  await expectTouchTargets(page.locator('main'))

  await page.getByRole('button', { name: 'Aussehen speichern' }).click()
  await expect(page.getByText('Aussehen gespeichert')).toBeVisible()

  await page.reload()
  await expect(
    page.getByRole('group', { name: 'Ohren' }).getByRole('button', { name: 'Stehohren' }),
  ).toHaveAttribute('aria-pressed', 'true')
  await expect(
    page.getByRole('group', { name: 'Dazu' }).getByRole('button', { name: 'Halstuch' }),
  ).toHaveAttribute('aria-pressed', 'true')

  await page.getByRole('button', { name: 'Würfeln' }).click()
  await showOnHome(page)
  const home = await settledScene(page, 'Bruno auf der Wiese')
  await home.scene.getByRole('link', { name: 'Aussehen ändern' }).click()
  await expect(
    page.getByRole('group', { name: 'Ohren' }).getByRole('button', { name: 'Stehohren' }),
  ).toHaveAttribute('aria-pressed', 'true')
})
