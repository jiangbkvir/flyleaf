// @vitest-environment node

import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, describe, expect, it } from 'vitest'
import {
  CWS_LOCALES,
  LISTING_LOCALES,
  LOCALE_LIMITS,
  validateListing,
} from './validate.mjs'

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../..',
)
const temporaryDirectories = []

afterEach(() => {
  while (temporaryDirectories.length > 0) {
    rmSync(temporaryDirectories.pop(), { force: true, recursive: true })
  }
})

function pngHeader(width, height) {
  const signature = Buffer.from([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
  ])
  const ihdr = Buffer.alloc(17)
  ihdr.writeUInt32BE(13, 0)
  ihdr.write('IHDR', 4, 'ascii')
  ihdr.writeUInt32BE(width, 8)
  ihdr.writeUInt32BE(height, 12)
  return Buffer.concat([signature, ihdr])
}

function createFixture({ width = 1280, height = 800 } = {}) {
  const rootDir = mkdtempSync(path.join(os.tmpdir(), 'flyleaf-listing-'))
  temporaryDirectories.push(rootDir)
  mkdirSync(path.join(rootDir, 'screenshots'), { recursive: true })
  const locales = Object.fromEntries(
    LISTING_LOCALES.map((locale) => [
      locale,
      {
        appLocale: locale,
        cwsLocale: CWS_LOCALES[locale],
        displayName: locale,
        name: `Flyleaf ${locale}`,
        summary: `Summary for ${locale}`,
        description: `Description for ${locale}`,
        screenshots: [`screenshots/${locale}-01.png`],
      },
    ]),
  )
  for (const locale of LISTING_LOCALES) {
    writeFileSync(
      path.join(rootDir, 'screenshots', `${locale}-01.png`),
      pngHeader(width, height),
    )
  }
  const listing = {
    schemaVersion: 1,
    extensionId: 'kogojngabjhbfjiabciocdlbgimplaab',
    storeUrl:
      'https://chromewebstore.google.com/detail/kogojngabjhbfjiabciocdlbgimplaab',
    defaultLocale: 'zh-CN',
    locales,
  }
  return { rootDir, listing }
}

describe('Chrome 商店资料校验', () => {
  it('接受完整四语资料与对应截图', () => {
    const { rootDir, listing } = createFixture()
    expect(validateListing(listing, { rootDir })).toEqual({
      ok: true,
      errors: [],
    })
  })

  it('拒绝缺少语言与错误语言键', () => {
    const { rootDir, listing } = createFixture()
    delete listing.locales['ja-JP']
    listing.locales['fr-FR'] = listing.locales['en-US']
    const result = validateListing(listing, { rootDir })
    expect(result.ok).toBe(false)
    expect(result.errors).toContain('缺少 ja-JP 商店资料')
    expect(result.errors).toContain('不支持的语言：fr-FR')
  })

  it('拒绝超过商店字符上限的名称与简介', () => {
    const { rootDir, listing } = createFixture()
    listing.locales['en-US'].name = 'N'.repeat(LOCALE_LIMITS.name + 1)
    listing.locales['en-US'].summary = 'S'.repeat(LOCALE_LIMITS.summary + 1)
    const result = validateListing(listing, { rootDir })
    expect(result.ok).toBe(false)
    expect(result.errors.some((error) => error.includes('name 超过'))).toBe(true)
    expect(result.errors.some((error) => error.includes('summary 超过'))).toBe(true)
  })

  it('拒绝缺失的截图文件与错误尺寸', () => {
    const { rootDir, listing } = createFixture()
    rmSync(path.join(rootDir, 'screenshots', 'zh-CN-01.png'))
    writeFileSync(
      path.join(rootDir, 'screenshots', 'en-US-01.png'),
      pngHeader(800, 1280),
    )
    const result = validateListing(listing, { rootDir })
    expect(result.ok).toBe(false)
    expect(result.errors.some((error) => error.includes('文件不存在'))).toBe(true)
    expect(
      result.errors.some((error) => error.includes('尺寸必须为 1280x800')),
    ).toBe(true)
  })

  it('拒绝 HTML、非法扩展 ID 与非 HTTPS 商店地址', () => {
    const { rootDir, listing } = createFixture()
    listing.extensionId = 'invalid'
    listing.storeUrl = 'http://example.com/store'
    listing.locales['zh-CN'].description = '<script>alert(1)</script>'
    const result = validateListing(listing, { rootDir })
    expect(result.ok).toBe(false)
    expect(result.errors).toContain('extensionId 必须是 32 位 Chrome 扩展 ID')
    expect(result.errors).toContain('storeUrl 必须使用 HTTPS')
    expect(result.errors).toContain('storeUrl 必须指向 Chrome 应用商店')
    expect(
      result.errors.some((error) => error.includes('不得包含 HTML 标签')),
    ).toBe(true)
  })

  it('仓库内商店资料字段完整', () => {
    const listing = JSON.parse(
      readFileSync(path.join(projectRoot, 'store/listing.json'), 'utf8'),
    )
    const result = validateListing(listing, {
      rootDir: path.join(projectRoot, 'store'),
      checkFiles: false,
    })
    expect(result).toEqual({ ok: true, errors: [] })
  })
})
