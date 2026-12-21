import { expect, test, type Page } from '@playwright/test'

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

async function workspaceSnapshot(page: Page) {
  return page.evaluate(() => ({
    href: window.location.href,
    historyLength: window.history.length,
  }))
}

async function expectToolPage(page: Page, index: number, count = 2) {
  const switcher = page.locator('[data-tool-page-switcher="true"]')
  await expect(switcher).toBeVisible()
  await expect(switcher).toHaveAttribute('data-tool-page-index', String(index))
  await expect(switcher).toHaveAttribute('data-tool-page-count', String(count))
}

test('首页与工具页通过快捷键双向循环且不修改地址和历史', async ({ page }) => {
  await page.goto('/')
  const search = page.locator('[data-search-input]')
  await expect(search).toBeVisible()
  const initial = await workspaceSnapshot(page)

  await page.keyboard.press('ArrowRight')
  await expectToolPage(page, 0)
  await page.keyboard.press('ArrowRight')
  await expectToolPage(page, 1)
  await page.keyboard.press('ArrowRight')
  await expect(search).toBeVisible()

  await page.keyboard.press('ArrowLeft')
  await expectToolPage(page, 1)
  await page.keyboard.press('ArrowLeft')
  await expectToolPage(page, 0)
  await page.keyboard.press('ArrowLeft')
  await expect(search).toBeVisible()

  expect(await workspaceSnapshot(page)).toEqual(initial)
})

test('鼠标切换保留工具组且刷新仍由当前地址决定入口', async ({ page }) => {
  await page.goto('/')
  const search = page.locator('[data-search-input]')
  const initial = await workspaceSnapshot(page)
  const toolsEntry = page.getByRole('link', { name: '资讯与工具' })
  await expect(toolsEntry).toHaveAttribute('href', '/tools')

  await toolsEntry.click()
  await expectToolPage(page, 0)
  await page.keyboard.press('ArrowRight')
  await expectToolPage(page, 1)
  await page.getByRole('link', { name: '返回首页' }).click()
  await expect(search).toBeVisible()
  expect(await workspaceSnapshot(page)).toEqual(initial)

  await toolsEntry.click()
  await expectToolPage(page, 1)
  await page.getByRole('link', { name: '返回首页' }).click()
  await expect(search).toBeVisible()

  await page.goto('/tools')
  await expectToolPage(page, 1)
  const directEntry = await workspaceSnapshot(page)
  await page.getByRole('link', { name: '返回首页' }).click()
  await expect(search).toBeVisible()
  expect(await workspaceSnapshot(page)).toEqual(directEntry)

  await page.reload()
  await expectToolPage(page, 1)
})

test('聚焦搜索从工具页回到首页且保持当前工具组', async ({ page }) => {
  await page.goto('/tools')
  await expectToolPage(page, 0)
  await page.keyboard.press('ArrowRight')
  await expectToolPage(page, 1)
  const beforeFocus = await workspaceSnapshot(page)

  await page.keyboard.press('/')
  const search = page.locator('[data-search-input]')
  await expect(search).toBeFocused()
  expect(await workspaceSnapshot(page)).toEqual(beforeFocus)

  await page.keyboard.press('/')
  await expect(search).toHaveValue('/')
  await expect(search).toBeFocused()

  await search.fill('')
  await search.evaluate((element) => {
    ;(element as HTMLInputElement).blur()
  })
  await page.keyboard.press('ArrowLeft')
  await expectToolPage(page, 1)
})

test('输入框优先于方向键且小键盘方向键走同一套切换规则', async ({ page }) => {
  await page.goto('/')
  const search = page.locator('[data-search-input]')
  await search.focus()
  await page.keyboard.press('ArrowRight')
  await page.keyboard.type('天气')
  await expect(search).toHaveValue('天气')
  await expect(page.locator('[data-tool-page-switcher="true"]')).toHaveCount(0)

  await search.fill('')
  await search.evaluate((element) => {
    ;(element as HTMLInputElement).blur()
  })
  await page.evaluate(() => {
    window.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'ArrowRight',
        code: 'Numpad6',
        location: 3,
        bubbles: true,
        cancelable: true,
      }),
    )
  })
  await expectToolPage(page, 0)
})

test('设置可修改快捷键并在刷新后持续生效，弹窗会拦截切换', async ({ page }) => {
  await page.goto('/')
  const initial = await workspaceSnapshot(page)
  await page.getByRole('button', { name: '打开设置' }).click()
  const dialog = page.getByRole('dialog', { name: '设置', exact: true })
  await expect(dialog).toBeVisible()
  await page.getByRole('tab', { name: '通用' }).click()

  const recorder = page.getByRole('button', {
    name: '修改下一处 / 下一页快捷键',
  })
  await recorder.click()
  await page.keyboard.press('j')
  await expect(recorder).toHaveText('J')

  await page.keyboard.press('ArrowLeft')
  await expect(dialog).toBeVisible()
  expect(await workspaceSnapshot(page)).toEqual(initial)

  await page.getByRole('button', { name: '关闭' }).click()
  await expect(dialog).toHaveCount(0)
  await page.keyboard.press('j')
  await expectToolPage(page, 0)
  expect(await workspaceSnapshot(page)).toEqual(initial)

  await page.reload()
  await expect(page.locator('[data-search-input]')).toBeVisible()
  await page.keyboard.press('j')
  await expectToolPage(page, 0)
})

test('搜索框空占位不再显示固定快捷键提示', async ({ page }) => {
  await page.goto('/')

  const search = page.locator('[data-search-input]')
  await expect(search).toBeVisible()
  await expect(search).not.toHaveAttribute('placeholder')
  await expect(page.locator('.quote-text')).toHaveCount(0)
})

test('每日一言显示时使用独立文本而不回退固定快捷键占位', async ({ page }) => {
  await page.route('https://api.diaomao.icu/**', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'text/plain',
      body: '今天也要从容出发',
    }),
  )
  await page.goto('/')

  const search = page.locator('[data-search-input]')
  await expect(search).not.toHaveAttribute('placeholder', /聚焦搜索/)
  expect(await search.getAttribute('placeholder')).toBe(' ')
  await expect(page.locator('.quote-text')).toContainText('今天也要从容出发', {
    timeout: 10_000,
  })
})

test('单个工具页仍可从两侧进入并返回首页', async ({ page }) => {
  await page.goto('/tools')
  const switcher = page.locator('[data-tool-page-switcher="true"]')
  await expect(switcher).toHaveAttribute('data-tool-page-count', '2')

  await switcher.click()
  await page.getByRole('menuitem', { name: '删除当前页' }).click()
  await page.getByRole('dialog').getByRole('button', { name: '删除' }).click()
  await expect(switcher).toHaveAttribute('data-tool-page-count', '1')

  await page.getByRole('button', { name: '下一页' }).click()
  await expect(page.locator('[data-search-input]')).toBeVisible()

  await page.getByRole('link', { name: '资讯与工具' }).click()
  await expect(switcher).toHaveAttribute('data-tool-page-count', '1')
  await page.getByRole('button', { name: '上一页' }).click()
  await expect(page.locator('[data-search-input]')).toBeVisible()
})
