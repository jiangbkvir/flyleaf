// @vitest-environment node

import { describe, expect, it } from 'vitest'
import { extractSmokeAssets, validateSecurityHeaders } from './smoke-check.mjs'

describe('静态站点冒烟检查', () => {
  it('提取模块入口、样式与图标', () => {
    const html = `
      <link rel="icon" href="/favicon.svg">
      <script type="module" src="/assets/index-123.js"></script>
      <link rel="stylesheet" href="/assets/index-123.css">
    `
    expect(extractSmokeAssets(html)).toEqual([
      '/assets/index-123.js',
      '/assets/index-123.css',
      '/favicon.svg',
    ])
  })

  it('识别不完整的安全响应头', () => {
    const headers = new Headers({
      'content-security-policy': "default-src 'self'",
      'x-content-type-options': 'nosniff',
    })
    expect(validateSecurityHeaders(headers)).toEqual([
      "CSP object-src 'none'",
      "CSP frame-ancestors 'none'",
      'x-frame-options',
      'referrer-policy',
      'permissions-policy',
    ])
  })
})
