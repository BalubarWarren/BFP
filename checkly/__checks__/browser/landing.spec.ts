import { expect, test } from '@playwright/test'

test('landing page shows the main heading and the portal button', async ({ page }) => {
  const response = await page.goto('https://bfp-gamma.vercel.app/')
  expect(response?.status()).toBe(200)

  await expect(page.getByRole('heading', { level: 1, name: /Every fire report/i })).toBeVisible()
  await expect(page.getByRole('link', { name: /Access System Portal/i })).toBeVisible()
})
