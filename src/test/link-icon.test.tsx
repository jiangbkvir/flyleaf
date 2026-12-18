import { act, fireEvent, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { LinkIcon } from '@/components/LinkIcon'
import type { LinkItem } from '@/types'
import {
  installMockIntersectionObserver,
  MockIntersectionObserver,
} from './mock-intersection-observer'

function link(overrides: Partial<LinkItem> = {}): LinkItem {
  return {
    id: 'link-1',
    title: 'Example',
    url: 'https://example.com/docs',
    order: 0,
    visible: true,
    ...overrides,
  }
}

afterEach(() => {
  vi.unstubAllGlobals()
  MockIntersectionObserver.reset()
})

describe('LinkIcon', () => {
  it('进入视口后才请求单个站点图标源', () => {
    const Observer = installMockIntersectionObserver()
    const { container } = render(<LinkIcon link={link()} />)

    expect(container.querySelector('img')).toBeNull()

    act(() => Observer.instances[0].trigger(true))

    const images = container.querySelectorAll('img')
    expect(images).toHaveLength(1)
    expect(images[0]).toHaveAttribute(
      'src',
      'https://icon.horse/icon/example.com',
    )
  })

  it('优先使用自定义图标，并在失败后回退首字母', () => {
    const Observer = installMockIntersectionObserver()
    const { container } = render(
      <LinkIcon
        link={link({
          title: '自定义图标',
          url: 'https://custom-icon.test/path',
          icon: 'https://cdn.custom-icon.test/icon.png',
        })}
      />,
    )

    act(() => Observer.instances[0].trigger(true))

    const image = container.querySelector('img')
    expect(image).toHaveAttribute('src', 'https://cdn.custom-icon.test/icon.png')
    expect(container.textContent).toContain('自')

    fireEvent.error(image!)

    expect(container.querySelector('img')).toBeNull()
    expect(container.textContent).toContain('自')
  })
})
