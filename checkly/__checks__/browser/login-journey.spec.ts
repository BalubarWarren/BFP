import { expect, test } from '@playwright/test'

const BASE_URL = 'https://bfp-gamma.vercel.app'

test('investigator logs in, sees the dashboard and reports list, then logs out', async ({ page }) => {
  const email = process.env.FT_MONITOR_EMAIL
  const password = process.env.FT_MONITOR_PASSWORD
  if (!email || !password) throw new Error('FT_MONITOR_EMAIL / FT_MONITOR_PASSWORD are not set in Checkly')

  await page.goto(`${BASE_URL}/login`)
  await expect(page.getByRole('heading', { name: 'Sign in to FireTrack' })).toBeVisible()

  // The fields start read-only (to stop browser autofill) and unlock on focus, so click first.
  const emailInput = page.getByPlaceholder('your.email@bfp-benguet.gov.ph')
  await emailInput.click()
  await emailInput.fill(email)
  const passwordInput = page.getByPlaceholder('Enter your password')
  await passwordInput.click()
  await passwordInput.fill(password)
  await page.getByRole('button', { name: 'Sign In' }).click()

  // Dashboard (an Investigator's home is /municipal).
  await page.waitForURL(/\/municipal\/?$/, { timeout: 20000 })
  const myReports = page.getByRole('link', { name: 'My Reports' }).first()
  await expect(myReports).toBeVisible()

  // Reports list.
  await myReports.click()
  await page.waitForURL(/\/municipal\/reports\/?$/, { timeout: 20000 })
  await expect(page.getByRole('heading', { name: 'My Submitted Reports' })).toBeVisible()

  // Log out.
  await page.getByRole('button', { name: 'Log out' }).first().click()
  await page.waitForURL(/\/login/, { timeout: 20000 })
  await expect(page.getByRole('heading', { name: 'Sign in to FireTrack' })).toBeVisible()
})
