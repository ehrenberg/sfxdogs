import { test as base, expect } from '@playwright/test'
import type { Page } from '@playwright/test'

export const dogName = 'Bruno'
export const heuteHeading = `Heute mit ${dogName}`

export async function createFirstDog(page: Page, helpLearning = false): Promise<void> {
  await page.goto('/')
  await page.getByRole('link', { name: 'Los geht’s' }).click()
  if (!helpLearning) {
    await page.getByRole('switch', { name: /Beim Lernen helfen/ }).click()
  }
  await page.getByLabel('Name').fill(dogName)
  await page.getByRole('button', { name: 'Weiter' }).click()
  await expect(page.getByRole('heading', { level: 1, name: heuteHeading })).toBeVisible()
}

export const test = base.extend({
  page: async ({ page }, use) => {
    await createFirstDog(page)
    await use(page)
  },
})

export { expect }
