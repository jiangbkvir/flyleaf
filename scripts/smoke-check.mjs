import { fileURLToPath } from 'node:url'

const ENTRY_ASSET_PATTERN = /<(?:script\b([^>]*)>|link\b([^>]*)>)/giu

function attributes(source) {
  const result = new Map()
  for (const match of source.matchAll(/([\w-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/gu)) {
    result.set(match[1].toLowerCase(), match[2] ?? match[3] ?? match[4] ?? '')
  }
  return result
}

export function extractSmokeAssets(html) {
  const assets = []
  for (const match of html.matchAll(ENTRY_ASSET_PATTERN)) {
    const isScript = match[1] !== undefined
    const parsed = attributes(match[1] ?? match[2] ?? '')
    if (isScript && parsed.get('type') === 'module' && parsed.has('src')) {
      assets.push(parsed.get('src'))
    }
    if (!isScript && (parsed.get('rel') ?? '').split(/\s+/u).includes('stylesheet')) {
      assets.push(parsed.get('href'))
    }
  }
  const icon = [...html.matchAll(/<link\b([^>]*)>/giu)]
    .map((match) => attributes(match[1]))
    .find((parsed) => (parsed.get('rel') ?? '').split(/\s+/u).includes('icon'))
    ?.get('href')
  if (icon) assets.push(icon)
  return [...new Set(assets.filter(Boolean))]
}

export function validateSecurityHeaders(headers) {
  const missing = []
  const contentSecurityPolicy = headers.get('content-security-policy') ?? ''
  if (!contentSecurityPolicy) missing.push('content-security-policy')
  if (!/object-src\s+'none'/u.test(contentSecurityPolicy)) missing.push("CSP object-src 'none'")
  if (!/frame-ancestors\s+'none'/u.test(contentSecurityPolicy)) {
    missing.push("CSP frame-ancestors 'none'")
  }
  if (headers.get('x-content-type-options')?.toLowerCase() !== 'nosniff') {
    missing.push('x-content-type-options: nosniff')
  }
  if (!headers.get('x-frame-options')?.trim()) missing.push('x-frame-options')
  if (!headers.get('referrer-policy')?.trim()) missing.push('referrer-policy')
  if (!headers.get('permissions-policy')?.trim()) missing.push('permissions-policy')
  return missing
}

export async function checkSite(baseUrl, fetchImpl = fetch) {
  const errors = []
  const base = new URL(baseUrl)
  const response = await fetchImpl(base, { signal: AbortSignal.timeout(10_000) })
  if (!response.ok) throw new Error(`首页响应异常：HTTP ${response.status}`)
  if (!response.headers.get('content-type')?.includes('text/html')) {
    errors.push('首页 Content-Type 不是 text/html')
  }
  const missingHeaders = validateSecurityHeaders(response.headers)
  if (missingHeaders.length) errors.push(`缺少安全响应头：${missingHeaders.join(', ')}`)

  const html = await response.text()
  const assets = extractSmokeAssets(html)
  if (!assets.some((asset) => /\.js(?:\?|$)/u.test(asset))) errors.push('首页缺少模块 JavaScript 入口')
  if (!assets.some((asset) => /\.css(?:\?|$)/u.test(asset))) errors.push('首页缺少 CSS 入口')
  if (!assets.some((asset) => /favicon/u.test(asset))) errors.push('首页缺少 favicon')

  for (const asset of assets) {
    const assetResponse = await fetchImpl(new URL(asset, base), { signal: AbortSignal.timeout(10_000) })
    if (!assetResponse.ok) errors.push(`入口资源响应异常：${asset}（HTTP ${assetResponse.status}）`)
    if (assetResponse.headers.get('content-type')?.includes('text/html')) {
      errors.push(`入口资源错误地返回 HTML：${asset}`)
    }
  }
  return { assets, errors }
}

function optionValue(args, name, fallback) {
  const index = args.indexOf(name)
  return index < 0 ? fallback : args[index + 1]
}

async function main() {
  const args = process.argv.slice(2)
  const url = optionValue(args, '--url', '')
  if (!url) throw new Error('用法：node scripts/smoke-check.mjs --url <预览地址>')
  const result = await checkSite(url)
  for (const error of result.errors) console.error(`✖ ${error}`)
  if (result.errors.length) process.exitCode = 1
  else console.log(`本地冒烟检查通过：${result.assets.length} 个入口资源可访问，安全响应头完整。`)
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : String(error))
    process.exitCode = 1
  })
}
