import { describe, expect, it } from 'vitest'
import {
  extensionHref,
  extensionRouteUrl,
  routeFromLocation,
} from '@/lib/platform/navigation'

describe('扩展内路由', () => {
  it('从扩展 hash 解析页面，空 hash 回到首页', () => {
    expect(routeFromLocation({ pathname: '/index.html', hash: '' }, true)).toBe('/')
    expect(routeFromLocation({ pathname: '/index.html', hash: '#/tools' }, true)).toBe(
      '/tools',
    )
    expect(
      routeFromLocation({ pathname: '/index.html', hash: '#/tools/' }, true),
    ).toBe('/tools')
  })

  it('兼容旧的扩展路径地址', () => {
    expect(routeFromLocation({ pathname: '/tools', hash: '' }, true)).toBe('/tools')
  })

  it('网页仍使用普通 path 路由', () => {
    expect(routeFromLocation({ pathname: '/tools', hash: '#/ignored' }, false)).toBe(
      '/tools',
    )
    expect(routeFromLocation({ pathname: '/', hash: '' }, false)).toBe('/')
  })

  it('生成刷新安全的扩展 URL', () => {
    expect(extensionHref('/tools')).toBe('#/tools')
    expect(extensionHref('/')).toBe('#/')
    expect(
      extensionRouteUrl('chrome-extension://abc/index.html#/tools', '/tools'),
    ).toBe('chrome-extension://abc/index.html#/tools')
    expect(
      extensionRouteUrl('chrome-extension://abc/index.html#/tools', '/'),
    ).toBe('chrome-extension://abc/index.html#/')
  })

  it('忽略外部来源和非法协议的内部导航目标', async () => {
    const { navigateTo } = await import('@/lib/platform/navigation')
    const originalHref = window.location.href
    navigateTo('https://attacker.example/phishing')
    navigateTo('javascript:alert(1)')
    expect(window.location.href).toBe(originalHref)
  })
})
