import { readFile } from 'node:fs/promises'
import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'
import { expect, test } from './fixtures'
import { sidebarFrom, wcagTags } from './pages'

interface Stored {
  id: string
  createdAt: string
  updatedAt: string
  [field: string]: unknown
}

interface Backup {
  records: Record<string, Stored[]>
}

const dayLength = 86_400_000

function isBackup(value: unknown): value is Backup {
  return typeof value === 'object' && value !== null && 'records' in value
}

function first(backup: Backup, table: string): Stored {
  const record = backup.records[table]?.[0]
  if (!record) {
    throw new Error(`Die Sicherung hat keinen Eintrag in ${table}`)
  }
  return record
}

function daysAgoAt(days: number, hour: number): string {
  const day = new Date(Date.now() - days * dayLength)
  day.setHours(hour, 0, 0, 0)
  return day.toISOString()
}

function weekdayAt(weeksAgo: number, weekday: number, hour: number): string {
  const day = new Date(Date.now() - weeksAgo * 7 * dayLength)
  day.setDate(day.getDate() - ((day.getDay() + 6) % 7) + weekday)
  day.setHours(hour, 0, 0, 0)
  return day.toISOString()
}

function clone(
  template: Stored,
  index: number,
  at: string,
  fields: Record<string, unknown>,
): Stored {
  return {
    ...template,
    ...fields,
    id: `${template.id.slice(0, 24)}${index.toString(16).padStart(12, '0')}`,
    createdAt: at,
    updatedAt: at,
  }
}

async function recordToday(page: Page): Promise<void> {
  await page.goto('/eintrag')
  await page.getByLabel('Was hat gut geklappt?').fill('Ganz nah vorbei.')
  for (let step = 0; step < 3; step += 1) {
    await page.getByRole('button', { name: 'Abstand vergrößern' }).click()
  }
  await page.getByRole('button', { name: 'Speichern' }).click()
  await expect(page).toHaveURL('/')

  await page.goto('/schnellcheck')
  await page.getByRole('button', { name: /Geschafft/ }).click()
  await page.getByRole('button', { name: /Eskaliert/ }).click()
  await page.getByRole('button', { name: 'Details ergänzen' }).click()
  await page.getByRole('button', { name: 'windig' }).click()
  await page.getByLabel('Beim Ausraster').fill('Hund auf der anderen Straßenseite.')
  await page.getByRole('button', { name: 'Speichern' }).click()
  await expect(page).toHaveURL('/')
}

async function downloadBackup(page: Page): Promise<Backup> {
  await page.goto('/mehr/sichern')
  const waiting = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Sicherung erstellen' }).click()
  const path = await (await waiting).path()
  const parsed: unknown = JSON.parse(await readFile(path, 'utf8'))
  if (!isBackup(parsed)) {
    throw new Error('Die Sicherung hat kein lesbares Format')
  }
  return parsed
}

function withHistory(backup: Backup): Backup {
  const walk = first(backup, 'walks')
  const walkTag = first(backup, 'walkTags')
  const note = first(backup, 'notes')
  const moment = first(backup, 'moments')
  const rain = backup.records.tags?.find((tag) => tag.name === 'Regen')?.id
  const walks: Stored[] = []
  const walkTags: Stored[] = []
  for (let index = 0; index < 5; index += 1) {
    const windyAt = weekdayAt(4, index, 18)
    const windy = clone(walk, index + 1, windyAt, {
      walkedAt: windyAt,
      managed: index === 4 ? 1 : 0,
      avoided: 0,
      escalated: index === 4 ? 0 : 1,
    })
    const calmAt = weekdayAt(2, index, 8)
    const calm = clone(walk, index + 11, calmAt, {
      walkedAt: calmAt,
      managed: 2,
      avoided: 1,
      escalated: 0,
    })
    walks.push(windy, calm)
    walkTags.push(
      clone(walkTag, index + 1, windyAt, { walkId: windy.id }),
      clone(walkTag, index + 11, calmAt, { walkId: calm.id, tagId: rain }),
    )
  }
  const oldest = walks[0]
  const longAgo = daysAgoAt(42, 10)
  return {
    ...backup,
    records: {
      ...backup.records,
      walks: [...(backup.records.walks ?? []), ...walks],
      walkTags: [...(backup.records.walkTags ?? []), ...walkTags],
      notes: [
        ...(backup.records.notes ?? []),
        clone(note, 1, oldest?.createdAt ?? longAgo, {
          walkId: oldest?.id,
          text: 'Bruno springt in die Leine. Ich musste umdrehen.',
        }),
      ],
      moments: [
        ...(backup.records.moments ?? []),
        clone(moment, 1, longAgo, { happenedAt: longAgo, distanceMeters: 40 }),
      ],
    },
  }
}

test('der Fortschritt zeigt Vergleich, Erinnerung und Muster ohne Verstöße', async ({ page }) => {
  await recordToday(page)
  const history = withHistory(await downloadBackup(page))
  await page.locator('input[type="file"]').setInputFiles({
    name: 'sfxdogs-sicherung.json',
    mimeType: 'application/json',
    buffer: Buffer.from(JSON.stringify(history)),
  })
  await expect(page.getByText('Sicherung eingespielt')).toBeVisible()

  await page.goto('/fortschritt')
  await expect(page.getByText('Bruno, seit 6 Wochen')).toBeVisible()
  await expect(page.getByText(/Vor \d Wochen 1 von 5 Begegnungen gut gelöst/)).toBeVisible()
  await expect(page.getByRole('heading', { name: /Weißt du noch\?/ })).toBeVisible()
  await expect(page.getByText('„Bruno springt in die Leine. Ich musste umdrehen.“')).toBeVisible()
  await expect(page.getByText('40 m')).toBeVisible()
  await expect(page.getByText('Bei „windig“ gab es öfter einen Ausraster.')).toBeVisible()
  await expect(page.getByText('Kein Urteil, nur ein Hinweis.')).toBeVisible()

  for (const width of [390, sidebarFrom]) {
    await page.setViewportSize({ width, height: 844 })
    const results = await new AxeBuilder({ page }).withTags(wcagTags).analyze()
    expect(results.violations).toEqual([])
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(overflow).toBeLessThanOrEqual(0)
  }
})
