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

test('首页加载搜索框并支持快捷聚焦', async ({ page }) => {
  await page.goto('/')

  const search = page.locator('[data-search-input]')
  await expect(search).toBeVisible()
  await page.keyboard.press('/')
  await expect(search).toBeFocused()
  await search.fill('天气')
  await expect(search).toHaveValue('天气')
})

test('设置抽屉可以打开并显示外观配置', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: '打开设置' }).click()

  await expect(page.getByRole('dialog', { name: '设置', exact: true })).toBeVisible()
  await expect(page.getByText('界面明暗')).toBeVisible()
})

test('右上角图标悬停具有反馈且不影响点击', async ({ page }) => {
  await page.goto('/')

  const targets = [
    page.getByRole('button', { name: '打开设置' }),
    page.getByRole('link', { name: '资讯与工具' }),
    page.locator('[data-clock-fullscreen-trigger="true"]'),
    page.getByRole('button', { name: /切换到(浅色|深色)模式/ }),
    page.getByRole('button', { name: '登录或注册' }),
  ]

  for (const target of targets) {
    const iconWrapper = target.locator('[data-motion-icon]')
    await expect(iconWrapper).toHaveCount(1)
    const restTransform = await iconWrapper.evaluate(
      (element) => getComputedStyle(element).transform,
    )
    await target.hover()
    await expect
      .poll(() =>
        iconWrapper.evaluate((element) => getComputedStyle(element).transform),
      )
      .not.toBe(restTransform)
  }

  await page.getByRole('button', { name: '打开设置' }).click()
  await expect(page.getByRole('dialog', { name: '设置', exact: true })).toBeVisible()
  await page.getByRole('button', { name: '关闭' }).click()
  await expect(page.getByRole('dialog', { name: '设置', exact: true })).toHaveCount(0)
})

test('系统开启减少动态效果时保持右上角操作可用', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')

  const settings = page.getByRole('button', { name: '打开设置' })
  const iconWrapper = settings.locator('[data-motion-icon]')
  await settings.hover()
  const transform = await iconWrapper.evaluate(
    (element) => getComputedStyle(element).transform,
  )
  expect(['none', 'matrix(1, 0, 0, 1, 0, 0)']).toContain(transform)

  await settings.click()
  await expect(page.getByRole('dialog', { name: '设置', exact: true })).toBeVisible()
})

test('主题按钮可以切换明暗模式', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')

  const scheme = page.locator('html')
  const before = await scheme.getAttribute('data-scheme')
  await page.getByRole('button', { name: /切换到(浅色|深色)模式/ }).click()
  await expect.poll(() => scheme.getAttribute('data-scheme')).not.toBe(before)
})

test('设置可以控制主页右上角的快捷全屏时钟入口', async ({ page }) => {
  await page.goto('/')

  const trigger = page.locator('[data-clock-fullscreen-trigger="true"]')
  await expect(trigger).toBeVisible()

  await page.getByRole('button', { name: '打开设置' }).click()
  await page.getByRole('tab', { name: '通用' }).click()
  const shortcutSwitch = page.getByRole('switch', {
    name: '主页快捷全屏时钟',
  })
  await expect(shortcutSwitch).toBeChecked()
  await shortcutSwitch.click()
  await expect(shortcutSwitch).not.toBeChecked()
  await page.getByRole('button', { name: '关闭' }).click()
  await expect(trigger).toHaveCount(0)

  await page.reload()
  await expect(trigger).toHaveCount(0)

  await page.getByRole('button', { name: '打开设置' }).click()
  await page.getByRole('tab', { name: '通用' }).click()
  await page.getByRole('switch', { name: '主页快捷全屏时钟' }).click()
  await page.getByRole('button', { name: '关闭' }).click()
  await expect(trigger).toBeVisible()
})

test('管理员可在留言板创建、拖动并删除便利贴', async ({ page }) => {
  const requests: Array<{ method: string; body?: Record<string, unknown> }> = []
  let boardNotes: Array<Record<string, unknown>> = []

  await page.route('**/api/auth/session', (route) =>
    route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({
        user: {
          id: 'e2e-admin',
          email: 'admin@example.com',
          displayName: '测试管理员',
          createdAt: 1_700_000_000_000,
          isAdmin: true,
        },
        profile: null,
      }),
    }),
  )
  await page.route('**/api/me/profile', (route) =>
    route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({ profile: null }),
    }),
  )
  await page.route(
    (url) =>
      url.pathname === '/api/admin-notes' ||
      url.pathname.startsWith('/api/admin-notes/'),
    async (route) => {
      const request = route.request()
      const method = request.method()
      const body =
        method === 'POST' || method === 'PATCH'
          ? (request.postDataJSON() as Record<string, unknown>)
          : undefined
      requests.push({ method, body })

      if (method === 'GET') {
        await route.fulfill({
          contentType: 'application/json',
          body: JSON.stringify({ notes: boardNotes, revision: requests.length }),
        })
        return
      }

      if (method === 'POST' && body) {
        const created = {
          id: 'e2e-note',
          title: body.title,
          body: body.body,
          style: body.style,
          version: 1,
          createdAt: 1_700_000_000_000,
          updatedAt: 1_700_000_000_000,
        }
        boardNotes = [created]
        await route.fulfill({
          status: 201,
          contentType: 'application/json',
          body: JSON.stringify({ note: created, revision: 1 }),
        })
        return
      }

      if (method === 'PATCH' && body) {
        const current = boardNotes[0]
        const style = {
          ...(current?.style as Record<string, unknown> | undefined),
          ...(body.style as Record<string, unknown> | undefined),
        }
        const updated = {
          ...current,
          style,
          version: Number(current?.version ?? 1) + 1,
          updatedAt: 1_700_000_000_001,
        }
        boardNotes = [updated]
        await route.fulfill({
          contentType: 'application/json',
          body: JSON.stringify({ note: updated, revision: 2 }),
        })
        return
      }

      if (method === 'DELETE') {
        const removed = boardNotes.length > 0
        boardNotes = []
        await route.fulfill({
          status: removed ? 200 : 404,
          contentType: 'application/json',
          body: JSON.stringify(
            removed
              ? { ok: true, revision: 3 }
              : { error: '笔记不存在', code: 'not_found' },
          ),
        })
        return
      }

      await route.fulfill({ status: 405, body: 'Method not allowed' })
    },
  )

  await page.addInitScript((userId: string) => {
    window.localStorage.setItem(
      `flyleaf.v1.cloud.${userId}`,
      JSON.stringify({ syncedAt: Date.now(), signature: 'e2e' }),
    )
  }, 'e2e-admin')

  await page.goto('/')
  await page.getByRole('button', { name: '打开设置' }).click()
  await expect(page.getByRole('dialog', { name: '设置' })).toBeVisible()
  await page.getByRole('tab', { name: '通用' }).click()
  await page.getByRole('button', { name: '打开管理员留言板' }).click()
  await expect(page.getByRole('dialog', { name: '管理员留言板' })).toBeVisible()

  await page.getByLabel('便利贴内容').fill('公告：今晚维护')
  await page.getByRole('button', { name: '颜色 #9ad0ff' }).click()
  const fontSize = page.getByRole('slider', { name: '字号' })
  await fontSize.evaluate((element) => {
    const input = element as HTMLInputElement
    const setter = Object.getOwnPropertyDescriptor(
      HTMLInputElement.prototype,
      'value',
    )?.set
    setter?.call(input, '22')
    input.dispatchEvent(new Event('input', { bubbles: true }))
    input.dispatchEvent(new Event('change', { bubbles: true }))
  })
  await page.getByRole('button', { name: '贴到黑板' }).click()

  const sticky = page.locator('[data-admin-note-id="e2e-note"]')
  await expect(sticky).toContainText('公告：今晚维护')
  expect(requests.find((request) => request.method === 'POST')?.body).toMatchObject({
    title: '公告：今晚维护',
    body: '公告：今晚维护',
    style: {
      color: '#9ad0ff',
      fontSize: 22,
    },
  })

  const box = await sticky.boundingBox()
  expect(box).not.toBeNull()
  if (!box) return
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width / 2 + 80, box.y + box.height / 2 + 60)
  await page.mouse.up()

  await expect
    .poll(() => requests.filter((request) => request.method === 'PATCH').length)
    .toBe(1)
  const patch = requests.find((request) => request.method === 'PATCH')?.body
  expect(patch?.version).toBe(1)
  expect(patch?.style).toEqual({
    x: expect.any(Number),
    y: expect.any(Number),
  })
  await expect(
    page.getByText('留言已在其他设备更新，请刷新后重试'),
  ).toHaveCount(0)

  boardNotes = []
  await sticky.hover()
  await page.getByRole('button', { name: '删除留言「公告：今晚维护」' }).click()
  await expect(
    page.getByRole('dialog', { name: '删除这条留言？' }),
  ).toBeVisible()
  await page.getByRole('button', { name: '确认删除' }).click()

  await expect(sticky).toHaveCount(0)
  await expect(
    page.getByRole('dialog', { name: '删除这条留言？' }),
  ).toHaveCount(0)
  await expect(
    page.getByText('这条留言不存在或已被删除'),
  ).toHaveCount(0)
  await expect
    .poll(() => requests.filter((request) => request.method === 'DELETE').length)
    .toBe(1)
})

test('主页快捷入口复用当前时钟配置并进入沉浸式全屏', async ({ page }) => {
  await page.goto('/tools')
  await expect(page.locator('[data-clock-fullscreen-trigger="true"]')).toHaveCount(0)

  const card = page.locator('[data-tool-card-id="clock-display"]')
  await card.scrollIntoViewIfNeeded()
  await card.getByRole('button', { name: /全屏明暗/ }).click()
  await card.getByRole('button', { name: '显示秒' }).click()
  await card.getByRole('button', { name: '选择时钟主题' }).click()
  await page.getByRole('menuitem', { name: 'LED 显示屏', exact: true }).click()
  await page.getByRole('link', { name: '返回首页' }).click()

  const trigger = page.locator('[data-clock-fullscreen-trigger="true"]')
  await expect(trigger).toBeVisible()
  await trigger.click()

  const dialog = page.getByRole('dialog', { name: '全屏时钟' })
  const stage = dialog.locator('.clock-display-stage')
  await expect(dialog).toBeVisible()
  await expect(stage).toHaveAttribute('data-theme', 'led')
  await expect(stage).toHaveAttribute('data-tone', 'light')
  await expect(stage).toHaveAttribute('data-show-seconds', 'true')
  await expect(stage.locator('.clock-date-label')).toBeVisible()
  await expect(stage.locator('.clock-card-actions')).toHaveCount(0)
  await expect(stage.getByRole('button')).toHaveCount(0)
  await expect
    .poll(() => page.evaluate(() => document.fullscreenElement !== null))
    .toBe(true)

  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await expect(trigger).toBeVisible()
  await expect(trigger).toBeFocused()
  await expect
    .poll(() => page.evaluate(() => document.body.style.overflow))
    .toBe('')
})

test('浏览器拒绝原生全屏时使用页面内全屏并保持焦点隔离', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(Element.prototype, 'requestFullscreen', {
      configurable: true,
      value: () => Promise.reject(new Error('fullscreen blocked')),
    })
  })
  await page.goto('/')

  const trigger = page.locator('[data-clock-fullscreen-trigger="true"]')
  await trigger.focus()
  await trigger.click()

  const dialog = page.getByRole('dialog', { name: '全屏时钟' })
  await expect(dialog).toBeVisible()
  await expect
    .poll(() => page.evaluate(() => document.fullscreenElement === null))
    .toBe(true)
  await expect
    .poll(() => page.evaluate(() => document.body.style.overflow))
    .toBe('hidden')
  await expect
    .poll(() =>
      page.evaluate(() =>
        Boolean(
          document.activeElement?.closest('[data-clock-fullscreen="true"]'),
        ),
      ),
    )
    .toBe(true)
  await expect
    .poll(() => page.evaluate(() => document.getElementById('root')?.inert))
    .toBe(true)

  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await expect(trigger).toBeFocused()
  await expect
    .poll(() => page.evaluate(() => document.body.style.overflow))
    .toBe('')
  await expect
    .poll(() => page.evaluate(() => document.getElementById('root')?.inert))
    .toBe(false)
})

test('时间展示卡片提供快捷设置、全屏和弹窗设置入口', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/tools')

  const card = page.locator('[data-tool-card-id="clock-display"]')
  await card.scrollIntoViewIfNeeded()
  const stage = card.locator('.clock-display-stage')
  const fullscreenButton = card.getByRole('button', { name: '全屏显示时间' })
  const toneButton = card.getByRole('button', { name: /全屏明暗/ })
  const dateButton = card.getByRole('button', { name: '显示日期' })
  const hourButton = card.getByRole('button', { name: '使用 12 小时制' })
  const secondsButton = card.getByRole('button', { name: '显示秒' })
  const themeButton = card.getByRole('button', { name: '选择时钟主题' })
  await expect(fullscreenButton).toBeVisible()
  await expect(toneButton).toHaveText('深色模式')
  await expect(dateButton).toHaveAttribute('aria-pressed', 'true')
  await expect(hourButton).toHaveAttribute('aria-pressed', 'false')
  await expect(secondsButton).toHaveAttribute('aria-pressed', 'false')
  await expect(themeButton).toBeVisible()

  const compactLayout = await page.evaluate(() => {
    const stage = document.querySelector<HTMLElement>(
      '[data-tool-card-id="clock-display"] .clock-display-stage',
    )
    const scene = stage?.querySelector<HTMLElement>('.clock-display-scene')
    const timeRow = scene?.querySelector<HTMLElement>('.clock-default-time-row')
    const dateLabel = scene?.querySelector<HTMLElement>('.clock-date-label')
    const actions = stage?.querySelector<HTMLElement>('.clock-card-actions')
    const action = actions?.querySelector<HTMLElement>('.clock-card-action')
    if (!stage || !scene || !timeRow || !dateLabel || !actions || !action) {
      return null
    }

    const stageStyle = getComputedStyle(stage)
    const sceneBox = scene.getBoundingClientRect()
    const timeBox = timeRow.getBoundingClientRect()
    const dateBox = dateLabel.getBoundingClientRect()
    const actionsBox = actions.getBoundingClientRect()
    const contentTop = Math.min(timeBox.top, dateBox.top)
    const contentBottom = Math.max(timeBox.bottom, dateBox.bottom)
    return {
      display: stageStyle.display,
      backgroundColor: stageStyle.backgroundColor,
      actionsDisplay: getComputedStyle(actions).display,
      actionHeight: Math.round(action.getBoundingClientRect().height),
      actionsBelowScene: actionsBox.top >= sceneBox.bottom - 1,
      timeCenteredX: Math.abs(
        timeBox.left + timeBox.width / 2 - (sceneBox.left + sceneBox.width / 2),
      ),
      timeCenteredY: Math.abs(
        (contentTop + contentBottom) / 2 - (sceneBox.top + sceneBox.height / 2),
      ),
    }
  })
  expect(compactLayout).not.toBeNull()
  expect(compactLayout).toMatchObject({
    display: 'grid',
    backgroundColor: 'rgb(9, 11, 14)',
    actionsDisplay: 'flex',
    actionHeight: 30,
    actionsBelowScene: true,
  })
  expect(compactLayout!.timeCenteredX).toBeLessThan(2)
  expect(compactLayout!.timeCenteredY).toBeLessThan(2)

  await toneButton.click()
  await expect(toneButton).toHaveText('浅色模式')
  await dateButton.click()
  await expect(card.locator('.clock-date-label')).toHaveCount(0)
  await dateButton.click()
  await expect(dateButton).toHaveAttribute('aria-pressed', 'true')
  await expect(card.locator('.clock-date-label')).toBeVisible()
  await hourButton.click()
  await expect(hourButton).toHaveAttribute('aria-pressed', 'true')
  await secondsButton.click()
  await expect(stage).toHaveAttribute('data-show-seconds', 'true')
  await themeButton.click()
  await page.getByRole('menuitem', { name: 'LED 显示屏' }).click()
  await expect(stage).toHaveAttribute('data-theme', 'led')
  const ledCentered = await page.evaluate(() => {
    const panel = document.querySelector<HTMLElement>('.clock-led-panel')
    if (!panel) return false
    const panelBox = panel.getBoundingClientRect()
    const center = panelBox.left + panelBox.width / 2
    return ['.clock-led-time', '.clock-led-date'].every((selector) => {
      const element = panel.querySelector<HTMLElement>(selector)
      if (!element) return false
      const box = element.getBoundingClientRect()
      return Math.abs(box.left + box.width / 2 - center) < 2
    })
  })
  expect(ledCentered).toBe(true)

  await fullscreenButton.click()
  const fullscreenStage = page.locator('.clock-display-stage[data-fullscreen="true"]')
  await expect(fullscreenStage).toBeVisible()
  await expect
    .poll(() => page.evaluate(() => document.fullscreenElement !== null))
    .toBe(true)
  await expect
    .poll(() => fullscreenStage.evaluate((element) => getComputedStyle(element).backgroundImage))
    .toBe('none')
  await expect(fullscreenStage.locator('.clock-card-actions')).toHaveCount(0)
  await expect(fullscreenStage.getByRole('toolbar')).toHaveCount(0)
  await expect(fullscreenStage.getByRole('button')).toHaveCount(0)
  await expect(fullscreenStage.locator('.clock-date-label')).toBeVisible()
  await page.evaluate(async () => {
    if (document.fullscreenElement) await document.exitFullscreen()
  })
  await expect(fullscreenStage).toHaveCount(0)

  await card.getByRole('button', { name: '卡片设置' }).click()
  await page.getByRole('menuitem', { name: '组件设置' }).click()
  await expect(
    page.getByRole('dialog', { name: '时间展示设置' }),
  ).toBeVisible()
  await expect(page.getByRole('switch', { name: '显示秒' })).toBeVisible()
})

test('时钟预览不受全局明暗影响并与全屏样式一致', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/tools')

  const card = page.locator('[data-tool-card-id="clock-display"]')
  await card.scrollIntoViewIfNeeded()
  const stage = card.locator('.clock-display-stage')
  const themeButton = card.getByRole('button', { name: '选择时钟主题' })
  const fullscreenButton = card.getByRole('button', { name: '全屏显示时间' })
  const scheme = page.locator('html')
  const themes = [
    { label: '默认', id: 'default' },
    { label: '数字手表', id: 'digital-watch' },
    { label: '漫画字体', id: 'comic' },
    { label: 'LED 显示屏', id: 'led' },
    { label: '翻页时钟', id: 'flip' },
    { label: '指针时钟', id: 'analog' },
    { label: '待机时钟', id: 'standby' },
  ]

  const readStageStyle = (locator: typeof stage) =>
    locator.evaluate((element) => {
      const style = getComputedStyle(element)
      return {
        backgroundColor: style.backgroundColor,
        backgroundImage: style.backgroundImage,
        color: style.color,
      }
    })

  const before = new Map<string, Awaited<ReturnType<typeof readStageStyle>>>()
  for (const theme of themes) {
    await themeButton.click()
    await page.getByRole('menuitem', { name: theme.label, exact: true }).click()
    await expect(stage).toHaveAttribute('data-theme', theme.id)
    before.set(theme.id, await readStageStyle(stage))
  }

  const schemeBefore = await scheme.getAttribute('data-scheme')
  await page.getByRole('button', { name: /切换到(浅色|深色)模式/ }).click()
  await expect.poll(() => scheme.getAttribute('data-scheme')).not.toBe(schemeBefore)
  await page.waitForTimeout(650)

  for (const theme of themes) {
    await themeButton.click()
    await page.getByRole('menuitem', { name: theme.label, exact: true }).click()
    const current = await readStageStyle(stage)
    expect(current).toEqual(before.get(theme.id))
    await expect(stage.locator('.clock-date-label')).toBeVisible()

    await fullscreenButton.click()
    const fullscreenStage = page.locator(
      '.clock-display-stage[data-fullscreen="true"]',
    )
    await expect(fullscreenStage).toBeVisible()
    await expect
      .poll(() => page.evaluate(() => document.fullscreenElement !== null))
      .toBe(true)
    expect(await readStageStyle(fullscreenStage)).toEqual(current)
    await expect(fullscreenStage.locator('.clock-date-label')).toBeVisible()
    await page.evaluate(async () => {
      if (document.fullscreenElement) await document.exitFullscreen()
    })
    await expect(fullscreenStage).toHaveCount(0)
  }

  await themeButton.click()
  await page.getByRole('menuitem', { name: '指针时钟', exact: true }).click()
  const analogFace = stage.locator('.clock-analog-face')
  const analogDigital = stage.locator('.clock-analog-digital')
  const analogFaceBox = await analogFace.boundingBox()
  const analogDigitalBox = await analogDigital.boundingBox()
  expect(analogFaceBox).not.toBeNull()
  expect(analogDigitalBox).not.toBeNull()
  expect(analogDigitalBox!.y).toBeGreaterThanOrEqual(
    analogFaceBox!.y + analogFaceBox!.height,
  )
  expect(
    Math.abs(
      analogDigitalBox!.x + analogDigitalBox!.width / 2 -
        (analogFaceBox!.x + analogFaceBox!.width / 2),
    ),
  ).toBeLessThan(2)

  await card.getByRole('button', { name: '显示日期' }).click()
  await expect(stage.locator('.clock-date-label')).toHaveCount(0)
  await fullscreenButton.click()
  const fullscreenStage = page.locator('.clock-display-stage[data-fullscreen="true"]')
  await expect(fullscreenStage).toBeVisible()
  await expect
    .poll(() => page.evaluate(() => document.fullscreenElement !== null))
    .toBe(true)
  await expect(fullscreenStage.locator('.clock-date-label')).toHaveCount(0)
  await expect.poll(() => fullscreenStage.evaluate((element) => {
    const face = element.querySelector('.clock-analog-face')?.getBoundingClientRect()
    const digital = element.querySelector('.clock-analog-digital')?.getBoundingClientRect()
    if (!face || !digital) return false
    return digital.top >= face.bottom &&
      Math.abs(digital.left + digital.width / 2 - (face.left + face.width / 2)) < 2
  })).toBe(true)
  await page.evaluate(async () => {
    if (document.fullscreenElement) await document.exitFullscreen()
  })
  await expect(fullscreenStage).toHaveCount(0)
})

test('IP 查询组件展示当前出口 IP 并支持手动查询归属地', async ({ page }) => {
  const lookedUp: string[] = []

  await page.route('https://api.diaomao.icu/v2/ip', (route) =>
    route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify({ data: { ip: '8.8.8.8' } }),
    }),
  )
  await page.route('https://ipwho.is/**', async (route) => {
    const url = new URL(route.request().url())
    const ip = decodeURIComponent(url.pathname.slice(1))
    lookedUp.push(ip)
    const details =
      ip === '1.1.1.1'
        ? {
            ip,
            success: true,
            type: 'IPv4',
            continent: '大洋洲',
            country: '澳大利亚',
            region: '昆士兰州',
            city: '南布里斯班',
            postal: '4101',
            connection: {
              asn: 13335,
              org: 'Cloudflare, Inc.',
              isp: 'Cloudflare',
            },
            timezone: { id: 'Australia/Brisbane' },
          }
        : {
            ip,
            success: true,
            type: 'IPv4',
            continent: '北美洲',
            country: '美国',
            region: '加利福尼亚州',
            city: '山景城',
            postal: '94043',
            connection: {
              asn: 15169,
              org: 'Google LLC',
              isp: 'Google LLC',
            },
            timezone: { id: 'America/Los_Angeles' },
          }
    await route.fulfill({
      contentType: 'application/json',
      body: JSON.stringify(details),
    })
  })

  await page.goto('/tools')
  const card = page.locator('[data-tool-card-id="ip-lookup"]')
  await card.scrollIntoViewIfNeeded()

  await expect(card.getByText('当前 IP · 8.8.8.8')).toBeVisible()
  await expect(card.getByText('美国', { exact: true })).toBeVisible()
  await expect(card.getByText('山景城', { exact: true })).toBeVisible()

  await card
    .getByRole('textbox', { name: 'IP 地址', exact: true })
    .fill('1.1.1.1')
  await card.getByRole('button', { name: '查询', exact: true }).click()

  await expect(card.getByText('指定 IP · 1.1.1.1')).toBeVisible()
  await expect(card.getByText('澳大利亚', { exact: true })).toBeVisible()
  await expect(card.getByText('Cloudflare', { exact: true })).toBeVisible()
  expect(lookedUp).toEqual(expect.arrayContaining(['8.8.8.8', '1.1.1.1']))
})

test('手机号归属地组件仅在本机解析且不上传号码', async ({ page }) => {
  const requestedUrls: string[] = []
  page.on('request', (request) => requestedUrls.push(request.url()))

  await page.goto('/tools')
  const card = page.locator('[data-tool-card-id="phone-lookup"]')
  await card.scrollIntoViewIfNeeded()
  await expect(card.getByText('离线查询', { exact: true })).toBeVisible()

  await card
    .getByRole('textbox', { name: '手机号', exact: true })
    .fill('13800138000')
  await card.getByRole('button', { name: '查询', exact: true }).click()

  await expect(card.getByText('138****8000', { exact: true })).toBeVisible({
    timeout: 15_000,
  })
  await expect(card.getByText('中国移动', { exact: true })).toBeVisible()
  await expect(card.getByText('北京', { exact: true })).toHaveCount(2)
  await expect(card.getByText('010', { exact: true })).toBeVisible()
  expect(requestedUrls.some((url) => url.includes('13800138000'))).toBe(false)
})

test('工具卡片支持标题拖动和八个方向缩放', async ({ page }) => {
  await page.goto('/tools')

  const card = page.locator('[data-tool-card-id="quote"]')
  await card.evaluate((element) =>
    element.scrollIntoView({ block: 'center', behavior: 'instant' }),
  )
  await expect(card).toBeVisible()
  const title = card.locator('header.drag-handle h3')
  await expect(title).toBeVisible()
  const handles = card.locator('.react-resizable-handle')
  await expect(handles).toHaveCount(8)

  await card.hover()
  const handleAppearance = await handles.evaluateAll((elements) =>
    elements.map((element) => ({
      opacity: getComputedStyle(element).opacity,
      markerDisplay: getComputedStyle(element, '::after').display,
      backgroundImage: getComputedStyle(element).backgroundImage,
    })),
  )
  expect(handleAppearance).toEqual(
    Array.from({ length: 8 }, () => ({
      opacity: '0',
      markerDisplay: 'none',
      backgroundImage: 'none',
    })),
  )

  const handleAt = async (x: number, y: number) =>
    page.evaluate(
      ({ x, y }) =>
        String(document.elementFromPoint(x, y)?.className ?? ''),
      { x, y },
    )

  const initialBox = await card.boundingBox()
  expect(initialBox).not.toBeNull()
  const edgePoints = [
    {
      axis: 'n',
      x: initialBox!.x + initialBox!.width * 0.32,
      y: initialBox!.y + 2,
    },
    {
      axis: 'e',
      x: initialBox!.x + initialBox!.width - 2,
      y: initialBox!.y + initialBox!.height * 0.32,
    },
    {
      axis: 's',
      x: initialBox!.x + initialBox!.width * 0.68,
      y: initialBox!.y + initialBox!.height - 2,
    },
    {
      axis: 'w',
      x: initialBox!.x + 2,
      y: initialBox!.y + initialBox!.height * 0.68,
    },
    {
      axis: 'nw',
      x: initialBox!.x + 4,
      y: initialBox!.y + 4,
    },
    {
      axis: 'ne',
      x: initialBox!.x + initialBox!.width - 4,
      y: initialBox!.y + 4,
    },
    {
      axis: 'se',
      x: initialBox!.x + initialBox!.width - 4,
      y: initialBox!.y + initialBox!.height - 4,
    },
    {
      axis: 'sw',
      x: initialBox!.x + 4,
      y: initialBox!.y + initialBox!.height - 4,
    },
  ]
  for (const point of edgePoints) {
    expect(await handleAt(point.x, point.y)).toContain(
      `react-resizable-handle-${point.axis}`,
    )
  }

  const beforeDrag = await card.boundingBox()
  const titleBox = await title.boundingBox()
  expect(beforeDrag).not.toBeNull()
  expect(titleBox).not.toBeNull()
  await page.mouse.move(
    titleBox!.x + titleBox!.width / 2,
    titleBox!.y + titleBox!.height / 2,
  )
  await page.mouse.down()
  await page.mouse.move(
    titleBox!.x + titleBox!.width / 2 + 90,
    titleBox!.y + titleBox!.height / 2 + 40,
    { steps: 10 },
  )
  await page.mouse.up()
  await page.waitForTimeout(250)
  const afterDrag = await card.boundingBox()
  expect(afterDrag).not.toBeNull()
  expect(afterDrag!.x).toBeGreaterThan(beforeDrag!.x + 50)

  const rightEdgeX = afterDrag!.x + afterDrag!.width - 2
  const rightEdgeY = afterDrag!.y + afterDrag!.height * 0.32
  expect(await handleAt(rightEdgeX, rightEdgeY)).toContain(
    'react-resizable-handle-e',
  )
  await page.mouse.move(rightEdgeX, rightEdgeY)
  await page.mouse.down()
  await page.mouse.move(rightEdgeX + 120, rightEdgeY, { steps: 10 })
  await page.mouse.up()
  await page.waitForTimeout(250)
  const afterEdgeResize = await card.boundingBox()
  expect(afterEdgeResize).not.toBeNull()
  expect(afterEdgeResize!.width).toBeGreaterThan(afterDrag!.width + 50)

  const resizeHandle = card.locator('.react-resizable-handle-se')
  const resizeBox = await resizeHandle.boundingBox()
  expect(resizeBox).not.toBeNull()
  await page.mouse.move(
    resizeBox!.x + resizeBox!.width / 2,
    resizeBox!.y + resizeBox!.height / 2,
  )
  await page.mouse.down()
  await page.mouse.move(
    resizeBox!.x + resizeBox!.width / 2 + 120,
    resizeBox!.y + resizeBox!.height / 2 + 80,
    { steps: 10 },
  )
  await page.mouse.up()
  await page.waitForTimeout(250)
  const afterResize = await card.boundingBox()
  expect(afterResize).not.toBeNull()
  expect(afterResize!.width).toBeGreaterThan(afterEdgeResize!.width + 50)
  expect(afterResize!.height).toBeGreaterThan(afterEdgeResize!.height + 50)
})
