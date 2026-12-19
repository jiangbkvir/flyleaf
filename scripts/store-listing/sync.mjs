import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from '@playwright/test'
import {
  CWS_LOCALES,
  LISTING_LOCALES,
  validateListing,
} from './validate.mjs'

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../..',
)
const dashboardUrl = 'https://chrome.google.com/webstore/devconsole/'
const defaultProfile = '.cache/cws-dashboard'
const errorScreenshot = 'store/.sync-error.png'

export const LOCALE_ALIASES = {
  'zh-CN': ['Chinese (Simplified)', '中文（简体）', '简体中文', 'zh_CN'],
  'zh-TW': ['Chinese (Traditional)', '中文（繁体）', '繁體中文', 'zh_TW'],
  'en-US': ['English', '英语', '英文', 'en'],
  'ja-JP': ['Japanese', '日语', '日文', 'ja'],
}

function positiveInteger(value, name, fallback) {
  if (value === undefined) return fallback
  const parsed = Number(value)
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new Error(`${name} 必须是正整数`)
  }
  return parsed
}

export function parseArgs(args) {
  const options = {
    listing: 'store/listing.json',
    profile: defaultProfile,
    extensionId: '',
    publisherId: '',
    apply: false,
    locale: '',
    loginTimeoutMs: 10 * 60 * 1000,
    timeoutMs: 45 * 1000,
  }
  for (let index = 0; index < args.length; index += 1) {
    const argument = args[index]
    if (argument === '--listing') options.listing = args[++index]
    else if (argument === '--profile') options.profile = args[++index]
    else if (argument === '--extension-id') options.extensionId = args[++index]
    else if (argument === '--publisher-id') options.publisherId = args[++index]
    else if (argument === '--locale') options.locale = args[++index]
    else if (argument === '--login-timeout') {
      options.loginTimeoutMs = positiveInteger(
        args[++index],
        '--login-timeout',
      )
    } else if (argument === '--timeout') {
      options.timeoutMs = positiveInteger(args[++index], '--timeout')
    } else if (argument === '--apply') options.apply = true
    else if (argument === '--dry-run') options.apply = false
    else if (argument === '--help' || argument === '-h') options.help = true
    else throw new Error(`未知参数：${argument}`)
  }
  if (options.listing === undefined) throw new Error('缺少参数 --listing')
  if (options.profile === undefined) throw new Error('缺少参数 --profile')
  if (options.extensionId === undefined) {
    throw new Error('缺少参数 --extension-id')
  }
  if (options.publisherId === undefined) {
    throw new Error('缺少参数 --publisher-id')
  }
  if (options.locale === undefined) throw new Error('缺少参数 --locale')
  return options
}

function printHelp() {
  console.log(`用法：
  node scripts/store-listing/sync.mjs [--dry-run] [--locale zh-CN]
    [--profile .cache/cws-dashboard] [--extension-id <id>]
    [--publisher-id <id>] [--listing store/listing.json]
    [--login-timeout 600000] [--timeout 45000] [--apply]

默认是只读试运行，只比较说明并列出计划上传的截图。
加 --apply 才会填写商店说明并上传对应语言的截图，但不会点击提审。

首次运行会打开独立 Chrome 配置目录。若未登录，请在窗口中完成 Google
登录；脚本不会读取或保存 Google 凭据。登录后等待脚本继续即可。`)
}

export function resolveLocales(listing, requestedLocale) {
  const requested = requestedLocale
    .split(',')
    .map((locale) => locale.trim())
    .filter(Boolean)
  if (requested.length === 0) return LISTING_LOCALES
  for (const locale of requested) {
    if (!LISTING_LOCALES.includes(locale)) {
      throw new Error(
        `不支持的语言：${locale}，可选 ${LISTING_LOCALES.join('、')}`,
      )
    }
    if (!listing.locales?.[locale]) {
      throw new Error(`商店资料缺少语言：${locale}`)
    }
  }
  return [...new Set(requested)]
}

export function screenshotFiles(listingPath, entry) {
  const rootDir = path.dirname(listingPath)
  return (entry.screenshots ?? []).map((screenshot) =>
    path.resolve(rootDir, screenshot),
  )
}

export function normalizeDescription(value) {
  return String(value ?? '')
    .replace(/\r\n?/gu, '\n')
    .trimEnd()
}

export function localeAliases(locale, entry) {
  return [
    entry?.displayName,
    locale,
    CWS_LOCALES[locale],
    ...(LOCALE_ALIASES[locale] ?? []),
  ].filter((value, index, values) => value && values.indexOf(value) === index)
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&')
}

function itemUrl(extensionId, publisherId) {
  if (!publisherId) return ''
  return `${dashboardUrl}${publisherId}/${extensionId}/edit`
}

async function waitForDashboard(page, extensionId, options) {
  const deadline = Date.now() + options.loginTimeoutMs
  let loginHintShown = false
  while (Date.now() < deadline) {
    const currentUrl = page.url()
    if (currentUrl.includes(extensionId)) return
    const onDashboard =
      currentUrl.startsWith(dashboardUrl) &&
      !currentUrl.includes('accounts.google.com')
    if (
      currentUrl.includes('accounts.google.com') ||
      (await page.getByText(/登录|Sign in/iu).first().isVisible().catch(() => false))
    ) {
      if (!loginHintShown) {
        console.log(
          '未检测到 Chrome 应用商店登录，请在弹出的 Chrome 窗口完成登录；脚本会等待…',
        )
        loginHintShown = true
      }
    } else if (onDashboard && options.publisherId) {
      return
    }
    const itemLink = page
      .locator(`a[href*="${extensionId}"]`)
      .filter({ visible: true })
      .first()
    if ((await itemLink.count()) > 0) {
      await itemLink.click()
      await page.waitForLoadState('domcontentloaded')
      await page.waitForTimeout(800)
      if (page.url().includes(extensionId)) return
    }
    await page.waitForTimeout(1_000)
  }
  throw new Error(
    `等待 Chrome 应用商店登录或扩展条目超时（${Math.round(
      options.loginTimeoutMs / 1000,
    )} 秒）`,
  )
}

async function openItemPage(page, options) {
  await page.goto(dashboardUrl, {
    waitUntil: 'domcontentloaded',
    timeout: options.timeoutMs,
  })
  await waitForDashboard(page, options.extensionId, options)
  if (!page.url().includes(options.extensionId) && options.publisherId) {
    await page.goto(itemUrl(options.extensionId, options.publisherId), {
      waitUntil: 'domcontentloaded',
      timeout: options.timeoutMs,
    })
  }
  if (!page.url().includes(options.extensionId)) {
    throw new Error(`没有打开扩展 ${options.extensionId} 的商品详情页`)
  }
  await page.waitForLoadState('networkidle', { timeout: 15_000 }).catch(() => {})
}

function localeLocator(page, aliases) {
  const pattern = new RegExp(
    aliases.map((alias) => escapeRegExp(alias)).join('|'),
    'iu',
  )
  return page
    .getByRole('tab', { name: pattern })
    .or(page.getByRole('button', { name: pattern }))
    .or(page.getByRole('link', { name: pattern }))
}

async function firstVisible(locator) {
  for (let index = 0; index < (await locator.count()); index += 1) {
    const candidate = locator.nth(index)
    if (await candidate.isVisible().catch(() => false)) return candidate
  }
  return null
}

async function selectLocale(page, locale, entry, options) {
  const aliases = localeAliases(locale, entry)
  let target = await firstVisible(localeLocator(page, aliases))
  if (!target) {
    const selects = page.locator('select:visible')
    for (let index = 0; index < (await selects.count()); index += 1) {
      const select = selects.nth(index)
      const optionsText = await select
        .locator('option')
        .allTextContents()
        .catch(() => [])
      const option = optionsText.find((text) =>
        aliases.some((alias) =>
          text.toLocaleLowerCase().includes(alias.toLocaleLowerCase()),
        ),
      )
      if (option) {
        await select.selectOption({ label: option })
        await page.waitForTimeout(1_200)
        return
      }
    }
    const languageMenu = await firstVisible(
      page
        .getByRole('button', { name: /语言|Language|言語/iu })
        .or(page.getByRole('tab', { name: /语言|Language|言語/iu })),
    )
    if (languageMenu) {
      await languageMenu.click()
      await page.waitForTimeout(500)
      target = await firstVisible(localeLocator(page, aliases))
    }
  }
  if (!target) {
    throw new Error(
      `找不到语言“${entry.displayName}”的编辑入口；请先在商店后台添加该语言并保存草稿。`,
    )
  }
  await target.click()
  await page.waitForTimeout(Math.min(options.timeoutMs, 2_000))
}

async function descriptionCandidate(page) {
  const candidates = page.locator(
    'textarea:visible, [contenteditable="true"][role="textbox"]:visible',
  )
  const count = await candidates.count()
  let best = null
  let bestScore = -1
  for (let index = 0; index < count; index += 1) {
    const candidate = candidates.nth(index)
    const metadata = await candidate.evaluate((element) => {
      const labels = []
      if (element.id) {
        for (const label of document.querySelectorAll('label[for]')) {
          if (label.htmlFor === element.id) labels.push(label.textContent ?? '')
        }
      }
      let parent = element.parentElement
      for (let depth = 0; depth < 4 && parent; depth += 1) {
        labels.push(parent.innerText ?? '')
        parent = parent.parentElement
      }
      return {
        ariaLabel: element.getAttribute('aria-label') ?? '',
        placeholder: element.getAttribute('placeholder') ?? '',
        maxLength: Number(element.getAttribute('maxlength') ?? 0),
        text: labels.join(' ').slice(0, 1_500),
      }
    })
    const combined = `${metadata.ariaLabel} ${metadata.placeholder} ${metadata.text}`
    let score = 0
    if (/详细说明|说明|description/iu.test(combined)) score += 8
    if (metadata.maxLength === 16_000) score += 6
    if (metadata.maxLength >= 1_000) score += 3
    if (metadata.maxLength <= 300 && metadata.maxLength > 0) score -= 8
    if (/简短说明|摘要|summary|short/iu.test(combined)) score -= 6
    if (score > bestScore) {
      best = candidate
      bestScore = score
    }
  }
  if (!best || bestScore < 3) {
    throw new Error('找不到“详细说明”输入框，商店后台结构可能已更新。')
  }
  return best
}

async function readDescription(field) {
  const tagName = await field.evaluate((element) =>
    element.tagName.toLowerCase(),
  )
  if (tagName === 'textarea') return field.inputValue()
  return field.evaluate((element) => element.innerText ?? '')
}

async function localizedScreenshotInput(page, locale, entry) {
  const candidates = page.locator('input[type="file"]')
  const matches = []
  for (let index = 0; index < (await candidates.count()); index += 1) {
    const candidate = candidates.nth(index)
    const contextText = await candidate.evaluate((element) => {
      const parts = [
        element.getAttribute('aria-label') ?? '',
        element.getAttribute('title') ?? '',
      ]
      let parent = element.parentElement
      for (let depth = 0; depth < 7 && parent; depth += 1) {
        parts.push(parent.innerText ?? '')
        parent = parent.parentElement
      }
      return parts.join(' ').replace(/\s+/gu, ' ').slice(0, 3_000)
    })
    const isLocalized =
      /以当地语言显示的屏幕截图|本地化屏幕截图|当地语言.*屏幕截图|特定语言.*屏幕截图|locali[sz]ed screenshots?|screenshots? for this language|language-specific screenshots?|言語別のスクリーンショット|言語ごとのスクリーンショット/iu.test(
        contextText,
      )
    const isGlobal =
      /全球通用的屏幕截图|global screenshots?|グローバル.*スクリーンショット/iu.test(
        contextText,
      )
    const mentionsLocale = localeAliases(locale, entry).some((alias) =>
      contextText.toLocaleLowerCase().includes(alias.toLocaleLowerCase()),
    )
    if (isLocalized && !isGlobal) {
      matches.push({ candidate, mentionsLocale })
    }
  }
  const preferred = matches.find((match) => match.mentionsLocale) ?? matches[0]
  if (!preferred) {
    throw new Error(
      `找不到“${entry.displayName}”的当地语言屏幕截图上传入口；` +
        '请确认已添加该语言，或先在商店后台创建对应语言草稿。',
    )
  }
  return preferred.candidate
}

async function saveDraft(page) {
  const candidates = page
    .getByRole('button', {
      name: /^(保存|保存草稿|Save|Save draft)$/iu,
    })
    .filter({ visible: true })
  if ((await candidates.count()) === 0) return false
  const button = candidates.first()
  if (!(await button.isEnabled())) return false
  await button.click()
  await page.waitForTimeout(1_200)
  return true
}

async function syncLocale(page, locale, entry, listingPath, options) {
  await selectLocale(page, locale, entry, options)
  const field = await descriptionCandidate(page)
  const currentDescription = await readDescription(field)
  const descriptionChanged =
    normalizeDescription(currentDescription) !==
    normalizeDescription(entry.description)
  const screenshots = screenshotFiles(listingPath, entry)
  const missing = screenshots.filter((screenshot) => !existsSync(screenshot))
  if (missing.length > 0) {
    throw new Error(
      `${locale} 截图不存在：${missing
        .map((file) => path.relative(projectRoot, file))
        .join('、')}`,
    )
  }

  const action = descriptionChanged ? '更新说明' : '说明已一致'
  console.log(
    `[${options.apply ? '同步' : '试运行'}] ${locale}：${action}；` +
      `截图将上传 ${screenshots
        .map((file) => path.relative(projectRoot, file))
        .join('、')}；` +
      '名称与摘要来自扩展包，跳过。',
  )
  if (!options.apply) return

  if (descriptionChanged) {
    await field.fill(entry.description)
    const saved = await readDescription(field)
    if (normalizeDescription(saved) !== normalizeDescription(entry.description)) {
      throw new Error(`${locale} 说明填写后校验失败`)
    }
  }

  const fileInput = await localizedScreenshotInput(page, locale, entry)
  await fileInput.setInputFiles(screenshots)
  await page.waitForTimeout(2_000)
  const saved = await saveDraft(page)
  console.log(
    `[同步] ${locale}：已${descriptionChanged ? '更新说明并' : ''}上传截图` +
      `${saved ? '，已保存草稿。' : '，页面会自动保存。'}`,
  )
}

async function captureFailure(page) {
  const output = path.resolve(projectRoot, errorScreenshot)
  mkdirSync(path.dirname(output), { recursive: true })
  await page
    .screenshot({ path: output, fullPage: true })
    .catch(() => undefined)
  console.error(`页面：${page.url()}`)
  console.error(`标题：${await page.title().catch(() => '(无法读取)')}`)
  console.error(`错误截图：${errorScreenshot}`)
}

async function main() {
  const options = parseArgs(process.argv.slice(2))
  if (options.help) {
    printHelp()
    return
  }
  const listingPath = path.resolve(projectRoot, options.listing)
  const listing = JSON.parse(readFileSync(listingPath, 'utf8'))
  const validation = validateListing(listing, {
    rootDir: path.dirname(listingPath),
  })
  if (!validation.ok) {
    throw new Error(
      `商店资料校验失败：\n${validation.errors
        .map((error) => `- ${error}`)
        .join('\n')}`,
    )
  }
  const extensionId = options.extensionId || listing.extensionId
  const locales = resolveLocales(listing, options.locale)
  const profile = path.resolve(projectRoot, options.profile)
  mkdirSync(profile, { recursive: true })

  console.log(
    `${options.apply ? '同步' : '试运行'} Chrome 商店资料：${locales.join('、')}`,
  )
  const context = await chromium.launchPersistentContext(profile, {
    channel: 'chrome',
    headless: false,
    locale: 'zh-CN',
    viewport: { width: 1_440, height: 1_000 },
  })
  const page = context.pages()[0] ?? (await context.newPage())
  page.setDefaultTimeout(options.timeoutMs)
  try {
    await openItemPage(page, { ...options, extensionId })
    for (const locale of locales) {
      await syncLocale(
        page,
        locale,
        listing.locales[locale],
        listingPath,
        options,
      )
    }
    console.log(
      options.apply
        ? '商店资料已保存。脚本没有点击“提请审核”，请人工检查后再提交。'
        : '试运行完成，没有修改商店资料。确认差异后加 --apply 执行同步。',
    )
  } catch (error) {
    await captureFailure(page)
    throw error
  } finally {
    await context.close()
  }
}

const entry = process.argv[1] ? path.resolve(process.argv[1]) : ''
if (entry === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : String(error))
    process.exitCode = 1
  })
}
