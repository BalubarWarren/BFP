import { expect, test } from '@playwright/test'

// Uses an address that is not (and cannot be) a real account: the .invalid domain is reserved.
const FAKE_EMAIL = 'checkly-fault-test@example.invalid'

test('a wrong password shows a friendly error and the app keeps working', async ({ page }) => {
  const pageErrors: string[] = []
  page.on('pageerror', (err) => pageErrors.push(err.message))

  await page.goto('https://bfp-gamma.vercel.app/login')

  const emailInput = page.getByPlaceholder('your.email@bfp-benguet.gov.ph')
  await emailInput.click()
  await emailInput.fill(FAKE_EMAIL)
  const passwordInput = page.getByPlaceholder('Enter your password')
  await passwordInput.click()
  await passwordInput.fill('definitely-not-the-password')
  await page.getByRole('button', { name: 'Sign In' }).click()

  // The generic, friendly message (or the lockout notice, which is also a handled message).
  await expect(
    page.getByText(/Invalid email or password|Too many failed login attempts/),
  ).toBeVisible({ timeout: 15000 })

  // Still on the login page, form still usable, no crash.
  await expect(page).toHaveURL(/\/login/)
  await expect(page.getByRole('button', { name: 'Sign In' })).toBeEnabled()
  await expect(page.getByText(/Application error|Internal Server Error/i)).toHaveCount(0)
  expect(pageErrors, `uncaught page errors: ${pageErrors.join(' | ')}`).toEqual([])
})
