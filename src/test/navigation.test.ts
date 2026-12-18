import { afterEach, describe, expect, it, vi } from 'vitest'
import { openExternalUrl } from '@/lib/platform/navigation'

describe('外部导航', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it.each([
    [true, '_blank'],
    [false, '_self'],
  ])('按设置使用目标窗口：%s', (openInNewTab, expectedTarget) => {
    let clickedTarget = ''
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      clickedTarget = this.target
    })

    openExternalUrl('https://example.com/search?q=flyleaf', openInNewTab)

    expect(clickedTarget).toBe(expectedTarget)
  })

  it.each([
    'javascript:alert(1)',
    'data:text/html,<script>alert(1)</script>',
    'https://user:password@example.com',
  ])('忽略不安全的外部地址：%s', (url) => {
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click')
    openExternalUrl(url, true)
    expect(click).not.toHaveBeenCalled()
  })
})
