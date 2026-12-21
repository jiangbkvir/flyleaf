import { expect, test } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.route(
    (url) => url.pathname.startsWith('/api/'),
    (route) =>
      route.fulfill({
        status: 401,
        contentType: 'application/json',
        body: JSON.stringify({ error: 'unauthorized', code: 'unauthorized' }),
      }),
  )
  await page.route('https://**/*', (route) => route.abort())
})

test('扩展哈希入口与本地切换互不改写地址', async ({ page }) => {
  await page.goto('/')
  const search = page.locator('[data-search-input]')
  const toolsEntry = page.getByRole('link', { name: '资讯与工具' })
  await expect(toolsEntry).toHaveAttribute('href', '#/tools')
  const initial = await page.evaluate(() => ({
    href: window.location.href,
    historyLength: window.history.length,
  }))

  await toolsEntry.click()
  await expect(
    page.locator('[data-tool-page-switcher="true"]'),
  ).toBeVisible()
  expect(
    await page.evaluate(() => ({
      href: window.location.href,
      historyLength: window.history.length,
    })),
  ).toEqual(initial)

  await page.getByRole('link', { name: '返回首页' }).click()
  await expect(search).toBeVisible()
  expect(
    await page.evaluate(() => ({
      href: window.location.href,
      historyLength: window.history.length,
    })),
  ).toEqual(initial)
})

test('扩展直接打开工具哈希后切换不改地址，刷新仍进入工具页', async ({ page }) => {
  await page.goto('/#/tools')
  const toolsSwitcher = page.locator('[data-tool-page-switcher="true"]')
  await expect(toolsSwitcher).toBeVisible()
  const initial = await page.evaluate(() => ({
    href: window.location.href,
    historyLength: window.history.length,
  }))

  await page.getByRole('link', { name: '返回首页' }).click()
  const search = page.locator('[data-search-input]')
  await expect(search).toBeVisible()
  expect(
    await page.evaluate(() => ({
      href: window.location.href,
      historyLength: window.history.length,
    })),
  ).toEqual(initial)

  await page.reload()
  await expect(toolsSwitcher).toBeVisible()
})
