import { existsSync, readFileSync, statSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url))
const projectRoot = path.resolve(scriptDirectory, '../..')

export const LISTING_LOCALES = ['zh-CN', 'zh-TW', 'en-US', 'ja-JP']
export const LOCALE_LIMITS = {
  name: 45,
  summary: 132,
  description: 16000,
}
export const CWS_LOCALES = {
  'zh-CN': 'zh_CN',
  'zh-TW': 'zh_TW',
  'en-US': 'en',
  'ja-JP': 'ja',
}
export const SCREENSHOT_SIZE = { width: 1280, height: 800 }

const extensionIdPattern = /^[a-p]{32}$/u
const htmlPattern = /<\/?[a-z][^>]*>/iu
const controlCharacterPattern = /[\u0000-\u0008\u000b\u000c\u000e-\u001f]/u
const pngSignature = Buffer.from([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
])

export function readPngSize(file) {
  const header = readFileSync(file).subarray(0, 24)
  if (header.length < 24 || !header.subarray(0, 8).equals(pngSignature)) {
    throw new Error('不是有效的 PNG 文件')
  }
  if (header.toString('ascii', 12, 16) !== 'IHDR') {
    throw new Error('PNG 缺少 IHDR 数据块')
  }
  return {
    width: header.readUInt32BE(16),
    height: header.readUInt32BE(20),
  }
}

function addTextError(errors, locale, field, value, maxLength = Infinity) {
  if (typeof value !== 'string' || !value.trim()) {
    errors.push(`${locale}.${field} 不能为空`)
    return
  }
  if (value.length > maxLength) {
    errors.push(`${locale}.${field} 超过 ${maxLength} 字符上限（当前 ${value.length}）`)
  }
  if (htmlPattern.test(value)) {
    errors.push(`${locale}.${field} 不得包含 HTML 标签`)
  }
  if (controlCharacterPattern.test(value)) {
    errors.push(`${locale}.${field} 不得包含控制字符`)
  }
}

function resolveScreenshot(rootDir, screenshot) {
  if (typeof screenshot !== 'string' || !screenshot.trim()) {
    return { error: '截图路径不能为空' }
  }
  if (path.isAbsolute(screenshot)) {
    return { error: '截图路径必须是相对路径' }
  }
  const resolved = path.resolve(rootDir, screenshot)
  const relative = path.relative(rootDir, resolved)
  if (relative.startsWith('..') || path.isAbsolute(relative)) {
    return { error: '截图路径不得超出商店资料目录' }
  }
  return { file: resolved }
}

export function validateListing(
  listing,
  { rootDir = projectRoot, checkFiles = true } = {},
) {
  const errors = []
  if (!listing || typeof listing !== 'object' || Array.isArray(listing)) {
    return { ok: false, errors: ['商店资料必须是 JSON 对象'] }
  }
  if (listing.schemaVersion !== 1) {
    errors.push('schemaVersion 必须为 1')
  }
  if (
    typeof listing.extensionId !== 'string' ||
    !extensionIdPattern.test(listing.extensionId)
  ) {
    errors.push('extensionId 必须是 32 位 Chrome 扩展 ID')
  }

  let storeUrl = null
  try {
    storeUrl = new URL(listing.storeUrl)
  } catch {
    errors.push('storeUrl 必须是合法 URL')
  }
  if (storeUrl) {
    const allowedHosts = new Set([
      'chromewebstore.google.com',
      'chrome.google.com',
    ])
    if (storeUrl.protocol !== 'https:') {
      errors.push('storeUrl 必须使用 HTTPS')
    }
    if (!allowedHosts.has(storeUrl.hostname)) {
      errors.push('storeUrl 必须指向 Chrome 应用商店')
    }
    if (
      typeof listing.extensionId === 'string' &&
      !storeUrl.pathname.includes(listing.extensionId)
    ) {
      errors.push('storeUrl 必须包含扩展 ID')
    }
  }

  if (!LISTING_LOCALES.includes(listing.defaultLocale)) {
    errors.push('defaultLocale 必须是受支持的语言')
  }
  if (
    !listing.locales ||
    typeof listing.locales !== 'object' ||
    Array.isArray(listing.locales)
  ) {
    errors.push('locales 必须是语言对象')
    return { ok: false, errors }
  }

  const localeKeys = Object.keys(listing.locales)
  for (const locale of LISTING_LOCALES) {
    if (!localeKeys.includes(locale)) {
      errors.push(`缺少 ${locale} 商店资料`)
    }
  }
  for (const locale of localeKeys) {
    if (!LISTING_LOCALES.includes(locale)) {
      errors.push(`不支持的语言：${locale}`)
    }
  }

  for (const locale of LISTING_LOCALES) {
    const entry = listing.locales[locale]
    if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
      continue
    }
    if (entry.appLocale !== locale) {
      errors.push(`${locale}.appLocale 必须与语言键一致`)
    }
    if (entry.cwsLocale !== CWS_LOCALES[locale]) {
      errors.push(`${locale}.cwsLocale 必须为 ${CWS_LOCALES[locale]}`)
    }
    addTextError(errors, locale, 'displayName', entry.displayName)
    addTextError(errors, locale, 'name', entry.name, LOCALE_LIMITS.name)
    addTextError(errors, locale, 'summary', entry.summary, LOCALE_LIMITS.summary)
    addTextError(
      errors,
      locale,
      'description',
      entry.description,
      LOCALE_LIMITS.description,
    )
    if (/\r|\n/u.test(entry.name ?? '') || /\r|\n/u.test(entry.summary ?? '')) {
      errors.push(`${locale} 的名称和简介不能换行`)
    }
    if (!Array.isArray(entry.screenshots) || entry.screenshots.length === 0) {
      errors.push(`${locale}.screenshots 至少需要一张截图`)
      continue
    }
    for (const screenshot of entry.screenshots) {
      if (typeof screenshot !== 'string' || !screenshot.endsWith('.png')) {
        errors.push(`${locale}.screenshots 只允许 PNG 路径`)
        continue
      }
      const resolved = resolveScreenshot(rootDir, screenshot)
      if (resolved.error) {
        errors.push(`${locale}.screenshots：${resolved.error}`)
        continue
      }
      if (!checkFiles) continue
      if (!existsSync(resolved.file) || !statSync(resolved.file).isFile()) {
        errors.push(`${locale}.screenshots 文件不存在：${screenshot}`)
        continue
      }
      try {
        const size = readPngSize(resolved.file)
        if (
          size.width !== SCREENSHOT_SIZE.width ||
          size.height !== SCREENSHOT_SIZE.height
        ) {
          errors.push(
            `${locale}.screenshots 尺寸必须为 ${SCREENSHOT_SIZE.width}x${SCREENSHOT_SIZE.height}，` +
              `当前为 ${size.width}x${size.height}：${screenshot}`,
          )
        }
      } catch (error) {
        errors.push(
          `${locale}.screenshots 无法读取：${screenshot}（${
            error instanceof Error ? error.message : String(error)
          }）`,
        )
      }
    }
  }

  return { ok: errors.length === 0, errors }
}

function optionValue(args, name, fallback) {
  const index = args.indexOf(name)
  if (index === -1) return fallback
  if (!args[index + 1]) throw new Error(`缺少参数 ${name}`)
  return args[index + 1]
}

function printHelp() {
  console.log(`用法：
  node scripts/store-listing/validate.mjs [--file store/listing.json] [--skip-files]

默认校验四语资料、字符上限、扩展 ID、商店地址、截图 PNG 与 1280x800 尺寸。`)
}

function main(args) {
  if (args.includes('--help') || args.includes('-h')) {
    printHelp()
    return
  }
  const file = path.resolve(
    projectRoot,
    optionValue(args, '--file', 'store/listing.json'),
  )
  const listing = JSON.parse(readFileSync(file, 'utf8'))
  const result = validateListing(listing, {
    rootDir: path.dirname(file),
    checkFiles: !args.includes('--skip-files'),
  })
  if (!result.ok) {
    for (const error of result.errors) console.error(`- ${error}`)
    process.exitCode = 1
    return
  }
  console.log(
    `Chrome 商店资料校验通过：${LISTING_LOCALES.length} 种语言，截图尺寸 ${SCREENSHOT_SIZE.width}x${SCREENSHOT_SIZE.height}`,
  )
}

const entry = process.argv[1] ? path.resolve(process.argv[1]) : ''
if (entry === fileURLToPath(import.meta.url)) {
  try {
    main(process.argv.slice(2))
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error))
    process.exitCode = 1
  }
}
