import { describe, expect, it } from 'vitest'
import { extensionHostPattern } from '@/lib/platform/extension-permissions'

describe('extensionHostPattern', () => {
  it('生成 HTTPS 域名权限', () => {
    expect(extensionHostPattern('https://60s.example.com/api?x=1')).toBe(
      'https://60s.example.com/*',
    )
  })

  it('允许本机开发接口', () => {
    expect(extensionHostPattern('http://localhost:8787')).toBe('http://localhost:8787/*')
    expect(extensionHostPattern('http://127.0.0.1:8787')).toBe('http://127.0.0.1:8787/*')
  })

  it('拒绝不安全或无效地址', () => {
    expect(extensionHostPattern('http://example.com')).toBeNull()
    expect(extensionHostPattern('javascript:alert(1)')).toBeNull()
    expect(extensionHostPattern('not-a-url')).toBeNull()
    expect(extensionHostPattern('https://user:pass@example.com')).toBeNull()
  })
})
