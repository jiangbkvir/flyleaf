import { spawn } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from '@playwright/test'

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
)
const outputRoot = path.join(projectRoot, 'docs/assets/readme')
const viewport = { width: 1440, height: 900 }
const locales = [
  { id: 'en-US', language: 'English' },
  { id: 'zh-CN', language: '简体中文' },
]
const quoteText = {
  'en-US': 'Good design is as little design as possible.',
  'zh-CN': '生活不是等待暴风雨过去，而是学会在雨中起舞。',
}
const weatherNow = {
  location: {
    name: '北京',
    province: '北京',
    city: '北京',
    county: '',
  },
  weather: {
    condition: '晴',
    condition_code: '00',
    temperature: 7,
    humidity: 46,
    pressure: 1022,
    precipitation: 0,
    wind_direction: '西北风',
    wind_power: '2',
    weather_colors: ['#151B33', '#6D6581', '#DFAB9A'],
    updated: '22:30:00',
  },
  air_quality: {
    aqi: 40,
    level: 1,
    quality: '优',
    pm25: 24,
  },
  sunrise: {
    sunrise_desc: '07:30',
    sunset_desc: '16:53',
  },
  life_indices: [
    {
      key: 'clothes',
      name: '穿衣',
      level: '较冷',
      description: '建议穿厚外套。',
    },
    {
      key: 'sports',
      name: '运动',
      level: '适宜',
      description: '适合户外活动。',
    },
  ],
}
const weatherForecast = {
  location: weatherNow.location,
  hourly_forecast: [
    { datetime: '2026-12-19 23:00', temperature: 6, condition: '晴' },
    { datetime: '2026-12-20 00:00', temperature: 5, condition: '晴' },
    { datetime: '2026-12-20 01:00', temperature: 4, condition: '晴' },
    { datetime: '2026-12-20 02:00', temperature: 4, condition: '晴' },
  ],
  daily_forecast: [
    {
      date: '2026-12-19',
      day_condition: '晴',
      night_condition: '晴',
      max_temperature: 8,
      min_temperature: 0,
      aqi: 40,
      air_quality: '优',
    },
    {
      date: '2026-12-20',
      day_condition: '多云',
      night_condition: '晴',
      max_temperature: 9,
      min_temperature: 1,
      aqi: 46,
      air_quality: '优',
    },
    {
      date: '2026-12-21',
      day_condition: '晴',
      night_condition: '晴',
      max_temperature: 10,
      min_temperature: 2,
      aqi: 52,
      air_quality: '良',
    },
  ],
}

function parseArgs(args) {
  const options = {
    baseUrl: '',
    port: 4175,
    headed: false,
  }
  for (let index = 0; index < args.length; index += 1) {
    const argument = args[index]
    if (argument === '--base-url') options.baseUrl = args[++index]
    else if (argument === '--port') options.port = Number(args[++index])
    else if (argument === '--headed') options.headed = true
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
  node scripts/readme-screenshots.mjs [--base-url http://127.0.0.1:4175]
    [--port 4175] [--headed]

启动本地开发服务器，生成 README 使用的英文与简体中文运行截图。
输出目录：docs/assets/readme/`)
}

async function waitForServer(url, child, timeoutMs = 45_000) {
  const deadline = Date.now() + timeoutMs
  let output = ''
  const onData = (chunk) => {
    output += chunk.toString()
  }
  child.stdout?.on('data', onData)
  child.stderr?.on('data', onData)

  while (Date.now() < deadline) {
    if (child.exitCode !== null) {
      throw new Error(
        `开发服务器启动失败：${output.trim() || `退出码 ${child.exitCode}`}`,
      )
    }
    try {
      const response = await fetch(url, { redirect: 'manual' })
      if (response.ok) return
    } catch {
      // Server is still starting.
    }
    await new Promise((resolve) => setTimeout(resolve, 250))
  }
  throw new Error(`等待开发服务器超时：${url}`)
}

function startDevServer(port) {
  const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm'
  return spawn(
    npm,
    [
      'run',
      'dev',
      '--',
      '--host',
      '127.0.0.1',
      '--port',
      String(port),
      '--strictPort',
    ],
    {
      cwd: projectRoot,
      env: process.env,
      stdio: ['ignore', 'pipe', 'pipe'],
    },
  )
}

async function stopServer(child) {
  if (!child || child.exitCode !== null) return
  child.kill('SIGTERM')
  await Promise.race([
    new Promise((resolve) => child.once('close', resolve)),
    new Promise((resolve) => setTimeout(resolve, 3_000)),
  ])
  if (child.exitCode === null) child.kill('SIGKILL')
}

async function waitForStablePage(page, locale) {
  await page.waitForFunction(
    (expected) => document.documentElement.lang === expected,
    locale,
  )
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
  await page.waitForTimeout(1_800)
}

async function mockRemoteApis(context, locale) {
  await context.route('https://**/*', async (route) => {
    const url = new URL(route.request().url())
    if (url.origin === 'https://api.diaomao.icu') {
      if (url.pathname === '/v2/hitokoto') {
        await route.fulfill({
          status: 200,
          contentType: 'text/plain; charset=UTF-8',
          body: quoteText[locale],
        })
        return
      }
      if (url.pathname === '/v2/weather') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json; charset=UTF-8',
          body: JSON.stringify({ data: weatherNow }),
        })
        return
      }
      if (url.pathname === '/v2/weather/forecast') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json; charset=UTF-8',
          body: JSON.stringify({ data: weatherForecast }),
        })
        return
      }
    }
    await route.abort()
  })
}

async function preparePage({ page, url, selector, locale }) {
  await page.goto(url, { waitUntil: 'domcontentloaded' })
  await page.locator(selector).first().waitFor({
    state: 'visible',
    timeout: 30_000,
  })
  await waitForStablePage(page, locale)
}

async function capturePage(page, output) {
  await page.screenshot({
    path: output,
    fullPage: false,
    animations: 'disabled',
    caret: 'hide',
  })
}

async function captureLocale({ browser, baseUrl, locale, headed }) {
  const context = await browser.newContext({
    viewport,
    deviceScaleFactor: 1,
    locale,
    colorScheme: 'dark',
    reducedMotion: 'reduce',
  })
  try {
    await context.route(
      (url) => url.pathname === '/api' || url.pathname.startsWith('/api/'),
      (route) => route.abort(),
    )
    await mockRemoteApis(context, locale)

    const page = await context.newPage()
    page.setDefaultTimeout(30_000)
    const homeOutput = path.join(outputRoot, `home-${locale}.png`)
    const toolsOutput = path.join(outputRoot, `tools-${locale}.png`)

    await preparePage({
      page,
      url: new URL('/', baseUrl).toString(),
      selector: '[data-search-input]',
      locale,
    })
    await page.locator('#bookmarks a[href]').first().waitFor({
      state: 'visible',
      timeout: 30_000,
    })
    await capturePage(page, homeOutput)

    await preparePage({
      page,
      url: new URL('/tools', baseUrl).toString(),
      selector: '[data-tool-card-id]',
      locale,
    })
    await capturePage(page, toolsOutput)

    if (headed) {
      console.log(`已生成 ${locale} README 截图`)
    }
    return [homeOutput, toolsOutput]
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

  const baseUrl = options.baseUrl || `http://127.0.0.1:${options.port}/`
  let server = null
  if (!options.baseUrl) {
    server = startDevServer(options.port)
    await waitForServer(baseUrl, server)
  }

  mkdirSync(outputRoot, { recursive: true })
  const browser = await chromium.launch({ headless: !options.headed })
  try {
    const outputs = []
    for (const locale of locales) {
      console.log(`正在生成 ${locale.language} README 截图…`)
      outputs.push(
        ...(await captureLocale({
          browser,
          baseUrl,
          locale: locale.id,
          headed: options.headed,
        })),
      )
    }
    console.log(
      `已生成 ${outputs.length} 张截图：\n${outputs
        .map((output) => `- ${path.relative(projectRoot, output)}`)
        .join('\n')}`,
    )
  } finally {
    await browser.close()
    await stopServer(server)
  }
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error))
  process.exitCode = 1
})
