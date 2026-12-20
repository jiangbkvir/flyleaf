import { spawn } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from '@playwright/test'
import {
  SCREENSHOT_SIZE,
  readPngSize,
  validateListing,
} from './validate.mjs'

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../..',
)
const previewScript = path.join(projectRoot, 'scripts/static-preview-server.mjs')
const chineseSitePattern = /百度|知乎|哔哩哔哩|微博|淘宝|京东/u

function parseArgs(args) {
  const options = {
    listing: 'store/listing.json',
    baseUrl: '',
    port: 4174,
    headed: false,
    quote: false,
    locale: '',
  }
  for (let index = 0; index < args.length; index += 1) {
    const argument = args[index]
    if (argument === '--listing') options.listing = args[++index]
    else if (argument === '--base-url') options.baseUrl = args[++index]
    else if (argument === '--port') options.port = Number(args[++index])
    else if (argument === '--locale') options.locale = args[++index]
    else if (argument === '--headed') options.headed = true
    else if (argument === '--with-quote') options.quote = true
    else if (argument === '--help' || argument === '-h') options.help = true
    else throw new Error(`未知参数：${argument}`)
  }
  if (!Number.isInteger(options.port) || options.port <= 0) {
    throw new Error('--port 必须是正整数')
  }
  return options
}

function printHelp() {
  console.log(`用法：
  node scripts/store-listing/screenshots.mjs [--locale zh-CN] [--base-url http://127.0.0.1:4174]
    [--port 4174] [--listing store/listing.json] [--headed] [--with-quote]

默认启动 dist 静态预览，为商店资料中的四种语言分别生成 1280x800 截图。
截图会写入 listing.json 声明的 screenshots 路径。`)
}

async function waitForServer(url, child, timeoutMs = 30_000) {
  const deadline = Date.now() + timeoutMs
  let output = ''
  const onData = (chunk) => {
    output += chunk.toString()
  }
  child.stdout?.on('data', onData)
  child.stderr?.on('data', onData)
  while (Date.now() < deadline) {
    if (child.exitCode !== null) {
      throw new Error(`静态预览启动失败：${output.trim() || `退出码 ${child.exitCode}`}`)
    }
    try {
      const response = await fetch(url, { redirect: 'manual' })
      if (response.ok) return output
    } catch {
      // Server is still starting.
    }
    await new Promise((resolve) => setTimeout(resolve, 200))
  }
  throw new Error(`等待静态预览超时：${url}`)
}

function startPreview(port) {
  if (!existsSync(path.join(projectRoot, 'dist/index.html'))) {
    throw new Error('找不到 dist/index.html，请先运行 npm run build')
  }
  return spawn(
    process.execPath,
    [previewScript, '--port', String(port)],
    {
      cwd: projectRoot,
      env: process.env,
      stdio: ['ignore', 'pipe', 'pipe'],
    },
  )
}

async function stopPreview(child) {
  if (!child || child.exitCode !== null) return
  child.kill('SIGTERM')
  await Promise.race([
    new Promise((resolve) => child.once('close', resolve)),
    new Promise((resolve) => setTimeout(resolve, 3_000)),
  ])
  if (child.exitCode === null) child.kill('SIGKILL')
}

function screenshotPath(rootDir, entry, locale) {
  const declared = Array.isArray(entry.screenshots) ? entry.screenshots[0] : ''
  return path.resolve(
    rootDir,
    declared || path.join('screenshots', `${locale}-01.png`),
  )
}

async function waitForStablePage(page, locale) {
  await page.locator('[data-search-input]').waitFor({
    state: 'visible',
    timeout: 30_000,
  })
  await page.waitForFunction(
    (expected) => document.documentElement.lang === expected,
    locale,
  )
  await page.locator('#bookmarks a[href]').first().waitFor({
    state: 'visible',
    timeout: 30_000,
  })
  await page.evaluate(async () => {
    await document.fonts?.ready
  })
  await page.addStyleTag({
    content: [
      '*{scrollbar-width:none!important}',
      '*::-webkit-scrollbar{display:none!important}',
      'html,body{overflow:hidden!important}',
    ].join('\n'),
  })
  await page.waitForTimeout(2_000)
}

async function captureLocale({
  browser,
  baseUrl,
  listing,
  rootDir,
  locale,
  headed,
  quote,
}) {
  const entry = listing.locales[locale]
  const context = await browser.newContext({
    viewport: SCREENSHOT_SIZE,
    deviceScaleFactor: 1,
    locale,
    colorScheme: 'dark',
    reducedMotion: 'no-preference',
  })
  try {
    await context.addInitScript(
      ({ storageKey, value }) => {
        localStorage.setItem(storageKey, value)
      },
      {
        storageKey: 'flyleaf.v1.locale',
        value: locale,
      },
    )
    await context.route(/\/api(?:\/|$)/u, (route) => route.abort())
    if (!quote) {
      await context.route('https://api.diaomao.icu/**', (route) => route.abort())
    }
    const page = await context.newPage()
    page.setDefaultTimeout(30_000)
    await page.goto(baseUrl, {
      waitUntil: 'domcontentloaded',
      timeout: 45_000,
    })
    await waitForStablePage(page, locale)

    const bookmarkText = await page.locator('#bookmarks').innerText()
    if (locale === 'zh-CN' || locale === 'zh-TW') {
      if (!/百度|Google/u.test(bookmarkText)) {
        throw new Error(`${locale} 截图没有显示默认书签`)
      }
    } else {
      if (chineseSitePattern.test(bookmarkText)) {
        throw new Error(`${locale} 截图仍包含中文站点，请检查 GLOBAL_SEED_SITES`)
      }
      if (!/Google/u.test(bookmarkText)) {
        throw new Error(`${locale} 截图没有显示全球默认书签`)
      }
    }

    const output = screenshotPath(rootDir, entry, locale)
    mkdirSync(path.dirname(output), { recursive: true })
    await page.screenshot({
      path: output,
      fullPage: false,
      animations: 'disabled',
      caret: 'hide',
    })
    const size = readPngSize(output)
    if (
      size.width !== SCREENSHOT_SIZE.width ||
      size.height !== SCREENSHOT_SIZE.height
    ) {
      throw new Error(
        `${locale} 截图尺寸为 ${size.width}x${size.height}，应为 ${SCREENSHOT_SIZE.width}x${SCREENSHOT_SIZE.height}`,
      )
    }
    if (headed) {
      console.log(`已生成 ${path.relative(projectRoot, output)}`)
    }
    return output
  } finally {
    await context.close()
  }
}

async function main() {
  const options = parseArgs(process.argv.slice(2))
  if (options.help) {
    printHelp()
    return
  }
  const listingPath = path.resolve(projectRoot, options.listing)
  const listing = JSON.parse(readFileSync(listingPath, 'utf8'))
  const rootDir = path.dirname(listingPath)
  const locales = Object.keys(listing.locales).filter(
    (locale) => !options.locale || locale === options.locale,
  )
  if (locales.length === 0) {
    throw new Error(`商店资料没有语言：${options.locale}`)
  }

  const baseUrl = options.baseUrl || `http://127.0.0.1:${options.port}/`
  let server = null
  if (!options.baseUrl) {
    server = startPreview(options.port)
    await waitForServer(baseUrl, server)
  }

  const browser = await chromium.launch({ headless: !options.headed })
  try {
    const outputs = []
    for (const locale of locales) {
      console.log(`正在生成 ${locale} 商店截图…`)
      outputs.push(
        await captureLocale({
          browser,
          baseUrl,
          listing,
          rootDir,
          locale,
          headed: options.headed,
          quote: options.quote,
        }),
      )
    }
    const validation = validateListing(listing, { rootDir })
    if (!validation.ok) {
      throw new Error(
        `截图已生成，但商店资料校验失败：\n${validation.errors
          .map((error) => `- ${error}`)
          .join('\n')}`,
      )
    }
    console.log(
      `已生成 ${outputs.length} 张截图：\n${outputs
        .map((output) => `- ${path.relative(projectRoot, output)}`)
        .join('\n')}`,
    )
  } finally {
    await browser.close()
    await stopPreview(server)
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error))
  process.exitCode = 1
})
