import { readFileSync, statSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { brotliCompressSync, constants, gzipSync } from 'node:zlib'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

export const DEFAULT_BUDGETS = {
  js: {
    gzipKib: Number(process.env.BUNDLE_JS_GZIP_KIB || 480),
    brotliKib: Number(process.env.BUNDLE_JS_BROTLI_KIB || 380),
  },
  css: {
    gzipKib: Number(process.env.BUNDLE_CSS_GZIP_KIB || 24),
    brotliKib: Number(process.env.BUNDLE_CSS_BROTLI_KIB || 20),
  },
}

function parseAttributes(source) {
  const attributes = new Map()
  for (const match of source.matchAll(/([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/gu)) {
    const value = match[2] ?? match[3] ?? match[4] ?? ''
    attributes.set(match[1].toLowerCase(), value)
  }
  return attributes
}

export function extractHtmlAssets(html) {
  const scripts = []
  const stylesheets = []
  const icons = []

  for (const match of html.matchAll(/<script\b([^>]*)>/giu)) {
    const attributes = parseAttributes(match[1])
    const src = attributes.get('src')
    if (!src) continue
    if (attributes.get('type') === 'module') scripts.push(src)
  }

  for (const match of html.matchAll(/<link\b([^>]*)>/giu)) {
    const attributes = parseAttributes(match[1])
    const href = attributes.get('href')
    if (!href) continue
    const rel = (attributes.get('rel') || '').toLowerCase().split(/\s+/u)
    if (rel.includes('stylesheet')) stylesheets.push(href)
    if (rel.includes('icon')) icons.push(href)
  }

  return {
    scripts: [...new Set(scripts)],
    stylesheets: [...new Set(stylesheets)],
    icons: [...new Set(icons)],
  }
}

export function extractEntryAssets(html) {
  const { scripts, stylesheets } = extractHtmlAssets(html)
  return { js: scripts, css: stylesheets }
}

export function resolveDistAsset(distDirectory, assetUrl) {
  const pathname = decodeURIComponent(new URL(assetUrl, 'http://localhost').pathname)
  const directPath = path.join(distDirectory, pathname.replace(/^\/+/u, ''))
  try {
    if (statSync(directPath).isFile()) return directPath
  } catch {
    // Fall back to the asset basename for deployments built with a non-root base path.
  }

  const fallbackPath = path.join(distDirectory, 'assets', path.basename(pathname))
  if (statSync(fallbackPath).isFile()) return fallbackPath
  throw new Error(`找不到入口资源：${assetUrl}`)
}

export function measureAsset(data) {
  const gzipKib = gzipSync(data, { level: 9 }).byteLength / 1024
  const brotliKib =
    brotliCompressSync(data, {
      params: { [constants.BROTLI_PARAM_QUALITY]: 11 },
    }).byteLength / 1024
  return {
    rawKib: data.byteLength / 1024,
    gzipKib,
    brotliKib,
  }
}

export function evaluateBudget(results, budgets = DEFAULT_BUDGETS) {
  const checks = []
  for (const result of results) {
    const budget = budgets[result.kind]
    if (!budget) throw new Error(`未知预算类型：${result.kind}`)
    if (result.gzipKib > budget.gzipKib) {
      checks.push(
        `${result.file} gzip ${result.gzipKib.toFixed(1)} KiB 超出 ${budget.gzipKib} KiB`,
      )
    }
    if (result.brotliKib > budget.brotliKib) {
      checks.push(
        `${result.file} brotli ${result.brotliKib.toFixed(1)} KiB 超出 ${budget.brotliKib} KiB`,
      )
    }
  }
  return checks
}

export function collectBundleSizes(distDirectory = path.join(root, 'dist')) {
  const html = readFileSync(path.join(distDirectory, 'index.html'), 'utf8')
  const entries = extractEntryAssets(html)
  if (entries.js.length === 0) throw new Error('dist/index.html 未找到入口 JavaScript')
  if (entries.css.length === 0) throw new Error('dist/index.html 未找到入口 CSS')

  const results = []
  for (const [kind, assets] of Object.entries(entries)) {
    for (const asset of assets) {
      const file = resolveDistAsset(distDirectory, asset)
      results.push({
        kind,
        file: path.relative(distDirectory, file),
        ...measureAsset(readFileSync(file)),
      })
    }
  }
  return results
}

function printResults(results, failures, budgets) {
  console.log('入口资源预算：')
  for (const result of results) {
    console.log(
      `  ${result.kind.toUpperCase()} ${result.file} raw=${result.rawKib.toFixed(1)} KiB ` +
        `gzip=${result.gzipKib.toFixed(1)} KiB brotli=${result.brotliKib.toFixed(1)} KiB ` +
        `budget=${budgets[result.kind].gzipKib} KiB gzip / ${budgets[result.kind].brotliKib} KiB brotli`,
    )
  }
  if (failures.length > 0) {
    for (const failure of failures) console.error(`✖ ${failure}`)
    process.exitCode = 1
    return
  }
  console.log('入口资源预算通过。')
}

function main() {
  const distIndex = process.argv.indexOf('--dist')
  const distDirectory =
    distIndex === -1 ? path.join(root, 'dist') : path.resolve(process.argv[distIndex + 1] || '')
  const results = collectBundleSizes(distDirectory)
  const failures = evaluateBudget(results)
  printResults(results, failures, DEFAULT_BUDGETS)
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    main()
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error))
    process.exitCode = 1
  }
}
