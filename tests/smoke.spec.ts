import { expect, test } from '@playwright/test'

test('renders the Aether workspace shell', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Aether' })).toBeVisible()
  await expect(page.getByText('Local research canvas')).toBeVisible()
  await expect(
    page.getByRole('button', { name: /cluster board/i }),
  ).toBeVisible()
  await expect(
    page.getByRole('button', { name: /create text note/i }),
  ).toBeVisible()
})
